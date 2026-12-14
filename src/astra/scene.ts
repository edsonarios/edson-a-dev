import type { Phase } from './city-time';

// Draw in the illustration's native pixel grid, even as the viewport crops it.
const cabin = [
  '      kk      ',
  '     kkkk     ',
  '      kk      ',
  '      kk      ',
  '      kk      ',
  '   kkkkkkkk   ',
  '  krrrrrrsrk  ',
  ' krrhhhrrsssk ',
  ' kkkkkkkkkkkk ',
  'kkyykkttkkggkk',
  'kkyykkttkkggkk',
  'kktgkkggkkggkk',
  'kkggkkggkkddkk',
  ' kkkkkkkkkkkk ',
  ' krrhrrrrsssk ',
  ' krrrrrrssssk ',
  '  kssssksssk  ',
  '   kkkkkkkk   ',
];
const colors: Record<string, string> = {
  k: '#001711', r: '#ea4933', s: '#96281b', h: '#ffa85c',
  y: '#fff0a6', t: '#8bf5be', g: '#27755d', d: '#113e32',
};

function windowsOf(image: HTMLImageElement) {
  const sample = document.createElement('canvas');
  sample.width = image.naturalWidth;
  sample.height = image.naturalHeight;
  const ctx = sample.getContext('2d')!;
  ctx.drawImage(image, 0, 0);
  const {data, width} = ctx.getImageData(0, 0, sample.width, sample.height);
  const points = [];
  for (let y = 550; y < 832; y += 3) {
    for (let x = 0; x < width; x += 3) {
      const i = (x + y * width) * 4;
      if (data[i] > 230 && data[i + 1] > 148 && data[i + 2] < 118 && Math.random() < .16) {
        points.push({x, y, phase: Math.random() * 6.28, speed: .35 + Math.random()});
      }
    }
  }
  return points;
}

export function createScene() {
  const hero = document.querySelector<HTMLElement>('.hero')!;
  const world = document.querySelector<HTMLElement>('.world')!;
  let image = world.querySelector('img')!;
  let phase = hero.dataset.phase as Phase;
  const canvas = world.querySelector('canvas')!;
  const context = canvas.getContext('2d');
  if (!context) return { pause() {}, setPhase() {} };
  const ctx = context;
  const {width, height} = canvas;
  const stars = Array.from({length: 86}, (_, i) => ({
    x: Math.floor(Math.random() * width),
    y: Math.floor(35 + Math.random() * (i % 2 ? 160 : 264)),
    phase: Math.random() * 6.28,
    size: i % 13 === 0 ? 3 : i % 3 === 0 ? 2 : 1,
  }));

  function box(x: number, y: number, w: number, h: number, color: string) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
  }

  function cable(carTime: number) {
    // The two lines meet the hill beyond the city, below the ridge of the Illimani.
    const station = 901;
    const span = width - station;
    const y = (t: number) => 541 - 286 * t + 74 * t * (1 - t);
    for (let x = station; x < width; x += 2) {
      const t = (x - station) / span;
      box(x, y(t), 2, t > .52 ? 2 : 1, '#001a16');
      box(x, y(t) + 4 + t * 7, 2, 1, '#001c18ca');
    }
    box(station - 3, y(0) - 2, 6, 17, '#06251b');
    box(station - 8, y(0) - 2, 17, 3, '#06251b');
    box(station - 3, y(0) - 4, 3, 2, '#ffdf88');

    for (let i = 0; i < 4; i++) {
      // Perspective: cars get smaller and closer together as they approach the station.
      const depth = ((i + .38 + carTime * .017) % 4) / 4;
      const t = (.4 * depth + .6 * depth * depth) * 1.05;
      const scale = .62 + 2.3 * t;
      const x = Math.round(station + span * t);
      const top = Math.round(y(t));
      ctx.globalAlpha = Math.min(1, t * 40);
      cabin.forEach((row, r) => {
        for (let c = 0; c < row.length; c++) {
          if (row[c] === ' ') continue;
          const start = Math.round((c - 7) * scale);
          const end = Math.round((c - 6) * scale);
          const offset = Math.round(r * scale);
          box(x + start, top + offset, end - start, Math.round((r + 1) * scale) - offset, colors[row[c]]);
        }
      });
    }
    ctx.globalAlpha = 1;
  }

  let time = 0;
  let px = 0, py = 0, targetX = 0, targetY = 0;
  let lights: ReturnType<typeof windowsOf> = [];

  // Pointer positions are transformed back into the cropped panorama's coordinates.
  const sparks: { x: number; y: number; born: number; vx: number; vy: number }[] = [];
  let lastSpark = -1;
  function sparkle(event: PointerEvent, burst: boolean) {
    if (paused || event.target !== hero || (!burst && time - lastSpark < .075)) return;
    const bounds = canvas.getBoundingClientRect();
    const x = (event.clientX - bounds.left) * width / bounds.width;
    const y = (event.clientY - bounds.top) * height / bounds.height;
    if (y < 0 || y > height) return;
    lastSpark = time;
    for (let i = 0; i < (burst ? 9 : 1); i++) {
      const angle = Math.random() * 2 * Math.PI;
      const speed = burst ? 48 + 80 * Math.random() : 25;
      sparks.push({ x, y, born: time, vx: Math.sin(angle) * speed, vy: Math.cos(angle) * speed - 20 });
    }
  }

  function drawStars() {
    for (const star of stars) {
      const {size, phase} = star;
      const x = star.x + px * size;
      const y = star.y + py * size;
      const pulse = .5 + .5 * Math.sin(time * 1.4 + phase);
      ctx.globalAlpha = .14 + .64 * pulse;
      box(x, y, size, size, '#beffde');
      if (size === 3 && pulse > .62) {
        ctx.globalAlpha = pulse - .52;
        box(x - 3, y + 1, 9, 1, '#6fffb5');
        box(x + 1, y - 3, 1, 9, '#6fffb5');
      }
    }
    const meteor = (time + 8) % 11;
    if (meteor < 1.45) {
      const x = 1250 + (Math.floor((time + 8) / 11) % 3) * 142 - meteor * 242;
      for (let i = 0; i < 42; i++) {
        ctx.globalAlpha = Math.sin(meteor / 1.45 * Math.PI) * (1 - i / 42);
        box(x + 3 * i, 78 + meteor * 112 - i * 1.4, 3, i < 2 ? 3 : 1, '#c6ffdc');
      }
    }
  }

  // A small flock crosses the ridge in daylight.
  function drawBirds() {
    const progress = ((time + 11) % 35) / 30;
    if (progress >= 1) return;
    const x = width + 15 - progress * 875;
    const y = 179 + 28 * Math.sin(5 * progress);
    const shade = phase === 'dia' ? '#082d3e' : '#191738';
    ctx.globalAlpha = .85 * Math.min(1, (1 - progress) * 6);
    for (const [dx, dy, size] of [[0, 0, 2], [38, -15, 1.6], [57, 13, 1.3]]) {
      const top = y + dy + 3 * Math.sin(time * 1.9 + dy);
      const wing = Math.round(2 * Math.cos(time * 4.2 + dx * .12)) - 1;
      box(x + dx - 2, top, 5, 2, shade);
      for (const side of [-1, 1]) {
        for (let j = 1; j < 5; j++) {
          const lift = Math.round((j / 4) * wing) - (j < 4 ? 1 : 0);
          box(x + dx + side * (1 + j * size) - 1, top + lift * size, 2, 2, shade);
        }
      }
    }
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);
    if (phase === 'noche') drawStars();
    else drawBirds();
    for (const light of lights) {
      const wave = Math.sin(light.phase + light.speed * time);
      ctx.globalAlpha = Math.abs(wave) ** 4 * (phase === 'noche' ? .84 : .5);
      box(light.x - 1, light.y - 1, 4, 4, wave > 0 ? '#ffed81' : '#153226');
    }
    ctx.globalAlpha = 1;
    cable(time);
    while (sparks.length && time - sparks[0].born > .65) sparks.shift();
    for (const spark of sparks) {
      const age = time - spark.born;
      const x = spark.x + spark.vx * age;
      const y = spark.y + spark.vy * age;
      const size = age < .24 ? 3 : 1;
      ctx.globalAlpha = .85 * (1 - age / .65);
      box(x - size, y, 2 * size + 1, 1, '#a9ffd3');
      box(x, y - size, 1, 2 * size + 1, '#a9ffd3');
      box(x - 1, y - 1, 3, 3, '#dbffe3');
    }
    if (phase === 'noche') drawFireflies();
    ctx.globalAlpha = 1;
  }

  function drawFireflies() {
    for (let i = 0; i < 20; i++) {
      const step = (time * .11 + i / 20) % 1;
      const x = 1170 + (i * 137) % 558 + 12 * Math.sin(step * 8 + i);
      ctx.globalAlpha = .65 * Math.sin(step * Math.PI) ** 2;
      box(x, 820 - step * (180 + i * 8), 3, 3, '#adff93');
    }
  }

  function prepare() {
    lights = phase === 'dia' ? [] : windowsOf(image);
    draw();
  }
  if (image.complete && image.naturalWidth) prepare();
  else image.addEventListener('load', prepare, {once: true});

  let paused = true, visible = true, frame = 0, last = 0;
  function tick(now: number) {
    frame = requestAnimationFrame(tick);
    const elapsed = Math.min(64, now - last);
    if (elapsed < 32) return;
    last = now;
    time += elapsed / 1000;
    px += (targetX - px) * .09;
    py += (targetY - py) * .09;
    world.style.transform = 'translate(' + px.toFixed(2) + 'px,' + py.toFixed(2) + 'px)';
    draw();
  }
  function sync() {
    cancelAnimationFrame(frame);
    if (!paused && visible && !document.hidden) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }
  hero.addEventListener('pointerdown', e => {
    if (e.button === 0) sparkle(e, true);
  });
  hero.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || paused) return;
    sparkle(e, false);
    targetX = (e.clientX / window.innerWidth - .5) * -12;
    targetY = (e.clientY / window.innerHeight - .5) * -9;
  });
  hero.addEventListener('pointerleave', () => { targetX = targetY = 0; });
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(hero);
  document.addEventListener('visibilitychange', sync);
  return {
    pause(value: boolean) { paused = value; sync(); },
    setPhase(value: Phase, next: HTMLImageElement) {
      phase = value;
      image = next;
      prepare();
    },
  };
}
