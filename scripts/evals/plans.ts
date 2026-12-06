import fs from 'node:fs';
import path from 'node:path';

// Every plan file a check can use as a reference: the user's own (specs/) and the examples'.
export function planFiles(): string[] {
  const own = fs.existsSync('specs')
    ? fs.readdirSync('specs').map((name) => path.join('specs', name))
    : [];
  const examples = fs.existsSync('examples')
    ? fs
        .readdirSync('examples', { recursive: true, encoding: 'utf-8' })
        .map((f) => path.join('examples', f))
    : [];
  return [...own, ...examples]
    .filter((file) => /^(specs|examples[/\\][^/\\]+)[/\\][^/\\]+\.plan\.md$/.test(file))
    .sort();
}
