// The code panel: the files for the choice on the page, one per tab, in the
// colours of their language. One button copies the open file. The other
// downloads every file, as a zip archive when there are several.
import { highlight, type Token } from './highlight.js';
import type { CodeFile, Project } from './project.js';
import { zip } from './zip.js';

/** Where a file of the repository is on GitHub. */
const REPOSITORY = 'https://github.com/jboix/mattebox-videojs-adapter/blob/main/';

export interface CodePanel {
  /** Shows the files of a project. The open tab stays open when the project has a file of that name. */
  show(project: Project): void;
}

function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function button(text: string): HTMLButtonElement {
  const node = element('button', 'code-button', text);
  node.type = 'button';
  return node;
}

/** The lines of a text in the one colour of the panel. */
function plain(text: string): Token[][] {
  return text.split('\n').map((line) => [{ text: line }]);
}

/** The nodes of the code: one element per line, with a line break after each. */
function rows(lines: readonly (readonly Token[])[]): (Node | string)[] {
  return lines.flatMap((tokens) => {
    const line = element('span', 'code-line');
    for (const token of tokens) {
      if (token.color === undefined) {
        line.append(token.text);
      } else {
        const run = element('span', '', token.text);
        run.style.color = token.color;
        line.append(run);
      }
    }
    return [line, '\n'];
  });
}

/** Hands a file to the browser as a download. */
function download(name: string, content: BlobPart, type: string): void {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  // The browser has the download by now.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Builds the panel in `host`, which it empties.
 *
 * @param say - Writes one line on the page about what a button did.
 */
export function codePanel(
  host: HTMLElement,
  say: (text: string, level: 'ok' | 'bad') => void,
): CodePanel {
  const tabs = element('div', 'code-tabs');
  tabs.setAttribute('role', 'tablist');
  tabs.setAttribute('aria-label', 'Files');
  const copy = button('Copy');
  const save = button('Download');
  const actions = element('div', 'code-actions');
  actions.append(copy, save);
  const bar = element('div', 'code-bar');
  bar.append(tabs, actions);

  const about = element('p', 'code-about');
  const code = document.createElement('code');
  const view = element('pre', 'code-view');
  view.id = 'code-view';
  view.setAttribute('role', 'tabpanel');
  // A region that scrolls takes the focus, so the keyboard scrolls it.
  view.tabIndex = 0;
  view.append(code);
  const pane = element('div', 'code-pane');
  pane.append(about, view);
  host.replaceChildren(bar, pane);

  let project: Project = { name: '', files: [] };
  /** The name of the open file. */
  let open = '';
  /** The code in the view: its language and its text. */
  let drawn = '';
  /** The coloured lines of the files of the project, by language and text. */
  const coloured = new Map<string, Token[][]>();

  const keyOf = (file: CodeFile): string => `${file.language}\n${file.text}`;
  const current = (): CodeFile | undefined =>
    project.files.find((file) => file.name === open) ?? project.files[0];
  const tabList = (): HTMLButtonElement[] => [...tabs.querySelectorAll('button')];

  /** Puts the open file in the view: in one colour at once, then in the colours of its language. */
  function draw(): void {
    const file = current();
    if (file === undefined) return;
    for (const tab of tabList()) {
      const selected = tab.dataset.file === file.name;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      if (selected) view.setAttribute('aria-labelledby', tab.id);
    }
    about.replaceChildren(file.about);
    if (file.origin !== undefined) {
      const link = element('a', '', file.origin);
      link.href = `${REPOSITORY}${file.origin}`;
      about.append(' A copy of ', link, '.');
    }
    copy.textContent = `Copy ${file.name}`;

    const key = keyOf(file);
    // The same code stays as it is, at the place you scrolled to.
    if (key === drawn) return;
    drawn = key;
    // The last line break ends the file. It is not a line of its own.
    const text = file.text.replace(/\n$/, '');
    const known = coloured.get(key);
    code.replaceChildren(...rows(known ?? plain(text)));
    view.scrollTo(0, 0);
    if (known !== undefined) return;
    highlight(text, file.language).then(
      (lines) => {
        coloured.set(key, lines);
        if (drawn === key) code.replaceChildren(...rows(lines));
      },
      () => {
        // Without the highlighter, the code stays in one colour.
      },
    );
  }

  function select(name: string): void {
    open = name;
    draw();
  }

  tabs.addEventListener('click', (event) => {
    const tab = (event.target as Element).closest('button');
    if (tab?.dataset.file !== undefined) select(tab.dataset.file);
  });
  // The arrow keys move between the tabs, as in every tab list.
  tabs.addEventListener('keydown', (event) => {
    const all = tabList();
    const index = all.indexOf(event.target as HTMLButtonElement);
    const last = all.length - 1;
    const steps: Record<string, number> = {
      ArrowRight: index === last ? 0 : index + 1,
      ArrowLeft: index === 0 ? last : index - 1,
      Home: 0,
      End: last,
    };
    const next = all[steps[event.key] ?? -1];
    if (index === -1 || next?.dataset.file === undefined) return;
    event.preventDefault();
    select(next.dataset.file);
    next.focus();
  });

  copy.addEventListener('click', () => {
    const file = current();
    if (file === undefined) return;
    // A page that is not served over HTTPS has no clipboard.
    const written = navigator.clipboard?.writeText(file.text) ?? Promise.reject(new Error());
    written.then(
      () => say(`${file.name} copied`, 'ok'),
      () => say('could not copy; select the code and copy it yourself', 'bad'),
    );
  });

  save.addEventListener('click', () => {
    const [only, ...others] = project.files;
    if (only === undefined) return;
    if (others.length === 0) {
      download(only.name, only.text, 'text/plain');
      say(`${only.name} downloaded`, 'ok');
      return;
    }
    const archive = `${project.name}.zip`;
    const entries = project.files.map((file) => ({
      name: `${project.name}/${file.name}`,
      text: file.text,
    }));
    download(archive, zip(entries), 'application/zip');
    say(`${archive} downloaded, with ${entries.length} files`, 'ok');
  });

  return {
    show(next) {
      const names = next.files.map((file) => file.name);
      const changed = names.join('\n') !== project.files.map((file) => file.name).join('\n');
      project = next;
      // The files that left the project leave the cache with them.
      const kept = new Set(next.files.map(keyOf));
      for (const key of coloured.keys()) if (!kept.has(key)) coloured.delete(key);
      if (changed) {
        tabs.replaceChildren(
          ...names.map((name, index) => {
            const tab = element('button', 'code-tab', name);
            tab.type = 'button';
            tab.id = `code-tab-${index}`;
            tab.dataset.file = name;
            tab.setAttribute('role', 'tab');
            tab.setAttribute('aria-controls', view.id);
            return tab;
          }),
        );
      }
      save.textContent = names.length > 1 ? 'Download .zip' : 'Download';
      draw();
    },
  };
}
