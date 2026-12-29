import { useEffect } from 'react';
import { getPageSeo } from '@/lib/seo';
import { useI18n } from './useI18nHooks';

const TITLE_TAGS = 'meta[property="og:title"], meta[name="twitter:title"]';
const DESCRIPTION_TAGS =
  'meta[name="description"], meta[property="og:description"], meta[name="twitter:description"]';

const setContent = (selector: string, content: string) =>
  document.head
    .querySelectorAll(selector)
    .forEach((tag) => tag.setAttribute('content', content));

/**
 * Keeps title and description of the document in step with the page and the
 * language. The build writes the same texts into the HTML of each page.
 * @param toolKey - i18n key of the open tool, nothing on the home page
 */
export function usePageSeo(toolKey?: string) {
  const { resources } = useI18n();
  const { title, description } = getPageSeo(resources.meta, toolKey);

  useEffect(() => {
    document.title = title;
    setContent(TITLE_TAGS, title);
    setContent(DESCRIPTION_TAGS, description);
  }, [title, description]);
}
