export type AudioMonitor = {
  readonly stop: () => void;
};

const bandCount = 24;

const compactBands = (data: Uint8Array): readonly number[] => {
  const width = Math.max(1, Math.floor(data.length / bandCount));
  return Array.from({ length: bandCount }, (_, index) => {
    const start = index * width;
    const values = data.slice(start, start + width);
    const sum = values.reduce((total, value) => total + value, 0);
    return Math.round((sum / Math.max(1, values.length) / 255) * 100);
  });
};

export const createAudioMonitor = async (
  emit: (level: number, bands: readonly number[]) => void,
): Promise<AudioMonitor | undefined> => {
  if (!navigator.mediaDevices?.getUserMedia) return undefined;

  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const context = new AudioContext();
  const analyser = context.createAnalyser();
  analyser.fftSize = 128;
  analyser.smoothingTimeConstant = .72;

  const source = context.createMediaStreamSource(stream);
  source.connect(analyser);

  const frequencyData = new Uint8Array(analyser.frequencyBinCount);
  let timer = 0;
  let stopped = false;

  const sample = (): void => {
    if (stopped) return;
    analyser.getByteFrequencyData(frequencyData);
    const bands = compactBands(frequencyData);
    const level = Math.round(bands.reduce((total, value) => total + value, 0) / bands.length);
    emit(level, bands);
    timer = window.setTimeout(sample, 80);
  };

  sample();

  return {
    stop: () => {
      stopped = true;
      window.clearTimeout(timer);
      source.disconnect();
      stream.getTracks().forEach((track) => track.stop());
      void context.close();
    },
  };
};
