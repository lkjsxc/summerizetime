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

const recoverableError = (error: string): boolean =>
  ["aborted", "network", "no-speech"].includes(error);

export const createSpeechController = (
  language: string,
  emit: (event: SpeechEvent) => void,
  shouldRestart: () => boolean,
) => {
  const Constructor = recognitionConstructor();
  if (!Constructor) return undefined;

  const recognition = new Constructor();
  let active = false;
  recognition.lang = language;
  recognition.continuous = true;
  recognition.interimResults = true;

  const startRecognition = (): void => {
    try {
      recognition.start();
    } catch {
      if (active && shouldRestart()) window.setTimeout(startRecognition, 350);
    }
  };

  recognition.onresult = (event) => {
    for (let index = event.resultIndex; index < event.results.length; index += 1) {
      const result = event.results[index];
      emit({ type: "speech", text: result[0].transcript, isFinal: result.isFinal, atMs: Date.now() });
    }
  };

  recognition.onerror = (event) => {
    emit({
      type: "error",
      message: `Speech recognition error: ${event.error}`,
      recoverable: recoverableError(event.error),
    });
  };

  recognition.onend = () => {
    if (active && shouldRestart()) window.setTimeout(startRecognition, 150);
  };

  return {
    start: () => {
      active = true;
      startRecognition();
    },
    stop: () => {
      active = false;
      recognition.stop();
    },
  };
};
