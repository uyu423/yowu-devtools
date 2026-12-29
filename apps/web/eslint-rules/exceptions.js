// Every place where a rule of design.js does not apply. `allowed` is the exact
// number of findings in the file: lint fails with more and with fewer, so an
// entry goes when its reason goes. Do not add entries: use a token or a shared
// component, or extend one.

const BACKDROP = 'Backdrop: black at half strength in both themes, no token'

export const EXCEPTIONS = [
  {
    file: 'src/components/common/CommandPalette.tsx',
    rule: 'no-palette-class',
    allowed: 1,
    reason: BACKDROP,
  },
  {
    file: 'src/components/layout/AppLayout.tsx',
    rule: 'no-palette-class',
    allowed: 1,
    reason: BACKDROP,
  },
  {
    file: 'src/components/ui/Dialog.tsx',
    rule: 'no-palette-class',
    allowed: 1,
    reason: BACKDROP,
  },
  {
    file: 'src/components/studio/CropOverlay.tsx',
    rule: 'no-palette-class',
    allowed: 10,
    reason: 'White and black on a picture, which can have any colour',
  },
  {
    file: 'src/components/common/JsonTreeView.tsx',
    rule: 'no-static-click',
    allowed: 1,
    reason:
      'The whole row opens for the mouse; its arrow is a button for the keyboard, and the text stays selectable',
  },
  {
    file: 'src/components/ui/Tooltip.tsx',
    rule: 'no-static-click',
    allowed: 1,
    reason: 'Wraps its target: the click of the button inside reaches it',
  },
  {
    file: 'src/tools/regex/components/MatchPanel.tsx',
    rule: 'no-raw-element',
    allowed: 1,
    reason: 'A row with several lines of text, unlike any Button',
  },
  {
    file: 'src/tools/regex/components/PresetSelector.tsx',
    rule: 'no-raw-element',
    allowed: 1,
    reason: 'A row with several lines of text, unlike any Button',
  },
  {
    file: 'src/tools/regex/regex-presets.ts',
    rule: 'no-hex-color',
    allowed: 3,
    reason: 'Example input of the preset that finds hex colours, not a style',
  },
]
