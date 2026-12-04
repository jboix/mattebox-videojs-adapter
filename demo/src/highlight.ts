// The syntax colours of the code panel, from the grammars of Shiki. The
// highlighter and its grammars are chunks of their own, which the page loads
// when it first shows code. The player does not wait for them.
import type { HighlighterCore, LanguageInput, ThemeRegistration } from 'shiki/core';

import type { Language } from './project.js';

/** A run of text in one colour. No colour is the colour of the code panel. */
export interface Token {
  readonly text: string;
  readonly color?: string;
}

/** A custom property of the style sheet, which holds the colours with the others of the page. */
const ink = (name: string) => ({ foreground: `var(--syntax-${name})` });

const THEME: ThemeRegistration = {
  name: 'page',
  type: 'dark',
  colors: { 'editor.foreground': 'var(--code-ink)', 'editor.background': 'var(--code)' },
  // A later rule wins over an earlier one of the same weight, and a longer scope over a shorter one.
  tokenColors: [
    { scope: ['comment', 'punctuation.definition.comment'], settings: ink('comment') },
    { scope: ['punctuation', 'meta.brace', 'keyword.operator'], settings: ink('punctuation') },
    {
      scope: ['keyword', 'storage', 'keyword.operator.new', 'keyword.operator.expression'],
      settings: ink('keyword'),
    },
    { scope: ['string', 'punctuation.definition.string'], settings: ink('string') },
    {
      scope: ['constant', 'support.constant', 'keyword.other.unit', 'variable.language'],
      settings: ink('constant'),
    },
    { scope: ['entity.name.function', 'support.function'], settings: ink('function') },
    {
      scope: ['entity.name.type', 'entity.other.inherited-class', 'support.type', 'support.class'],
      settings: ink('type'),
    },
    { scope: ['entity.name.tag', 'support.class.component'], settings: ink('tag') },
    { scope: ['entity.other.attribute-name'], settings: ink('attribute') },
    {
      scope: ['support.type.property-name', 'meta.object-literal.key', 'variable.css'],
      settings: ink('property'),
    },
    // Code in a template string or in a JSX attribute starts from the colour of plain code again.
    {
      scope: ['meta.template.expression', 'meta.embedded.expression'],
      settings: { foreground: 'var(--code-ink)' },
    },
  ],
};

/** The grammar of each language of the panel. The HTML one brings JavaScript and CSS for its scripts and styles. */
const GRAMMARS = {
  html: { name: 'html', load: () => import('shiki/langs/html.mjs') },
  ts: { name: 'typescript', load: () => import('shiki/langs/typescript.mjs') },
  tsx: { name: 'tsx', load: () => import('shiki/langs/tsx.mjs') },
} satisfies Record<Language, { name: string; load: () => LanguageInput }>;

let highlighter: Promise<HighlighterCore> | undefined;
/** The grammars the highlighter has, or is loading. A page loads the ones of its files. */
const grammars = new Map<Language, Promise<void>>();

async function create(): Promise<HighlighterCore> {
  const [{ createHighlighterCore }, { createJavaScriptRegexEngine }] = await Promise.all([
    import('shiki/core'),
    import('shiki/engine/javascript'),
  ]);
  return createHighlighterCore({
    themes: [THEME],
    // The grammars become regular expressions of the browser. ES2018 ones
    // run in every browser the package supports.
    engine: createJavaScriptRegexEngine({ target: 'ES2018' }),
  });
}

/** The lines of a text, each as its tokens. Rejects when the highlighter or the grammar does not load. */
export async function highlight(text: string, language: Language): Promise<Token[][]> {
  highlighter ??= create();
  const shiki = await highlighter;
  const grammar = GRAMMARS[language];
  let ready = grammars.get(language);
  if (ready === undefined) {
    ready = shiki.loadLanguage(grammar.load());
    grammars.set(language, ready);
  }
  await ready;
  const lines = shiki.codeToTokensBase(text, { lang: grammar.name, theme: 'page' });
  return lines.map((line) =>
    line.map(({ content, color }) =>
      color === undefined ? { text: content } : { text: content, color },
    ),
  );
}
