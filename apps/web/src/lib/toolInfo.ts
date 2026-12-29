// Shared by the build (site-files.ts), which writes this content into the HTML
// and into one JSON file per tool and language, and the app, which loads that
// file for the open tool (ToolInfoSection).
import type { LocaleCode } from './constants';

export interface ToolInfo {
  features: { title: string; items: readonly string[] };
  relatedTools: {
    title: string;
    /** Paths have no language prefix */
    items: readonly { path: string; title: string; description: string }[];
  };
}

/** Path below the site root. The name has no hash, so it survives a deploy. */
export const getToolInfoFile = (locale: LocaleCode, toolId: string) =>
  `tool-info/${locale}/${toolId}.json`;
