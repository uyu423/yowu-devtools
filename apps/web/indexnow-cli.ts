// Used by .github/workflows/deploy.yml, in apps/web:
//   node indexnow-cli.ts compare   before the deploy: writes the changed pages
//                                  and the build time to $GITHUB_OUTPUT
//   node indexnow-cli.ts submit    after the deploy: $CHANGED, $BUILD_TIME
import { appendFileSync, readFileSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';
import { findChangedPages, PAGE_DATES_FILE, submitPages } from './indexnow.ts';

const tools = { fetch, log: console.log, sleep };
const readBuilt = (file: string) =>
  JSON.parse(readFileSync(`dist/${file}`, 'utf-8'));
const env = (name: string) => {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set`);
  return value;
};

try {
  const command = process.argv[2];
  if (command === 'compare') {
    const changed = await findChangedPages(readBuilt(PAGE_DATES_FILE), tools);
    appendFileSync(
      env('GITHUB_OUTPUT'),
      `changed=${JSON.stringify(changed)}\nbuild_time=${readBuilt('version.json').buildTime}\n`
    );
  } else if (command === 'submit') {
    await submitPages(JSON.parse(env('CHANGED')), env('BUILD_TIME'), tools);
  } else {
    throw new Error(`unknown command ${command}`);
  }
} catch (error) {
  // Exit code 0: search engines are no reason to fail a deploy
  console.log(`::warning::IndexNow: ${error}`);
}
