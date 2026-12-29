import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join, posix } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = join(import.meta.dirname, '../../../..');
const git = (...args: string[]) =>
  execFileSync('git', args, { cwd: root, encoding: 'utf8' });

/** Files of the repository, and their folders */
const tracked = new Set<string>();
for (const file of git('ls-files', '-z').split('\0').filter(Boolean)) {
  for (let path = file; path !== '.'; path = posix.dirname(path)) {
    tracked.add(path);
  }
}

/** Targets of the links in a markdown file that lead to no tracked file */
function findBrokenLinks(file: string, markdown: string): string[] {
  const text = markdown
    .replace(/^ *(```|~~~)[^]*?^ *\1/gm, '')
    .replace(/`[^`\n]*`/g, '');
  const targets = [
    ...text.matchAll(/\]\(<?([^)\s>]+)/g),
    ...text.matchAll(/^ *\[[^\]]+\]: *<?([^\s>]+)/gm),
    ...text.matchAll(/\b(?:href|src)="([^"]+)"/g),
  ].map(([, target]) => target);
  return targets.filter((target) => {
    if (/^(#|\/\/|[a-z][a-z\d+.-]*:)/i.test(target)) return false;
    const path = decodeURIComponent(target.replace(/[?#].*/, ''));
    const resolved = path.startsWith('/')
      ? path.slice(1)
      : posix.join(posix.dirname(file), path);
    return resolved !== './' && !tracked.has(resolved.replace(/\/$/, ''));
  });
}

describe('links in documents', () => {
  it('lead to files of the repository', () => {
    const documents = [...tracked].filter((path) => path.endsWith('.md'));
    expect(documents).toContain('AGENTS.md');
    const broken = documents.flatMap((file) =>
      findBrokenLinks(file, readFileSync(join(root, file), 'utf8')).map(
        (target) => `${file}: ${target}`
      )
    );
    expect(broken).toEqual([]);
  });

  it('on GitHub lead to files of the repository, in code and templates too', () => {
    const links = git(
      'grep',
      '-IoE',
      'yowu-devtools/(blob|tree)/main/[A-Za-z0-9_./-]+'
    )
      .trim()
      .split('\n');
    expect(links.length).toBeGreaterThan(0);
    const broken = links.filter((link) => {
      const [, path] = link.split(/\/(?:blob|tree)\/main\//);
      return !tracked.has(path.replace(/[/.]$/, ''));
    });
    expect(broken).toEqual([]);
  });

  it('are found in every notation, but not in code', () => {
    const markdown = [
      '[ok](./README.md#why) [ok](../web/) [ok](/LICENSE) [ok](#here)',
      '[ok](https://example.com/none.md) [ok](mailto:a@example.com)',
      '[gone](gone.md) ![gone](gone.png "Title") <img src="gone.svg">',
      '[gone]: ../gone.md#part',
      'In code: `[no](no.md)`',
      '```',
      '[no](no.md)',
      '```',
      '[gone](last.md)',
    ].join('\n');
    // There is a README.md in the root, but none in apps/web
    expect(findBrokenLinks('apps/web/x.md', markdown).sort()).toEqual([
      '../gone.md#part',
      './README.md#why',
      'gone.md',
      'gone.png',
      'gone.svg',
      'last.md',
    ]);
    expect(findBrokenLinks('x.md', '[ok](./README.md#why)')).toEqual([]);
  });
});
