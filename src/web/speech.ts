import type { SpeechEvent } from "./types.js";

type RecognitionResult = {
  readonly isFinal: boolean;
  readonly 0: { readonly transcript: string };
};

type RecognitionEvent = {
  readonly resultIndex: number;
  readonly results: { readonly length: number; readonly [index: number]: RecognitionResult };
};

type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: ((event: { readonly error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

type RecognitionConstructor = new () => Recognition;

const recognitionConstructor = (): RecognitionConstructor | undefined => {
  const candidate = window as unknown as {
    SpeechRecognition?: RecognitionConstructor;
    webkitSpeechRecognition?: RecognitionConstructor;
  };
  return candidate.SpeechRecognition ?? candidate.webkitSpeechRecognition;
};

export const supportsSpeechRecognition = (): boolean =>
  recognitionConstructor() !== undefined;

export const createSpeechController = (
  language: string,
  emit: (event: SpeechEvent) => void,
  shouldRestart: () => boolean,
) => {
  const Constructor = recognitionConstructor();
  if (!Constructor) return undefined;

  const recognition = new Constructor();
  recognition.lang = language;
  recognition.continuous = true;
  recognition.interimResults = true;

  recognition.onresult = (event) => {
    for (let index = event.resultIndex; index < event.results.length; index += 1) {
      const result = event.results[index];
      emit({ type: "speech", text: result[0].transcript, isFinal: result.isFinal, atMs: Date.now() });
    }
  };

  recognition.onerror = (event) => {
    emit({ type: "error", message: `Speech recognition error: ${event.error}` });
  };

  recognition.onend = () => {
    if (shouldRestart()) recognition.start();
  };

  return {
    start: () => recognition.start(),
    stop: () => recognition.stop(),
  };
};
