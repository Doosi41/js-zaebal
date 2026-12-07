export const sourceHomes = {
  'Remote OK': 'https://remoteok.com/',
  Jobicy: 'https://jobicy.com/',
  'We Work Remotely': 'https://weworkremotely.com/',
  Arbeitnow: 'https://www.arbeitnow.com/',
  'Remote First Jobs': 'https://remotefirstjobs.com/',
  '4dayweek.io': 'https://4dayweek.io/',
  'WordPress Jobs': 'https://jobs.wordpress.net/',
  'Python Job Board': 'https://www.python.org/jobs/',
  'Django Jobs': 'https://djangojobs.net/',
  'Hacker News': 'https://news.ycombinator.com/jobs',
} as const;
export type Source = keyof typeof sourceHomes;

export function listingURL(source: Source, value: string): URL | null {
  if (!value || !Object.hasOwn(sourceHomes, source)) return null;
  const home = new URL(sourceHomes[source]);
  try {
    const url = new URL(value, home);
    const host = (input: URL) => input.hostname.replace(/^www\./, '');
    return url.protocol === 'https:' && !url.username && !url.password && host(url) === host(home)
      ? url : null;
  } catch {
    return null;
  }
}

export interface Job {
  id: string;
  source: Source;
  title: string;
  company: string;
  location: string;
  tags: string[];
  salary: string;
  date: string;
  url: string;
}
export interface Feed {
  jobs: Job[];
  sources: {name: Source; status: 'live' | 'cached' | 'unavailable'}[];
}
