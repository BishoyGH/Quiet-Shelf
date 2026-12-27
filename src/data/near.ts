// Where the pointer is over a scene or a card, for the styles: --px and --py go from -1 to 1. Scenes shift by depth
// (scenes.css), cards tilt (covers.css), and the layers of a moving cover shift (live.css). A finger does not hover, so nothing happens on a phone.
import { motionOn } from './theme';

const NEAR = '[data-near], .card, .shelves a, .arch, .book, .window';
let over: HTMLElement | null = null;

function leave() {
  over?.style.removeProperty('--px');
  over?.style.removeProperty('--py');
  over = null;
}

document.addEventListener(
  'pointermove',
  (event) => {
    const target =
      event.pointerType === 'mouse' && motionOn() ? (event.target as Element).closest<HTMLElement>(NEAR) : null;
    if (over !== target) leave();
    if (!target) return;
    over = target;
    const box = target.getBoundingClientRect();
    target.style.setProperty('--px', (((event.clientX - box.left) / box.width) * 2 - 1).toFixed(2));
    target.style.setProperty('--py', (((event.clientY - box.top) / box.height) * 2 - 1).toFixed(2));
  },
  { passive: true },
);
document.documentElement.addEventListener('pointerleave', leave);
