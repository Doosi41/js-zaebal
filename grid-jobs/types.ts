export type Source = 'Remote OK' | 'Jobicy';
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
