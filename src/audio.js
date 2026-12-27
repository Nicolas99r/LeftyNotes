/* ----------------------------------------------------
   LeftyNotes — Web Audio API Sound Synthesizer
   Synthesizes physical drawing sounds dynamically in real-time.
   ---------------------------------------------------- */

class LeftyAudioEngine {
  constructor() {
    this.ctx = null;
    this.eraserOscNode = null;
    this.eraserGainNode = null;
    this.isErasing = false;
  }

  // Initialize Web Audio Context on user gesture
  init() {
    if (this.ctx) return;
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) {
      console.warn("Web Audio API not supported", e);
    }
  }

  resume() {
    this.init();
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  // Helper to generate a brief buffer of White Noise
  createNoiseBuffer(duration = 0.5) {
    if (!this.ctx) return null;
    const bufferSize = this.ctx.sampleRate * duration;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  // 1. CLICK PEN Sound: Sharp transient click
  playPenClick() {
    this.resume();
    if (!this.ctx) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(800, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(120, this.ctx.currentTime + 0.05);

    gain.gain.setValueAtTime(0.15, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.05);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    
    osc.start();
    osc.stop(this.ctx.currentTime + 0.06);

    // Subtle high click noise
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(0.02);
    if (noise.buffer) {
      const noiseFilter = this.ctx.createBiquadFilter();
      noiseFilter.type = 'highpass';
      noiseFilter.frequency.setValueAtTime(6000, this.ctx.currentTime);

      const noiseGain = this.ctx.createGain();
      noiseGain.gain.setValueAtTime(0.05, this.ctx.currentTime);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.02);

      noise.connect(noiseFilter);
      noiseFilter.connect(noiseGain);
      noiseGain.connect(this.ctx.destination);
      noise.start();
    }
  }

  // 2. SCRATCH WRITING Sound: Modulated based on tool type
  playWritingScratch(toolType = 'gel', speedWpm = 60) {
    this.resume();
    if (!this.ctx) return;

    // Calculate volume based on writing speed
    const speedFactor = Math.min(Math.max(speedWpm / 60, 0.5), 2.0);
    const volumeMultiplier = 0.08 * Math.min(speedFactor, 1.5);

    // Source noise buffer
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(0.15);
    if (!noise.buffer) return;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';

    const gain = this.ctx.createGain();

    // Custom sound parameters for each pen
    let freq = 2000;
    let Q = 2.0;
    let duration = 0.07;
    let clickFreq = 1000;
    let clickVol = 0.0;

    switch (toolType) {
      case 'pencil': // Soft, granular scratch
        freq = 1500;
        Q = 1.0;
        duration = 0.09;
        clickVol = 0.01;
        break;
      case 'gel': // Quick clicky ink flow
        freq = 2800;
        Q = 3.0;
        duration = 0.05;
        clickVol = 0.03;
        clickFreq = 1600;
        break;
      case 'fountain': // Wet, heavy friction drag
        freq = 1100;
        Q = 1.5;
        duration = 0.12;
        clickVol = 0.02;
        clickFreq = 700;
        break;
      case 'davinci': // Scratchy old iron-gall ink quill
        freq = 1800;
        Q = 2.5;
        duration = 0.11;
        clickVol = 0.02;
        clickFreq = 2200;
        break;
    }

    // Adjust duration slightly by speed
    duration = duration / speedFactor;

    // Configure main scratch bandpass filter
    filter.frequency.setValueAtTime(freq, this.ctx.currentTime);
    filter.Q.setValueAtTime(Q, this.ctx.currentTime);

    // Envelope
    gain.gain.setValueAtTime(volumeMultiplier, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);

    // Hook up scratch path
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);

    // Add ink flow "wet transient click" (sine wave)
    if (clickVol > 0) {
      const osc = this.ctx.createOscillator();
      const oscGain = this.ctx.createGain();

      osc.frequency.setValueAtTime(clickFreq, this.ctx.currentTime);
      oscGain.gain.setValueAtTime(clickVol, this.ctx.currentTime);
      oscGain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.025);

      osc.connect(oscGain);
      oscGain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.03);
    }

    noise.start();
    noise.stop(this.ctx.currentTime + duration);
  }

  // 3. ERASER RUB Sound: Low frequency friction loop
  startEraserSound() {
    this.resume();
    if (!this.ctx || this.isErasing) return;
    this.isErasing = true;

    // Create a loop of friction noise
    this.eraserOscNode = this.ctx.createBufferSource();
    this.eraserOscNode.buffer = this.createNoiseBuffer(1.0);
    this.eraserOscNode.loop = true;

    const filter1 = this.ctx.createBiquadFilter();
    filter1.type = 'lowpass';
    filter1.frequency.setValueAtTime(500, this.ctx.currentTime);

    const filter2 = this.ctx.createBiquadFilter();
    filter2.type = 'bandpass';
    filter2.frequency.setValueAtTime(250, this.ctx.currentTime);
    filter2.Q.setValueAtTime(1.0, this.ctx.currentTime);

    this.eraserGainNode = this.ctx.createGain();
    // Fade in
    this.eraserGainNode.gain.setValueAtTime(0, this.ctx.currentTime);
    this.eraserGainNode.gain.linearRampToValueAtTime(0.12, this.ctx.currentTime + 0.05);

    // Modulate volume slightly to simulate rubber back-and-forth strokes
    const lfo = this.ctx.createOscillator();
    lfo.frequency.setValueAtTime(8, this.ctx.currentTime); // 8Hz stroke rate
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.setValueAtTime(0.04, this.ctx.currentTime);

    lfo.connect(lfoGain);
    lfoGain.connect(this.eraserGainNode.gain);

    this.eraserOscNode.connect(filter1);
    filter1.connect(filter2);
    filter2.connect(this.eraserGainNode);
    this.eraserGainNode.connect(this.ctx.destination);

    lfo.start();
    this.eraserOscNode.start();

    this.lfoNode = lfo;
  }

  stopEraserSound() {
    if (!this.ctx || !this.isErasing) return;
    this.isErasing = false;

    const stopTime = this.ctx.currentTime + 0.1;
    if (this.eraserGainNode) {
      // Fade out
      this.eraserGainNode.gain.cancelScheduledValues(this.ctx.currentTime);
      this.eraserGainNode.gain.setValueAtTime(this.eraserGainNode.gain.value, this.ctx.currentTime);
      this.eraserGainNode.gain.linearRampToValueAtTime(0.0, stopTime);
    }

    setTimeout(() => {
      try {
        if (this.eraserOscNode) this.eraserOscNode.stop();
        if (this.lfoNode) this.lfoNode.stop();
      } catch (e) {}
    }, 150);
  }

  // 4. PAPER CRUMPLE Sound: Series of cracking noise bursts
  playPaperCrumple() {
    this.resume();
    if (!this.ctx) return;

    const duration = 0.6;
    const now = this.ctx.currentTime;

    // Trigger 8-10 tiny quick crunch bursts to simulate folding/crumpling
    for (let i = 0; i < 9; i++) {
      const delay = i * 0.05 + Math.random() * 0.03;
      const burstDur = 0.04 + Math.random() * 0.05;
      
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.createNoiseBuffer(burstDur);
      if (!noise.buffer) continue;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(3000 + Math.random() * 2000, now + delay);

      const gain = this.ctx.createGain();
      const peakVol = 0.12 * (1.0 - (i / 10)); // Decays as the crumple completes

      gain.gain.setValueAtTime(peakVol, now + delay);
      gain.gain.exponentialRampToValueAtTime(0.001, now + delay + burstDur - 0.005);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);

      noise.start(now + delay);
      noise.stop(now + delay + burstDur);
    }
  }
}

// Instantiate globally
const LeftyAudio = new LeftyAudioEngine();
