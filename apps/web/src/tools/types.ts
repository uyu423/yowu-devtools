import React from 'react';

/** What the file of a tool exports. It is loaded when the tool is opened. */
export interface ToolModule<TState = unknown> {
  defaultState: TState;
  Component: React.ComponentType;
}

/** What the app knows about a tool without loading it */
export interface ToolDefinition {
  id: string;
  title: string;
  description: string;
  icon?: React.ElementType; // LucideIcon
  path: string; // URL path (e.g., '/json')

  // i18n key for looking up translations (e.g., 'jwtDecoder' for tool.jwtDecoder.*)
  // If not provided, defaults to camelCase version of id
  i18nKey?: string;

  // Command Palette support (v1.2.0)
  keywords?: string[]; // Search keywords for Command Palette
  category?: string; // Tool category (e.g., 'converter', 'viewer', 'generator')

  // Beta flag - marks tool as experimental/unstable
  beta?: boolean;

  /**
   * Classes that limit the width of the page, the same as on the outer element
   * of the tool: its heading is shown there while the tool is loading.
   */
  width: string;

  /** Use toolLoader (src/lib/toolLoader.ts), which handles failures */
  load: () => Promise<Pick<ToolModule, 'Component'>>;
}
