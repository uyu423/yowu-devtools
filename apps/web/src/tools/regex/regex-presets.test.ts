import { describe, expect, it } from 'vitest';
import { PRESETS_BY_CATEGORY, REGEX_PRESETS } from './regex-presets';

// What each preset should find in its own example text
const EXPECTED: Record<string, string[]> = {
  email: ['support@example.com', 'sales@company.co.uk'],
  url: ['https://example.com', 'http://test.org'],
  'phone-us': ['555-123-4567', '555.123.4567'],
  'date-iso': ['2024-01-15', '2023-12-25', '2025-03-08'],
  ipv4: ['192.168.1.1', '10.0.0.1'],
  'credit-card': ['4532-1234-5678-9010', '4532 1234 5678 9010'],
  'zipcode-us': ['12345', '90210-1234'],
  'time-24h': ['09:30', '14:45', '23:59'],
  'html-tag': ['<div>', '</div>', '<span>', '</span>'],
  'numbers-only': ['12345'],
  'letters-only': ['HelloWorld'],
  whitespace: ['   ', '   ', '\t'],
  uuid: ['550e8400-e29b-41d4-a716-446655440000'],
  'hex-color': ['#FF5733', '#00FF00', '#0000FF'],
  username: ['john_doe123'],
  'password-strong': ['MyP@ssw0rd'],
  domain: ['example.com', 'subdomain.example.co.uk'],
  'mac-address': ['00:1B:44:11:3A:B7', '00-1B-44-11-3A-B7'],
  'date-us': ['01/15/2024', '12/25/2023'],
  'credit-card-visa': ['4532123456789010'],
  'social-security-us': ['123-45-6789'],
  'quoted-string': ['"Hello World"', '"Test"'],
  'line-start': ['Line 1', 'Line 2', 'Line 3'],
};

const REJECTED: [string, string][] = [
  ['numbers-only', '12a'],
  ['letters-only', 'abc1'],
  ['username', 'ab'],
  ['username', 'has space'],
  ['password-strong', 'alllowercase1!'],
  ['password-strong', 'Ab1!'],
  ['time-24h', '24:00'],
  ['date-us', '13/01/2024'],
  ['zipcode-us', '1234'],
  ['credit-card-visa', '5532123456789010'],
  ['email', 'no-at-sign.example.com'],
  ['email', 'a@example.c|m'],
];

function find(id: string, text: string) {
  const { pattern, flags } = REGEX_PRESETS.find((preset) => preset.id === id)!;
  const active = Object.entries(flags ?? {})
    .filter(([, on]) => on)
    .map(([flag]) => flag);
  const regex = new RegExp(pattern, [...new Set([...active, 'g'])].join(''));
  return Array.from(text.matchAll(regex), (match) => match[0]);
}

describe('regex presets', () => {
  it.each(REGEX_PRESETS.map((preset) => [preset.id, preset.exampleText!]))(
    'finds every value in the %s example',
    (id, example) => {
      expect(find(id, example)).toEqual(EXPECTED[id]);
    }
  );

  it.each(REJECTED)('does not accept %s for %j', (id, text) => {
    expect(find(id, text)).toEqual([]);
  });

  it('puts every preset in exactly one group', () => {
    const grouped = Object.values(PRESETS_BY_CATEGORY).flat();
    expect(grouped).toHaveLength(REGEX_PRESETS.length);
    expect(new Set(grouped.map((preset) => preset.id)).size).toBe(
      REGEX_PRESETS.length
    );
    expect(PRESETS_BY_CATEGORY.formatting.map((preset) => preset.id)).toEqual([
      'whitespace',
    ]);
  });
});
