import { describe, expect, it } from 'vitest';
import { I18N } from '@/i18n';
import { getToolById, getToolByPath, getToolI18nKey, tools } from '.';
import { groupTools, TOOL_CATEGORIES } from './categories';
import type { ToolDefinition } from './types';

describe('tool registry', () => {
  it('gives every tool its own id and address', () => {
    expect(new Set(tools.map((tool) => tool.id)).size).toBe(tools.length);
    expect(new Set(tools.map((tool) => tool.path)).size).toBe(tools.length);
  });

  it('finds tools by id and by path', () => {
    expect(getToolById('curl-parser')?.title).toBe('cURL Parser');
    expect(getToolByPath('/curl')?.id).toBe('curl-parser');
  });

  it('finds nothing for unknown ids and paths', () => {
    expect(getToolById('nope')).toBeUndefined();
    expect(getToolByPath('/curl-parser')).toBeUndefined();
  });

  it.each(Object.keys(I18N) as (keyof typeof I18N)[])(
    'has a translated title and description for every tool in %s',
    (locale) => {
      const texts = I18N[locale].tool as unknown as Record<
        string,
        { title?: string; description?: string } | undefined
      >;
      const missing = tools
        .filter((tool) => {
          const text = texts[getToolI18nKey(tool)];
          return !text?.title || !text.description;
        })
        .map((tool) => tool.id);
      expect(missing).toEqual([]);
    }
  );
});

describe('categories', () => {
  it('contain every tool exactly once', () => {
    expect(Object.values(TOOL_CATEGORIES).flat().sort()).toEqual(
      tools.map(({ id }) => id).sort()
    );
  });

  it('divide the tools in their own order and leave out empty ones', () => {
    const some = ['image-studio', 'time', 'json'].map((id) => getToolById(id)!);
    expect(
      groupTools(some).map(({ category, tools }) => [
        category,
        tools.map(({ id }) => id),
      ])
    ).toEqual([
      ['convert', ['json', 'time']],
      ['media', ['image-studio']],
    ]);
  });
});

describe('getToolI18nKey', () => {
  it('prefers the explicit key, for a tool or its id', () => {
    expect(getToolI18nKey('curl-parser')).toBe('curl');
    expect(getToolI18nKey(getToolById('curl-parser')!)).toBe('curl');
  });

  it('derives the key from the id otherwise', () => {
    expect(getToolI18nKey('string-length')).toBe('stringLength');
    expect(getToolI18nKey('some-new-tool')).toBe('someNewTool');
    expect(getToolI18nKey({ id: 'a-b-c' } as ToolDefinition)).toBe('aBC');
  });
});
