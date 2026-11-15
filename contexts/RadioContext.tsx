"use client";

import { createContext, useContext, useRef, useState, useCallback, useEffect, type ReactNode } from "react";
import { RadioPlayback } from "@/lib/radioPlayback";

const STREAM_URL = "https://global.citrus3.com:8164/stream";

interface NowPlaying {
  title: string;
  artist: string;
}

interface RadioContextType {
  playing: boolean;
  loading: boolean;
  active: boolean;
  volume: number;
  nowPlaying: NowPlaying | null;
  toggle: () => void;
  stop: () => void;
  setVolume: (v: number) => void;
}

const RadioContext = createContext<RadioContextType>({
  playing: false,
  loading: false,
  active: false,
  volume: 1,
  nowPlaying: null,
  toggle: () => {},
  stop: () => {},
  setVolume: () => {},
});

export function RadioProvider({ children }: { children: ReactNode }) {
  const playbackRef = useRef<RadioPlayback | null>(null);
  const volumeRef = useRef(1);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(false);
  const [volume, setVolumeState] = useState(1);
  const [nowPlaying, setNowPlaying] = useState<NowPlaying | null>(null);

  if (!playbackRef.current) {
    playbackRef.current = new RadioPlayback(() => new Audio(STREAM_URL), (isPlaying, isLoading) => {
      setPlaying(isPlaying);
      setLoading(isLoading);
    });
  }

  useEffect(() => () => playbackRef.current?.stop(), []);

  const setVolume = useCallback((v: number) => {
    const clamped = Math.max(0, Math.min(1, v));
    setVolumeState(clamped);
    volumeRef.current = clamped;
    playbackRef.current?.setVolume(clamped);
  }, []);

  const stop = useCallback(() => {
    playbackRef.current?.stop();
    setActive(false);
    setNowPlaying(null);
  }, []);

  const toggle = useCallback(() => {
    setActive(true);
    setNowPlaying(null);
    playbackRef.current?.toggle(volumeRef.current);
  }, []);

  useEffect(() => {
    if (!playing) return;

    let cancelled = false;

    async function fetchNowPlaying() {
      try {
        const res = await fetch("/api/now-playing");
        if (!res.ok || cancelled) return;
        const data = await res.json();
        if (!cancelled && data.title) {
          setNowPlaying({ title: data.title, artist: data.artist || "" });
        }
      } catch {}
    }

    fetchNowPlaying();
    const interval = setInterval(fetchNowPlaying, 10000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [playing]);

  return (
    <RadioContext.Provider value={{ playing, loading, active, volume, nowPlaying, toggle, stop, setVolume }}>
      {children}
    </RadioContext.Provider>
  );
}

export function useRadio() {
  return useContext(RadioContext);
}
