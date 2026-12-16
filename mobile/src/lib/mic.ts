// Live microphone samples on iOS and Android (expo-audio's PCM stream).
import { requestRecordingPermissionsAsync, setAudioModeAsync, useAudioStream } from "expo-audio";
import { useCallback, useEffect, useRef } from "react";

export type MicStart = "ok" | "denied" | "error";
type OnSamples = (data: Float32Array, sampleRate: number) => void;

export function useMic(onSamples: OnSamples) {
  const cb = useRef(onSamples);
  useEffect(() => {
    cb.current = onSamples;
  }, [onSamples]);

  const { stream } = useAudioStream({
    sampleRate: 16000,
    channels: 1,
    encoding: "float32",
    onBuffer: (b) => cb.current(new Float32Array(b.data), b.sampleRate),
  });

  const start = useCallback(async (): Promise<MicStart> => {
    try {
      const perm = await requestRecordingPermissionsAsync();
      if (!perm.granted) return "denied";
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await stream.start();
      return "ok";
    } catch {
      return "error";
    }
  }, [stream]);

  const stop = useCallback(() => {
    try {
      if (stream.isStreaming) stream.stop();
    } catch {}
    // Back to playback mode, so the spoken example comes out of the loudspeaker.
    void setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true }).catch(() => {});
  }, [stream]);

  useEffect(() => stop, [stop]);
  return { start, stop };
}
