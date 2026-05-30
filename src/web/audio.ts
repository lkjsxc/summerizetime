export type AudioMonitor = {
  readonly stop: () => void;
};

export const createAudioMonitor = async (
  emit: (level: number) => void,
): Promise<AudioMonitor | undefined> => {
  if (!navigator.mediaDevices?.getUserMedia) return undefined;

  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const context = new AudioContext();
  const analyser = context.createAnalyser();
  analyser.fftSize = 128;
  analyser.smoothingTimeConstant = .72;

  const source = context.createMediaStreamSource(stream);
  source.connect(analyser);

  const timeData = new Uint8Array(analyser.fftSize);
  let timer = 0;
  let stopped = false;

  const sample = (): void => {
    if (stopped) return;
    analyser.getByteTimeDomainData(timeData);
    const peak = timeData.reduce((max, value) => Math.max(max, Math.abs(value - 128)), 0);
    emit(Math.round(Math.min(100, peak / 64 * 100)));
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
