export type SfxName =
  | 'click'
  | 'step'
  | 'bump'
  | 'door'
  | 'dialogue'
  | 'attack'
  | 'correct'
  | 'wrong'
  | 'heal'
  | 'victory';

type WindowWithWebkitAudio = Window & {
  webkitAudioContext?: typeof AudioContext;
};

class SoundEngineService {
  private ctx: AudioContext | null = null;
  private muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') {
      return null;
    }

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as WindowWithWebkitAudio).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }

    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    return this.ctx;
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType = 'square',
    gainVal = 0.05,
    delay = 0
  ): void {
    const audio = this.ensureContext();
    if (!audio) return;

    try {
      const now = audio.currentTime + delay;
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(gainVal, now);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);
      osc.connect(gain);
      gain.connect(audio.destination);
      osc.start(now);
      osc.stop(now + duration);
    } catch {
      // Ignorar si el entorno/navegador restringe audio antes de la primera interacción
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    if (!this.muted) {
      this.play('click');
    }
    return this.muted;
  }

  play(sfx: SfxName): void {
    if (this.muted) return;

    switch (sfx) {
      case 'click':
        this.tone(620, 0.05, 'square', 0.04);
        break;
      case 'step':
        this.tone(190, 0.035, 'triangle', 0.035);
        break;
      case 'bump':
        this.tone(110, 0.07, 'sawtooth', 0.045);
        break;
      case 'door':
        this.tone(330, 0.08, 'triangle', 0.05, 0);
        this.tone(494, 0.11, 'triangle', 0.05, 0.07);
        break;
      case 'dialogue':
        this.tone(460 + Math.random() * 80, 0.025, 'square', 0.022);
        break;
      case 'attack':
        this.tone(440, 0.06, 'sawtooth', 0.05, 0);
        this.tone(240, 0.1, 'square', 0.05, 0.05);
        break;
      case 'correct':
        this.tone(523, 0.08, 'square', 0.05, 0);
        this.tone(659, 0.08, 'square', 0.05, 0.07);
        this.tone(784, 0.14, 'square', 0.05, 0.14);
        break;
      case 'wrong':
        this.tone(220, 0.12, 'sawtooth', 0.055, 0);
        this.tone(165, 0.18, 'sawtooth', 0.055, 0.11);
        break;
      case 'heal':
        this.tone(440, 0.08, 'triangle', 0.055, 0);
        this.tone(587, 0.08, 'triangle', 0.055, 0.07);
        this.tone(880, 0.14, 'triangle', 0.055, 0.14);
        break;
      case 'victory':
        [523, 659, 784, 1046].forEach((freq, idx) => {
          this.tone(freq, idx === 3 ? 0.28 : 0.1, 'square', 0.055, idx * 0.1);
        });
        break;
    }
  }
}

export const soundEngine = new SoundEngineService();
