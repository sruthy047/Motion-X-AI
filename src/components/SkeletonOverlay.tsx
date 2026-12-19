import { useEffect, useRef } from 'react';
import type { TrackedPose } from '../types';
import { SKELETON_CONNECTIONS } from '../utils/poseNormalization';

interface SkeletonOverlayProps {
  poseRef: React.MutableRefObject<TrackedPose>;
  width: number;
  height: number;
  confidenceThreshold: number;
  showSkeleton: boolean;
  showHandTrails?: boolean;
  reducedMotion?: boolean;
  accentColor?: string;
}

interface TrailPoint {
  x: number;
  y: number;
  life: number;
}

export function SkeletonOverlay({
  poseRef,
  width,
  height,
  confidenceThreshold,
  showSkeleton,
  showHandTrails = true,
  reducedMotion = false,
  accentColor = '#00FFD5',
}: SkeletonOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const leftTrailRef = useRef<TrailPoint[]>([]);
  const rightTrailRef = useRef<TrailPoint[]>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.floor(width * dpr));
    canvas.height = Math.max(1, Math.floor(height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let rafId = 0;

    const drawTrail = (trail: TrailPoint[]) => {
      if (trail.length < 2) return;
      for (let i = 1; i < trail.length; i++) {
        const p0 = trail[i - 1];
        const p1 = trail[i];
        const alpha = p1.life * 0.55;
        ctx.beginPath();
        ctx.moveTo(p0.x * width, p0.y * height);
        ctx.lineTo(p1.x * width, p1.y * height);
        ctx.strokeStyle = `rgba(0, 255, 213, ${alpha})`;
        ctx.lineWidth = Math.max(1.5, p1.life * 8);
        ctx.lineCap = 'round';
        ctx.stroke();
      }
    };

    const render = (now: number) => {
      ctx.clearRect(0, 0, width, height);

      const pose = poseRef.current;
      if (pose && pose.keypoints.length > 0) {
        // Update hand energy trails
        if (showHandTrails && !reducedMotion) {
          const lw = pose.map.left_wrist;
          const rw = pose.map.right_wrist;

          if (lw && lw.score >= confidenceThreshold) {
            leftTrailRef.current.push({ x: lw.x, y: lw.y, life: 1 });
          }
          if (rw && rw.score >= confidenceThreshold) {
            rightTrailRef.current.push({ x: rw.x, y: rw.y, life: 1 });
          }

          leftTrailRef.current = leftTrailRef.current
            .map((p) => ({ ...p, life: p.life - 0.085 }))
            .filter((p) => p.life > 0)
            .slice(-14);
          rightTrailRef.current = rightTrailRef.current
            .map((p) => ({ ...p, life: p.life - 0.085 }))
            .filter((p) => p.life > 0)
            .slice(-14);

          ctx.save();
          ctx.shadowBlur = 14;
          ctx.shadowColor = accentColor;
          drawTrail(leftTrailRef.current);
          drawTrail(rightTrailRef.current);
          ctx.restore();
        }

        if (showSkeleton) {
          const pulsePhase = (now * 0.0018) % 1;

          // Draw connecting skeleton lines with neon glow & energy pulses
          ctx.save();
          ctx.lineCap = 'round';
          for (const [startName, endName] of SKELETON_CONNECTIONS) {
            const a = pose.map[startName];
            const b = pose.map[endName];
            if (!a || !b) continue;
            if (a.score < confidenceThreshold || b.score < confidenceThreshold) continue;

            const ax = a.x * width;
            const ay = a.y * height;
            const bx = b.x * width;
            const by = b.y * height;
            const linkAlpha = Math.min(1, ((a.score + b.score) / 2) * 1.15);

            ctx.beginPath();
            ctx.moveTo(ax, ay);
            ctx.lineTo(bx, by);
            ctx.strokeStyle = `rgba(0, 255, 213, ${0.42 * linkAlpha})`;
            ctx.lineWidth = 4;
            ctx.shadowBlur = 16;
            ctx.shadowColor = accentColor;
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(ax, ay);
            ctx.lineTo(bx, by);
            ctx.strokeStyle = `rgba(220, 255, 249, ${0.88 * linkAlpha})`;
            ctx.lineWidth = 1.6;
            ctx.shadowBlur = 0;
            ctx.stroke();

            // Traveling energy pulse along primary limb connections
            if (!reducedMotion && linkAlpha > 0.45) {
              const px = ax + (bx - ax) * pulsePhase;
              const py = ay + (by - ay) * pulsePhase;
              ctx.beginPath();
              ctx.arc(px, py, 2.4, 0, Math.PI * 2);
              ctx.fillStyle = `rgba(255, 255, 255, ${0.72 * linkAlpha})`;
              ctx.fill();
            }
          }
          ctx.restore();

          // Draw all 17 keypoints above confidence threshold
          for (const kp of pose.keypoints) {
            if (kp.score < confidenceThreshold) continue;
            const x = kp.x * width;
            const y = kp.y * height;
            const isWrist = kp.name === 'left_wrist' || kp.name === 'right_wrist';
            const radius = isWrist ? 7.5 : 4.5;
            const alpha = Math.min(1, kp.score * 1.18);

            ctx.save();
            ctx.shadowBlur = isWrist ? 22 : 12;
            ctx.shadowColor = accentColor;

            // Outer translucent ring
            ctx.beginPath();
            ctx.arc(x, y, radius + 3.5, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(0, 255, 213, ${0.48 * alpha})`;
            ctx.lineWidth = isWrist ? 2 : 1.2;
            ctx.stroke();

            // Core glowing dot
            ctx.beginPath();
            ctx.arc(x, y, radius, 0, Math.PI * 2);
            ctx.fillStyle = isWrist
              ? `rgba(235, 255, 251, ${alpha})`
              : `rgba(0, 255, 213, ${alpha})`;
            ctx.fill();
            ctx.restore();
          }
        }
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [
    poseRef,
    width,
    height,
    confidenceThreshold,
    showSkeleton,
    showHandTrails,
    reducedMotion,
    accentColor,
  ]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width, height }}
      className="pointer-events-none absolute inset-0 z-10"
    />
  );
}
