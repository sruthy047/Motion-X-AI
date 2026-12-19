/**
 * Minimal ESM shim for unused @mediapipe/pose peer import inside
 * @tensorflow-models/pose-detection when bundling MoveNet with Vite/Rolldown.
 */
export class Pose {
  constructor() {
    throw new Error('MediaPipe Pose runtime is not bundled in MotionX AI. Use MoveNet.');
  }
}

export default { Pose };
