// Original eight-bar loop. The user gesture creates the audio graph.
function createTrack() {
  const ctx = new AudioContext();
  const output = ctx.createGain();
  output.gain.value = 0;
  output.connect(ctx.destination);
  const filter = ctx.createBiquadFilter();
  filter.frequency.value = 1250;
  filter.connect(output);
  const echo = ctx.createDelay();
  const level = ctx.createGain();
  echo.delayTime.value = 0.57;
  level.gain.value = 0.23;
  filter.connect(echo).connect(level).connect(output);
  level.connect(echo);

  const beat = 60 / 78;
  const harmony = [
    [38, 54, 57, 61, 64], [37, 52, 57, 59, 64],
    [35, 50, 54, 57, 61], [31, 50, 54, 57, 59],
    [38, 54, 57, 61, 64], [37, 52, 56, 59, 64],
    [31, 50, 54, 57, 59], [33, 52, 55, 59, 62],
  ];
  const melody = [
    [0, 76, 0, 73, 0, 0, 69, 0], [0, 0, 71, 0, 0, 69, 0, 0],
    [0, 66, 0, 0, 69, 0, 73, 0], [71, 0, 0, 0, 0, 0, 69, 0],
    [0, 76, 0, 73, 0, 78, 0, 76], [0, 0, 0, 0, 71, 0, 73, 0],
    [0, 69, 0, 0, 0, 66, 0, 0], [64, 0, 0, 0, 0, 0, 0, 0],
  ];

  function note(midi: number, at: number, type: OscillatorType, volume: number, length: number) {
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.value = 440 * 2 ** ((midi - 69) / 12);
    gain.gain.setValueAtTime(.0001, at);
    gain.gain.exponentialRampToValueAtTime(volume, at + .035);
    gain.gain.exponentialRampToValueAtTime(.0001, at + length);
    oscillator.connect(gain).connect(filter);
    oscillator.start(at);
    oscillator.stop(at + length + .02);
  }

  let step = 0;
  let next = ctx.currentTime + .04;
  function schedule() {
    if (ctx.state !== 'running') return;
    next = Math.max(next, ctx.currentTime);
    while (next < ctx.currentTime + .24) {
      const bar = Math.floor(step / 8);
      const index = step % 8;
      const chord = harmony[bar];
      if (index === 0) note(chord[0], next, 'sine', .15, 4.2);
      if (index % 2 === 0) note(chord[index / 2 + 1], next, 'triangle', .075, 3);
      if (melody[bar][index]) note(melody[bar][index], next, 'square', .018, 1.45);
      step = (step + 1) % (8 * harmony.length);
      next += beat / 2;
    }
  }
  let interval = 0;
  let suspendTimeout = 0;
  return (on: boolean) => {
    clearTimeout(suspendTimeout);
    clearInterval(interval);
    if (on) {
      void ctx.resume();
      output.gain.setTargetAtTime(.56, ctx.currentTime, .14);
      interval = window.setInterval(schedule, 100);
      schedule();
    } else {
      output.gain.setTargetAtTime(0, ctx.currentTime, .035);
      suspendTimeout = window.setTimeout(() => ctx.suspend(), 220);
    }
  };
}

export function enableMusic(button: HTMLButtonElement) {
  if (!window.AudioContext) return;
  let track: ReturnType<typeof createTrack> | undefined;
  button.hidden = false;
  button.addEventListener('click', () => {
    track ??= createTrack();
    const on = button.classList.toggle('active');
    button.title = on ? 'Silenciar música' : 'Activar música';
    button.setAttribute('aria-label', button.title);
    track(on);
  });
  document.addEventListener('visibilitychange', () => {
    if (button.classList.contains('active')) track?.(!document.hidden);
  });
}
