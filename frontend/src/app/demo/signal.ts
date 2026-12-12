import { gaussian } from '@/shared/lib/random';

/**
 * One simulated sensor: nominal value with noise and a slow wave, plus occasional faults when the
 * value drifts towards a target and comes back (a triangle profile). Mirrors SignalModel on the backend.
 */
export class Signal {
  private faultStart = 0;
  private faultDuration = 0;

  constructor(
    private readonly nominal: number,
    private readonly noise: number,
    private readonly driftTarget: number,
    private readonly random: () => number,
  ) {}

  startFault(now: number, durationMs: number): void {
    this.faultStart = now;
    this.faultDuration = durationMs;
  }

  inFault(now: number): boolean {
    return this.faultDuration > 0 && now < this.faultStart + this.faultDuration;
  }

  next(now: number): number {
    const wave = Math.sin(now / 20_000) * this.nominal * this.noise;
    let value = this.nominal + wave + gaussian(this.random) * this.nominal * this.noise;
    if (this.inFault(now)) {
      const progress = (now - this.faultStart) / this.faultDuration;
      value += (this.driftTarget - this.nominal) * (1 - Math.abs(2 * progress - 1));
    }
    return Math.round(value * 100) / 100;
  }
}
