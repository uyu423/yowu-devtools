// Used by the build (site-files.ts) and the app, so that the title in the HTML
// and the title of the running page are the same.
import type { I18nResource } from '../i18n/en-US';

export const SITE_NAME = "Yowu's DevTools";

export interface PageSeo {
  title: string;
  description: string;
}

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
