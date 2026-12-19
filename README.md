# MotionX AI – Fitness Arena

MotionX AI is a real-time, browser-based AI exercise recognition and workout platform powered by **TensorFlow.js**, **MoveNet Lightning** (`SINGLEPOSE_LIGHTNING`), and a modular rule-based temporal exercise classifier with state-machine repetition counting.

## Important Technical Note

MoveNet Lightning detects 17 body keypoints (nose, eyes, ears, shoulders, elbows, wrists, hips, knees, ankles)—it does not output exercise labels directly. MotionX AI separates keypoint extraction (`PoseDetectionEngine`) from exercise classification (`ExerciseRecognitionEngine`) and repetition counting (`RepetitionCounter`). A pluggable `ExerciseClassifier` interface is provided so a trained temporal neural model can be added later without changing the session UI.

## Workout Modes

1. **Free Mode**: Open-duration workout with no manual exercise selection. Automatically identifies exercises, switches seamlessly, and maintains separate repetition counts for every movement.
2. **30-Second Challenge**: 3-second countdown followed by a 30-second controlled-tempo session across all supported exercises, with per-exercise breakdowns, recognition confidence estimates, and personal best tracking.
3. **Workout Routine**: Five guided standing bodyweight plans—**Leg Day**, **Shoulder Day**, **Arm Day**, **Core Strength**, and **Full Body Blast Cardio**—with routine preview, adjustable rep targets, rest timers, skip, and repeat controls.

## Supported Exercise Reliability Notes

- **High reliability (standard front webcam)**: Bodyweight Squats, Standing Knee Raises, Lateral Raises, Shoulder Press, Bicep Curls, Alternating Bicep Curls, Standing Arm Raises, Standing Knee-to-Elbow Crunches, Standing Cross-Body Crunches, Standing Side Bends, Marching in Place, Low-Impact Step Jacks, Alternating Side Steps.
- **Moderate / angle-assisted**: Alternating Reverse Lunges, Side Lunges, Front Raises, Arm Circles, Standing Reverse Fly, Standing Tricep Extensions, Standing Torso Twists, Standing Cross-Body Knee Raises, Alternating Forward Punches.
- **Camera-position dependent**: Standing Calf Raises (ankles visible), Standing Leg Curls (side angle helps), Shoulder Rolls (close lighting), Wall Push-ups (side profile recommended).

## Local Development

```bash
npm install
npm run dev
```

## Webcam Privacy

- Camera permission is requested only after selecting a mode and clicking **Enable Camera**.
- All inference runs locally in your browser using WebGL. No video frames or recordings are ever uploaded or stored.
- Workout history, weekly activity, personal bests, and achievements are saved solely in `localStorage`.

## Cloudflare Pages Deployment

Pre-configured with `public/_redirects` (SPA routing) and `public/_headers` (camera permissions policy):

- **Build command**: `npm run build`
- **Build output directory**: `dist`

Cloudflare Pages serves over HTTPS automatically, satisfying browser `getUserMedia()` security requirements.
