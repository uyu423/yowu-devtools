import { describe, expect, it } from 'vitest';
import { isCurlCommand } from './detectCurl';

describe('isCurlCommand', () => {
  it.each([
    'curl https://a.test',
    '  \n curl https://a.test',
    'curl\nhttps://a.test',
    'curl\r\n  https://a.test',
    'curl',
  ])('accepts %j', (text) => {
    expect(isCurlCommand(text)).toBe(true);
  });

  it.each([
    '',
    '   \n ',
    'curly https://a.test',
    'https://a.test/curl ',
    '{"cmd": "curl x"}',
    'notes first\ncurl https://a.test',
  ])('rejects %j', (text) => {
    expect(isCurlCommand(text)).toBe(false);
  });
});
