import { loadTargets, pickTarget } from './target.helper';

// The one owner of the saved-session path (docs/INTENT.md §1, Login): one file per app,
// and per environment when ENV is set. The start skill, the UI config and every setup
// project use this; nothing else spells the path out.

export function sessionFile(targetName: string, env = process.env.ENV): string {
  return `playwright/.auth/${targetName}${env ? `-${env}` : ''}.json`;
}

export async function sessionFileFor(): Promise<string> {
  const target = pickTarget(await loadTargets(), 'ui', process.env.TARGET);
  return sessionFile(target.name);
}
