"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { SPEECH_MESSAGES, type SpeechMessages } from "@/i18n/speech";
import {
  isSupported,
  onVoicesChanged,
  pause,
  resume,
  speak,
  stop,
  type SpeechSynthesisLike,
} from "@/lib/client/speech";
import type { Lang } from "@/lib/types";

type PlaybackStatus = "idle" | "playing" | "paused";

export type SpeakButtonProps = {
  text: string;
  lang: Lang;
  labels?: SpeechMessages;
  synth?: SpeechSynthesisLike | null;
};

const TOUCH_TARGET_STYLE = { minHeight: 44, minWidth: 44 } as const;

// Một nơi xét "máy có giọng cho ngôn ngữ này không", để màn có nhiều nút nghe chỉ báo thiếu giọng một lần.
export function useVoiceSupported(lang: Lang): boolean {
  const synth = typeof window !== "undefined" ? ((window.speechSynthesis as SpeechSynthesisLike | undefined) ?? null) : null;
  const subscribe = useCallback((onStoreChange: () => void) => onVoicesChanged(onStoreChange, synth), [synth]);
  return useSyncExternalStore(subscribe, () => isSupported(lang, synth), () => false);
}

export function VoiceNotice({ lang }: { lang: Lang }) {
  const supported = useVoiceSupported(lang);
  return supported ? null : (
    <p className="notice info" role="status">
      {SPEECH_MESSAGES[lang].unsupported}
    </p>
  );
}

export function SpeakButton({ text, lang, labels, synth }: SpeakButtonProps) {
  const t = labels ?? SPEECH_MESSAGES[lang];
  const resolvedSynth =
    synth !== undefined
      ? synth
      : typeof window !== "undefined"
        ? ((window.speechSynthesis as SpeechSynthesisLike | undefined) ?? null)
        : null;

  const subscribe = useCallback(
    (onStoreChange: () => void) => onVoicesChanged(onStoreChange, resolvedSynth),
    [resolvedSynth],
  );
  const supported = useSyncExternalStore(
    subscribe,
    () => isSupported(lang, resolvedSynth),
    () => false,
  );

  const [playback, setPlayback] = useState<{ lang: Lang; status: PlaybackStatus }>({
    lang,
    status: "idle",
  });
  const status: PlaybackStatus = playback.lang === lang ? playback.status : "idle";

  useEffect(() => {
    return () => {
      stop(resolvedSynth);
    };
  }, [resolvedSynth, lang]);

  if (!supported) {
    return <p className="muted reason">{t.unsupported}</p>;
  }

  function handlePlay() {
    const started = speak(text, lang, {
      synth: resolvedSynth,
      onEnd: () => setPlayback({ lang, status: "idle" }),
      onError: () => setPlayback({ lang, status: "idle" }),
    });
    if (started) {
      setPlayback({ lang, status: "playing" });
    }
  }

  function handlePause() {
    pause(resolvedSynth);
    setPlayback({ lang, status: "paused" });
  }

  function handleResume() {
    resume(resolvedSynth);
    setPlayback({ lang, status: "playing" });
  }

  function handleStop() {
    stop(resolvedSynth);
    setPlayback({ lang, status: "idle" });
  }

  return (
    <div className="playbar" role="group" aria-label={t.groupLabel}>
      {status === "idle" && (
        <button
          type="button"
          className="btn secondary"
          style={TOUCH_TARGET_STYLE}
          onClick={handlePlay}
        >
          <span aria-hidden="true">🔊</span> {t.play}
        </button>
      )}
      {status === "playing" && (
        <div className="group">
          <button
            type="button"
            className="btn secondary"
            style={TOUCH_TARGET_STYLE}
            onClick={handlePause}
          >
            <span aria-hidden="true">⏸</span> {t.pause}
          </button>
          <button
            type="button"
            className="btn secondary"
            style={TOUCH_TARGET_STYLE}
            onClick={handleStop}
          >
            <span aria-hidden="true">■</span> {t.stop}
          </button>
        </div>
      )}
      {status === "paused" && (
        <div className="group">
          <button
            type="button"
            className="btn secondary"
            style={TOUCH_TARGET_STYLE}
            onClick={handleResume}
          >
            <span aria-hidden="true">▶</span> {t.resume}
          </button>
          <button
            type="button"
            className="btn secondary"
            style={TOUCH_TARGET_STYLE}
            onClick={handleStop}
          >
            <span aria-hidden="true">■</span> {t.stop}
          </button>
        </div>
      )}
    </div>
  );
}
