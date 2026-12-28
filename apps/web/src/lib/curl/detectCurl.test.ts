import { describe, expect, it } from 'vitest';
import { isCurlCommand } from './detectCurl';

describe('isCurlCommand', () => {
  it.each([
    'curl https://a.test',
    '  \n curl https://a.test',
    'curl\nhttps://a.test',
    'curl\r\n  https://a.test',
    'curl',
    '$ curl https://a.test',
    'curl.exe https://a.test',
    'curl\\\n  https://a.test',
    'curl\thttps://a.test',
  ])('accepts %j', (text) => {
    expect(isCurlCommand(text)).toBe(true);
  });

  it.each([
    '',
    '   \n ',
    'curly https://a.test',
    'https://a.test/curl ',
    '$curl https://a.test',
    'curl.example.test',
    '{"cmd": "curl x"}',
    'notes first\ncurl https://a.test',
  ])('rejects %j', (text) => {
    expect(isCurlCommand(text)).toBe(false);
  });
});
