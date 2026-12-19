import type { KeypointName, NormalizedKeypoint } from '../types';

/**
 * Exponential moving average smoother for MoveNet keypoints to suppress
 * high-frequency jitter while keeping fast workout movements responsive.
 */
export class KeypointSmoother {
  private prev: Partial<Record<KeypointName, NormalizedKeypoint>> = {};

  public smooth(
    keypoints: NormalizedKeypoint[],
    baseAlpha = 0.46
  ): NormalizedKeypoint[] {
    const next: NormalizedKeypoint[] = [];
    const nextMap: Partial<Record<KeypointName, NormalizedKeypoint>> = {};

    for (const kp of keypoints) {
      const p = this.prev[kp.name];
      if (!p || kp.score < 0.14) {
        next.push(kp);
        nextMap[kp.name] = kp;
        continue;
      }

      // Adaptive alpha: move faster when joint shifts significantly
      const dist = Math.hypot(kp.x - p.x, kp.y - p.y);
      const speedBoost = Math.min(0.32, dist * 3.8);
      const scoreWeight = kp.score > 0.45 ? 1 : 0.72;
      const alpha = Math.min(0.88, (baseAlpha + speedBoost) * scoreWeight);

      const smoothed: NormalizedKeypoint = {
        name: kp.name,
        x: p.x + (kp.x - p.x) * alpha,
        y: p.y + (kp.y - p.y) * alpha,
        score: p.score + (kp.score - p.score) * 0.55,
      };
      next.push(smoothed);
      nextMap[kp.name] = smoothed;
    }

    this.prev = nextMap;
    return next;
  }

  public reset() {
    this.prev = {};
  }
}
