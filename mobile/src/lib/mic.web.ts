// Live microphone samples in the browser (getUserMedia + Web Audio).
import { useCallback, useEffect, useRef } from "react";

export type MicStart = "ok" | "denied" | "error";
type OnSamples = (data: Float32Array, sampleRate: number) => void;

type Live = { ctx: AudioContext; media: MediaStream; node: ScriptProcessorNode; src: MediaStreamAudioSourceNode };

export function useMic(onSamples: OnSamples) {
  const cb = useRef(onSamples);
  useEffect(() => {
    cb.current = onSamples;
  }, [onSamples]);
  const live = useRef<Live | null>(null);

  const stop = useCallback(() => {
    const l = live.current;
    live.current = null;
    if (!l) return;
    l.node.onaudioprocess = null;
    l.src.disconnect();
    l.node.disconnect();
    l.media.getTracks().forEach((tr) => tr.stop());
    void l.ctx.close().catch(() => {});
  }, []);

  const start = useCallback(async (): Promise<MicStart> => {
    stop();
    let media: MediaStream;
    try {
      media = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    } catch (e) {
      return (e as Error)?.name === "NotAllowedError" ? "denied" : "error";
    }
    try {
      const ctx = new AudioContext();
      const src = ctx.createMediaStreamSource(media);
      const node = ctx.createScriptProcessor(2048, 1, 1);
      node.onaudioprocess = (ev) => cb.current(new Float32Array(ev.inputBuffer.getChannelData(0)), ctx.sampleRate);
      src.connect(node);
      node.connect(ctx.destination); // the output stays silent; Chrome only runs connected nodes
      live.current = { ctx, media, node, src };
      return "ok";
    } catch {
      media.getTracks().forEach((tr) => tr.stop());
      return "error";
    }
  }, [stop]);

  useEffect(() => stop, [stop]);
  return { start, stop };
}
