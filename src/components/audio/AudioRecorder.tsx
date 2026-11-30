"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, Square } from "lucide-react";

interface AudioRecorderProps {
  onComplete: (recording: Blob) => void | Promise<void>;
  disabled?: boolean;
}

type RecorderState = "idle" | "recording" | "processing";

function supportedMimeType() {
  if (typeof MediaRecorder === "undefined") return "";
  return ["audio/webm;codecs=opus", "audio/mp4", "audio/webm", "audio/ogg;codecs=opus"].find((type) => MediaRecorder.isTypeSupported(type)) ?? "";
}

function formatTime(seconds: number) {
  const minutes = Math.floor(seconds / 60).toString().padStart(2, "0");
  return `${minutes}:${(seconds % 60).toString().padStart(2, "0")}`;
}

export function AudioRecorder({ onComplete, disabled = false }: AudioRecorderProps) {
  const [state, setState] = useState<RecorderState>("idle");
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const contextRef = useRef<AudioContext | null>(null);
  const frameRef = useRef<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startedAtRef = useRef(0);

  useEffect(() => () => {
    if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
    if (timerRef.current) clearInterval(timerRef.current);
    streamRef.current?.getTracks().forEach((track) => track.stop());
    void contextRef.current?.close();
  }, []);

  function drawWaveform(analyser: AnalyserNode) {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    const values = new Uint8Array(analyser.fftSize);
    const draw = () => {
      analyser.getByteTimeDomainData(values);
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.beginPath();
      context.lineWidth = 3;
      context.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue("--brand-coral").trim() || "#E8614A";
      const sliceWidth = canvas.width / values.length;
      let x = 0;
      for (let i = 0; i < values.length; i += 1) {
        const y = (values[i] / 255) * canvas.height;
        if (i === 0) context.moveTo(x, y);
        else context.lineTo(x, y);
        x += sliceWidth;
      }
      context.stroke();
      frameRef.current = requestAnimationFrame(draw);
    };
    draw();
  }

  async function startRecording() {
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setError("Dein Browser unterstützt keine Audio-Aufnahme. Du kannst stattdessen eine Textantwort verfassen.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const mimeType = supportedMimeType();
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (event) => { if (event.data.size > 0) chunks.push(event.data); };
      recorder.onerror = () => setError("Die Aufnahme wurde unterbrochen. Bitte versuche es erneut.");
      recorder.onstop = async () => {
        if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
        if (timerRef.current) clearInterval(timerRef.current);
        stream.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        await contextRef.current?.close();
        contextRef.current = null;
        const recording = new Blob(chunks, { type: recorder.mimeType || "audio/webm" });
        setState("idle");
        if (recording.size > 0) await onComplete(recording);
      };
      const audioContext = new AudioContext();
      contextRef.current = audioContext;
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 256;
      audioContext.createMediaStreamSource(stream).connect(analyser);
      drawWaveform(analyser);
      recorderRef.current = recorder;
      recorder.start(250);
      startedAtRef.current = Date.now();
      setElapsed(0);
      timerRef.current = setInterval(() => setElapsed(Math.floor((Date.now() - startedAtRef.current) / 1000)), 500);
      setState("recording");
    } catch (cause) {
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      const name = cause instanceof DOMException ? cause.name : "";
      setError(name === "NotAllowedError" ? "Bitte erlaube den Mikrofonzugriff, um aufzunehmen." : "Das Mikrofon konnte nicht gestartet werden. Du kannst stattdessen Text eingeben.");
    }
  }

  function stopRecording() {
    if (recorderRef.current?.state === "recording") {
      setState("processing");
      recorderRef.current.stop();
    }
  }

  return (
    <div className="space-y-3 rounded-xl border border-stone-200 bg-stone-50 p-4">
      <div className="flex flex-wrap items-center gap-3">
        {state === "idle" ? (
          <button type="button" disabled={disabled} onClick={startRecording} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-coral px-4 py-2 text-sm font-semibold text-white hover:bg-coral/90 disabled:opacity-50"><Mic size={18} aria-hidden="true" />Aufnahme starten</button>
        ) : state === "recording" ? (
          <button type="button" onClick={stopRecording} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"><Square size={15} fill="currentColor" aria-hidden="true" />Stopp &amp; speichern</button>
        ) : <p role="status" className="text-sm font-medium text-stone-600">Aufnahme wird verarbeitet …</p>}
        {state === "recording" && <span role="timer" className="font-mono text-sm tabular-nums text-stone-700">● {formatTime(elapsed)}</span>}
      </div>
      <canvas ref={canvasRef} width={640} height={96} aria-label="Live-Waveform der Aufnahme" className={`h-20 w-full rounded-lg bg-white ${state === "recording" ? "" : "hidden"}`} />
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    </div>
  );
}
