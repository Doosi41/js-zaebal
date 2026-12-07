import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import type { Feed, Job, Source } from './types.ts';

const upstream = {'Remote OK':'https://remoteok.com/api', Jobicy:'https://jobicy.com/api/jobs?limit=50'};
const sources = Object.keys(upstream) as Source[];
const cache = new Map<Source,{jobs:Job[]; next:number; status:Feed['sources'][number]['status']}>();
const pending = new Map<Source,Promise<Job[]>>();
const string = (value:unknown) => typeof value === 'string' ? value.trim() : '';
const strings = (value:unknown) => (Array.isArray(value) ? value : [value]).map(string).filter(Boolean);

function parse(source:Source, row:Record<string,unknown>): Job[] {
  const remote = source === 'Remote OK';
  const title = string(remote ? row.position : row.jobTitle);
  const company = string(remote ? row.company : row.companyName);
  const date = Date.parse(string(remote ? row.date : row.pubDate));
  if (!title || !company || !Number.isFinite(date) || !string(row.url)) return [];
  let url:URL;
  try { url = new URL(string(row.url), upstream[source]); } catch { return []; }
  if (url.protocol !== 'https:' || url.username || url.password ||
      url.hostname.replace(/^www\./,'') !== new URL(upstream[source]).hostname) return [];
  const range = [remote ? row.salary_min : row.salaryMin, remote ? row.salary_max : row.salaryMax]
    .map(Number).filter(n => Number.isFinite(n) && n > 0);
  const currency = remote ? 'USD' : string(row.salaryCurrency);
  const amount = [...new Set(range)].map(n => n.toLocaleString('en')).join('–');
  const period = remote ? '' : string(row.salaryPeriod);
  return [{id:`${source}:${row.id ?? url.pathname}`, source, title, company, url:url.href,
    date:new Date(date).toISOString(), location:string(remote ? row.location : row.jobGeo),
    tags:strings(remote ? row.tags : [ ...strings(row.jobIndustry), ...strings(row.jobType) ]),
    salary:amount ? [amount,currency,period && '/ ' + period].filter(Boolean).join(' ') : ''}];
}

async function refresh(source:Source) {
  const previous = cache.get(source);
  let retryDelay = 60_000;
  try {
    const response = await fetch(upstream[source], {signal:AbortSignal.timeout(8000),headers:{'User-Agent':'GridJobs/0.1'}});
    if (!response.ok) {
      const retry = response.headers.get('retry-after');
      if (retry) retryDelay = Math.max(retryDelay, (/^\d+$/.test(retry) ? Number(retry)*1000 : Date.parse(retry)-Date.now()) || 0);
      throw new Error('Upstream unavailable');
    }
    const payload = await response.json();
    const rows = source === 'Remote OK' ? payload : payload?.jobs;
    if (!Array.isArray(rows)) throw new Error('Invalid feed');
    const jobs = rows.flatMap(row => row && typeof row === 'object' ? parse(source,row) : []);
    cache.set(source,{jobs,status:'live',next:Date.now()+900_000});
    return jobs;
  } catch {
    const jobs = previous?.jobs ?? [];
    cache.set(source,{jobs,status:previous && previous.status !== 'unavailable' ? 'cached' : 'unavailable',next:Date.now()+retryDelay});
    return jobs;
  }
}

function collect(source:Source) {
  const record = cache.get(source);
  if (record && record.next > Date.now()) return Promise.resolve(record.jobs);
  const request = pending.get(source) ?? refresh(source).finally(() => pending.delete(source));
  pending.set(source,request);
  return request;
}

const files = new Map([
  ['/',['index.html','text/html; charset=utf-8']],
  ['/style.css',['style.css','text/css; charset=utf-8']],
  ['/app.js',['dist/app.js','text/javascript; charset=utf-8']],
  ['/hero.webp',['public/hero.webp','image/webp']],
]);

createServer(async (req,res) => {
  const path = (req.url ?? '/').split('?')[0];
  if (path === '/api/jobs') {
    const jobs = (await Promise.all(sources.map(collect))).flat().sort((a,b) => b.date.localeCompare(a.date));
    const seen = new Set<string>();
    const unique = jobs.filter(job => {
      const key = [job.company,job.title,job.location].map(value => value.normalize('NFKC').toLowerCase().replace(/[\p{P}\s]+/gu,'')).join('|');
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    const feed:Feed = {jobs:unique,sources:sources.map(name => ({name,status:cache.get(name)?.status ?? 'unavailable'}))};
    res.writeHead(feed.sources.every(entry => entry.status === 'unavailable') ? 503 : 200,{'Content-Type':'application/json; charset=utf-8'});
    return res.end(JSON.stringify(feed));
  }
  const file = files.get(path);
  if (file) {
    try {
      const content = await readFile(new URL(file[0],import.meta.url));
      res.writeHead(200,{'Content-Type':file[1]});
      return res.end(content);
    } catch {}
  }
  res.writeHead(404).end('Not found');
}).listen(Number(process.env.PORT || 4176),'127.0.0.1',() => console.log(`Grid Jobs → http://127.0.0.1:${process.env.PORT || 4176}`));
