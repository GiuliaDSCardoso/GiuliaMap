export type ChimeSoundId = 'sino' | 'acorde' | 'harpa' | 'gota' | 'marimba'

export interface ChimeOption {
  id: ChimeSoundId
  namePt: string
  nameEn: string
}

export const CHIME_OPTIONS: ChimeOption[] = [
  { id: 'sino', namePt: 'Sino suave', nameEn: 'Soft bell' },
  { id: 'acorde', namePt: 'Acorde quente', nameEn: 'Warm chord' },
  { id: 'harpa', namePt: 'Harpa calma', nameEn: 'Calm harp' },
  { id: 'gota', namePt: 'Gota d’água', nameEn: 'Water drop' },
  { id: 'marimba', namePt: 'Marimba doce', nameEn: 'Soft marimba' },
]

export interface FocusNoiseOption {
  id: string
  namePt: string
  nameEn: string
  icon: string
  whenPt: string
  whenEn: string
  licenseNotePt: string
  licenseNoteEn: string
}

export const FOCUS_NOISES: FocusNoiseOption[] = [
  {
    id: 'brown',
    namePt: 'Ruído marrom',
    nameEn: 'Brown noise',
    icon: '🪵',
    whenPt: 'Som grave e suave, ótimo para acalmar mente agitada e blindar barulhos.',
    whenEn: 'Deep, warm sound — great for calming a busy mind and blocking noise.',
    licenseNotePt: 'Gerado localmente (Web Audio · Offline · Domínio Público)',
    licenseNoteEn: 'Generated locally (Web Audio · Offline · Public Domain)',
  },
  {
    id: 'pink',
    namePt: 'Ruído rosa',
    nameEn: 'Pink noise',
    icon: '🌸',
    whenPt: 'Equilibrado e constante, bom para leitura longa e revisão.',
    whenEn: 'Balanced and steady, good for long reading and review sessions.',
    licenseNotePt: 'Gerado localmente (Web Audio · Offline · Domínio Público)',
    licenseNoteEn: 'Generated locally (Web Audio · Offline · Public Domain)',
  },
  {
    id: 'white',
    namePt: 'Ruído branco',
    nameEn: 'White noise',
    icon: '☁️',
    whenPt: 'Mascara vozes e barulhos súbitos em ambientes movimentados.',
    whenEn: 'Masks sudden sounds and chatter in busy places.',
    licenseNotePt: 'Gerado localmente (Web Audio · Offline · Domínio Público)',
    licenseNoteEn: 'Generated locally (Web Audio · Offline · Public Domain)',
  },
  {
    id: 'green',
    namePt: 'Ruído verde',
    nameEn: 'Green noise',
    icon: '🌿',
    whenPt: 'Frequência central da natureza — relaxa sem dar sono.',
    whenEn: 'Nature’s mid-frequency hum — soothing without making you sleepy.',
    licenseNotePt: 'Gerado localmente (Web Audio · Offline · Domínio Público)',
    licenseNoteEn: 'Generated locally (Web Audio · Offline · Public Domain)',
  },
  {
    id: 'rain',
    namePt: 'Chuva',
    nameEn: 'Rain',
    icon: '🌧️',
    whenPt: 'Chuva contínua na janela, ideal para entrar em fluxo programando.',
    whenEn: 'Steady window rain, ideal for getting into coding flow.',
    licenseNotePt: 'Síntese procedural local (Web Audio · Offline · Livre de direitos)',
    licenseNoteEn: 'Local procedural synthesis (Web Audio · Offline · Royalty-free)',
  },
  {
    id: 'ocean',
    namePt: 'Ondas do mar',
    nameEn: 'Ocean waves',
    icon: '🌊',
    whenPt: 'Ritmo lento de ondas que ajuda a respirar fundo e baixar ansiedade.',
    whenEn: 'Slow wave rhythm that helps steady your breathing.',
    licenseNotePt: 'Síntese procedural local (Web Audio · Offline · Livre de direitos)',
    licenseNoteEn: 'Local procedural synthesis (Web Audio · Offline · Royalty-free)',
  },
  {
    id: 'fan',
    namePt: 'Ventilador',
    nameEn: 'Soft fan',
    icon: '🌀',
    whenPt: 'Zumbido doméstico familiar que traz conforto imediato.',
    whenEn: 'Familiar cozy hum that feels comforting right away.',
    licenseNotePt: 'Síntese procedural local (Web Audio · Offline · Livre de direitos)',
    licenseNoteEn: 'Local procedural synthesis (Web Audio · Offline · Royalty-free)',
  },
  {
    id: 'cafe',
    namePt: 'Cafeteria',
    nameEn: 'Coffee shop',
    icon: '☕',
    whenPt: 'Fundo acolhedor de cafeteria tranquila para sensação de companhia.',
    whenEn: 'Cozy quiet coffee shop hum for gentle body-doubling vibes.',
    licenseNotePt: 'Síntese procedural local (Web Audio · Offline · Livre de direitos)',
    licenseNoteEn: 'Local procedural synthesis (Web Audio · Offline · Royalty-free)',
  },
  {
    id: 'forest',
    namePt: 'Floresta',
    nameEn: 'Pine forest',
    icon: '🌲',
    whenPt: 'Brisa leve passando entre pinheiros para tarefas criativas de design.',
    whenEn: 'Gentle breeze through pine trees for creative design work.',
    licenseNotePt: 'Síntese procedural local (Web Audio · Offline · Livre de direitos)',
    licenseNoteEn: 'Local procedural synthesis (Web Audio · Offline · Royalty-free)',
  },
  {
    id: 'fireplace',
    namePt: 'Lareira',
    nameEn: 'Fireplace',
    icon: '🔥',
    whenPt: 'Calor sonoro com estalos suaves, perfeito para estudar à noite.',
    whenEn: 'Warm rumble with gentle crackles, great for evening study.',
    licenseNotePt: 'Síntese procedural local (Web Audio · Offline · Livre de direitos)',
    licenseNoteEn: 'Local procedural synthesis (Web Audio · Offline · Royalty-free)',
  },
  {
    id: 'night',
    namePt: 'Noite com grilos',
    nameEn: 'Night crickets',
    icon: '🌙',
    whenPt: 'Ambiente calmo de varanda à noite para revisões sem pressa.',
    whenEn: 'Peaceful night porch ambience for calm end-of-day review.',
    licenseNotePt: 'Síntese procedural local (Web Audio · Offline · Livre de direitos)',
    licenseNoteEn: 'Local procedural synthesis (Web Audio · Offline · Royalty-free)',
  },
]

interface ChannelHandle {
  noiseId: string
  gainNode: GainNode
  stop: () => void
}

class FocusAudioEngine {
  private ctx: AudioContext | null = null
  private channelA: ChannelHandle | null = null
  private channelB: ChannelHandle | null = null
  private sleepTimerId: number | null = null
  private sleepEndsAt: number | null = null
  private listeners = new Set<() => void>()

  private ensureContext(): AudioContext | null {
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
        if (!AudioCtx) return null
        this.ctx = new AudioCtx()
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume()
      }
      return this.ctx
    } catch {
      return null
    }
  }

  subscribe(fn: () => void): () => void {
    this.listeners.add(fn)
    return () => this.listeners.delete(fn)
  }

  private emit() {
    this.listeners.forEach((fn) => fn())
  }

  getState() {
    return {
      noiseA: this.channelA?.noiseId ?? null,
      noiseB: this.channelB?.noiseId ?? null,
      isPlaying: Boolean(this.channelA || this.channelB),
      sleepEndsAt: this.sleepEndsAt,
    }
  }

  playChime(id: ChimeSoundId, volume = 0.7): boolean {
    const ctx = this.ensureContext()
    if (!ctx) return false
    const vol = Math.max(0.05, Math.min(1, volume)) * 0.28
    const now = ctx.currentTime

    const playTone = (
      freq: number,
      startOffset: number,
      duration: number,
      type: OscillatorType = 'sine',
      gainMult = 1,
    ) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = type
      osc.frequency.setValueAtTime(freq, now + startOffset)
      gain.gain.setValueAtTime(0.0001, now + startOffset)
      gain.gain.linearRampToValueAtTime(vol * gainMult, now + startOffset + 0.025)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now + startOffset)
      osc.stop(now + startOffset + duration + 0.05)
    }

    if (id === 'sino') {
      playTone(528, 0, 1.1, 'sine', 1)
      playTone(1056, 0.02, 0.7, 'sine', 0.35)
    } else if (id === 'acorde') {
      playTone(392, 0, 1.2, 'triangle', 0.6)
      playTone(493.88, 0.08, 1.1, 'sine', 0.6)
      playTone(587.33, 0.16, 1.1, 'sine', 0.5)
    } else if (id === 'harpa') {
      playTone(523.25, 0, 0.75, 'sine', 0.7)
      playTone(659.25, 0.12, 0.75, 'sine', 0.7)
      playTone(783.99, 0.24, 0.9, 'sine', 0.7)
      playTone(1046.5, 0.36, 1.1, 'sine', 0.55)
    } else if (id === 'gota') {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(420, now)
      osc.frequency.exponentialRampToValueAtTime(980, now + 0.18)
      gain.gain.setValueAtTime(vol, now)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now)
      osc.stop(now + 0.5)
    } else if (id === 'marimba') {
      playTone(440, 0, 0.35, 'triangle', 0.9)
      playTone(554.37, 0.14, 0.35, 'triangle', 0.85)
      playTone(659.25, 0.28, 0.65, 'triangle', 0.9)
    }
    return true
  }

  private createNoiseBuffer(ctx: AudioContext, kind: 'white' | 'pink' | 'brown'): AudioBuffer {
    const bufferSize = ctx.sampleRate * 4
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
    const data = buffer.getChannelData(0)

    if (kind === 'white') {
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * 0.45
      }
    } else if (kind === 'pink') {
      let b0 = 0
      let b1 = 0
      let b2 = 0
      let b3 = 0
      let b4 = 0
      let b5 = 0
      let b6 = 0
      for (let i = 0; i < bufferSize; i++) {
        const w = Math.random() * 2 - 1
        b0 = 0.99886 * b0 + w * 0.0555179
        b1 = 0.99332 * b1 + w * 0.0750759
        b2 = 0.969 * b2 + w * 0.153852
        b3 = 0.8665 * b3 + w * 0.3104856
        b4 = 0.55 * b4 + w * 0.5329522
        b5 = -0.7616 * b5 - w * 0.016898
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.065
        b6 = w * 0.115926
      }
    } else {
      let lastOut = 0
      for (let i = 0; i < bufferSize; i++) {
        const w = Math.random() * 2 - 1
        data[i] = (lastOut + 0.02 * w) / 1.02
        lastOut = data[i]
        data[i] *= 2.4
      }
    }
    return buffer
  }

  private buildChannel(ctx: AudioContext, noiseId: string, volume: number): ChannelHandle {
    const masterGain = ctx.createGain()
    masterGain.gain.setValueAtTime(0.0001, ctx.currentTime)
    masterGain.gain.linearRampToValueAtTime(Math.max(0.01, volume) * 0.45, ctx.currentTime + 0.35)
    masterGain.connect(ctx.destination)

    const cleanups: Array<() => void> = []

    const makeLoopedNoise = (kind: 'white' | 'pink' | 'brown') => {
      const src = ctx.createBufferSource()
      src.buffer = this.createNoiseBuffer(ctx, kind)
      src.loop = true
      src.start()
      cleanups.push(() => {
        try {
          src.stop()
          src.disconnect()
        } catch {
          // ignore
        }
      })
      return src
    }

    if (noiseId === 'white') {
      const src = makeLoopedNoise('white')
      const lp = ctx.createBiquadFilter()
      lp.type = 'lowpass'
      lp.frequency.value = 5500
      src.connect(lp).connect(masterGain)
    } else if (noiseId === 'pink') {
      const src = makeLoopedNoise('pink')
      src.connect(masterGain)
    } else if (noiseId === 'brown') {
      const src = makeLoopedNoise('brown')
      const lp = ctx.createBiquadFilter()
      lp.type = 'lowpass'
      lp.frequency.value = 420
      src.connect(lp).connect(masterGain)
    } else if (noiseId === 'green') {
      const src = makeLoopedNoise('pink')
      const bp = ctx.createBiquadFilter()
      bp.type = 'bandpass'
      bp.frequency.value = 500
      bp.Q.value = 0.9
      src.connect(bp).connect(masterGain)
    } else if (noiseId === 'rain') {
      const src = makeLoopedNoise('pink')
      const hp = ctx.createBiquadFilter()
      hp.type = 'highpass'
      hp.frequency.value = 650
      const lp = ctx.createBiquadFilter()
      lp.type = 'lowpass'
      lp.frequency.value = 4200
      src.connect(hp).connect(lp).connect(masterGain)
    } else if (noiseId === 'ocean') {
      const src = makeLoopedNoise('pink')
      const lp = ctx.createBiquadFilter()
      lp.type = 'lowpass'
      lp.frequency.value = 680
      const waveGain = ctx.createGain()
      waveGain.gain.value = 0.65
      const lfo = ctx.createOscillator()
      const lfoGain = ctx.createGain()
      lfo.frequency.value = 0.11
      lfoGain.gain.value = 0.35
      lfo.connect(lfoGain).connect(waveGain.gain)
      lfo.start()
      cleanups.push(() => {
        try {
          lfo.stop()
        } catch {
          // ignore
        }
      })
      src.connect(lp).connect(waveGain).connect(masterGain)
    } else if (noiseId === 'fan') {
      const src = makeLoopedNoise('brown')
      const bp = ctx.createBiquadFilter()
      bp.type = 'bandpass'
      bp.frequency.value = 260
      bp.Q.value = 0.7
      const hum = ctx.createOscillator()
      const humGain = ctx.createGain()
      hum.type = 'sine'
      hum.frequency.value = 112
      humGain.gain.value = 0.04
      hum.connect(humGain).connect(masterGain)
      hum.start()
      cleanups.push(() => {
        try {
          hum.stop()
        } catch {
          // ignore
        }
      })
      src.connect(bp).connect(masterGain)
    } else if (noiseId === 'cafe') {
      const src = makeLoopedNoise('brown')
      const bp = ctx.createBiquadFilter()
      bp.type = 'bandpass'
      bp.frequency.value = 620
      bp.Q.value = 0.55
      const mod = ctx.createGain()
      mod.gain.value = 0.8
      const lfo = ctx.createOscillator()
      const lfoGain = ctx.createGain()
      lfo.frequency.value = 0.23
      lfoGain.gain.value = 0.15
      lfo.connect(lfoGain).connect(mod.gain)
      lfo.start()
      cleanups.push(() => {
        try {
          lfo.stop()
        } catch {
          // ignore
        }
      })
      src.connect(bp).connect(mod).connect(masterGain)
    } else if (noiseId === 'forest') {
      const src = makeLoopedNoise('pink')
      const bp = ctx.createBiquadFilter()
      bp.type = 'bandpass'
      bp.frequency.value = 950
      bp.Q.value = 1.2
      const lfo = ctx.createOscillator()
      const lfoGain = ctx.createGain()
      lfo.frequency.value = 0.08
      lfoGain.gain.value = 320
      lfo.connect(lfoGain).connect(bp.frequency)
      lfo.start()
      cleanups.push(() => {
        try {
          lfo.stop()
        } catch {
          // ignore
        }
      })
      src.connect(bp).connect(masterGain)
    } else if (noiseId === 'fireplace') {
      const src = makeLoopedNoise('brown')
      const lp = ctx.createBiquadFilter()
      lp.type = 'lowpass'
      lp.frequency.value = 340
      src.connect(lp).connect(masterGain)

      const crackleInterval = window.setInterval(() => {
        if (Math.random() > 0.45) return
        const now = ctx.currentTime
        const osc = ctx.createOscillator()
        const g = ctx.createGain()
        osc.type = 'triangle'
        osc.frequency.setValueAtTime(900 + Math.random() * 1400, now)
        g.gain.setValueAtTime(0.06, now)
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.03)
        osc.connect(g).connect(masterGain)
        osc.start(now)
        osc.stop(now + 0.035)
      }, 260)
      cleanups.push(() => window.clearInterval(crackleInterval))
    } else if (noiseId === 'night') {
      const src = makeLoopedNoise('brown')
      const lp = ctx.createBiquadFilter()
      lp.type = 'lowpass'
      lp.frequency.value = 260
      const baseGain = ctx.createGain()
      baseGain.gain.value = 0.4
      src.connect(lp).connect(baseGain).connect(masterGain)

      const cricketInterval = window.setInterval(() => {
        const now = ctx.currentTime
        for (let pulse = 0; pulse < 3; pulse++) {
          const osc = ctx.createOscillator()
          const g = ctx.createGain()
          osc.type = 'sine'
          osc.frequency.setValueAtTime(3850, now + pulse * 0.09)
          g.gain.setValueAtTime(0.0001, now + pulse * 0.09)
          g.gain.linearRampToValueAtTime(0.025, now + pulse * 0.09 + 0.015)
          g.gain.exponentialRampToValueAtTime(0.0001, now + pulse * 0.09 + 0.065)
          osc.connect(g).connect(masterGain)
          osc.start(now + pulse * 0.09)
          osc.stop(now + pulse * 0.09 + 0.07)
        }
      }, 1700)
      cleanups.push(() => window.clearInterval(cricketInterval))
    }

    return {
      noiseId,
      gainNode: masterGain,
      stop: () => {
        try {
          masterGain.gain.cancelScheduledValues(ctx.currentTime)
          masterGain.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.15)
        } catch {
          // ignore
        }
        window.setTimeout(() => {
          cleanups.forEach((fn) => fn())
          try {
            masterGain.disconnect()
          } catch {
            // ignore
          }
        }, 180)
      },
    }
  }

  startChannel(slot: 'A' | 'B', noiseId: string, volume: number): boolean {
    const ctx = this.ensureContext()
    if (!ctx) return false
    if (slot === 'A') {
      this.channelA?.stop()
      this.channelA = this.buildChannel(ctx, noiseId, volume)
    } else {
      this.channelB?.stop()
      this.channelB = this.buildChannel(ctx, noiseId, volume)
    }
    this.emit()
    return true
  }

  stopChannel(slot: 'A' | 'B') {
    if (slot === 'A') {
      this.channelA?.stop()
      this.channelA = null
    } else {
      this.channelB?.stop()
      this.channelB = null
    }
    this.emit()
  }

  setVolume(slot: 'A' | 'B', volume: number) {
    const ch = slot === 'A' ? this.channelA : this.channelB
    if (!ch || !this.ctx) return
    ch.gainNode.gain.setTargetAtTime(Math.max(0.005, volume) * 0.45, this.ctx.currentTime, 0.05)
  }

  silenceAll() {
    this.channelA?.stop()
    this.channelB?.stop()
    this.channelA = null
    this.channelB = null
    this.clearSleepTimer()
    this.emit()
  }

  setSleepTimer(minutes: number | null) {
    this.clearSleepTimer()
    if (!minutes) {
      this.emit()
      return
    }
    this.sleepEndsAt = Date.now() + minutes * 60 * 1000
    this.sleepTimerId = window.setTimeout(() => {
      this.silenceAll()
    }, minutes * 60 * 1000)
    this.emit()
  }

  private clearSleepTimer() {
    if (this.sleepTimerId) {
      window.clearTimeout(this.sleepTimerId)
      this.sleepTimerId = null
    }
    this.sleepEndsAt = null
  }
}

export const focusAudio = new FocusAudioEngine()
