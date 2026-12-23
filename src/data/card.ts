// Fills the empty card of WorkCard.astro in the browser.
import { coverPath } from './covers';
import { minutesLabel } from './labels';

export type CardWork = { slug: string; url: string; title: string; author: string; minutes: number; color: string };

/** A list item with the card of `work`. `share` (0 to 1) adds the progress bar. */
export function cardOf(template: HTMLTemplateElement, work: CardWork, href = work.url, share?: number) {
  const li = document.createElement('li');
  li.append(template.content.cloneNode(true));
  li.querySelector('a')!.href = href;
  li.querySelector<HTMLElement>('.art')!.style.setProperty('--c', work.color);
  li.querySelector('img')!.src = coverPath(work.slug, 'wide');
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
