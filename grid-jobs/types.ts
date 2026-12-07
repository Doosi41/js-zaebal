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

const technicalRole = /\b(?:software[ -](?:engineer\w*|develop\w*|architect\w*|programmer\w*|intern\w*)|developer\w*|programmer\w*|front[ -]?end|back[ -]?end|full[ -]?stack|qa\b|quality assurance engineer|sdet|test automation|engineer in test|firmware|embedded software|gameplay engineer|machine learning|deep learning|computer vision|data[ -](?:engineer\w*|scien\w*|analyst\w*|architect\w*|analytics)|business intelligence|devops|devsecops|sre|site reliability|platform engineer|cloud[ -](?:engineer\w*|architect\w*|infrastructure)|(?:network|infrastructure|security|systems|solutions)[ -](?:engineer\w*|architect\w*|administrat\w*)|systems? administrat\w*|database administrat\w*|cyber[ -]?security|cyber defense|information security|infosec|appsec|penetration test\w*|technical support|it[ -](?:support|engineer\w*|technician\w*|administrat\w*|intern\w*)|help[ -]?desk|(?:ui|ux)[ /&-]+design\w*|technical product manager|(?:ai|llm|ml)[ -](?:engineer\w*|research\w*|develop\w*|intern\w*))\b/i;
const technicalTag = /^(?:software engineering|software development|full[- ]stack(?: programming)?|front[- ]end(?: programming)?|back[- ]end(?: programming)?|devops(?: & infrastructure)?|cybersecurity|data science|data engineering|machine learning|artificial intelligence|information technology|computer science|programming)$/i;
const techSkill = /\b(?:python|java(?:script)?|typescript|react|django|wordpress|kubernetes|sql|golang|node\.js|\.net)\b/i;
const technicalTitle = /\b(?:engineer\w*|scientist\w*|technician\w*|intern\w*|trainee\w*|apprentice\w*)\b/i;
const unrelatedRole = /\b(?:business develop\w*|sales|recruit\w*|talent acquisition|marketing|account executive|copywriter|video editor|content creator|human resources)\b/i;
const negatedIT = /\bnon[- ](?:it|technical)\b/i;

export function isTechJob(job: Pick<Job, 'title' | 'tags'>): boolean {
  const title = job.title;
  if (negatedIT.test(title) || unrelatedRole.test(title)) return false;
  return technicalRole.test(title) ||
    (technicalTitle.test(title) && (techSkill.test(title) || job.tags.some(tag => technicalTag.test(tag.trim()))));
}

export function isInternship(job: Pick<Job, 'title' | 'tags'>): boolean {
  const placement = /\b(?:internships?|interns?|trainees?|apprentice(?:ships?)?|praktikum|werkstudent\w*|working students?|co[- ]op)\b/i;
  return placement.test(job.title) || job.tags.some(tag => placement.test(tag));
}
