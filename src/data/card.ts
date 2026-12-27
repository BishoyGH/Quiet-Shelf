// Fills the empty cards of WorkCard.astro (wide) and BookCard.astro (tall) in the browser.
import { type CoverShape, coverPath } from './covers';
import { minutesLabel } from './labels';

export type CardWork = {
  slug: string;
  url: string;
  title: string;
  author: string;
  minutes: number;
  color: string;
  plan: string;
};
type Options = {
  href?: string;
  /** How much is read, from 0 to 1: adds a progress bar */
  share?: number;
  shape?: CoverShape;
};

/** A list item with the card of `work`. */
export function cardOf(template: HTMLTemplateElement, work: CardWork, options: Options = {}) {
  const { href = work.url, share, shape = 'wide' } = options;
  const li = document.createElement('li');
  li.append(template.content.cloneNode(true));
  li.querySelector('a')!.href = href;
  const art = li.querySelector<HTMLElement>('.art')!;
  art.style.setProperty('--c', work.color);
  art.dataset.cover = work.plan;
  li.querySelector('img')!.src = coverPath(work.slug, shape);
  li.querySelector('b')!.textContent = work.title;
  li.querySelector('small')!.textContent = `${work.author} · ${minutesLabel(work.minutes)}`;
  if (share !== undefined) {
    const bar = document.createElement('span');
    bar.className = 'bar';
    bar.append(document.createElement('i'));
    (bar.firstChild as HTMLElement).style.width = `${Math.round(share * 100)}%`;
    li.querySelector('.body')!.append(bar);
  }
  return li;
}
