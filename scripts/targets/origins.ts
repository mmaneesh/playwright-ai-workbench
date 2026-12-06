// Origin helpers. Origins live in target files only (docs/INTENT.md §2); `docs:check`
// uses hardcodedOrigins to keep them out of shared run config.

export function hardcodedOrigins(content: string): string[] {
  // The second branch catches protocol-relative //host after a quote or compose `:-`.
  const pattern = /(?:https?:\/\/|(?<=['"`]|:-)\/\/(?=[\w[]))[^\s'"`}]+/g;
  return content.match(pattern) ?? [];
}
