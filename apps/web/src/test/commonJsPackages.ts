// Entry of the bundle in src/lib/commonJsPackages.test.ts: app code that uses
// CommonJS packages
import { createElement } from 'react';
import { cronTool } from '@/tools/cron';
import { renderApp } from './renderApp';

export { buildShareHash, decodeSharePayload } from '@/lib/shareUrl';
export { getNextRuns, parseSchedule } from '@/tools/cron/parsers/schedule';
export { diffCharacters } from '@/tools/diff/textDiff';
export { formatSql } from '@/tools/sql/format';

export const renderCronTool = () =>
  renderApp(createElement(cronTool.Component));
