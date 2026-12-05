import fs from 'node:fs';

// The shared vocabulary (docs/templates/README.md) and the scenario entry format,
// used by the docs checker and the scenario eval.

function names(heading: string, row: RegExp): string[] {
  const readme = fs.readFileSync('docs/templates/README.md', 'utf-8');
  const section = readme.split(`\n## ${heading}`)[1]?.split('\n## ')[0] ?? '';
  return [...section.matchAll(row)].map((match) => match[1].trim());
}

export const ORACLES = names('Oracles', /^\| ([A-Z][^|]*?)\s*\|/gm).filter((n) => n !== 'Oracle');
export const DIMENSIONS = names('SFDIPOT', /^\| \*\*\w\*\* - (\w+)/gm);
export const TOURS = names('Exploratory tours', /^\d\. \*\*([^*]+)\*\*/gm);

// "A (why), B" names two oracles; anything not in the shared list is returned.
export function badOracles(value: string): string[] {
  const listed = value.replace(/\([^)]*\)/g, '').split(',');
  return listed.map((n) => n.trim().replace(/\.$/, '')).filter((n) => !ORACLES.includes(n));
}

export function scenarios(markdown: string): { id: string; title: string; body: string }[] {
  return markdown
    .split(/^#{3,4} (?=(?:SC|VIS|AUD)-\d)/m)
    .slice(1)
    .map((block) => {
      const [heading, ...rest] = block.split(/^## /m)[0].split('\n');
      const [id, ...title] = heading.split(' - ');
      return { id, title: title.join(' - '), body: rest.join('\n') };
    });
}

export function field(body: string, name: string): string {
  return new RegExp(`${name}:[ \\t]*([^·\\n]*)`).exec(body)?.[1].trim() ?? '';
}

export function scenarioProblems(body: string): string[] {
  const oracle = field(body, 'Oracle');
  const decision = field(body, 'Decision');
  const checks: [boolean, string][] = [
    [/`R-\d{3}`/.test(field(body, 'Risk')), 'no risk ID'],
    [/^`?P[012]\b/.test(field(body, 'Priority')), 'no priority P0, P1 or P2'],
    [field(body, 'Technique') !== '', 'no technique'],
    [oracle !== '' && badOracles(oracle).length === 0, `unknown oracle "${oracle}"`],
    [/^`(Automate|Charter|Not covered)/.test(decision), 'no decision'],
    [/^`Automate/.test(decision) || /\(.+\)/.test(decision), 'not automated, with no reason'],
    [!/<[a-z][^>`]* [^>`]*>/i.test(body), 'unfilled placeholder'],
  ];
  return checks.filter(([ok]) => !ok).map(([, problem]) => problem);
}
