const KEY = 'linewatch.sound';

let context: AudioContext | undefined;

export const isSoundEnabled = () => localStorage.getItem(KEY) === 'on';
export const setSoundEnabled = (on: boolean) => localStorage.setItem(KEY, on ? 'on' : 'off');

/**
 * Two short tones synthesized with Web Audio: no audio files to load. Browsers allow sound only
 * after a user gesture, which is why sound is off until the operator turns it on.
 */
export function playAlarm(): void {
  if (!isSoundEnabled()) return;
  context ??= new AudioContext();
  const now = context.currentTime;
  [0, 0.22].forEach((offset, i) => {
    const osc = context!.createOscillator();
    const gain = context!.createGain();
    osc.type = 'square';
    osc.frequency.value = i === 0 ? 880 : 660;
    gain.gain.setValueAtTime(0.0001, now + offset);
    gain.gain.exponentialRampToValueAtTime(0.08, now + offset + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.18);
    osc.connect(gain).connect(context!.destination);
    osc.start(now + offset);
    osc.stop(now + offset + 0.2);
  });
}
