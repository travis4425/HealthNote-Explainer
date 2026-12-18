import type { Lang } from "@/lib/types";

export type SpeechVoiceLike = Pick<SpeechSynthesisVoice, "lang" | "name" | "localService">;

export type SpeechSynthesisLike = {
  getVoices: () => SpeechVoiceLike[];
  speak: (utterance: SpeechSynthesisUtterance) => void;
  pause: () => void;
  resume: () => void;
  cancel: () => void;
  addEventListener?: (type: string, listener: EventListenerOrEventListenerObject) => void;
  removeEventListener?: (type: string, listener: EventListenerOrEventListenerObject) => void;
};

export type SpeakCallbacks = {
  onEnd?: () => void;
  onError?: () => void;
};

const BCP47_BY_LANG: Record<Lang, readonly string[]> = {
  vi: ["vi-vn"],
  en: ["en-us", "en-gb"],
  zh: ["zh-cn"],
  es: ["es-es"],
  ja: ["ja-jp"],
};

const FEMALE_NAME_HINT =
  /(?:^|[^a-z])(female|woman|girl|linh|lan|mai|my|hoai|ngoc|huong|chi|samantha|victoria|karen|kathy|kate|serena|susan|zira|hazel|jenny|aria|ava|allison|emma|amy|libby|sonia|tingting|ting-ting|meijia|sinji|xiaoxiao|xiaoyi|huihui|yaoyao|kyoko|haruka|nanami|sayaka|ayumi|monica|paulina|helena|laura|elena|lucia|paloma|marisol)(?:$|[^a-z])/i;

const LOWER_PITCH = 0.9;

function defaultSynth(): SpeechSynthesisLike | null {
  if (typeof window === "undefined") return null;
  return (window.speechSynthesis as SpeechSynthesisLike | undefined) ?? null;
}

function normalizeTag(tag: string): string {
  return tag.trim().replace(/_/g, "-").toLowerCase();
}

function matchesTag(voiceLang: string, targetTag: string): boolean {
  const norm = normalizeTag(voiceLang);
  return norm === targetTag || norm.startsWith(`${targetTag}-`);
}

function createUtterance(text: string): SpeechSynthesisUtterance {
  if (typeof SpeechSynthesisUtterance !== "undefined") {
    return new SpeechSynthesisUtterance(text);
  }
  return {
    text,
    lang: "",
    voice: null,
    pitch: 1,
    rate: 1,
    volume: 1,
    onend: null,
    onerror: null,
  } as unknown as SpeechSynthesisUtterance;
}

/** Pick the best local-only browser voice for a given app language. */
export function pickVoice(lang: Lang, synth: SpeechSynthesisLike | null = defaultSynth()): SpeechVoiceLike | null {
  if (!synth || typeof synth.getVoices !== "function") return null;
  let voices: SpeechVoiceLike[];
  try {
    voices = synth.getVoices();
  } catch {
    return null;
  }
  const localVoices = voices.filter((v) => v && v.localService === true && typeof v.lang === "string");
  const targets = BCP47_BY_LANG[lang];
  for (const target of targets) {
    const matching = localVoices.filter((v) => matchesTag(v.lang, target));
    if (matching.length === 0) continue;
    const female = matching.find((v) => FEMALE_NAME_HINT.test(v.name ?? ""));
    return female ?? matching[0];
  }
  return null;
}

/** Return true only when speechSynthesis exists and has at least one local voice for lang. */
export function isSupported(lang: Lang, synth: SpeechSynthesisLike | null = defaultSynth()): boolean {
  return pickVoice(lang, synth) !== null;
}

function isSynthLike(value: unknown): value is SpeechSynthesisLike {
  return typeof value === "object" && value !== null && "getVoices" in value && "speak" in value;
}

/** Speak text aloud using a local browser voice; never logs or sends text over network. */
export function speak(
  text: string,
  lang: Lang,
  synthOrOpts?: SpeechSynthesisLike | null | ({ synth?: SpeechSynthesisLike | null } & SpeakCallbacks),
): boolean {
  const opts: { synth?: SpeechSynthesisLike | null } & SpeakCallbacks = isSynthLike(synthOrOpts)
    ? { synth: synthOrOpts }
    : (synthOrOpts ?? {});
  const synth = "synth" in opts ? (opts.synth ?? null) : defaultSynth();
  if (!synth || !text.trim()) return false;
  const voice = pickVoice(lang, synth);
  if (!voice) return false;

  synth.cancel();
  const utterance = createUtterance(text);
  utterance.voice = voice as SpeechSynthesisVoice;
  utterance.lang = voice.lang;
  utterance.pitch = LOWER_PITCH;
  if (opts.onEnd) utterance.onend = opts.onEnd;
  if (opts.onError) utterance.onerror = opts.onError;
  synth.speak(utterance);
  return true;
}

export function pause(synth: SpeechSynthesisLike | null = defaultSynth()): void {
  synth?.pause();
}

export function resume(synth: SpeechSynthesisLike | null = defaultSynth()): void {
  synth?.resume();
}

export function stop(synth: SpeechSynthesisLike | null = defaultSynth()): void {
  synth?.cancel();
}

/** Subscribe to late-loading browser voices (`voiceschanged`). Returns an unsubscribe function. */
export function onVoicesChanged(
  listener: () => void,
  synth: SpeechSynthesisLike | null = defaultSynth(),
): () => void {
  if (!synth?.addEventListener) return () => {};
  synth.addEventListener("voiceschanged", listener);
  return () => {
    synth.removeEventListener?.("voiceschanged", listener);
  };
}

/** Create a speech controller bound to a specific SpeechSynthesisLike instance (for tests or components). */
export function createSpeech(...args: [synth?: SpeechSynthesisLike | null]) {
  const hasArg = args.length > 0;
  const resolve = () => (hasArg ? (args[0] ?? null) : defaultSynth());
  return {
    pickVoice: (lang: Lang) => pickVoice(lang, resolve()),
    isSupported: (lang: Lang) => isSupported(lang, resolve()),
    speak: (text: string, lang: Lang, callbacks?: SpeakCallbacks) =>
      speak(text, lang, { synth: resolve(), ...callbacks }),
    pause: () => pause(resolve()),
    resume: () => resume(resolve()),
    stop: () => stop(resolve()),
    onVoicesChanged: (listener: () => void) => onVoicesChanged(listener, resolve()),
  };
}
