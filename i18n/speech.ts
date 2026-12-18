import type { Lang } from "@/lib/types";

export type SpeechMessages = {
  groupLabel: string;
  play: string;
  pause: string;
  resume: string;
  stop: string;
  unsupported: string;
};

export const SPEECH_MESSAGES: Record<Lang, SpeechMessages> = {
  vi: {
    groupLabel: "Phát âm thanh",
    play: "Nghe",
    pause: "Tạm dừng",
    resume: "Tiếp tục",
    stop: "Dừng",
    unsupported: "Thiết bị chưa có giọng đọc cục bộ cho ngôn ngữ này.",
  },
  en: {
    groupLabel: "Audio playback",
    play: "Listen",
    pause: "Pause",
    resume: "Resume",
    stop: "Stop",
    unsupported: "No local voice is available on this device for this language.",
  },
  zh: {
    groupLabel: "语音播放",
    play: "朗读",
    pause: "暂停",
    resume: "继续",
    stop: "停止",
    unsupported: "此设备没有该语言的本地语音。",
  },
  ja: {
    groupLabel: "音声再生",
    play: "聞く",
    pause: "一時停止",
    resume: "再開",
    stop: "停止",
    unsupported: "この端末にはこの言語のローカル音声がありません。",
  },
  es: {
    groupLabel: "Reproducción de audio",
    play: "Escuchar",
    pause: "Pausar",
    resume: "Reanudar",
    stop: "Detener",
    unsupported: "No hay voz local disponible en este dispositivo para este idioma.",
  },
};
