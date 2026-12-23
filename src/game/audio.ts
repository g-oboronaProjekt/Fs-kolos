export interface VehicleSoundProfile {
  idleHz: number;
  maxHz: number;
  oscType: OscillatorType;
  subType: OscillatorType;
  rumbleType: OscillatorType;
  filterBase: number;
  filterSpan: number;
  filterQ: number;
  pulseRateBase: number;
  pulseDepth: number;
  turboWhistle: boolean;
  injectorClatter: number;
  exhaustGain: number;
}

export interface AudioVolumeChannels {
  engine: number;
  transmission: number;
  environment: number;
}

export function getVehicleSoundProfile(specId: string, category: string): VehicleSoundProfile {
  // 1-cyl diesel motoblocks (Зубр, Кентавр)
  if (specId === 'zubr_105' || specId === 'kentavr_1080') {
    return {
      idleHz: 18.5,
      maxHz: 52,
      oscType: 'sawtooth',
      subType: 'square',
      rumbleType: 'triangle',
      filterBase: 265,
      filterSpan: 490,
      filterQ: 3.4,
      pulseRateBase: 7.4,
      pulseDepth: 0.52,
      turboWhistle: false,
      injectorClatter: 0.35,
      exhaustGain: 0.09,
    };
  }
  if (specId === 'motor_sich') {
    return {
      idleHz: 28,
      maxHz: 78,
      oscType: 'sawtooth',
      subType: 'triangle',
      rumbleType: 'square',
      filterBase: 325,
      filterSpan: 560,
      filterQ: 2.8,
      pulseRateBase: 10.6,
      pulseDepth: 0.38,
      turboWhistle: false,
      injectorClatter: 0.18,
      exhaustGain: 0.08,
    };
  }
  // Т-40 (D-144 air-cooled diesel: crisp dry metallic knock)
  if (specId === 't_40') {
    return {
      idleHz: 24,
      maxHz: 60,
      oscType: 'sawtooth',
      subType: 'square',
      rumbleType: 'sawtooth',
      filterBase: 245,
      filterSpan: 450,
      filterQ: 3.2,
      pulseRateBase: 11.2,
      pulseDepth: 0.34,
      turboWhistle: false,
      injectorClatter: 0.42,
      exhaustGain: 0.085,
    };
  }
  // ЮМЗ-6 (D-65 slow heavy thump)
  if (specId === 'yumz_6') {
    return {
      idleHz: 21,
      maxHz: 54,
      oscType: 'sawtooth',
      subType: 'square',
      rumbleType: 'triangle',
      filterBase: 180,
      filterSpan: 370,
      filterQ: 3.0,
      pulseRateBase: 10.2,
      pulseDepth: 0.32,
      turboWhistle: false,
      injectorClatter: 0.4,
      exhaustGain: 0.092,
    };
  }
  // МТЗ-80 / МТЗ-82 (Authentic D-240 4-cyl diesel: deep throaty exhaust + rhythmic fuel pump knock)
  if (specId === 'mtz_80' || specId === 'mtz_82') {
    return {
      idleHz: 25.5,
      maxHz: 68,
      oscType: 'sawtooth',
      subType: 'triangle',
      rumbleType: 'square',
      filterBase: 215,
      filterSpan: 430,
      filterQ: 3.1,
      pulseRateBase: 12.6,
      pulseDepth: 0.28,
      turboWhistle: false,
      injectorClatter: 0.48,
      exhaustGain: 0.095,
    };
  }
  // Т-150К / К-700 (YaMZ V6/V8 turbo diesel roar + loud turbo)
  if (specId === 't_150' || specId === 'k_700') {
    return {
      idleHz: 19.5,
      maxHz: 52,
      oscType: 'sawtooth',
      subType: 'sawtooth',
      rumbleType: 'square',
      filterBase: 162,
      filterSpan: 380,
      filterQ: 2.5,
      pulseRateBase: 14.5,
      pulseDepth: 0.22,
      turboWhistle: true,
      injectorClatter: 0.26,
      exhaustGain: 0.1,
    };
  }
  // Combines & Headers
  if (category === 'combine') {
    if (specId === 'john_deere_s780' || specId === 'claas_tucano_450' || specId === 'holmer_terra_dos') {
      return {
        idleHz: 24,
        maxHz: 56,
        oscType: 'sawtooth',
        subType: 'triangle',
        rumbleType: 'sine',
        filterBase: 175,
        filterSpan: 350,
        filterQ: 2.0,
        pulseRateBase: 15.5,
        pulseDepth: 0.14,
        turboWhistle: true,
        injectorClatter: 0.12,
        exhaustGain: 0.088,
      };
    }
    return {
      idleHz: 22,
      maxHz: 50,
      oscType: 'sawtooth',
      subType: 'triangle',
      rumbleType: 'square',
      filterBase: 185,
      filterSpan: 330,
      filterQ: 2.3,
      pulseRateBase: 13.0,
      pulseDepth: 0.2,
      turboWhistle: specId === 'don_1500',
      injectorClatter: 0.25,
      exhaustGain: 0.09,
    };
  }
  // Trucks & Buses
  if (category === 'truck' || category === 'bus') {
    const isDiesel = specId === 'kamaz_5511' || specId === 'etazh_bus' || specId === 'sprinter_mb' || specId === 'ford_transit';
    return {
      idleHz: isDiesel ? 21.5 : 30,
      maxHz: isDiesel ? 60 : 88,
      oscType: 'sawtooth',
      subType: isDiesel ? 'square' : 'triangle',
      rumbleType: 'triangle',
      filterBase: isDiesel ? 178 : 232,
      filterSpan: 410,
      filterQ: 2.1,
      pulseRateBase: 15.0,
      pulseDepth: 0.2,
      turboWhistle: isDiesel,
      injectorClatter: isDiesel ? 0.22 : 0.06,
      exhaustGain: 0.088,
    };
  }
  // Motorcycles (Дніпро, Урал, ІЖ)
  if (category === 'moto') {
    return {
      idleHz: 44,
      maxHz: 142,
      oscType: 'sawtooth',
      subType: 'triangle',
      rumbleType: 'sine',
      filterBase: 360,
      filterSpan: 760,
      filterQ: 2.6,
      pulseRateBase: 18.0,
      pulseDepth: 0.32,
      turboWhistle: false,
      injectorClatter: 0.14,
      exhaustGain: 0.072,
    };
  }
  // Vans & Diesel Cars (VW T4/T5, Sprinter, Transit, ZAZ-968 air-cooled boxer)
  if (specId === 'vw_t4' || specId === 'vw_t5') {
    return {
      idleHz: 29,
      maxHz: 94,
      oscType: 'sawtooth',
      subType: 'triangle',
      rumbleType: 'sine',
      filterBase: 220,
      filterSpan: 470,
      filterQ: 1.8,
      pulseRateBase: 16.5,
      pulseDepth: 0.14,
      turboWhistle: true,
      injectorClatter: 0.16,
      exhaustGain: 0.072,
    };
  }
  if (specId === 'zaz_968') {
    return {
      idleHz: 34,
      maxHz: 108,
      oscType: 'sawtooth',
      subType: 'square',
      rumbleType: 'triangle',
      filterBase: 310,
      filterSpan: 580,
      filterQ: 2.4,
      pulseRateBase: 14.5,
      pulseDepth: 0.26,
      turboWhistle: false,
      injectorClatter: 0.12,
      exhaustGain: 0.068,
    };
  }
  // Standard passenger cars & pickups (ВАЗ-2106, Opel Vectra B, УАЗ, Нива)
  return {
    idleHz: 36,
    maxHz: 118,
    oscType: 'triangle',
    subType: 'sine',
    rumbleType: 'sawtooth',
    filterBase: 250,
    filterSpan: 520,
    filterQ: 1.4,
    pulseRateBase: 16.0,
    pulseDepth: 0.12,
    turboWhistle: false,
    injectorClatter: 0.05,
    exhaustGain: 0.064,
  };
}

class GameAudioEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  // Separate volume buses
  private engineBusGain: GainNode | null = null;
  private transBusGain: GainNode | null = null;
  private envBusGain: GainNode | null = null;
  private cockpitFilter: BiquadFilterNode | null = null;

  private channelVolumes: AudioVolumeChannels = {
    engine: 0.85,
    transmission: 0.8,
    environment: 0.75,
  };

  private engineOsc: OscillatorNode | null = null;
  private engineSubOsc: OscillatorNode | null = null;
  private engineRumbleOsc: OscillatorNode | null = null;
  private enginePulseLfo: OscillatorNode | null = null;
  private enginePulseGain: GainNode | null = null;
  private engineInjectorOsc: OscillatorNode | null = null;
  private engineInjectorGain: GainNode | null = null;
  private engineTurboOsc: OscillatorNode | null = null;
  private engineTurboGain: GainNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private engineGain: GainNode | null = null;
  private activeProfile: VehicleSoundProfile | null = null;
  private activeSpecId = '';

  // Surface tire noise loop
  private tireNoiseNode: AudioBufferSourceNode | null = null;
  private tireFilter: BiquadFilterNode | null = null;
  private tireGain: GainNode | null = null;

  // Continuous chainsaw sawing loop
  private sawOsc: OscillatorNode | null = null;
  private sawNoise: AudioBufferSourceNode | null = null;
  private sawGain: GainNode | null = null;

  // Continuous Karcher high-pressure washer loop
  private washerOsc: OscillatorNode | null = null;
  private washerNoise: AudioBufferSourceNode | null = null;
  private washerGain: GainNode | null = null;

  private ambientGain: GainNode | null = null;
  private ambientStarted = false;
  private muted = false;
  private cockpitMuffled = false;
  private active = false;
  private lastStepTime = 0;
  private lastBrakeSquealTime = 0;
  private lastReverseBeepTime = 0;

  public unlock() {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.engineBusGain && this.ctx) {
      this.cockpitFilter = this.ctx.createBiquadFilter();
      this.cockpitFilter.type = 'lowpass';
      this.cockpitFilter.frequency.value = this.cockpitMuffled ? 580 : 14000;
      this.cockpitFilter.Q.value = 0.7;
      this.cockpitFilter.connect(this.ctx.destination);

      this.engineBusGain = this.ctx.createGain();
      this.engineBusGain.gain.value = this.muted ? 0 : this.channelVolumes.engine;
      this.engineBusGain.connect(this.cockpitFilter);

      this.transBusGain = this.ctx.createGain();
      this.transBusGain.gain.value = this.muted ? 0 : this.channelVolumes.transmission;
      this.transBusGain.connect(this.cockpitFilter);

      this.envBusGain = this.ctx.createGain();
      this.envBusGain.gain.value = this.muted ? 0 : this.channelVolumes.environment;
      this.envBusGain.connect(this.cockpitFilter);
    }
    if (!this.noiseBuffer && this.ctx) {
      const len = this.ctx.sampleRate * 2;
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buf;
    }
    if (!this.ambientStarted) {
      this.startNatureAmbience();
    }
  }

  public setVolumeChannels(channels: AudioVolumeChannels) {
    this.channelVolumes = {
      engine: Math.max(0, Math.min(1, channels.engine)),
      transmission: Math.max(0, Math.min(1, channels.transmission)),
      environment: Math.max(0, Math.min(1, channels.environment)),
    };
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.engineBusGain?.gain.setTargetAtTime(this.muted ? 0 : this.channelVolumes.engine, now, 0.05);
    this.transBusGain?.gain.setTargetAtTime(this.muted ? 0 : this.channelVolumes.transmission, now, 0.05);
    this.envBusGain?.gain.setTargetAtTime(this.muted ? 0 : this.channelVolumes.environment, now, 0.05);
  }

  public setCockpitMuffled(muffled: boolean) {
    if (this.cockpitMuffled === muffled) return;
    this.cockpitMuffled = muffled;
    if (this.ctx && this.cockpitFilter) {
      this.cockpitFilter.frequency.setTargetAtTime(muffled ? 620 : 14000, this.ctx.currentTime, 0.08);
    }
  }

  public setMuted(m: boolean) {
    this.muted = m;
    if (this.ctx) {
      const now = this.ctx.currentTime;
      this.engineBusGain?.gain.setTargetAtTime(m ? 0 : this.channelVolumes.engine, now, 0.05);
      this.transBusGain?.gain.setTargetAtTime(m ? 0 : this.channelVolumes.transmission, now, 0.05);
      this.envBusGain?.gain.setTargetAtTime(m ? 0 : this.channelVolumes.environment, now, 0.05);
      if (this.engineGain) {
        this.engineGain.gain.setTargetAtTime(m || !this.active ? 0 : 0.08, now, 0.05);
      }
      if (this.ambientGain) {
        this.ambientGain.gain.setTargetAtTime(m ? 0 : 0.024, now, 0.2);
      }
    }
  }

  private getEngineOut(): AudioNode | null {
    return this.engineBusGain || this.ctx?.destination || null;
  }

  private getTransOut(): AudioNode | null {
    return this.transBusGain || this.ctx?.destination || null;
  }

  private getEnvOut(): AudioNode | null {
    return this.envBusGain || this.ctx?.destination || null;
  }

  private startNatureAmbience() {
    if (!this.ctx || this.ambientStarted) return;
    this.ambientStarted = true;
    try {
      const bufSize = this.ctx.sampleRate * 2;
      const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.018 * white) / 1.018;
        lastOut = data[i];
        data[i] *= 2.2;
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = buf;
      noise.loop = true;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 310;
      filter.Q.value = 0.65;

      const gain = this.ctx.createGain();
      gain.gain.value = this.muted ? 0 : 0.022;

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.getEnvOut() || this.ctx.destination);
      noise.start();
      this.ambientGain = gain;
    } catch {
      // ignore if audio context blocked
    }
  }

  public playEngineStart(specId: string, category: string) {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;
    const out = this.getEngineOut();
    if (!out) return;

    const now = this.ctx.currentTime;
    const isHeavy = category === 'tractor' || category === 'combine' || category === 'truck' || category === 'motoblock';
    const cranks = specId === 'zubr_105' ? 3 : isHeavy ? 4 : 3;

    // Realistic starter solenoid click + rhythmic compression cranking
    for (let i = 0; i < cranks; i++) {
      const t = now + i * 0.13;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(isHeavy ? 64 : 118, t);
      osc.frequency.exponentialRampToValueAtTime(isHeavy ? 42 : 82, t + 0.095);
      gain.gain.setValueAtTime(0.062, t);
      gain.gain.exponentialRampToValueAtTime(0.004, t + 0.115);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.12);
    }
  }

  public startEngineLoop(specId: string, category: string) {
    this.unlock();
    if (!this.ctx) return;
    if (this.active && this.activeSpecId === specId) return;
    if (this.active) this.stopEngineLoop();

    const out = this.getEngineOut();
    if (!out) return;

    const profile = getVehicleSoundProfile(specId, category);
    this.active = true;
    this.activeSpecId = specId;
    this.activeProfile = profile;

    const osc = this.ctx.createOscillator();
    const sub = this.ctx.createOscillator();
    const rumble = this.ctx.createOscillator();
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = profile.oscType;
    sub.type = profile.subType;
    rumble.type = profile.rumbleType;

    osc.frequency.value = profile.idleHz;
    sub.frequency.value = profile.idleHz * 0.5;
    rumble.frequency.value = profile.idleHz * 1.5;

    filter.type = 'lowpass';
    filter.frequency.value = profile.filterBase;
    filter.Q.value = profile.filterQ;

    gain.gain.value = this.muted ? 0 : profile.exhaustGain;

    lfo.type = 'sine';
    lfo.frequency.value = profile.pulseRateBase;
    lfoGain.gain.value = profile.filterBase * profile.pulseDepth;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    const rumbleGain = this.ctx.createGain();
    rumbleGain.gain.value = 0.28;

    osc.connect(filter);
    sub.connect(filter);
    rumble.connect(rumbleGain);
    rumbleGain.connect(filter);
    filter.connect(gain);
    gain.connect(out);

    // Diesel fuel pump / valve injector clatter oscillator (authentic MTZ-80 / Yumz / T-40 tick)
    if (profile.injectorClatter > 0.1) {
      const inj = this.ctx.createOscillator();
      const injFilter = this.ctx.createBiquadFilter();
      const injGain = this.ctx.createGain();
      inj.type = 'square';
      inj.frequency.value = profile.pulseRateBase * 2.1;
      injFilter.type = 'bandpass';
      injFilter.frequency.value = 840;
      injFilter.Q.value = 2.6;
      injGain.gain.value = 0.015 * profile.injectorClatter;
      inj.connect(injFilter);
      injFilter.connect(injGain);
      injGain.connect(out);
      inj.start();
      this.engineInjectorOsc = inj;
      this.engineInjectorGain = injGain;
    }

    // Optional turbocharger whistle
    if (profile.turboWhistle) {
      const turbo = this.ctx.createOscillator();
      const turboGain = this.ctx.createGain();
      turbo.type = 'sine';
      turbo.frequency.value = 1150;
      turboGain.gain.value = 0.001;
      turbo.connect(turboGain);
      turboGain.connect(out);
      turbo.start();
      this.engineTurboOsc = turbo;
      this.engineTurboGain = turboGain;
    }

    // Continuous surface rolling tire/chassis noise loop routed via Transmission bus
    if (this.noiseBuffer) {
      const tNoise = this.ctx.createBufferSource();
      tNoise.buffer = this.noiseBuffer;
      tNoise.loop = true;
      const tFilter = this.ctx.createBiquadFilter();
      tFilter.type = 'bandpass';
      tFilter.frequency.value = 240;
      tFilter.Q.value = 0.85;
      const tGain = this.ctx.createGain();
      tGain.gain.value = 0;
      tNoise.connect(tFilter);
      tFilter.connect(tGain);
      tGain.connect(this.getTransOut() || out);
      tNoise.start();
      this.tireNoiseNode = tNoise;
      this.tireFilter = tFilter;
      this.tireGain = tGain;
    }

    osc.start();
    sub.start();
    rumble.start();
    lfo.start();

    this.engineOsc = osc;
    this.engineSubOsc = sub;
    this.engineRumbleOsc = rumble;
    this.enginePulseLfo = lfo;
    this.enginePulseGain = lfoGain;
    this.engineFilter = filter;
    this.engineGain = gain;
  }

  public updateEngineRpm(rpm: number, running: boolean) {
    if (!this.ctx || !this.engineOsc || !this.engineSubOsc || !this.engineGain || !this.engineFilter || !this.activeProfile) {
      return;
    }
    const now = this.ctx.currentTime;
    if (!running || this.muted) {
      this.engineGain.gain.setTargetAtTime(0, now, 0.08);
      this.engineTurboGain?.gain.setTargetAtTime(0, now, 0.08);
      this.engineInjectorGain?.gain.setTargetAtTime(0, now, 0.08);
      return;
    }
    const p = this.activeProfile;
    const norm = Math.max(0, Math.min(1, (rpm - 650) / 3550));
    const baseFreq = p.idleHz + norm * (p.maxHz - p.idleHz);

    this.engineOsc.frequency.setTargetAtTime(baseFreq, now, 0.04);
    this.engineSubOsc.frequency.setTargetAtTime(baseFreq * 0.5, now, 0.04);
    this.engineRumbleOsc?.frequency.setTargetAtTime(baseFreq * 1.5, now, 0.04);
    this.enginePulseLfo?.frequency.setTargetAtTime(p.pulseRateBase + norm * 24, now, 0.05);
    this.engineFilter.frequency.setTargetAtTime(p.filterBase + norm * p.filterSpan, now, 0.05);
    this.engineGain.gain.setTargetAtTime(p.exhaustGain * (0.72 + norm * 0.65), now, 0.06);

    if (this.engineInjectorOsc && this.engineInjectorGain) {
      this.engineInjectorOsc.frequency.setTargetAtTime((p.pulseRateBase + norm * 24) * 2.1, now, 0.05);
      this.engineInjectorGain.gain.setTargetAtTime((0.015 + norm * 0.014) * p.injectorClatter, now, 0.05);
    }

    if (this.engineTurboOsc && this.engineTurboGain) {
      this.engineTurboOsc.frequency.setTargetAtTime(1100 + norm * 2450, now, 0.08);
      this.engineTurboGain.gain.setTargetAtTime(norm > 0.34 ? (norm - 0.34) * 0.02 : 0, now, 0.08);
    }
  }

  public updateTireSurfaceNoise(speedKmh: number, surface: 'asphalt' | 'gravel' | 'dirt') {
    if (!this.ctx || !this.tireFilter || !this.tireGain) return;
    const now = this.ctx.currentTime;
    const absSpd = Math.abs(speedKmh);
    if (this.muted || absSpd < 2) {
      this.tireGain.gain.setTargetAtTime(0, now, 0.06);
      return;
    }
    const factor = Math.min(1, absSpd / 65);
    const freq = surface === 'asphalt' ? 420 + factor * 420 : surface === 'gravel' ? 760 + factor * 520 : 210 + factor * 240;
    const level = surface === 'gravel' ? 0.036 * factor : surface === 'dirt' ? 0.025 * factor : 0.022 * factor;
    this.tireFilter.frequency.setTargetAtTime(freq, now, 0.08);
    this.tireGain.gain.setTargetAtTime(level, now, 0.08);
  }

  public playBrakeSqueal() {
    if (this.muted) return;
    const nowMs = performance.now();
    if (nowMs - this.lastBrakeSquealTime < 950) return;
    this.lastBrakeSquealTime = nowMs;
    this.unlock();
    if (!this.ctx) return;
    const out = this.getTransOut();
    if (!out) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1950 + Math.random() * 240, now);
    osc.frequency.exponentialRampToValueAtTime(1420, now + 0.16);
    gain.gain.setValueAtTime(0.022, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  public updateReverseWarning(reversing: boolean) {
    if (this.muted || !reversing) return;
    const nowMs = performance.now();
    if (nowMs - this.lastReverseBeepTime < 750) return;
    this.lastReverseBeepTime = nowMs;
    this.unlock();
    if (!this.ctx) return;
    const out = this.getTransOut();
    if (!out) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1180, now);
    gain.gain.setValueAtTime(0.032, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  public stopEngineLoop() {
    this.active = false;
    this.activeSpecId = '';
    this.activeProfile = null;
    try {
      this.engineOsc?.stop();
      this.engineSubOsc?.stop();
      this.engineRumbleOsc?.stop();
      this.enginePulseLfo?.stop();
      this.engineInjectorOsc?.stop();
      this.engineTurboOsc?.stop();
      this.tireNoiseNode?.stop();
    } catch {
      // ignore
    }
    this.engineOsc = null;
    this.engineSubOsc = null;
    this.engineRumbleOsc = null;
    this.enginePulseLfo = null;
    this.enginePulseGain = null;
    this.engineInjectorOsc = null;
    this.engineInjectorGain = null;
    this.engineTurboOsc = null;
    this.engineTurboGain = null;
    this.engineFilter = null;
    this.engineGain = null;
    this.tireNoiseNode = null;
    this.tireFilter = null;
    this.tireGain = null;
  }

  public playFootstep(sprinting: boolean, onWood = false) {
    if (this.muted) return;
    const nowMs = performance.now();
    const interval = sprinting ? 310 : 500;
    if (nowMs - this.lastStepTime < interval) return;
    this.lastStepTime = nowMs;

    this.unlock();
    if (!this.ctx || !this.noiseBuffer) return;
    const out = this.getEnvOut();
    if (!out) return;
    const now = this.ctx.currentTime;

    if (onWood) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(135 + Math.random() * 25, now);
      osc.frequency.exponentialRampToValueAtTime(48, now + 0.065);
      gain.gain.setValueAtTime(0.055, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.08);
    } else {
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 950 + Math.random() * 350;
      filter.Q.value = 1.1;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(sprinting ? 0.048 : 0.032, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      noise.start(now, Math.random() * 0.8, 0.1);
    }
  }

  public playDoorCreak(opening: boolean) {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;
    const out = this.getEnvOut();
    if (!out) return;
    const now = this.ctx.currentTime;

    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc1.type = 'sawtooth';
    osc2.type = 'triangle';
    const startHz = opening ? 165 : 235;
    const endHz = opening ? 245 : 148;
    osc1.frequency.setValueAtTime(startHz, now);
    osc1.frequency.exponentialRampToValueAtTime(endHz, now + 0.38);
    osc2.frequency.setValueAtTime(startHz * 1.52, now);
    osc2.frequency.exponentialRampToValueAtTime(endHz * 1.48, now + 0.38);

    lfo.type = 'sine';
    lfo.frequency.value = 22;
    lfoGain.gain.value = 18;
    lfo.connect(lfoGain);
    lfoGain.connect(osc1.frequency);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(680, now);
    filter.Q.value = 3.2;

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.045, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(out);

    osc1.start(now);
    osc2.start(now);
    lfo.start(now);
    osc1.stop(now + 0.44);
    osc2.stop(now + 0.44);
    lfo.stop(now + 0.44);

    const latchTime = opening ? now + 0.01 : now + 0.36;
    const latchOsc = this.ctx.createOscillator();
    const latchGain = this.ctx.createGain();
    latchOsc.type = 'triangle';
    latchOsc.frequency.setValueAtTime(140, latchTime);
    latchOsc.frequency.exponentialRampToValueAtTime(52, latchTime + 0.045);
    latchGain.gain.setValueAtTime(0.07, latchTime);
    latchGain.gain.exponentialRampToValueAtTime(0.001, latchTime + 0.055);
    latchOsc.connect(latchGain);
    latchGain.connect(out);
    latchOsc.start(latchTime);
    latchOsc.stop(latchTime + 0.06);
  }

  public playWoodChop() {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx || !this.noiseBuffer) return;
    const out = this.getEnvOut();
    if (!out) return;
    const now = this.ctx.currentTime;

    const thud = this.ctx.createOscillator();
    const thudGain = this.ctx.createGain();
    thud.type = 'triangle';
    thud.frequency.setValueAtTime(195, now);
    thud.frequency.exponentialRampToValueAtTime(55, now + 0.11);
    thudGain.gain.setValueAtTime(0.14, now);
    thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    thud.connect(thudGain);
    thudGain.connect(out);
    thud.start(now);
    thud.stop(now + 0.13);

    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1100;
    filter.Q.value = 1.6;
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.09, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(out);
    noise.start(now, 0, 0.1);
  }

  public playTreeCut() {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx || !this.noiseBuffer) return;
    const out = this.getEnvOut();
    if (!out) return;
    const now = this.ctx.currentTime;

    const saw = this.ctx.createOscillator();
    const sawFilter = this.ctx.createBiquadFilter();
    const sawGain = this.ctx.createGain();
    saw.type = 'sawtooth';
    saw.frequency.setValueAtTime(115, now);
    saw.frequency.linearRampToValueAtTime(155, now + 0.25);
    saw.frequency.linearRampToValueAtTime(98, now + 0.42);
    sawFilter.type = 'bandpass';
    sawFilter.frequency.value = 520;
    sawFilter.Q.value = 1.8;
    sawGain.gain.setValueAtTime(0.075, now);
    sawGain.gain.exponentialRampToValueAtTime(0.005, now + 0.44);
    saw.connect(sawFilter);
    sawFilter.connect(sawGain);
    sawGain.connect(out);
    saw.start(now);
    saw.stop(now + 0.45);

    const fallTime = now + 0.48;
    const thud = this.ctx.createOscillator();
    const thudGain = this.ctx.createGain();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(92, fallTime);
    thud.frequency.exponentialRampToValueAtTime(28, fallTime + 0.28);
    thudGain.gain.setValueAtTime(0.18, fallTime);
    thudGain.gain.exponentialRampToValueAtTime(0.001, fallTime + 0.32);
    thud.connect(thudGain);
    thudGain.connect(out);
    thud.start(fallTime);
    thud.stop(fallTime + 0.34);

    const leaves = this.ctx.createBufferSource();
    leaves.buffer = this.noiseBuffer;
    const lFilter = this.ctx.createBiquadFilter();
    lFilter.type = 'lowpass';
    lFilter.frequency.value = 780;
    const lGain = this.ctx.createGain();
    lGain.gain.setValueAtTime(0.09, fallTime);
    lGain.gain.exponentialRampToValueAtTime(0.001, fallTime + 0.35);
    leaves.connect(lFilter);
    lFilter.connect(lGain);
    lGain.connect(out);
    leaves.start(fallTime, 0, 0.36);
  }

  public playChainsawPullCord() {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx || !this.noiseBuffer) return;
    const out = this.getEnvOut();
    if (!out) return;
    const now = this.ctx.currentTime;

    // Pull cord zip + 2-stroke sputter
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const nf = this.ctx.createBiquadFilter();
    nf.type = 'bandpass';
    nf.frequency.setValueAtTime(600, now);
    nf.frequency.exponentialRampToValueAtTime(1600, now + 0.22);
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.06, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    noise.connect(nf);
    nf.connect(ng);
    ng.connect(out);
    noise.start(now, 0, 0.25);

    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(48, now + 0.14);
    osc.frequency.linearRampToValueAtTime(115, now + 0.28);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.44);
    g.gain.setValueAtTime(0.08, now + 0.14);
    g.gain.exponentialRampToValueAtTime(0.002, now + 0.45);
    osc.connect(g);
    g.connect(out);
    osc.start(now + 0.14);
    osc.stop(now + 0.46);
  }

  public startSawingLoop(isElectric = false) {
    if (this.muted || this.sawOsc) return;
    this.unlock();
    if (!this.ctx || !this.noiseBuffer) return;
    const out = this.getEnvOut();
    if (!out) return;

    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = isElectric ? 'triangle' : 'sawtooth';
    osc.frequency.value = isElectric ? 340 : 118;
    filter.type = 'bandpass';
    filter.frequency.value = isElectric ? 1050 : 620;
    filter.Q.value = 1.5;
    gain.gain.value = isElectric ? 0.065 : 0.085;
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    osc.start();

    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    noise.loop = true;
    const nf = this.ctx.createBiquadFilter();
    nf.type = 'bandpass';
    nf.frequency.value = 1600;
    const ng = this.ctx.createGain();
    ng.gain.value = 0.025;
    noise.connect(nf);
    nf.connect(ng);
    ng.connect(out);
    noise.start();

    this.sawOsc = osc;
    this.sawNoise = noise;
    this.sawGain = gain;
  }

  public stopSawingLoop() {
    try {
      this.sawOsc?.stop();
      this.sawNoise?.stop();
    } catch {
      // ignore
    }
    this.sawOsc = null;
    this.sawNoise = null;
    this.sawGain = null;
  }

  public startWasherLoop() {
    if (this.muted || this.washerNoise) return;
    this.unlock();
    if (!this.ctx || !this.noiseBuffer) return;
    const out = this.getEnvOut();
    if (!out) return;

    const osc = this.ctx.createOscillator();
    const oscGain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = 112;
    oscGain.gain.value = 0.025;
    osc.connect(oscGain);
    oscGain.connect(out);
    osc.start();

    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    noise.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 2100;
    filter.Q.value = 0.7;
    const gain = this.ctx.createGain();
    gain.gain.value = 0.11;
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    noise.start();

    this.washerOsc = osc;
    this.washerNoise = noise;
    this.washerGain = gain;
  }

  public stopWasherLoop() {
    try {
      this.washerOsc?.stop();
      this.washerNoise?.stop();
    } catch {
      // ignore
    }
    this.washerOsc = null;
    this.washerNoise = null;
    this.washerGain = null;
  }

  public playRifleShot(suppressed = false) {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx || !this.noiseBuffer) return;
    const out = this.getEnvOut();
    if (!out) return;
    const now = this.ctx.currentTime;

    const boom = this.ctx.createOscillator();
    const boomGain = this.ctx.createGain();
    boom.type = suppressed ? 'triangle' : 'sawtooth';
    boom.frequency.setValueAtTime(suppressed ? 115 : 160, now);
    boom.frequency.exponentialRampToValueAtTime(34, now + (suppressed ? 0.08 : 0.14));
    boomGain.gain.setValueAtTime(suppressed ? 0.11 : 0.24, now);
    boomGain.gain.exponentialRampToValueAtTime(0.001, now + (suppressed ? 0.1 : 0.16));
    boom.connect(boomGain);
    boomGain.connect(out);
    boom.start(now);
    boom.stop(now + 0.17);

    const crack = this.ctx.createBufferSource();
    crack.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(suppressed ? 1150 : 3400, now);
    filter.frequency.exponentialRampToValueAtTime(220, now + (suppressed ? 0.18 : 0.52));
    const cGain = this.ctx.createGain();
    cGain.gain.setValueAtTime(suppressed ? 0.085 : 0.26, now);
    cGain.gain.exponentialRampToValueAtTime(0.002, now + (suppressed ? 0.2 : 0.55));
    crack.connect(filter);
    filter.connect(cGain);
    cGain.connect(out);
    crack.start(now, 0, suppressed ? 0.22 : 0.58);
  }

  public playReloadSound(kind: 'mag' | 'bolt' | 'double' | 'bow') {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;
    const out = this.getEnvOut();
    if (!out) return;
    const now = this.ctx.currentTime;
    const clicks =
      kind === 'bow'
        ? [0.05]
        : kind === 'double'
        ? [0.05, 0.55, 1.15]
        : kind === 'bolt'
        ? [0.05, 0.45, 1.25, 1.65]
        : [0.06, 0.72, 1.45];
    clicks.forEach((offset, idx) => {
      if (!this.ctx) return;
      const t = now + offset;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      const baseHz = idx === clicks.length - 1 ? 1320 : 780 + idx * 180;
      osc.frequency.setValueAtTime(baseHz, t);
      osc.frequency.exponentialRampToValueAtTime(320, t + 0.055);
      gain.gain.setValueAtTime(0.09, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.065);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.07);
    });
  }

  public playEmptyClick() {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;
    const out = this.getEnvOut();
    if (!out) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(1650, now);
    osc.frequency.exponentialRampToValueAtTime(480, now + 0.025);
    gain.gain.setValueAtTime(0.055, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.032);
  }

  public playBowShot() {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;
    const out = this.getEnvOut();
    if (!out) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(290, now);
    osc.frequency.exponentialRampToValueAtTime(92, now + 0.16);
    gain.gain.setValueAtTime(0.095, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  public playReelClick() {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;
    const out = this.getEnvOut();
    if (!out) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1450, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.025);
    gain.gain.setValueAtTime(0.055, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.035);
  }

  public playChainsawRev(isElectric = false) {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx || !this.noiseBuffer) return;
    const out = this.getEnvOut();
    if (!out) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    if (isElectric) {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(540, now + 0.25);
      osc.frequency.exponentialRampToValueAtTime(320, now + 0.55);
      filter.type = 'bandpass';
      filter.frequency.value = 1100;
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.002, now + 0.58);
    } else {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(52, now);
      osc.frequency.linearRampToValueAtTime(145, now + 0.18);
      osc.frequency.linearRampToValueAtTime(125, now + 0.45);
      osc.frequency.exponentialRampToValueAtTime(48, now + 0.68);
      filter.type = 'bandpass';
      filter.frequency.value = 620;
      filter.Q.value = 1.5;
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.003, now + 0.7);
    }
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.72);
  }

  public playPowerTool(kind: 'grinder' | 'impact' | 'drill' | 'rotary') {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;
    const out = this.getEnvOut();
    if (!out) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    if (kind === 'impact') {
      osc.type = 'square';
      osc.frequency.setValueAtTime(180, now);
      osc.frequency.setValueAtTime(260, now + 0.06);
      osc.frequency.setValueAtTime(190, now + 0.12);
      osc.frequency.setValueAtTime(280, now + 0.18);
      gain.gain.setValueAtTime(0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.002, now + 0.28);
      osc.start(now);
      osc.stop(now + 0.3);
    } else if (kind === 'grinder') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(380, now);
      osc.frequency.linearRampToValueAtTime(760, now + 0.18);
      osc.frequency.linearRampToValueAtTime(460, now + 0.42);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.002, now + 0.44);
      osc.start(now);
      osc.stop(now + 0.46);
    } else {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.linearRampToValueAtTime(340, now + 0.25);
      gain.gain.setValueAtTime(0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.002, now + 0.32);
      osc.start(now);
      osc.stop(now + 0.34);
    }
    osc.connect(gain);
    gain.connect(out);
  }

  public playStoveCook() {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;
    const out = this.getEnvOut();
    if (!out) return;
    const now = this.ctx.currentTime;

    const clink = this.ctx.createOscillator();
    const clinkGain = this.ctx.createGain();
    clink.type = 'triangle';
    clink.frequency.setValueAtTime(420, now);
    clink.frequency.exponentialRampToValueAtTime(160, now + 0.07);
    clinkGain.gain.setValueAtTime(0.06, now);
    clinkGain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    clink.connect(clinkGain);
    clinkGain.connect(out);
    clink.start(now);
    clink.stop(now + 0.09);

    const bufSize = Math.floor(this.ctx.sampleRate * 0.7);
    const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = Math.random() < 0.02 ? (Math.random() * 2 - 1) * 0.95 : (Math.random() * 2 - 1) * 0.06;
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1450;
    filter.Q.value = 0.9;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.085, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.004, now + 0.75);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    noise.start(now + 0.05);
  }

  public playWaterSplash() {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx || !this.noiseBuffer) return;
    const out = this.getEnvOut();
    if (!out) return;
    const now = this.ctx.currentTime;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(420, now);
    filter.frequency.exponentialRampToValueAtTime(1250, now + 0.22);
    filter.Q.value = 1.5;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    noise.start(now, 0.2, 0.34);
  }

  public playGearShift() {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx || !this.noiseBuffer) return;
    const out = this.getTransOut();
    if (!out) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(68, now + 0.06);
    gain.gain.setValueAtTime(0.095, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.08);

    const click = this.ctx.createBufferSource();
    click.buffer = this.noiseBuffer;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 1800;
    const cGain = this.ctx.createGain();
    cGain.gain.setValueAtTime(0.06, now + 0.02);
    cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    click.connect(f);
    f.connect(cGain);
    cGain.connect(out);
    click.start(now + 0.02, 0, 0.05);
  }

  public playRepairTool() {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;
    const out = this.getEnvOut();
    if (!out) return;
    const now = this.ctx.currentTime;
    for (let i = 0; i < 4; i++) {
      const t = now + i * 0.055;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(980 + (i % 2) * 240, t);
      osc.frequency.exponentialRampToValueAtTime(420, t + 0.03);
      gain.gain.setValueAtTime(0.065, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.038);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.042);
    }
  }

  public playDogBark() {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx || !this.noiseBuffer) return;
    const out = this.getEnvOut();
    if (!out) return;
    const now = this.ctx.currentTime;
    for (let i = 0; i < 2; i++) {
      const t = now + i * 0.21;
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(240 + i * 22, t);
      osc.frequency.exponentialRampToValueAtTime(118, t + 0.13);
      filter.type = 'bandpass';
      filter.frequency.value = 620;
      filter.Q.value = 1.9;
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.16);
    }
  }

  public playLivestockSound(
    kind: 'cow' | 'pig' | 'chicken' | 'rooster' | 'goat' | 'sheep' | 'duck' | 'horse',
    distanceRatio = 1
  ) {
    if (this.muted || distanceRatio <= 0.05) return;
    this.unlock();
    if (!this.ctx) return;
    const out = this.getEnvOut();
    if (!out) return;
    const now = this.ctx.currentTime;
    const vol = Math.max(0.12, Math.min(1, distanceRatio));

    if (kind === 'cow') {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(92, now);
      osc.frequency.linearRampToValueAtTime(118, now + 0.35);
      osc.frequency.linearRampToValueAtTime(76, now + 1.05);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(340, now);
      filter.Q.value = 3.2;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.08 * vol, now + 0.15);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.15);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 1.2);
    } else if (kind === 'pig') {
      for (let i = 0; i < 2; i++) {
        const t = now + i * 0.24;
        const osc = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(125 + i * 22, t);
        osc.frequency.exponentialRampToValueAtTime(195, t + 0.09);
        osc.frequency.exponentialRampToValueAtTime(98, t + 0.17);
        filter.type = 'bandpass';
        filter.frequency.value = 460;
        filter.Q.value = 2.1;
        gain.gain.setValueAtTime(0.075 * vol, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.19);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(out);
        osc.start(t);
        osc.stop(t + 0.2);
      }
    } else if (kind === 'rooster') {
      const notes = [
        [0, 0.14, 380, 490],
        [0.16, 0.12, 460, 560],
        [0.3, 0.16, 520, 620],
        [0.5, 0.55, 610, 430],
      ];
      for (const [off, dur, f0, f1] of notes) {
        const t = now + off;
        const osc = this.ctx.createOscillator();
        const f = this.ctx.createBiquadFilter();
        const g = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f0, t);
        osc.frequency.linearRampToValueAtTime(f1, t + dur);
        f.type = 'bandpass';
        f.frequency.value = 1150;
        f.Q.value = 2.2;
        g.gain.setValueAtTime(0.065 * vol, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + dur);
        osc.connect(f);
        f.connect(g);
        g.connect(out);
        osc.start(t);
        osc.stop(t + dur + 0.02);
      }
    } else if (kind === 'chicken') {
      for (let i = 0; i < 3; i++) {
        const t = now + i * 0.11;
        const osc = this.ctx.createOscillator();
        const f = this.ctx.createBiquadFilter();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(490 + i * 35, t);
        osc.frequency.exponentialRampToValueAtTime(320, t + 0.065);
        f.type = 'bandpass';
        f.frequency.value = 980;
        g.gain.setValueAtTime(0.055 * vol, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.075);
        osc.connect(f);
        f.connect(g);
        g.connect(out);
        osc.start(t);
        osc.stop(t + 0.08);
      }
    } else if (kind === 'goat' || kind === 'sheep') {
      const isSheep = kind === 'sheep';
      const osc = this.ctx.createOscillator();
      const lfo = this.ctx.createOscillator();
      const lfoG = this.ctx.createGain();
      const f = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(isSheep ? 195 : 270, now);
      osc.frequency.linearRampToValueAtTime(isSheep ? 170 : 235, now + 0.45);
      lfo.type = 'sine';
      lfo.frequency.value = isSheep ? 19 : 24;
      lfoG.gain.value = isSheep ? 16 : 22;
      lfo.connect(lfoG);
      lfoG.connect(osc.frequency);
      f.type = 'bandpass';
      f.frequency.value = isSheep ? 620 : 780;
      g.gain.setValueAtTime(0.065 * vol, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
      osc.connect(f);
      f.connect(g);
      g.connect(out);
      lfo.start(now);
      osc.start(now);
      lfo.stop(now + 0.5);
      osc.stop(now + 0.5);
    } else if (kind === 'duck') {
      for (let i = 0; i < 2; i++) {
        const t = now + i * 0.16;
        const osc = this.ctx.createOscillator();
        const f = this.ctx.createBiquadFilter();
        const g = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(390, t);
        osc.frequency.exponentialRampToValueAtTime(255, t + 0.1);
        f.type = 'bandpass';
        f.frequency.value = 920;
        f.Q.value = 2.6;
        g.gain.setValueAtTime(0.055 * vol, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
        osc.connect(f);
        f.connect(g);
        g.connect(out);
        osc.start(t);
        osc.stop(t + 0.13);
      }
    } else {
      // Horse whinny
      const osc = this.ctx.createOscillator();
      const lfo = this.ctx.createOscillator();
      const lfoG = this.ctx.createGain();
      const f = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(480, now);
      osc.frequency.linearRampToValueAtTime(620, now + 0.18);
      osc.frequency.exponentialRampToValueAtTime(270, now + 0.65);
      lfo.type = 'sine';
      lfo.frequency.value = 18;
      lfoG.gain.value = 35;
      lfo.connect(lfoG);
      lfoG.connect(osc.frequency);
      f.type = 'bandpass';
      f.frequency.value = 1050;
      g.gain.setValueAtTime(0.065 * vol, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.68);
      osc.connect(f);
      f.connect(g);
      g.connect(out);
      lfo.start(now);
      osc.start(now);
      lfo.stop(now + 0.7);
      osc.stop(now + 0.7);
    }
  }

  public playBirdSong(isNight = false) {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;
    const out = this.getEnvOut();
    if (!out) return;
    const now = this.ctx.currentTime;

    if (isNight) {
      // Owl hoot at night
      const notes = [0, 0.34];
      notes.forEach((off, idx) => {
        const t = now + off;
        const osc = this.ctx!.createOscillator();
        const g = this.ctx!.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(idx === 0 ? 370 : 340, t);
        osc.frequency.exponentialRampToValueAtTime(280, t + 0.25);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.042, t + 0.05);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
        osc.connect(g);
        g.connect(out);
        osc.start(t);
        osc.stop(t + 0.3);
      });
      return;
    }

    // Melodic daytime steppe birds (sparrow / lark trills)
    const count = 2 + Math.floor(Math.random() * 3);
    const basePitch = 2300 + Math.random() * 1400;
    for (let i = 0; i < count; i++) {
      const t = now + i * (0.09 + Math.random() * 0.06);
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      const p0 = basePitch + (Math.random() - 0.5) * 450;
      const p1 = p0 + (Math.random() > 0.4 ? 650 : -450);
      osc.frequency.setValueAtTime(p0, t);
      osc.frequency.exponentialRampToValueAtTime(Math.max(1200, p1), t + 0.075);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.036, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.085);
      osc.connect(g);
      g.connect(out);
      osc.start(t);
      osc.stop(t + 0.095);
    }
  }

  public playTrafficPassBy(intensity = 0.7) {
    if (this.muted || intensity <= 0.05) return;
    this.unlock();
    if (!this.ctx || !this.noiseBuffer) return;
    const out = this.getEnvOut();
    if (!out) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(190, now);
    filter.frequency.exponentialRampToValueAtTime(420, now + 0.35);
    filter.frequency.exponentialRampToValueAtTime(140, now + 0.85);
    filter.Q.value = 1.1;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.055 * intensity, now + 0.3);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
    src.connect(filter);
    filter.connect(g);
    g.connect(out);
    src.start(now, 0, 0.95);
  }

  public playTrafficHorn() {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;
    const out = this.getEnvOut();
    if (!out) return;
    const now = this.ctx.currentTime;
    for (const freq of [340, 425]) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.value = freq;
      g.gain.setValueAtTime(0.032, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.connect(g);
      g.connect(out);
      osc.start(now);
      osc.stop(now + 0.3);
    }
  }

  public playStallSputter() {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;
    const out = this.getEngineOut();
    if (!out) return;
    const now = this.ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      const t = now + i * 0.11;
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(48 - i * 9, t);
      osc.frequency.exponentialRampToValueAtTime(18, t + 0.095);
      filter.type = 'lowpass';
      filter.frequency.value = 220;
      gain.gain.setValueAtTime(0.11 - i * 0.025, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.105);
    }
  }

  public playHorn(isHeavy = false) {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;
    const out = this.getTransOut() || this.getEnvOut();
    if (!out) return;
    const now = this.ctx.currentTime;
    const freqs = isHeavy ? [185, 232] : [360, 450];
    for (const f of freqs) {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.value = f;
      filter.type = 'lowpass';
      filter.frequency.value = isHeavy ? 880 : 1650;
      g.gain.setValueAtTime(0.055, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      osc.connect(filter);
      filter.connect(g);
      g.connect(out);
      osc.start(now);
      osc.stop(now + 0.38);
    }
  }

  public playBlinkerTick(high = true) {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;
    const out = this.getTransOut() || this.getEnvOut();
    if (!out) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(high ? 980 : 720, now);
    g.gain.setValueAtTime(0.025, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.024);
    osc.connect(g);
    g.connect(out);
    osc.start(now);
    osc.stop(now + 0.026);
  }

  public playCleaningSound(kind: 'sweep' | 'vacuum' | 'wash') {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx || !this.noiseBuffer) return;
    const out = this.getEnvOut();
    if (!out) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = kind === 'vacuum' ? 420 : kind === 'wash' ? 1400 : 880;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.055, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    src.connect(filter);
    filter.connect(g);
    g.connect(out);
    src.start(now, 0, 0.36);
  }
}

export const gameAudio = new GameAudioEngine();
