import { screen, waitFor } from '@testing-library/react';
import type { ComponentType } from 'react';
import { toast } from 'sonner';
import { expect, it, vi } from 'vitest';
import { buildToolStateKey } from '@/lib/storageKeys';
import { stubDirectWorker } from '@/test/directWorker';
import { definitionOf } from '@/test/loadTools';
import { stubRegexWorker } from '@/test/regexWorker';
import { renderApp } from '@/test/renderApp';
import { base64Tool } from './base64';
import { curlParserTool } from './curl-parser';
import { diffTool } from './diff';
import { jsonTool } from './json';
import { jwtDecoderTool } from './jwt-decoder';
import { jwtEncoderTool } from './jwt-encoder';
import { propertiesYamlTool } from './properties-yaml';
import { convert } from './properties-yaml/convert';
import { regexTool } from './regex';
import { sqlTool } from './sql';
import { processSql } from './sql/process';
import { timeTool } from './time';
import { urlTool } from './url';
import { urlParserTool } from './url-parser';
import { yamlTool } from './yaml';

// jsdom has no text layout, which CodeMirror asks for
Range.prototype.getClientRects ??= () => [] as unknown as DOMRectList;

const copyButtons = () =>
  screen
    .queryAllByRole<HTMLButtonElement>('button')
    .filter((button) => /^Copy/.test(button.title || button.ariaLabel || ''))
    .filter((button) => !button.disabled);

const CASES: [tool: { Component: ComponentType }, state: object, atLeast: number][] = [
  [base64Tool, { input: 'a' }, 1],
  [
    curlParserTool,
    {
      input:
        "curl 'https://a.test/?q=1' -H 'X-A: b' -b 'sid=1' --data-urlencode 'n=1'",
      displayOptions: { urlDecodeInDisplay: true, urlEncodeOnExport: false },
    },
    // Method, URL and one row each of query, headers, cookies and body
    6,
  ],
  [diffTool, { left: 'a', right: 'b' }, 1],
  [jsonTool, { input: '[1]' }, 1],
  [jsonTool, { input: '[1]', viewMode: 'pretty' }, 1],
  [jwtDecoderTool, { token: 'eyJhbGciOiJub25lIn0.eyJhIjoxfQ.x' }, 3],
  [jwtEncoderTool, { headerJson: '{"alg":"none"}', payloadJson: '{}' }, 1],
  [propertiesYamlTool, { source: 'a=1' }, 1],
  [regexTool, { pattern: 'a', text: 'a', replacementEnabled: true, replacement: 'b' }, 1],
  [sqlTool, { source: 'select 1' }, 1],
  [timeTool, { epochInput: '0', isoInput: '1970-01-01T00:00:00.000Z' }, 1],
  [urlTool, { input: 'a b' }, 1],
  [urlParserTool, { input: 'https://a.test/?q=1' }, 2],
  [yamlTool, { source: 'a: 1' }, 1],
];

it.each(
  CASES.map(([tool, ...rest]) => [definitionOf(tool), tool, ...rest] as const)
)('$id shows an error and no success when copying fails', async ({ id, path }, tool, state, atLeast) => {
  localStorage.setItem(
    buildToolStateKey(id),
    JSON.stringify({ state, updatedAt: 0 })
  );
  // Only these use a worker for small input
  if (id === 'sql') stubDirectWorker(processSql);
  if (id === 'properties-yaml') stubDirectWorker(convert);
  if (id === 'regex') stubRegexWorker();
  const error = vi.spyOn(toast, 'error');
  const success = vi.spyOn(toast, 'success');
  const { user } = renderApp(<tool.Component />, path);
  vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('denied'));

  await waitFor(() => expect(copyButtons().length).toBeGreaterThanOrEqual(atLeast));
  for (const button of copyButtons()) {
    error.mockClear();
    await user.click(button);
    expect(error.mock.calls).toEqual([['Unable to copy to clipboard.']]);
  }
  expect(success).not.toHaveBeenCalled();
});
