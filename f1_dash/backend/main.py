import asyncio
from contextlib import closing
import json
from math import cos, floor, pi, sin
import os
from pathlib import Path
import sqlite3
from threading import Lock
from time import monotonic, sleep, time
from urllib.parse import urlencode
from urllib.request import Request, urlopen

from fastapi import FastAPI, HTTPException, WebSocket
from fastapi.staticfiles import StaticFiles
from starlette.responses import RedirectResponse
from starlette.websockets import WebSocketDisconnect

ROOT = Path(__file__).resolve().parents[1]
DB = Path(os.getenv("PADDOCK_DB", ROOT / "paddock.sqlite3"))
app = FastAPI(title="F1 Paddock")
cache_lock = Lock()
last_request = {}
started = monotonic()
GRID = [
    ("NOR", "McLaren", "#ff8700"), ("VER", "Red Bull", "#5285ee"),
    ("PIA", "McLaren", "#eaa755"), ("LEC", "Ferrari", "#ff3e4e"),
    ("RUS", "Mercedes", "#21dfce"), ("HAM", "Ferrari", "#db7581"),
    ("ANT", "Mercedes", "#8bcdb8"), ("ALO", "Aston Martin", "#42a87c"),
]
TRACK = [
    ((1 + .23*cos(3*i*pi/120) + .10*sin(5*i*pi/120))*cos(i*pi/120)*1000,
     (1 + .23*cos(3*i*pi/120) + .10*sin(5*i*pi/120))*sin(i*pi/120)*650)
    for i in range(240)
]


def upstream(url, ttl):
    with cache_lock, closing(sqlite3.connect(DB)) as db:
        db.execute("CREATE TABLE IF NOT EXISTS cache (url TEXT PRIMARY KEY, at REAL, value TEXT)")
        record = db.execute("SELECT at, value FROM cache WHERE url=?", (url,)).fetchone()
        if record and time() - record[0] < ttl:
            return json.loads(record[1]), False
        origin = url.split("/")[2]
        try:
            if monotonic() - last_request.get(origin, -100) < 2.1:
                sleep(max(0, 2.1 - (monotonic() - last_request[origin])))
            last_request[origin] = monotonic()
            with urlopen(Request(url, headers={"User-Agent": "F1Paddock/1.0"}), timeout=8) as response:
                value = json.load(response)
        except (OSError, ValueError):
            if record:
                return json.loads(record[1]), True
            raise HTTPException(503, "Source temporarily unavailable") from None
        with db:
            db.execute("INSERT OR REPLACE INTO cache VALUES (?, ?, ?)", (url, time(), json.dumps(value)))
        return value, False


@app.get("/api/seasons/{year}/{kind}")
def season(year: int, kind: str, round: int | None = None):
    routes = {"calendar": "", "drivers": "drivers/", "teams": "constructors/",
              "driver-standings": "driverstandings/", "constructor-standings": "constructorstandings/",
              "results": "results/"}
    if not 1950 <= year <= 2026 or kind not in routes or (round is not None and not 1 <= round <= 30):
        raise HTTPException(404, "Unknown season or dataset")
    if kind == "results" and round is None:
        raise HTTPException(422, "Select a round")
    stage = f"{round}/" if kind == "results" else ""
    value, stale = upstream(f"https://api.jolpi.ca/ergast/f1/{year}/{stage}{routes[kind]}?limit=100", 3600)
    return {"source": "Jolpica", "stale": stale, "data": value["MRData"]}


@app.get("/api/replay/{session}/{driver}")
def replay(session: int, driver: int):
    if not 1 <= session <= 99999 or not 1 <= driver <= 99:
        raise HTTPException(404, "Unknown session or driver")
    query = urlencode({"session_key": session, "driver_number": driver})
    value, stale = upstream(f"https://api.openf1.org/v1/laps?{query}", 86400)
    return {"source": "OpenF1", "stale": stale, "data": value}


def frame(seconds):
    elapsed = min(seconds, 93 * 56)
    flag = "CHEQUERED" if elapsed == 93 * 56 else (
        "SC" if 550 <= elapsed < 640 else ("YELLOW" if 530 <= elapsed < 550 else "GREEN")
    )
    rows = []
    cars = []
    for index, (driver, team, color) in enumerate(GRID):
        base = 93 + index * .11
        pit_lap = 14 + index % 4
        pit_age = elapsed - pit_lap * base
        pit_loss = min(22, max(0, pit_age))
        distance = max(0, elapsed - pit_loss - min(36, max(0, (elapsed - 550)*.4))) / base
        distance += .032*sin(elapsed / 62 + index) - .008*index
        lap, fraction = floor(distance), distance % 1
        x, y = TRACK[int(fraction * len(TRACK))]
        cars.append({"driver": driver, "x": x, "y": y})
        speed = round(170 + 135 * sin(fraction * 4 * pi + index * .09)**2)
        pitting = 0 <= pit_age < 22
        if pitting:
            speed = 80
        elif flag in ("SC", "YELLOW"):
            speed = min(speed, 150)
        gear = min(8, max(2, speed // 39))
        sectors = [round(base * f + .16*sin(lap + index + j), 3) for j, f in enumerate((.31, .36, .33))]
        rows.append(dict(driver=driver, team=team, color=color, grid=index+1, distance=distance,
                         lastLap=round(sum(sectors)*1000) if lap > 0 else None,
                         bestLap=round((base-.25)*1000) if lap > 1 else None,
                         sectors=sectors, speed=speed, rpm=round(5600 + (speed % 39)*125 + gear*420),
                         gear=gear, drs=flag == "GREEN" and not pitting and .12 < fraction < .25,
                         status="IN PIT" if pitting else "", pitStops=int(pit_age >= 22),
                         tyres=[dict(c="M", laps=max(0, min(pit_lap, lap)))] +
                               ([dict(c="H", laps=max(0, lap-pit_lap))] if pit_age >= 22 else [])))
    rows.sort(key=lambda row: -row["distance"])
    for i, row in enumerate(rows):
        row.update(pos=i+1, diff=row["grid"]-i-1, gap=max(0, (rows[0]["distance"]-row["distance"])*93),
                   interval=(rows[i-1]["distance"]-row["distance"])*93 if i else None)
    lap = min(56, max(1, floor(rows[0]["distance"])+1))
    session = dict(name="Paddock GP · Demo Mode", flag=flag, lap=lap, totalLaps=56,
                   clock=f"{int(elapsed)//60:02d}:{int(elapsed)%60:02d}", weather={})
    return dict(session=session, rows=rows, cars=cars)


def current():
    return frame((monotonic()-started)*6)


@app.get("/api/track")
def track():
    x, y = zip(*TRACK)
    return dict(x=x, y=y, sectors=[80, 160])


@app.get("/api/demo")
def demo():
    return current()


@app.websocket("/ws/demo")
async def stream(socket: WebSocket):
    await socket.accept()
    try:
        while True:
            await socket.send_json(current())
            try:
                if (await asyncio.wait_for(socket.receive(), 1))["type"] == "websocket.disconnect":
                    break
            except asyncio.TimeoutError:
                pass
    except (WebSocketDisconnect, OSError):
        pass


@app.get("/", include_in_schema=False)
def home():
    return RedirectResponse("/frontend/index.html")


app.mount("/frontend", StaticFiles(directory=ROOT / "frontend"), name="frontend")
app.mount("/assets", StaticFiles(directory=ROOT / "assets"), name="assets")
