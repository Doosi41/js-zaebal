import type { Feed, Job } from './types';

function get<T extends HTMLElement = HTMLElement>(id:string) {
  return document.getElementById(id) as T;
}
function make<K extends keyof HTMLElementTagNameMap>(tag:K, text = '', css = '') {
  const node = document.createElement(tag);
  node.textContent = text;
  node.className = css;
  return node;
}

const query = get<HTMLInputElement>('query');
const locationFilter = get<HTMLInputElement>('location');
const source = get<HTMLSelectElement>('source');
const salary = get<HTMLInputElement>('salary');
const more = get<HTMLButtonElement>('more');
const retry = get<HTMLButtonElement>('retry');
const saved = new Map<string,Job>();
try {
  for (const job of JSON.parse(localStorage.getItem('grid-saved') ?? '[]') as Job[]) {
    if (job?.id && Array.isArray(job.tags) && typeof job.location === 'string') saved.set(job.id,job);
  }
} catch {}
let jobs:Job[] = [];
let limit = 12;
let favourites = false;
let loading = false;
let failed = false;

function card(job:Job) {
  const article = make('article','','job');
  const head = make('div','','metadata');
  const date = new Date(job.date);
  const bookmark = make('button','','bookmark');
  function updateBookmark() {
    bookmark.textContent = saved.has(job.id) ? '★' : '☆';
    bookmark.setAttribute('aria-pressed',String(saved.has(job.id)));
  }
  bookmark.setAttribute('aria-label','Избранное: ' + job.title);
  bookmark.type = 'button';
  bookmark.onclick = () => {
    if (saved.has(job.id)) saved.delete(job.id);
    else saved.set(job.id,job);
    try { localStorage.setItem('grid-saved',JSON.stringify([...saved.values()])); } catch {}
    if (favourites) { draw(); get('saved-link').focus(); }
    else { updateBookmark(); get('saved-count').textContent = String(saved.size); }
  };
  updateBookmark();
  head.append(make('strong',job.source),make('span',Number.isNaN(+date) ? '' : date.toLocaleDateString('ru',{month:'short',day:'numeric'})),bookmark);
  const title = make('div','','job-title');
  title.append(make('h3',job.title),make('p',job.company));
  const chips = make('div','','chips');
  job.tags.slice(0,3).forEach(tag => chips.append(make('span',tag)));
  const foot = make('div','','job-footer');
  foot.append(make('span',job.salary || 'Зарплата не указана'));
  try {
    const url = new URL(job.url);
    if (url.protocol === 'https:' && ['remoteok.com','jobicy.com'].includes(url.hostname.replace(/^www\./,''))) {
      const link = make('a','К вакансии ↗');
      link.href = url.href;
      link.target = '_blank';
      link.rel = 'noopener';
      foot.append(link);
    }
  } catch {}
  article.append(head,title,make('p',job.location || 'Регион уточняйте в объявлении','region'),chips,foot);
  return article;
}

function draw() {
  const terms = query.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const geo = locationFilter.value.toLowerCase().trim();
  const list = (favourites ? [...saved.values()] : jobs).filter(job => {
    const text = [job.title,job.company,...job.tags].join(' ').toLowerCase();
    return (!source.value || job.source === source.value) && (!salary.checked || job.salary) &&
      job.location.toLowerCase().includes(geo) && terms.every(term => text.includes(term));
  });
  get('saved-count').textContent = String(saved.size);
  get('board-title').textContent = favourites ? 'Избранное' : 'Вакансии';
  get('count').textContent = loading && !favourites ? '' : 'Найдено: ' + list.length;
  const results = get('results');
  results.replaceChildren(...list.slice(0,limit).map(card));
  if (!list.length) results.append(make('p', !favourites && loading ? 'Загружаем вакансии…' :
    !favourites && failed ? 'Ленты временно недоступны.' : 'По этим фильтрам вакансий нет.','empty'));
  more.hidden = list.length <= limit;
}
function tab(savedOnly:boolean) {
  favourites = savedOnly;
  get('all-link').setAttribute('aria-current', String(!savedOnly));
  get('saved-link').setAttribute('aria-current', String(savedOnly));
  limit = 12;
  draw();
}
async function load() {
  loading = true;
  retry.hidden = true;
  draw();
  try {
    const response = await fetch('/api/jobs',{signal:AbortSignal.timeout(12000)});
    const feed = await response.json() as Feed;
    jobs = feed.jobs;
    failed = !response.ok;
    const labels = {live:'подключён',cached:'данные из кэша',unavailable:'недоступен'};
    get('feed-status').textContent = feed.sources.map(entry => entry.name + ' · ' + labels[entry.status]).join(' / ');
    retry.hidden = feed.sources.every(entry => entry.status === 'live');
  } catch {
    failed = true;
    retry.hidden = false;
  } finally {
    loading = false;
    draw();
  }
}

get('all-link').onclick = () => tab(false);
get('saved-link').onclick = () => tab(true);
get('filters').onsubmit = event => event.preventDefault();
get('filters').oninput = () => { limit = 12; draw(); };
more.onclick = () => { limit += 12; draw(); };
retry.onclick = load;
tab(false);
void load();
