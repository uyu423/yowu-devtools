// Used by the build (site-files.ts) and the app, so that the title in the HTML
// and the title of the running page are the same.
import type { I18nResource } from '../i18n/en-US';

export const SITE_NAME = "Yowu's DevTools";

export interface PageSeo {
  title: string;
  description: string;
}

/**
 * Name of a page: its h1, also used in structured data and in the app. It is
 * the main phrase of the title for search engines, so everything after ": "
 * and a last part in parentheses are left out:
 * "Unix Timestamp Converter: Epoch to Date" -> "Unix Timestamp Converter".
 */
export const getPageName = (title: string) =>
  title.replace(/(: .*| \([^()]*\))$/, '');

/**
 * Title and description of a page.
 * @param toolKey - i18n key of the tool; anything else gets those of the home page
 */
export function getPageSeo(meta: I18nResource['meta'], toolKey = 'home'): PageSeo {
  const { title, description } = Object.hasOwn(meta, toolKey)
    ? meta[toolKey as keyof I18nResource['meta']]
    : meta.home;
  return { title: `${title} | ${SITE_NAME}`, description };
}
