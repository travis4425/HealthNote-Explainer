import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { SpeakButton } from "@/app/_components/SpeakButton";
import { LANGS } from "@/i18n";
import { SPEECH_MESSAGES } from "@/i18n/speech";
import {
  createSpeech,
  isSupported,
  onVoicesChanged,
  pause,
  pickVoice,
  resume,
  speak,
  stop,
  type SpeechSynthesisLike,
  type SpeechVoiceLike,
} from "@/lib/client/speech";

function createFakeSynth(initialVoices: SpeechVoiceLike[] = []) {
  let voices = [...initialVoices];
  const listeners = new Set<() => void>();
  const spoken: SpeechSynthesisUtterance[] = [];

  const synth: SpeechSynthesisLike = {
    getVoices: vi.fn(() => voices),
    speak: vi.fn((u: SpeechSynthesisUtterance) => {
      spoken.push(u);
    }),
    pause: vi.fn(),
    resume: vi.fn(),
    cancel: vi.fn(),
    addEventListener: vi.fn((type: string, listener: EventListenerOrEventListenerObject) => {
      if (type === "voiceschanged" && typeof listener === "function") {
        listeners.add(listener as () => void);
      }
    }),
    removeEventListener: vi.fn((type: string, listener: EventListenerOrEventListenerObject) => {
      if (type === "voiceschanged" && typeof listener === "function") {
        listeners.delete(listener as () => void);
      }
    }),
  };

  return {
    synth,
    spoken,
    setVoices(next: SpeechVoiceLike[]) {
      voices = [...next];
    },
    emitVoicesChanged() {
      for (const listener of listeners) {
        listener();
      }
    },
  };
}

describe("speech library: danh sách giọng ưu tiên và không dùng mạng", () => {
  it("giọng có tên trong data/voices.json thắng giọng khác dù đứng sau", () => {
    const fake = createFakeSynth([
      { lang: "en-US", name: "FAKE_Other", localService: true },
      { lang: "en-US", name: "Microsoft Zira Desktop", localService: true },
    ]);
    speak("hello", "en", fake.synth);
    expect(fake.spoken[0].voice?.name).toBe("Microsoft Zira Desktop");
  });

  it("không giọng cục bộ thì không phát và không gọi fetch", () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const fake = createFakeSynth([{ lang: "ja-JP", name: "Kyoko", localService: false }]);
    expect(speak("こんにちは", "ja", fake.synth)).toBe(false);
    expect(fake.synth.speak).not.toHaveBeenCalled();
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });
});

describe("speech library", () => {
  it("happy: vi-VN local voice -> speak('xin chào', 'vi') calls speak once with lang vi-VN and pitch < 1", () => {
    const fake = createFakeSynth([{ lang: "vi-VN", name: "FAKE_ViMale", localService: true }]);
    const ok = speak("xin chào", "vi", fake.synth);

    expect(ok).toBe(true);
    expect(fake.synth.speak).toHaveBeenCalledTimes(1);
    expect(fake.spoken[0].lang).toBe("vi-VN");
    expect(fake.spoken[0].pitch).toBeLessThan(1);
    // Yêu cầu E04-S2 (#33): hạ một nửa cung, 2^(-1/12); trước đó là 0,9.
    expect(fake.spoken[0].pitch).toBeCloseTo(2 ** (-1 / 12), 10);
    expect(fake.spoken[0].voice?.name).toBe("FAKE_ViMale");
  });

  it("prefers female voice by name hint and maps BCP-47 languages including en-GB fallback", () => {
    const fake = createFakeSynth([
      { lang: "vi-VN", name: "FAKE_MaleVoice", localService: true },
      { lang: "vi-VN", name: "FAKE_Linh", localService: true },
      { lang: "en-GB", name: "FAKE_Serena", localService: true },
      { lang: "zh-CN", name: "FAKE_TingTing", localService: true },
      { lang: "es-ES", name: "FAKE_Monica", localService: true },
      { lang: "ja-JP", name: "FAKE_Kyoko", localService: true },
    ]);

    expect(pickVoice("vi", fake.synth)?.name).toBe("FAKE_Linh");
    expect(pickVoice("en", fake.synth)?.lang).toBe("en-GB");
    expect(pickVoice("zh", fake.synth)?.lang).toBe("zh-CN");
    expect(pickVoice("es", fake.synth)?.lang).toBe("es-ES");
    expect(pickVoice("ja", fake.synth)?.lang).toBe("ja-JP");
  });

  it("edge: non-local voice only -> isSupported false, speak does nothing; voiceschanged adds local voice -> supported", () => {
    const fake = createFakeSynth([{ lang: "vi-VN", name: "FAKE_CloudVi", localService: false }]);
    const speech = createSpeech(fake.synth);

    expect(speech.isSupported("vi")).toBe(false);
    expect(speech.speak("xin chào", "vi")).toBe(false);
    expect(fake.synth.speak).not.toHaveBeenCalled();

    let notified = 0;
    const unsubscribe = onVoicesChanged(() => {
      notified += 1;
    }, fake.synth);

    fake.setVoices([
      { lang: "vi-VN", name: "FAKE_CloudVi", localService: false },
      { lang: "vi-VN", name: "FAKE_LocalVi", localService: true },
    ]);
    fake.emitVoicesChanged();

    expect(notified).toBe(1);
    expect(speech.isSupported("vi")).toBe(true);
    expect(speech.speak("xin chào", "vi")).toBe(true);
    expect(fake.synth.speak).toHaveBeenCalledTimes(1);

    unsubscribe();
  });

  it("edge: stop() cancels; speak twice cancels the first; changing lang calls cancel", () => {
    const fake = createFakeSynth([
      { lang: "vi-VN", name: "FAKE_LocalVi", localService: true },
      { lang: "en-US", name: "FAKE_LocalEn", localService: true },
    ]);

    stop(fake.synth);
    expect(fake.synth.cancel).toHaveBeenCalledTimes(1);

    speak("xin chào", "vi", fake.synth);
    expect(fake.synth.cancel).toHaveBeenCalledTimes(2);

    speak("câu hai", "vi", fake.synth);
    expect(fake.synth.cancel).toHaveBeenCalledTimes(3);

    speak("hello", "en", fake.synth);
    expect(fake.synth.cancel).toHaveBeenCalledTimes(4);
    expect(fake.spoken[2].lang).toBe("en-US");

    pause(fake.synth);
    resume(fake.synth);
    expect(fake.synth.pause).toHaveBeenCalledTimes(1);
    expect(fake.synth.resume).toHaveBeenCalledTimes(1);
  });

  it("error: speechSynthesis undefined (SSR/old browser) -> isSupported false, no throw", () => {
    expect(isSupported("vi", undefined)).toBe(false);
    expect(pickVoice("vi", null)).toBeNull();
    expect(() => speak("xin chào", "vi", undefined)).not.toThrow();
    expect(speak("xin chào", "vi", undefined)).toBe(false);
    expect(() => pause(undefined)).not.toThrow();
    expect(() => resume(undefined)).not.toThrow();
    expect(() => stop(undefined)).not.toThrow();
    expect(() => onVoicesChanged(() => {}, undefined)).not.toThrow();
  });

  it("never auto-speaks when rendering SpeakButton and shows reason when unsupported", () => {
    const fake = createFakeSynth([{ lang: "vi-VN", name: "FAKE_LocalVi", localService: true }]);
    const html = renderToStaticMarkup(
      createElement(SpeakButton, { text: "xin chào", lang: "vi", synth: fake.synth }),
    );

    expect(fake.synth.speak).not.toHaveBeenCalled();
    expect(html).toContain(SPEECH_MESSAGES.vi.unsupported);
    expect(html).not.toContain("<button");
  });

  it("has speech labels for all 5 languages", () => {
    for (const lang of LANGS) {
      const m = SPEECH_MESSAGES[lang];
      expect(m.play.trim().length, `${lang}.play`).toBeGreaterThan(0);
      expect(m.pause.trim().length, `${lang}.pause`).toBeGreaterThan(0);
      expect(m.resume.trim().length, `${lang}.resume`).toBeGreaterThan(0);
      expect(m.stop.trim().length, `${lang}.stop`).toBeGreaterThan(0);
      expect(m.unsupported.trim().length, `${lang}.unsupported`).toBeGreaterThan(0);
      expect(m.groupLabel.trim().length, `${lang}.groupLabel`).toBeGreaterThan(0);
    }
  });
});
