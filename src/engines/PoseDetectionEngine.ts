import * as tf from '@tensorflow/tfjs';
import '@tensorflow/tfjs-backend-webgl';
import * as poseDetection from '@tensorflow-models/pose-detection';
import type { Keypoint } from '@tensorflow-models/pose-detection';

/**
 * Encapsulates TensorFlow.js WebGL setup and MoveNet SINGLEPOSE_LIGHTNING inference.
 * MoveNet outputs 17 raw body keypoints only—exercise classification and repetition
 * counting are performed separately inside ExerciseRecognitionEngine and RepetitionCounter.
 */
export class PoseDetectionEngine {
  private detector: poseDetection.PoseDetector | null = null;
  private backendName = '';

  public getBackend(): string {
    return this.backendName;
  }

  public isReady(): boolean {
    return this.detector !== null;
  }

  public async initialize(): Promise<string> {
    if (this.detector) return this.backendName;

    try {
      await tf.setBackend('webgl');
      await tf.ready();
      this.backendName = tf.getBackend() || 'webgl';
    } catch {
      await tf.setBackend('cpu');
      await tf.ready();
      this.backendName = 'cpu';
    }

    this.detector = await poseDetection.createDetector(
      poseDetection.SupportedModels.MoveNet,
      {
        modelType: poseDetection.movenet.modelType.SINGLEPOSE_LIGHTNING,
        enableSmoothing: true,
      }
    );

    return this.backendName;
  }

  public async estimateKeypoints(video: HTMLVideoElement): Promise<Keypoint[]> {
    if (!this.detector || video.readyState < 2 || video.videoWidth === 0) {
      return [];
    }
    const poses = await this.detector.estimatePoses(video, {
      flipHorizontal: false,
    });
    return poses[0]?.keypoints ?? [];
  }

  public dispose(): void {
    if (this.detector) {
      this.detector.dispose();
      this.detector = null;
    }
  }
}
