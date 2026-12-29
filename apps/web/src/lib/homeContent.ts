// What the home page says. The build writes it into the HTML (site-files.ts) and
// the running app shows it (HomePage.tsx), so both have the same content.
// Relative imports, because the build reads this file too.
import type { NamedI18nResource } from '../i18n/pageNames';
import { groupTools } from '../tools/categories';

export const REPOSITORY_URL = 'https://github.com/uyu423/yowu-devtools';

type Texts = Pick<
  NamedI18nResource,
  'homepage' | 'toolCategory' | 'toolSummary'
>;

/**
 * @param tools - all tools, as the app or the build knows them
 * @param getKey - i18n key of a tool
 */
export function getHomeContent<T extends { id: string }>(
  { homepage, toolCategory, toolSummary }: Texts,
  tools: readonly T[],
  getKey: (tool: T) => string
) {
  return {
    title: homepage.title,
    intro: homepage.intro,
    groups: groupTools(tools).map((group) => ({
      title: toolCategory[group.category],
      tools: group.tools.map((tool) => ({
        tool,
        summary: toolSummary[getKey(tool) as keyof typeof toolSummary],
      })),
    })),
    about: {
      title: homepage.whyItExists,
      text: homepage.heroDescription,
      reasons: [
        [homepage.privacyFirst, homepage.privacyFirstDescription],
        [homepage.fastEfficient, homepage.fastEfficientDescription],
        [homepage.installablePwa, homepage.installablePwaDescription],
        [homepage.openAuditable, homepage.openAuditableDescription],
      ],
      hosting: homepage.hostedOn,
      source: homepage.viewOnGithub,
    },
  };
}
