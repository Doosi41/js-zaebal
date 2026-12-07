const names = {
  index: ['Home','Главная','Inicio'], hub: ['2026 Hub','Сезон 2026','Temporada 2026'],
  papers: ['Papers','Статьи','Artículos'], seasons: ['Seasons','Сезоны','Temporadas'],
  live: ['Live Timing','Тайминг','Cronometraje'], race: ['Race Control','Управление гонкой','Control de carrera'],
  encyclopedia: ['Encyclopedia','Энциклопедия','Enciclopedia'], stats: ['Crazy Stats','Необычная статистика','Estadísticas curiosas'],
  fanprix: ['Fan Prix','Фан-прогноз','Fan Prix'], standings: ['Driver Standings','Зачёт пилотов','Clasificación de pilotos'],
  constructors: ['Constructor Standings','Кубок конструкторов','Clasificación de constructores'],
  drivers: ['Driver Profiles','Пилоты','Pilotos'], teams: ['Team Profiles','Команды','Equipos'],
  calendar: ['Race Calendar','Календарь','Calendario'], circuits: ['Circuit Profiles','Трассы','Circuitos'],
  replay: ['Race Replay','Повтор гонки','Repetición'], telemetry: ['Telemetry Dashboard','Телеметрия','Telemetría'],
  history: ['Historical Archives','Архив','Archivo histórico'], analysis: ['Race Analysis','Анализ гонки','Análisis de carrera'],
  radio: ['Team Radio','Радио','Radio de equipo'], about: ['About','О проекте','Acerca de']
};
const language = ['en','ru','es'].includes(localStorage.paddockLanguage) ? localStorage.paddockLanguage : 'ru';
const t = (...values) => values[['en','ru','es'].indexOf(language)];
const name = key => t(...names[key]);
const page = location.pathname.split('/').at(-1).replace('.html','') || 'index';
const params = new URLSearchParams(location.search);
let root = document.querySelector('#workspace');
document.documentElement.lang = language;
const esc = value => String(value ?? '—').replace(/[&<>"']/g, char =>
  ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const link = (key, query = '') => `${key}.html${query}`;
const navLink = key => `<a href="${link(key)}" ${key === page ? 'class="active" aria-current="page"' : ''}>${name(key)}</a>`;
const header = document.querySelector('.site-header');
header.querySelector('nav').innerHTML = ['index','hub','seasons','race','encyclopedia','fanprix'].map(navLink).join('');
header.insertAdjacentHTML('beforeend', `<div class="paddock-controls">
  <select aria-label="${t('Language','Язык','Idioma')}" id="paddock-language"><option value="en">EN</option><option value="ru">RU</option><option value="es">ES</option></select>
  <button type="button" id="paddock-menu-btn" aria-expanded="false" aria-controls="paddock-menu">${t('Explore','Разделы','Explorar')}</button>
  </div><nav aria-label="${t('All pages','Все разделы','Todas las páginas')}" class="paddock-menu" id="paddock-menu" hidden>${Object.keys(names).map(navLink).join('')}</nav>`);
const languageControl = document.querySelector('#paddock-language');
languageControl.value = language;
languageControl.onchange = () => { localStorage.paddockLanguage = languageControl.value; location.reload(); };
const menu = document.querySelector('#paddock-menu');
const menuButton = document.querySelector('#paddock-menu-btn');
function toggleMenu(open) {
  menu.hidden = !open;
  menuButton.setAttribute('aria-expanded', String(open));
}
menuButton.onclick = () => toggleMenu(menu.hidden);
document.addEventListener('click', event => {
  if (!menu.hidden && !menu.contains(event.target) && !menuButton.contains(event.target)) toggleMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !menu.hidden) { toggleMenu(false); menuButton.focus(); }
});
document.title = `${name(page)} | F1 Paddock`;
if (root) document.querySelector('h1').textContent = name(page);

const contact = header.querySelector('.modal-open');
if (contact) contact.textContent = t('Contact','Связаться','Contacto');
if (!root && page !== 'index') {
  const heading = document.querySelector('main h1');
  if (heading) heading.textContent = name(page);
}
if (page === 'index') {
  document.querySelector('.hero-kicker').lastChild.textContent = ' RACE CONTROL';
  document.querySelector('.hero-kicker .sonar').nextSibling.textContent = t('SEASON 2026 ','СЕЗОН 2026 ','TEMPORADA 2026 ');
  document.querySelector('.h1-line:first-child > span').textContent = t('Feel','Почувствуй','Siente');
  document.querySelector('.h1-line:last-child > span').firstChild.textContent = t('every ','каждый ','cada ');
  document.querySelector('.h1-line .accent').textContent = t('lap.','круг.','vuelta.');
  document.querySelector('.hero-copy').textContent = t(
    'Follow the field in a simulated Grand Prix, compare telemetry and explore historical results.',
    'Следите за позициями в демонстрационной гонке, сравнивайте телеметрию и изучайте результаты прошлых сезонов.',
    'Sigue a los pilotos en un Gran Premio simulado, compara la telemetría y explora los resultados históricos.');
  const primary = document.querySelector('.hero-actions .button-primary');
  primary.href = link('race');
  primary.firstChild.textContent = name('race') + ' ';
  document.querySelector('.hero-secondary').firstChild.textContent = t('Explore the paddock ','Разделы проекта ','Explora el paddock ');
  document.querySelector('.hero-proof').lastChild.textContent = ' DEMO MODE';
  document.querySelectorAll('.feature-tile').forEach(tile => {
    const key = tile.getAttribute('href').split('.')[0];
    tile.querySelector('h3').textContent = name(key);
  });
}


const loading = t('Loading…','Загрузка…','Cargando…');
const unavailable = t('Data unavailable. Try again.','Данные недоступны. Повторите попытку.','Datos no disponibles. Inténtalo de nuevo.');
const empty = t('No data for this selection.','Для выбранных параметров данных нет.','Sin datos para esta selección.');
const retry = t('Retry','Повторить','Reintentar');
const driver = t('Driver','Пилот','Piloto');
const lap = t('Lap','Круг','Vuelta');
const points = t('Points','Очки','Puntos');
const seasonLabel = t('Season','Сезон','Temporada');
const year = Number(params.get('year')) >= 1950 && Number(params.get('year')) <= 2026 ? Number(params.get('year')) : 2026;
const state = (message, role = 'status') => `<p class="paddock-status" role="${role}">${message}</p>`;
const panel = html => `<section class="card paddock-panel">${html}</section>`;
const grid = html => `<div class="paddock-grid">${html}</div>`;
const options = (entries, selected) => entries.map(([key, value]) =>
  `<option value="${esc(key)}" ${String(key) === String(selected) ? 'selected' : ''}>${esc(value)}</option>`).join('');
const select = (label, id, entries, selected) => `<label>${esc(label)}<select id="${id}">${options(entries, selected)}</select></label>`;
const years = Array.from({length: 77}, (_, i) => [2026-i, 2026-i]);
const toolbar = html => `<div class="paddock-toolbar">${html}</div>`;
const titleCard = (key, query = '', label = name(key)) => `<a class="card paddock-panel" href="${esc(link(key, query))}"><h2>${esc(label)} ↗</h2></a>`;
const source = item => state(esc(item.source) + (item.stale ? t(' · cached',' · из кэша',' · en caché') : ''));
function table(headers, rows) {
  return rows.length ? `<div class="card paddock-table" tabindex="0"><table><thead><tr>${headers.map(x => `<th scope="col">${esc(x)}</th>`).join('')}</tr></thead>
    <tbody>${rows.map(row => `<tr>${row.map(x => `<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : state(empty);
}
async function api(path) {
  const response = await fetch(path, {signal: AbortSignal.timeout(25000)});
  if (!response.ok) throw new Error(response.status);
  return response.json();
}
const season = (y, kind, query = '') => api(`/api/seasons/${y}/${kind}${query}`);
function watch(id, callback) { document.getElementById(id).onchange = event => callback(event.target.value); }
function pickYear(y = year, extra = '') {
  root.innerHTML = toolbar(select(seasonLabel, 'season', years, y) + extra) + '<div id="result"></div>';
  watch('season', value => {
    const url = new URL(location.href);
    url.searchParams.set('year', value);
    location.href = url;
  });
  return document.getElementById('result');
}
async function renderInto(target, task, ready = () => {}) {
  target.innerHTML = state(loading);
  try { target.innerHTML = await task(); ready(); }
  catch {
    target.innerHTML = state(unavailable, 'alert') + `<button type="button">${retry}</button>`;
    target.querySelector('button').onclick = () => renderInto(target, task, ready);
  }
}
async function standings(constructors = false) {
  const target = pickYear(year, select(t('Sort','Сортировка','Orden'), 'sort', [
    ['position',t('Position','Позиция','Posición')], ['wins',t('Wins','Победы','Victorias')]
  ], 'position'));
  let data;
  const draw = () => {
    const list = data.data.StandingsTable.StandingsLists[0];
    const rows = [...(list?.[constructors ? 'ConstructorStandings' : 'DriverStandings'] || [])];
    if (document.querySelector('#sort').value === 'wins') rows.sort((a,b) => Number(b.wins)-Number(a.wins));
    return source(data) + table(['P', constructors ? name('teams') : driver, points, t('Wins','Победы','Victorias')],
      rows.map(x => [x.position, constructors ? x.Constructor.name : `${x.Driver.givenName} ${x.Driver.familyName}`, x.points, x.wins]));
  };
  watch('sort', () => { if (data) target.innerHTML = draw(); });
  return renderInto(target, async () => { data = await season(year, constructors ? 'constructor-standings' : 'driver-standings'); return draw(); });
}
function raceCards(races) {
  return grid(races.map(x => `<a class="card paddock-panel" href="analysis.html?year=${year}&amp;round=${Number(x.round)}">
    <small>${esc(x.date)} · R${esc(x.round)}</small><h2>${esc(x.raceName)}</h2>
    <p class="muted">${esc(x.Circuit.Location.locality)} · ${esc(x.Circuit.Location.country)}</p></a>`).join(''));
}
async function calendar(circuits = false) {
  const target = pickYear();
  return renderInto(target, async () => {
    const data = await season(year,'calendar');
    const races = data.data.RaceTable.Races;
    if (!circuits) return source(data) + raceCards(races);
    return source(data) + grid(races.map(({Circuit: c}) => panel(`<h2>${esc(c.circuitName)}</h2>
      <p>${esc(c.Location.locality)} · ${esc(c.Location.country)}</p>
      <small>${esc(c.Location.lat)}°, ${esc(c.Location.long)}°</small>`)).join(''));
  });
}
async function analysis() {
  const target = pickYear();
  await renderInto(target, async () => {
    const data = await season(year,'calendar');
    const races = data.data.RaceTable.Races;
    if (!races.length) return state(empty);
    const round = races.find(x => x.round === params.get('round'))?.round || races[0].round;
    return toolbar(select(t('Grand Prix','Гран-при','Gran Premio'), 'round', races.map(x => [x.round,x.raceName]), round)) + '<div id="classification"></div>';
  });
  const classification = document.querySelector('#classification');
  if (!classification) return;
  const draw = round => renderInto(classification, async () => {
    const data = await season(year,'results',`?round=${Number(round)}`);
    const rows = data.data.RaceTable.Races[0]?.Results || [];
    return source(data) + table(['P',driver,'Grid','Δ',points,t('Laps','Круги','Vueltas'),t('Status','Статус','Estado')],
      rows.map(x => [x.positionText, `${x.Driver.givenName} ${x.Driver.familyName}`, x.grid,
        Number(x.grid) ? Number(x.grid)-Number(x.position) : '—', x.points, x.laps, x.Time?.time || x.status]));
  });
  watch('round', round => {
    const url = new URL(location.href);
    url.searchParams.set('round', round);
    location.href = url;
  });
  await draw(document.querySelector('#round').value);
}

function chart(series, label) {
  const valid = series.flatMap(item => item.values).filter(Number.isFinite);
  if (!valid.length) return state(empty);
  const min = Math.min(...valid);
  const max = Math.max(...valid);
  const count = Math.max(...series.map(item => item.values.length));
  const x = i => 32 + i * 616 / Math.max(1, count - 1);
  const y = v => 162 - (v - min) / (max - min || 1) * 136;
  return `<svg class="paddock-chart" viewBox="0 0 680 187" role="group" aria-label="${esc(label)}">
    <path d="M32 26V162H648 M32 94H648" fill="none" stroke="#555"/>
    ${series.map(({values,color,title}) => `<polyline fill="none" stroke="${color}" stroke-width="2" points="${values.map((v,i) => Number.isFinite(v) ? `${x(i)},${y(v)}` : '').join(' ')}"/>
      ${values.map((v,i) => Number.isFinite(v) ? `<circle tabindex="0" cx="${x(i)}" cy="${y(v)}" r="4" fill="${color}" aria-label="${esc(title)} · ${i+1} · ${v}"><title>${esc(title)} · ${i+1} · ${v}</title></circle>` : '').join('')}`).join('')}</svg>`;
}
async function replay() {
  const drivers = [[44,'Lewis Hamilton'],[16,'Charles Leclerc'],[1,'Max Verstappen'],[4,'Lando Norris']];
  root.innerHTML = toolbar(select(driver, 'replay-driver', drivers, 44)) +
    `<p>Abu Dhabi Grand Prix 2025 · OpenF1</p><div id="replay-data"></div>`;
  const target = document.querySelector('#replay-data');
  let timer;
  async function load(number) {
    clearInterval(timer);
    let rows;
    const mount = document.createElement('div');
    target.replaceChildren(mount);
    await renderInto(mount, async () => {
      const data = await api(`/api/replay/9839/${number}`);
      rows = data.data.filter(x => Number.isFinite(x.lap_number)).sort((a,b) => a.lap_number-b.lap_number);
      if (!rows.length) return state(empty);
      return source(data) + panel(`<h2>${lap}</h2><output id="replay-readout"></output>
        <input aria-label="${lap}" type="range" id="replay-lap" min="0" max="${rows.length-1}" value="0">
        <button type="button" id="replay-play">${t('Play','Воспроизвести','Reproducir')}</button>` +
        chart([{values:rows.map(x => x.lap_duration), title:lap, color:'#ff594a'}], lap));
    }, () => {
      const slider = mount.querySelector('#replay-lap');
      if (!slider || !mount.isConnected) return;
      const out = mount.querySelector('#replay-readout');
      const play = mount.querySelector('#replay-play');
      const display = () => {
        const row = rows[Number(slider.value)];
        out.textContent = `${lap} ${row.lap_number} · ${row.lap_duration ?? '—'} s · S1 ${row.duration_sector_1 ?? '—'} · S2 ${row.duration_sector_2 ?? '—'} · S3 ${row.duration_sector_3 ?? '—'}`;
      };
      const stop = () => {
        clearInterval(timer);
        timer = null;
        play.textContent = t('Play','Воспроизвести','Reproducir');
      };
      slider.oninput = display;
      play.onclick = () => {
        if (timer) return stop();
        if (slider.value === slider.max) slider.value = '0';
        display();
        play.textContent = t('Pause','Пауза','Pausa');
        timer = setInterval(() => {
          if (slider.value === slider.max) return stop();
          slider.stepUp();
          display();
        }, 650);
      };
      display();
    });
  }
  watch('replay-driver', load);
  await load(44);
}

function fanprix() {
  const picks = [['NOR','Lando Norris'],['VER','Max Verstappen'],['LEC','Charles Leclerc'],['RUS','George Russell'],['PIA','Oscar Piastri'],['HAM','Lewis Hamilton']];
  let saved = {};
  try { saved = JSON.parse(localStorage.paddockPrediction || '{}'); } catch {}
  root.innerHTML = panel(`<h2>${t('Predict the podium','Предскажите подиум','Predice el podio')}</h2>
    <form id="prediction">${toolbar([1,2,3].map(p => select(`P${p}`, `p${p}`, picks, saved[p] || picks[p-1][0])).join(''))}
    <button>${t('Save prediction','Сохранить прогноз','Guardar pronóstico')}</button><p class="paddock-status" role="status"></p></form>`);
  document.querySelector('#prediction').onsubmit = event => {
    event.preventDefault();
    const form = event.currentTarget;
    const value = [1,2,3].map(p => form.querySelector(`#p${p}`).value);
    const status = form.querySelector('[role=status]');
    if (new Set(value).size !== 3) {
      status.textContent = t('Choose three different drivers.','Выберите трёх разных пилотов.','Elige tres pilotos distintos.');
      return;
    }
    localStorage.paddockPrediction = JSON.stringify({1:value[0],2:value[1],3:value[2]});
    status.textContent = t('Prediction saved on this device.','Прогноз сохранён на этом устройстве.','Pronóstico guardado en este dispositivo.');
  };
}
function papers() {
  const articles = [
    [
      ['Why undercuts work','Почему работает андеркат','Por qué funciona el undercut'],
      ['A car that stops first can use fresh tyres to gain time while its rival stays out. Compare the out-lap and the rival’s in-lap. The result depends on warm-up, traffic and pit-lane loss.',
       'Пилот, заехавший первым, может отыграть время на свежих шинах. Сравните его круг выезда с кругом заезда соперника. Учитывайте прогрев шин, трафик и потери на пит-лейне.',
       'Quien para primero puede ganar tiempo con neumáticos frescos. Compara su vuelta de salida con la vuelta de entrada del rival. Influyen el calentamiento, el tráfico y la pérdida en boxes.'],
      'replay'
    ],
    [
      ['Reading a speed trace','Как читать график скорости','Cómo leer una curva de velocidad'],
      ['Align two traces by distance before comparing braking points. A faster apex can still cost time if the driver has to delay acceleration on the exit.',
       'Совместите графики по дистанции перед сравнением точек торможения. Более высокая скорость в апексе может стоить времени, если пилот позже разгоняется на выходе.',
       'Alinea las curvas por distancia antes de comparar las frenadas. Un vértice más rápido puede costar tiempo si el piloto retrasa la aceleración a la salida.'],
      'telemetry'
    ]
  ];
  root.innerHTML = articles.map(([heading,body,key]) => `<details class="card paddock-panel"><summary>${t(...heading)}</summary><p>${t(...body)}</p><a class="button" href="${link(key)}">${name(key)} ↗</a></details>`).join('');
}
async function stats() {
  const target = pickYear();
  return renderInto(target, async () => {
    const result = await season(year,'driver-standings');
    const list = result.data.StandingsTable.StandingsLists[0]?.DriverStandings ?? [];
    const ranked = list.filter(row => Number(row.wins) === 0).sort((a,b) => Number(b.points)-Number(a.points));
    return source(result) + `<h2>${t('Most points without a win','Больше всего очков без побед','Más puntos sin victorias')}</h2>` +
      table([driver,points,'P'], ranked.map(x => [`${x.Driver.givenName} ${x.Driver.familyName}`,x.points,x.position])) +
      chart([{values:ranked.map(x => Number(x.points)), title:points, color:'#ff594a'}], points);
  });
}
async function profiles(kind) {
  const target = pickYear();
  await renderInto(target, async () => {
    const result = await season(year,kind);
    const isDriver = kind === 'drivers';
    const records = isDriver ? result.data.DriverTable.Drivers : result.data.ConstructorTable.Constructors;
    const search = t('Search','Поиск','Buscar');
    return source(result) + toolbar(`<label>${search}<input id="profile-search" type="search"></label>`) +
      grid(records.map(item => {
        const heading = isDriver ? `${item.givenName} ${item.familyName}` : item.name;
        return `<details data-profile="${esc(heading.toLocaleLowerCase())}" class="card paddock-panel">
          <summary>${esc(heading)}</summary><p>${esc(item.nationality)}${isDriver ? ` · ${esc(item.dateOfBirth)} · #${esc(item.permanentNumber)}` : ''}</p></details>`;
      }).join('')) + (records.length ? '' : state(empty));
  }, () => {
    const field = document.querySelector('#profile-search');
    field.oninput = () => target.querySelectorAll('[data-profile]').forEach(node => {
      node.hidden = !node.dataset.profile.includes(field.value.trim().toLocaleLowerCase());
    });
  });
}

async function race() {
  let track;
  root.innerHTML = `<p class="paddock-flag">Demo Mode · <span id="race-flag">—</span></p>
    ${toolbar(select(driver + ' A', 'car-a', [], '') + select(driver + ' B', 'car-b', [], ''))}
    ${grid(panel('<div id="race-map"></div>') + panel('<div id="race-compare"></div>'))}
    ${panel(`<details id="car-diagram"><summary>${t('Car systems','Системы болида','Sistemas del monoplaza')}</summary>
      ${toolbar(select(t('System','Система','Sistema'), 'car-system', [['engine','RPM'],['wing','DRS'],['tyres','TYRE']], 'engine'))}
      <svg id="car-schematic" viewBox="0 0 480 170" role="img" aria-label="${t('Car schematic','Схема болида','Esquema del monoplaza')}">
        <path d="M43 65H104L181 76L229 54H350L382 63H435V112H382L350 121H229L181 99L104 110H43Z" fill="#242830" stroke="#777"/>
        <g data-system="tyres"><rect x="91" y="40" width="47" height="36" rx="7"/><rect x="91" y="100" width="47" height="36" rx="7"/>
          <rect x="352" y="29" width="54" height="45" rx="7"/><rect x="352" y="101" width="54" height="45" rx="7"/></g>
        <rect data-system="engine" x="267" y="70" width="65" height="35" rx="8"/>
        <rect data-system="wing" x="419" y="48" width="14" height="80" rx="2"/>
      </svg><p id="system-readout"></p></details>`)}
    <div id="race-board"></div><div id="connection" role="status"></div>`;
  const board = document.querySelector('#race-board');
  const map = document.querySelector('#race-map');
  const compare = document.querySelector('#race-compare');
  const notice = document.querySelector('#connection');
  const a = document.querySelector('#car-a');
  const b = document.querySelector('#car-b');
  const system = document.querySelector('#car-system');
  const schematic = document.querySelector('#car-schematic');
  const readout = document.querySelector('#system-readout');
  let last;
  const history = {};
  function draw({session, rows, cars}) {
    if (!a.options.length) {
      const drivers = rows.map(row => [row.driver,row.driver]);
      a.innerHTML = options(drivers,'NOR');
      b.innerHTML = options(drivers,'VER');
    }
    const labels = [a.value,b.value];
    const selected = rows.find(row => row.driver === a.value);
    const tyre = selected.tyres.at(-1);
    const readings = {
      engine: `${selected.rpm} RPM`,
      wing: `DRS · ${selected.drs ? 'OPEN' : 'CLOSED'}`,
      tyres: `${tyre.c} · ${tyre.laps} ${t('laps','кр.','vueltas')}`
    };
    readout.textContent = `${selected.driver} · ${readings[system.value]}`;
    schematic.querySelectorAll('[data-system]').forEach(node => {
      node.setAttribute('fill', node.dataset.system === system.value ? '#ff594a' : '#353b44');
    });
    document.querySelector('#race-flag').textContent = `${session.flag} · ${lap} ${session.lap}/${session.totalLaps} · ${session.clock}`;
    const p = (x,y) => `${300 + x * .18},${170 - y * .16}`;
    const focusedDriver = map.contains(document.activeElement) ? document.activeElement.dataset.driver : null;
    map.innerHTML = `<svg viewBox="0 0 600 340" role="group" aria-label="${name('circuits')}">
      <polygon fill="none" stroke="#5d626b" stroke-width="6" points="${track.x.map((x,i) => p(x,track.y[i])).join(' ')}"/>
      ${cars.map(car => {
        const [x,y] = p(car.x,car.y).split(',');
        const color = rows.find(row => row.driver === car.driver).color;
        const selected = car.driver === a.value;
        return `<circle tabindex="0" role="button" aria-label="${car.driver}" aria-pressed="${selected}" data-driver="${car.driver}"
          cx="${x}" cy="${y}" r="${labels.includes(car.driver) ? 9 : 5}" fill="${color}"><title>${car.driver}</title></circle>`;
      }).join('')}</svg>`;
    if (focusedDriver) map.querySelector(`[data-driver="${focusedDriver}"]`)?.focus({ preventScroll:true });
    const series = labels.map((code, i) => ({values: history[code], title: code, color: ['#ff594a', '#5eacff'][i]}));
    compare.innerHTML = chart(series, 'km/h');
    board.innerHTML = table(['P',driver,'GAP','S1 / S2 / S3',lap,'km/h','RPM','Gear','DRS','TYRE','Pit'],
      rows.map(row => [row.pos,row.driver,row.pos === 1 ? '—' : '+'+row.gap.toFixed(3), row.sectors.join(' / '),
        row.lastLap == null ? '—' : (row.lastLap/1000).toFixed(3),row.speed,row.rpm,row.gear,row.drs ? 'OPEN' : '—',
        row.tyres.map(tyre => `${tyre.c}${tyre.laps}`).join(' → '),row.status || row.pitStops]));
  }
  a.onchange = b.onchange = system.onchange = () => { if (last) draw(last); };
  function pickCar(event) {
    const code = event.target.dataset.driver;
    if (!code) return;
    event.preventDefault();
    a.value = code;
    draw(last);
  }
  map.addEventListener('click', pickCar);
  map.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') pickCar(event);
  });
  async function connect() {
    notice.textContent = loading;
    try { track = await api('/api/track'); }
    catch {
      notice.textContent = unavailable + ' ';
      const button = document.createElement('button');
      button.textContent = retry;
      button.onclick = connect;
      notice.append(button);
      return;
    }
    const socket = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws/demo`);
    socket.onmessage = event => {
      notice.textContent = '';
      last = JSON.parse(event.data);
      last.rows.forEach(row => { history[row.driver] = [...(history[row.driver] || []), row.speed].slice(-36); });
      draw(last);
    };
    socket.onclose = () => {
      notice.textContent = t('Reconnecting…','Восстанавливаем соединение…','Reconectando…');
      setTimeout(connect, 2000);
    };
    window.addEventListener('pagehide', () => { socket.onclose = null; socket.close(); }, {once:true});
  }
  await connect();
}

const pages = {
  hub: () => { root.innerHTML = grid(['calendar','standings','constructors','race','analysis'].map(key => titleCard(key, ['calendar','standings'].includes(key) ? '?year=2026&data=season' : '')).join('')); },
  seasons: () => {
    const target = pickYear();
    target.innerHTML = grid(['calendar','standings','constructors','drivers','teams','analysis','circuits']
      .map(key => titleCard(key,`?year=${year}${["calendar","standings","drivers","teams"].includes(key) ? "&data=season" : ""}`)).join(''));
  },
  encyclopedia: () => { root.innerHTML = grid(['drivers','teams','circuits','history','papers'].map(key => titleCard(key)).join('')); },
  papers, stats, fanprix, race, replay, analysis, constructors: () => standings(true), circuits: () => calendar(true)
};
if (root) pages[page]?.();
const enhancedPages = {
  live: ['race', ''],
  telemetry: ['race',''],
  calendar: ['seasons','?year=2026'],
  history: ['seasons','?year=1950'],
  standings: ['constructors',''],
  drivers: ['drivers','?data=season'],
  teams: ['teams','?data=season']
};
if (enhancedPages[page]) {
  const [key, query] = enhancedPages[page];
  const footer = document.querySelector('footer');
  const section = document.createElement('section');
  section.className = 'section container paddock-workspace';
  if (params.get('data') === 'season' && ['drivers','teams'].includes(page)) {
    section.innerHTML = `<h2>${name(page)}</h2><div id="workspace"></div>`;
    footer.before(section);
    root = section.querySelector('#workspace');
    profiles(page);
  } else if (params.get('data') === 'season' && ['calendar','standings'].includes(page)) {
    section.innerHTML = `<h2>${name(page)}</h2><div id="workspace"></div>`;
    footer.before(section);
    root = section.querySelector('#workspace');
    if (page === 'calendar') calendar(); else standings();
  } else {
    section.innerHTML = grid(titleCard(key, query, key === page ? `${name(page)} · Jolpica` : name(key)) +
      (['calendar','standings'].includes(page) ? titleCard(page,'?data=season',`${name(page)} · Jolpica`) : ''));
    footer.before(section);
  }
}
