import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { fileOf, metaContent, pages, parse } from '@/test/sitePages';
import { tools } from '@/tools';

const folder = join(import.meta.dirname, '../../public/share');
const names = ['home', ...tools.map(({ id }) => id)].map((id) => `${id}.png`);

describe('share pictures', () => {
  it('are one per tool and one for the home page (scripts/build-share-images.mjs)', () => {
    expect(readdirSync(folder).sort()).toEqual([...names].sort());
  });

  it.each(names)('%s is a PNG of 1200x630', (name) => {
    const file = readFileSync(join(folder, name));
    // Signature, then the IHDR chunk: length, type, width, height
    expect(file.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
    expect(file.toString('latin1', 12, 16)).toBe('IHDR');
    expect([file.readUInt32BE(16), file.readUInt32BE(20)]).toEqual([1200, 630]);
  });

  it.each([
    ['/', 'home', "Yowu's DevTools"],
    ['/ko-KR/', 'home', "Yowu's DevTools"],
    ['/json/', 'json', "JSON Viewer – Yowu's DevTools"],
    ['/ko-KR/json/', 'json', "JSON Viewer – Yowu's DevTools"],
    // The address of the page differs from the id of the tool
    ['/curl/', 'curl-parser', "cURL Parser – Yowu's DevTools"],
    ['/ja-JP/curl/', 'curl-parser', "cURL Parser – Yowu's DevTools"],
  ])('%s shows %s.png', (address, id, alt) => {
    const doc = parse(fileOf(address));
    const image = `https://tools.yowu.dev/share/${id}.png`;
    expect(metaContent(doc, 'property="og:image"')).toBe(image);
    expect(metaContent(doc, 'name="twitter:image"')).toBe(image);
    expect(metaContent(doc, 'property="og:image:type"')).toBe('image/png');
    expect(metaContent(doc, 'property="og:image:width"')).toBe('1200');
    expect(metaContent(doc, 'property="og:image:height"')).toBe('630');
    expect(metaContent(doc, 'property="og:image:alt"')).toBe(alt);
    expect(metaContent(doc, 'name="twitter:image:alt"')).toBe(alt);
  });

  it('exist for the address in every page', () => {
    for (const { doc, address } of pages) {
      const image = metaContent(doc, 'property="og:image"');
      expect(names, address).toContain(
        image.replace('https://tools.yowu.dev/share/', '')
      );
    }
  });
});
