"use client";

import { useRef, useState } from "react";
import { Pause, Play } from "lucide-react";

const bars = [18, 30, 22, 42, 28, 52, 38, 24, 46, 32, 58, 40, 26, 48, 34, 62, 38, 24, 44, 30, 54, 36, 22, 46, 32, 56, 40, 26, 48, 34, 60, 38, 24, 44, 32, 52];
function timeLabel(seconds: number) {
  if (!Number.isFinite(seconds)) return "0:00";
  return `${Math.floor(seconds / 60)}:${Math.floor(seconds % 60).toString().padStart(2, "0")}`;
}

export function AudioPlayer({ src, title = "Audioaufnahme" }: { src: string; title?: string }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [current, setCurrent] = useState(0);
  const progress = duration > 0 ? current / duration : 0;

  async function togglePlayback() {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) await audio.play();
    else audio.pause();
  }

  function seek(value: string) {
    const audio = audioRef.current;
    if (!audio || duration <= 0) return;
    audio.currentTime = (Number(value) / 100) * duration;
  }

  return (
    <div className="flex items-center gap-3 rounded-xl border border-stone-200 bg-white p-3">
      <audio ref={audioRef} src={src} preload="metadata" onLoadedMetadata={(event) => setDuration(event.currentTarget.duration)} onTimeUpdate={(event) => setCurrent(event.currentTarget.currentTime)} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)} />
      <button type="button" onClick={() => void togglePlayback()} aria-label={playing ? "Aufnahme pausieren" : "Aufnahme abspielen"} className="grid size-10 shrink-0 place-items-center rounded-full bg-coral text-white hover:bg-coral/90">
        {playing ? <Pause size={18} fill="currentColor" aria-hidden="true" /> : <Play size={18} fill="currentColor" aria-hidden="true" />}
      </button>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-stone-900">{title}</p>
        <div className="relative mt-2 flex h-8 items-center justify-between gap-1" aria-hidden="true">
          {bars.map((height, index) => <span key={index} className={`w-1 flex-1 rounded-full ${index / bars.length <= progress ? "bg-coral" : "bg-coral/25"}`} style={{ height }} />)}
          <input aria-label="Wiedergabeposition" type="range" min="0" max="100" value={Math.round(progress * 100)} onChange={(event) => seek(event.target.value)} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" />
        </div>
      </div>
      <span className="shrink-0 font-mono text-xs tabular-nums text-stone-500">{timeLabel(current)} / {timeLabel(duration)}</span>
    </div>
  );
}
