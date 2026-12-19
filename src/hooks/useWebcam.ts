import { useCallback, useEffect, useRef, useState } from 'react';

export type CameraStatus =
  | 'idle'
  | 'requesting'
  | 'active'
  | 'denied'
  | 'unavailable'
  | 'error';

export function useWebcam() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [status, setStatus] = useState<CameraStatus>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [resolution, setResolution] = useState<{ width: number; height: number } | null>(
    null
  );

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setStatus('idle');
    setResolution(null);
  }, []);

  const attachStream = useCallback(async (video: HTMLVideoElement, stream: MediaStream) => {
    video.srcObject = stream;
    video.muted = true;
    video.playsInline = true;
    try {
      await video.play();
    } catch {
      // Wait for user gesture or metadata
    }
    if (video.videoWidth > 0 && video.videoHeight > 0) {
      setResolution({ width: video.videoWidth, height: video.videoHeight });
    } else {
      video.onloadedmetadata = () => {
        setResolution({ width: video.videoWidth, height: video.videoHeight });
      };
    }
  }, []);

  const startCamera = useCallback(async () => {
    if (streamRef.current) {
      if (videoRef.current && videoRef.current.srcObject !== streamRef.current) {
        await attachStream(videoRef.current, streamRef.current);
      }
      setStatus('active');
      return true;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setStatus('unavailable');
      setErrorMessage(
        'Camera API is unavailable in this browser or context. Use HTTPS or localhost.'
      );
      return false;
    }

    setStatus('requesting');
    setErrorMessage(null);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 1280, max: 1920 },
          height: { ideal: 720, max: 1080 },
          frameRate: { ideal: 30, max: 60 },
        },
        audio: false,
      });

      streamRef.current = stream;
      if (videoRef.current) {
        await attachStream(videoRef.current, stream);
      }
      setStatus('active');
      return true;
    } catch (err) {
      const name = err instanceof DOMException ? err.name : '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setStatus('denied');
        setErrorMessage(
          'Camera permission was denied. Allow webcam access in your browser address bar and try again.'
        );
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        setStatus('unavailable');
        setErrorMessage('No webcam was detected on this device. Connect a camera to play.');
      } else {
        setStatus('error');
        setErrorMessage(
          'Unable to start the webcam. Close other apps using the camera and retry.'
        );
      }
      return false;
    }
  }, [attachStream]);

  const bindVideoElement = useCallback(
    (node: HTMLVideoElement | null) => {
      videoRef.current = node;
      if (node && streamRef.current && node.srcObject !== streamRef.current) {
        void attachStream(node, streamRef.current);
      }
    },
    [attachStream]
  );

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
    };
  }, []);

  return {
    videoRef,
    bindVideoElement,
    streamRef,
    status,
    errorMessage,
    resolution,
    startCamera,
    stopCamera,
  };
}
