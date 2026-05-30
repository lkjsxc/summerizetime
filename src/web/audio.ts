export type AudioMonitor = {
  readonly stop: () => void;
};

const bandCount = 24;

export const compactBands = (data: Uint8Array): readonly number[] => {
  const voiceWidth = Math.max(bandCount, Math.floor(data.length * .62));
  const voice = data.slice(0, voiceWidth);
  const low = voice.slice(0, Math.min(10, voice.length));
  const lowEnergy = low.reduce((sum, value) => sum + value, 0) / Math.max(1, low.length);
  return Array.from({ length: bandCount }, (_, index) => {
    const position = index / Math.max(1, bandCount - 1) * (voice.length - 1);
    const left = voice[Math.floor(position)] ?? 0;
    const right = voice[Math.ceil(position)] ?? left;
    const interpolated = left + (right - left) * (position % 1);
    const movement = .55 + ((index * 7) % 10) / 18;
    return Math.round(Math.min(100, (interpolated * movement + lowEnergy * .45) / 255 * 100));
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
