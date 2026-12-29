// Rules of docs/design/DESIGN_SYSTEM.md that lint can check. eslint.config.js
// says which files each one covers, exceptions.js where one does not apply.
// src/lib/designRules.test.ts tests both.

const PALETTE =
  'slate|gray|zinc|neutral|stone|mauve|olive|mist|taupe|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose'
const PALETTE_CLASS = new RegExp(
  `^-?(bg|text|border(?:-(?:[trblxyse]|bs|be))?|ring|ring-offset|inset-ring|outline|fill|stroke|from|via|to|shadow|inset-shadow|drop-shadow|text-shadow|accent|caret|decoration|divide|placeholder)-(?:white|black|(?:${PALETTE})-\\d{2,3})(?:/.*)?$`
)
const PALETTE_VARIABLE = new RegExp(`--color-(?:white|black|(?:${PALETTE})-\\d)`)

// Not after "&" (HTML entity) or "/" (fragment of an address)
const HEX =
  /(?<![\w&/])#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})(?![\w-])/gi

const SIZE_CLASS = /^(?:text-\[(?:length:)?|\[font-size:)([\d.]+)(px|rem|em|pt)\]/
const SIZE_CSS = /font-size:\s*([\d.]+)(px|rem|em|pt)/gi
const SMALLEST = { px: 12, rem: 0.75, em: 0.75, pt: 9 }

/** "dark:hover:!bg-white/50!" -> "bg-white/50" */
const utilityOf = (name) =>
  name.slice(name.lastIndexOf(':') + 1).replace(/^!|!$/g, '')
const wordsOf = (text) => text.split(/\s+/).filter(Boolean)

const textOf = (node) =>
  node.type === 'TemplateElement'
    ? node.value.cooked
    : typeof node.value === 'string'
      ? node.value
      : undefined

/** Calls `check` with every string and every part of a template */
function eachString(check) {
  const visit = (node) => {
    const text = textOf(node)
    if (text !== undefined) check(node, text)
  }
  return { Literal: visit, TemplateElement: visit }
}

/** A size such as 11, '11px' or '0.7rem' that is below 12px */
function isTooSmall(value) {
  if (typeof value === 'number') return value < SMALLEST.px
  const match = /^([\d.]+)(px|rem|em|pt)$/.exec(value)
  return match !== null && Number(match[1]) < SMALLEST[match[2]]
}

const PALETTE_HINTS = {
  bg: 'bg-surface, bg-surface-muted, bg-canvas, bg-primary or a status surface such as bg-danger-surface',
  text: 'text-foreground, text-muted, text-link, text-on-primary or a status text such as text-danger-text',
  border: 'border-line, border-control, border-accent or a status border',
}
const hintFor = (utility) =>
  PALETTE_HINTS[utility.startsWith('border') ? 'border' : utility] ??
  'a token such as accent, focus, line or control'

const noPaletteClass = {
  meta: {
    messages: {
      palette:
        'Palette class "{{name}}". Use a colour token: {{hint}}. See "Colour tokens" in docs/design/DESIGN_SYSTEM.md.',
    },
  },
  create: (context) =>
    eachString((node, text) => {
      for (const name of wordsOf(text)) {
        const utility = utilityOf(name)
        const match = PALETTE_CLASS.exec(utility)
        if (match || PALETTE_VARIABLE.test(utility)) {
          context.report({
            node,
            messageId: 'palette',
            data: { name, hint: hintFor(match?.[1] ?? '') },
          })
        }
      }
    }),
}

const noHexColor = {
  meta: {
    messages: {
      hex: 'Hex colour "{{color}}". Use a colour token as a class (bg-surface) or as var(--color-surface): see "Colour tokens" in docs/design/DESIGN_SYSTEM.md.',
    },
  },
  create: (context) =>
    eachString((node, text) => {
      for (const [color] of text.matchAll(HEX)) {
        context.report({ node, messageId: 'hex', data: { color } })
      }
    }),
}

const noSmallText = {
  meta: {
    messages: {
      small:
        'Font size "{{size}}" is below 12px. Use text-xs, the smallest size: see "Type" in docs/design/DESIGN_SYSTEM.md.',
    },
  },
  create(context) {
    const report = (node, size) =>
      context.report({ node, messageId: 'small', data: { size: String(size) } })
    // The value of a property or attribute named fontSize
    const checkValue = (name, value) => {
      const node =
        value?.type === 'JSXExpressionContainer' ? value.expression : value
      if (name === 'fontSize' && node?.type === 'Literal') {
        if (isTooSmall(node.value)) report(node, node.value)
      }
    }
    return {
      ...eachString((node, text) => {
        for (const name of wordsOf(text)) {
          const match = SIZE_CLASS.exec(utilityOf(name))
          if (match && isTooSmall(match[1] + match[2])) report(node, name)
        }
        for (const [css, number, unit] of text.matchAll(SIZE_CSS)) {
          if (isTooSmall(number + unit)) report(node, css)
        }
      }),
      Property: (node) =>
        checkValue(node.key.name ?? node.key.value, node.value),
      JSXAttribute: (node) => checkValue(node.name.name, node.value),
    }
  },
}

const noRawElement = {
  meta: {
    messages: {
      button:
        'Raw <button>. Use Button, IconButton or CopyButton from src/components/ui.',
      select: 'Raw <select>. Use Select from src/components/ui.',
    },
  },
  create: (context) => ({
    JSXOpeningElement(node) {
      const { name } = node.name
      if (name === 'button' || name === 'select') {
        context.report({ node, messageId: name })
      }
    },
  }),
}

/** All strings that are written out in an expression */
function staticText(node) {
  switch (node?.type) {
    case 'Literal':
      return textOf(node) ?? ''
    case 'TemplateLiteral':
      return [...node.quasis.map(textOf), ...node.expressions.map(staticText)]
        .join(' ')
    case 'JSXExpressionContainer':
      return staticText(node.expression)
    case 'CallExpression':
      return node.arguments.map(staticText).join(' ')
    case 'ConditionalExpression':
      return `${staticText(node.consequent)} ${staticText(node.alternate)}`
    case 'LogicalExpression':
    case 'BinaryExpression':
      return `${staticText(node.left)} ${staticText(node.right)}`
    case 'ArrayExpression':
      return node.elements.map(staticText).join(' ')
    case 'ObjectExpression':
      // clsx: { 'fixed inset-0': isOpen }
      return node.properties.map((item) => staticText(item.key)).join(' ')
    default:
      return ''
  }
}

const coversScreen = (text) => {
  const utilities = wordsOf(text).map(utilityOf)
  return utilities.includes('fixed') && utilities.includes('inset-0')
}

const isClassCall = (node) =>
  node.type === 'CallExpression' &&
  ['cn', 'clsx', 'twMerge'].includes(node.callee.name)
const isClassName = (node) =>
  node.type === 'JSXAttribute' && node.name.name === 'className'

const noFixedOverlay = {
  meta: {
    messages: {
      overlay:
        'Own overlay with "fixed inset-0". Use Dialog, ConfirmDialog or Drawer from src/components/ui.',
    },
  },
  create(context) {
    // The classes of one element or call count together, each only once
    const check = (node) => {
      const isPart = context.sourceCode
        .getAncestors(node)
        .some((parent) => isClassName(parent) || isClassCall(parent))
      const value = isClassName(node) ? node.value : node
      if (!isPart && coversScreen(staticText(value))) {
        context.report({ node, messageId: 'overlay' })
      }
    }
    return {
      JSXAttribute: (node) => isClassName(node) && check(node),
      CallExpression: (node) => isClassCall(node) && check(node),
      Literal: check,
      TemplateLiteral: check,
    }
  },
}

const noStaticClick = {
  meta: {
    messages: {
      click:
        'onClick on <{{name}}> cannot be reached by keyboard. Use Button or IconButton from src/components/ui, or a link.',
    },
  },
  create: (context) => ({
    JSXOpeningElement(node) {
      const { name } = node.name
      if (!['div', 'span', 'li', 'tr'].includes(name)) return
      const attribute = (wanted) =>
        node.attributes.find((item) => item.name?.name === wanted)
      const click = attribute('onClick')
      // A backdrop covers the screen; its dialog also closes with Escape
      if (click && !coversScreen(staticText(attribute('className')?.value))) {
        context.report({ node: click, messageId: 'click', data: { name } })
      }
    },
  }),
}

/**
 * What may stand in JSX as it is, because no language has another word for it.
 * Keep it short: everything else comes from src/i18n. [words or a whole text, why]
 */
const SAME_IN_EVERY_LANGUAGE = [
  [/JSON/, 'name of a format'],
  [/UTC/, 'name of the time standard'],
  [/Ctrl\+K|⌘K/, 'keys as they are printed on the keyboard'],
  [/B|s/, 'units of bytes and seconds'],
  [/v/, 'stands before a version number'],
  [/X|Y/, 'names of the axes'],
  [/_edited/, 'suffix of a file name, a value of the tool'],
  [/^https?:\/\/[\s\S]*$/, 'code: an example address'],
  [/^\/[\w./-]*$/, 'code: an example path'],
  [/^\{"[\s\S]*\}$/, 'code: example JSON'],
]
const WHOLE_TEXTS = SAME_IN_EVERY_LANGUAGE.map(([word]) => word).filter((word) =>
  word.source.startsWith('^')
)
const KNOWN_WORDS = new RegExp(
  `(?<![\\p{L}\\p{N}])(?:${SAME_IN_EVERY_LANGUAGE.map(([word]) => word)
    .filter((word) => !WHOLE_TEXTS.includes(word))
    .map((word) => word.source)
    .join('|')})(?![\\p{L}\\p{N}])`,
  'gu'
)

const needsTranslation = (text) =>
  !WHOLE_TEXTS.some((whole) => whole.test(text.trim())) &&
  /\p{L}/u.test(text.replace(KNOWN_WORDS, ''))
const SHOWN_ATTRIBUTES = ['aria-label', 'title', 'placeholder', 'alt']

/** The strings that an expression can put on the page. Not what calls return. */
function shownText(node) {
  switch (node?.type) {
    case 'Literal':
      return typeof node.value === 'string' ? [node.value] : []
    case 'TemplateLiteral':
      return [
        ...node.quasis.map((part) => part.value.cooked),
        ...node.expressions.flatMap(shownText),
      ]
    case 'JSXExpressionContainer':
      return shownText(node.expression)
    case 'ConditionalExpression':
      return [...shownText(node.consequent), ...shownText(node.alternate)]
    case 'LogicalExpression':
      return [...shownText(node.left), ...shownText(node.right)]
    case 'BinaryExpression':
      return node.operator === '+'
        ? [...shownText(node.left), ...shownText(node.right)]
        : []
    default:
      return []
  }
}

const noLiteralText = {
  meta: {
    messages: {
      literal:
        'Text "{{text}}" is written into the JSX. Use t() with a key in all files of src/i18n. A name of a format, unit, code or brand goes into the list in eslint-rules/design.js.',
    },
  },
  create(context) {
    const check = (node, texts) => {
      // A template counts as one text: its parts belong together
      const whole = texts.join(' ').trim()
      const text = needsTranslation(whole) ? whole : ''
      if (text) context.report({ node, messageId: 'literal', data: { text } })
    }
    return {
      JSXText: (node) => check(node, [node.value]),
      JSXExpressionContainer(node) {
        // As a child. Attributes have their own list.
        if (node.parent.type !== 'JSXAttribute') check(node, shownText(node))
      },
      JSXAttribute(node) {
        if (SHOWN_ATTRIBUTES.includes(node.name.name)) {
          check(node, shownText(node.value))
        }
      },
    }
  },
}

/**
 * With `{ allowed: n }` a rule accepts exactly n findings in a file. It fails
 * with more, and also with fewer, so that an exception cannot stay behind.
 */
function withAllowance(rule) {
  return {
    meta: {
      ...rule.meta,
      schema: [
        {
          type: 'object',
          properties: { allowed: { type: 'integer', minimum: 1 } },
          required: ['allowed'],
          additionalProperties: false,
        },
      ],
      messages: {
        ...rule.meta.messages,
        unused:
          'eslint-rules/exceptions.js allows {{allowed}} findings here, there are {{found}}. Lower the number or delete the entry.',
      },
    },
    create(context) {
      const allowed = context.options[0]?.allowed
      if (allowed === undefined) return rule.create(context)
      const found = []
      const collecting = Object.create(context, {
        report: { value: (finding) => found.push(finding) },
      })
      return {
        ...rule.create(collecting),
        'Program:exit'(node) {
          if (found.length > allowed) {
            found.forEach((finding) => context.report(finding))
          } else if (found.length < allowed) {
            context.report({
              node,
              messageId: 'unused',
              data: { allowed, found: found.length },
            })
          }
        },
      }
    },
  }
}

export default {
  rules: Object.fromEntries(
    Object.entries({
      'no-palette-class': noPaletteClass,
      'no-hex-color': noHexColor,
      'no-small-text': noSmallText,
      'no-raw-element': noRawElement,
      'no-fixed-overlay': noFixedOverlay,
      'no-static-click': noStaticClick,
      'no-literal-text': noLiteralText,
    }).map(([name, rule]) => [name, withAllowance(rule)])
  ),
}
