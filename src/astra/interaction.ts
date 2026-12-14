import { startBackdrop } from './backdrop';
import { enableMusic } from './music';

const toggle = document.querySelector<HTMLButtonElement>('.menu')!;
const mast = document.querySelector<HTMLElement>('.mast')!;
const nav = document.getElementById('nav')!;
function showMenu(open: boolean) {
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
  toggle.classList.toggle('active', open);
}
function closeMenu() {
  if (toggle.classList.contains('active')) showMenu(false);
}
toggle.hidden = false;
matchMedia('(max-width: 730px)').addEventListener('change', e => {
  if (!e.matches) closeMenu();
});
toggle.addEventListener('click', e => {
  showMenu(!toggle.classList.contains('active'));
  if (e.detail === 0 && toggle.classList.contains('active')) nav.querySelector('a')?.focus({ preventScroll: true });
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && toggle.classList.contains('active')) {
    closeMenu();
    toggle.focus();
  }
});
document.addEventListener('click', e => {
  if (e.target instanceof Node && !toggle.contains(e.target)) closeMenu();
});
mast.addEventListener('focusout', e => {
  if (e.relatedTarget instanceof Node && !mast.contains(e.relatedTarget)) closeMenu();
});

// Without JS the articles remain in normal reading order with live links.
const list = document.querySelector<HTMLDivElement>('.choices')!;
const tabs = Array.from(list.querySelectorAll('button'));
const panels = tabs.map(tab => document.getElementById(tab.getAttribute('aria-controls')!)!);
function selectProject(index: number) {
  tabs.forEach((tab, i) => {
    tab.setAttribute('aria-selected', String(i === index));
    tab.tabIndex = i === index ? 0 : -1;
    panels[i].hidden = i !== index;
  });
}

list.setAttribute('role', 'tablist');
list.setAttribute('aria-label', 'Elegir proyecto');
const wide = matchMedia('(min-width: 871px)');
function setOrientation() {
  list.setAttribute('aria-orientation', wide.matches ? 'vertical' : 'horizontal');
}
setOrientation();
wide.addEventListener('change', setOrientation);
tabs.forEach((tab, i) => {
  panels[i].setAttribute('role', 'tabpanel');
  panels[i].setAttribute('aria-labelledby', tab.id);
  tab.addEventListener('click', () => selectProject(i));
  tab.addEventListener('keydown', e => {
    let next: number;
    switch (e.key) {
      case 'ArrowUp': case 'ArrowLeft': next = (i + tabs.length - 1) % tabs.length; break;
      case 'ArrowDown': case 'ArrowRight': next = (i + 1) % tabs.length; break;
      case 'Home': next = 0; break;
      case 'End': next = tabs.length - 1; break;
      default: return;
    }
    e.preventDefault();
    selectProject(next);
    tabs[next].focus();
  });
});
selectProject(0);
list.hidden = false;

const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const reveals = document.querySelectorAll<HTMLElement>('[data-reveal]');
if (!reduce.matches && 'IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.remove('waiting');
        observer.unobserve(entry.target);
      }
    }
  }, {rootMargin: '0px 0px -30px'});
  for (const el of reveals) {
    el.classList.add('waiting');
    observer.observe(el);
  }
}

const motionButton = document.querySelector<HTMLButtonElement>('#motion')!;
const scene = startBackdrop();
function pauseScene(paused: boolean) {
  document.documentElement.classList.toggle('paused', paused);
  motionButton.classList.toggle('active', paused);
  motionButton.title = paused ? 'Reanudar animación' : 'Pausar animación';
  motionButton.setAttribute('aria-label', motionButton.title);
  if (paused) reveals.forEach(el => el.classList.remove('waiting'));
  scene.pause(paused);
}
motionButton.hidden = false;
motionButton.addEventListener('click', () => pauseScene(!motionButton.classList.contains('active')));
pauseScene(reduce.matches);
reduce.addEventListener('change', e => pauseScene(e.matches));
enableMusic(document.querySelector<HTMLButtonElement>('#sound')!);
