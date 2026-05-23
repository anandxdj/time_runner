'use client';

class AmbientSynth {
  private ctx: AudioContext | null = null;
  
  // Wind synthesis nodes
  private windGainNode: GainNode | null = null;
  private windBufferSource: AudioBufferSourceNode | null = null;
  private windFilterNode: BiquadFilterNode | null = null;
  private windLFO: OscillatorNode | null = null;

  // Master output
  private masterGain: GainNode | null = null;

  init() {
    if (this.ctx) return;
    
    // Create Audio Context with browser compatibility
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    this.ctx = new AudioContextClass();
    
    // Setup Master volume
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(0.8, this.ctx.currentTime);
    this.masterGain.connect(this.ctx.destination);
  }

  // Synthesize Desert Wind using Bandpass Filtered Pink Noise modulated by an LFO
  startWind() {
    this.init();
    if (!this.ctx || !this.masterGain) return;
    if (this.windBufferSource) return; // Already running

    // 1. Create a 4-second pink-noise buffer
    const bufferSize = this.ctx.sampleRate * 4;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    
    // Pink noise approximation formula (Voss-McCartney algorithm)
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
      data[i] *= 0.11; // Scale volume down
      b6 = white * 0.115926;
    }

    // 2. Setup Noise Source Loop
    this.windBufferSource = this.ctx.createBufferSource();
    this.windBufferSource.buffer = buffer;
    this.windBufferSource.loop = true;

    // 3. Setup Bandpass Filter (makes noise sound like wind whistling)
    this.windFilterNode = this.ctx.createBiquadFilter();
    this.windFilterNode.type = 'bandpass';
    this.windFilterNode.frequency.setValueAtTime(350, this.ctx.currentTime);
    this.windFilterNode.Q.setValueAtTime(1.5, this.ctx.currentTime);

    // 4. Setup LFO to modulate filter frequency (creates "gusts" of wind)
    this.windLFO = this.ctx.createOscillator();
    this.windLFO.type = 'sine';
    this.windLFO.frequency.setValueAtTime(0.08, this.ctx.currentTime); // Very slow rise and fall (8s period)

    const lfoGain = this.ctx.createGain();
    lfoGain.gain.setValueAtTime(250, this.ctx.currentTime); // Sweep range (350 +/- 250 Hz)

    // Connect LFO modulation to Filter Frequency
    this.windLFO.connect(lfoGain);
    lfoGain.connect(this.windFilterNode.frequency);

    // 5. Setup Wind local volume
    this.windGainNode = this.ctx.createGain();
    this.windGainNode.gain.setValueAtTime(0.01, this.ctx.currentTime);
    // Smooth fade in
    this.windGainNode.gain.linearRampToValueAtTime(0.35, this.ctx.currentTime + 2.0);

    // Connections: Source -> Filter -> Gain -> Master
    this.windBufferSource.connect(this.windFilterNode);
    this.windFilterNode.connect(this.windGainNode);
    this.windGainNode.connect(this.masterGain);

    // Play
    this.windBufferSource.start(0);
    this.windLFO.start(0);
  }

  stopWind() {
    if (!this.ctx || !this.windGainNode) return;
    
    const current = this.ctx.currentTime;
    // Fade out smoothly over 1.5 seconds
    this.windGainNode.gain.cancelScheduledValues(current);
    this.windGainNode.gain.setValueAtTime(this.windGainNode.gain.value, current);
    this.windGainNode.gain.linearRampToValueAtTime(0.0, current + 1.5);

    const sourceToStop = this.windBufferSource;
    const lfoToStop = this.windLFO;

    setTimeout(() => {
      try {
        if (sourceToStop) sourceToStop.stop();
        if (lfoToStop) lfoToStop.stop();
      } catch (e) {}
    }, 1600);

    this.windBufferSource = null;
    this.windLFO = null;
  }

  setWindVolume(volume: number) {
    if (!this.ctx || !this.windGainNode) return;
    this.windGainNode.gain.linearRampToValueAtTime(volume, this.ctx.currentTime + 0.1);
  }

  // Synthesize Tibetan Singing Bowl Bell chime (detuned additive sine waves + envelope ring)
  playBowl(pitchHz: number = 144) {
    this.init();
    if (!this.ctx || !this.masterGain) return;

    // Wake context if suspended (browser user interaction requirement)
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

    const t = this.ctx.currentTime;
    const numHarmonics = 4;
    const frequencies = [pitchHz, pitchHz * 1.98, pitchHz * 2.92, pitchHz * 4.05];
    const amplitudes = [0.4, 0.2, 0.1, 0.05];

    // Detune oscillators slightly to create complex beating effects
    frequencies.forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      // Add dynamic micro-detuning
      const detuneOsc = this.ctx.createOscillator();
      const detuneGain = this.ctx.createGain();
      detuneOsc.type = 'sine';
      detuneOsc.frequency.setValueAtTime(0.2, t); // 0.2 Hz beating
      detuneGain.gain.setValueAtTime(0.8, t);

      detuneOsc.connect(detuneGain);
      detuneGain.connect(osc.frequency);

      // Setup bell hit envelope (instant rise, extremely slow decay)
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.exponentialRampToValueAtTime(amplitudes[idx], t + 0.08); // Strike transient
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 12.0); // Ring decay over 12 seconds

      osc.connect(gain);
      gain.connect(this.masterGain);

      // Run
      osc.start(t);
      detuneOsc.start(t);

      // Stop nodes after completed decay
      osc.stop(t + 13);
      detuneOsc.stop(t + 13);
    });
  }
}

export const ambientSynth = new AmbientSynth();
export default ambientSynth;
