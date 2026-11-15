// One synchronous owner shared by both controls, independent of React render timing.
export class RadioPlayback {
  private audio: HTMLAudioElement | null = null;
  private detach: (() => void) | null = null;

  constructor(
    private createAudio: () => HTMLAudioElement,
    private update: (playing: boolean, loading: boolean) => void,
  ) {}

  setVolume(volume: number) {
    if (this.audio) this.audio.volume = volume;
  }

  stop() {
    const audio = this.audio;
    this.audio = null;
    this.detach?.();
    this.detach = null;
    if (audio) {
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
    }
    this.update(false, false);
  }

  toggle(volume: number) {
    if (this.audio) {
      this.stop();
      return;
    }
    const audio = this.createAudio();
    this.audio = audio;
    audio.volume = volume;
    const playing = () => {
      if (this.audio === audio) this.update(true, false);
    };
    const failed = () => {
      if (this.audio === audio) this.stop();
    };
    audio.addEventListener("playing", playing);
    audio.addEventListener("error", failed);
    audio.addEventListener("ended", failed);
    this.detach = () => {
      audio.removeEventListener("playing", playing);
      audio.removeEventListener("error", failed);
      audio.removeEventListener("ended", failed);
    };
    this.update(false, true);
    try {
      void audio.play().then(() => {
        // A cancelled play promise must never revive an old stream.
        if (this.audio !== audio) audio.pause();
      }).catch(failed);
    } catch {
      failed();
    }
  }
}
