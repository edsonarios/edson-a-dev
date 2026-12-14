// The clock and the panorama both use local time in La Paz.
export const phases = [
  { id: 'amanecer', label: 'Amanecer', start: 5 },
  { id: 'dia', label: 'Día', start: 7 },
  { id: 'atardecer', label: 'Atardecer', start: 17 },
  { id: 'noche', label: 'Noche', start: 19 },
] as const;

export type Phase = (typeof phases)[number]['id'];

const formatter = new Intl.DateTimeFormat('es-BO', {
  timeZone: 'America/La_Paz',
  hourCycle: 'h23',
  hour: '2-digit',
  minute: '2-digit',
});

export function timeInLaPaz(now: Date) {
  const parts = formatter.formatToParts(now);
  const hour = parts.find(part => part.type === 'hour')!.value;
  const minute = parts.find(part => part.type === 'minute')!.value;
  let phase: Phase = 'noche';
  for (const period of phases) {
    if (Number(hour) < period.start) break;
    phase = period.id;
  }
  return { clock: hour + ':' + minute, phase };
}
