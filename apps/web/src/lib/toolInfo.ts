// Shared by the build (site-files.ts), which writes this content into the HTML
// and into one JSON file per tool and language, and the app, which loads that
// file for the open tool (ToolInfoSection).
import type { LocaleCode } from './constants';

/** Help for one tool in one language */
export interface ToolHelp {
  /** What the tool does, in one or two sentences */
  about: string;
  steps: readonly string[];
  examples: readonly {
    title: string;
    text: string;
    /** Label and value, for example what to enter and what the tool shows */
    values: readonly (readonly [label: string, value: string])[];
  }[];
  questions: readonly { question: string; answer: string }[];
}

export type ToolHelpTitles = Record<keyof ToolHelp, string>;

export interface ToolInfo {
  /** Not every tool has help */
  help?: ToolHelp & { titles: ToolHelpTitles };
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
