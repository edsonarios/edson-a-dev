import { phases, timeInLaPaz, type Phase } from './city-time';
import { createScene } from './scene';

// The current scene is the only one fetched on the first visit. A change is
// committed once the new frame is decoded, even if the user previews rapidly.
export function startBackdrop() {
  const hero = document.querySelector<HTMLElement>('.hero')!;
  const clock = document.querySelector<HTMLTimeElement>('#local-clock')!;
  const picker = document.querySelector<HTMLSelectElement>('#scene-picker')!;
  const preview = document.querySelector<HTMLElement>('#preview-phase')!;
  const images: Record<Phase, string> = JSON.parse(hero.dataset.scenes!);
  function makeFrame(phase: Phase) {
    const image = new Image();
    image.alt = '';
    image.className = 'panorama';
    image.dataset.phase = phase;
    image.fetchPriority = 'high';
    image.src = images[phase];
    return image;
  }

  // Astro builds static HTML. Select the first frame at visit time, not build time.
  const initial = timeInLaPaz(new Date());
  let frame = makeFrame(initial.phase);
  hero.dataset.phase = initial.phase;
  hero.querySelector('.world')!.prepend(frame);
  const scene = createScene();
  let pending: HTMLImageElement | undefined;
  let timer = 0;

  async function show(phase: Phase) {
    if (hero.dataset.phase === phase) {
      pending = undefined;
      return;
    }
    if (pending?.dataset.phase === phase) return;

    const next = makeFrame(phase);
    pending = next;
    try {
      await next.decode();
    } catch {
      if (pending === next) {
        pending = undefined;
        // Keep the existing artwork and retry on the next clock tick.
        console.warn('No se pudo cargar el fondo de La Paz', phase);
      }
      return;
    }
    if (pending !== next) return;
    pending = undefined;
    const previous = frame;
    previous.after(next);
    frame = next;
    hero.dataset.phase = phase;
    scene.setPhase(phase, next);

    if (document.documentElement.classList.contains('paused') ||
        matchMedia('(prefers-reduced-motion: reduce)').matches || document.hidden) {
      previous.remove();
    } else {
      const fade = next.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: 1200, easing: 'ease-in-out',
      });
      fade.onfinish = fade.oncancel = () => previous.remove();
    }
  }

  function refresh() {
    const now = new Date();
    const local = timeInLaPaz(now);
    const selected = phases.find(phase => phase.id === picker.value);
    clock.textContent = clock.dateTime = local.clock;
    picker.options[0].textContent = 'Automático · ' + local.clock;
    clock.hidden = Boolean(selected);
    preview.hidden = !selected;
    preview.textContent = selected?.label ?? '';
    void show(selected?.id ?? local.phase);

    clearTimeout(timer);
    timer = window.setTimeout(refresh, 60000 - now.getTime() % 60000 + 30);
  }

  // A manual preview lasts only until switching back or reloading the page.
  picker.value = 'auto';
  picker.hidden = false;
  picker.addEventListener('change', refresh);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) refresh();
  });
  window.addEventListener('pageshow', refresh);
  refresh();
  return scene;
}
