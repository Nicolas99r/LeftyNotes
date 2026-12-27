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
      return;
    }
    this.cargar('papel', 'assets/sonidos/papel.mp3');
    this.cargar('lapiz', 'assets/sonidos/lapiz.m4a');
  }

  // Grabaciones reales. Si aún no cargan (o se abre como archivo), suena el sintetizado o nada
  async cargar(nombre, url) {
    try {
      const datos = await (await fetch(url)).arrayBuffer();
      (this.muestras ??= {})[nombre] = await this.ctx.decodeAudioData(datos);
    } catch (e) {
      console.warn('No se pudo cargar ' + url, e);
    }
  }

  // Toca un pedazo de una grabación llevando su pico a `volumen`, así todos quedan parejos
  trozo(nombre, desde, dur, volumen, { tono = 1, en = 0, agudos = 0 } = {}) {
    this.resume();
    const buffer = this.muestras?.[nombre];
    if (!buffer) return false;
    const datos = buffer.getChannelData(0);
    const fin = Math.min(datos.length, Math.floor((desde + dur) * buffer.sampleRate));
    let pico = 0.001;
    for (let i = Math.floor(desde * buffer.sampleRate); i < fin; i++) pico = Math.max(pico, Math.abs(datos[i]));

    const t = this.ctx.currentTime + en;
    const largo = dur / tono;
    const fuente = this.ctx.createBufferSource();
    fuente.buffer = buffer;
    fuente.playbackRate.value = tono;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(volumen / pico, t + 0.008); // entra y sale sin chasquido
    gain.gain.setValueAtTime(volumen / pico, t + largo * 0.65);
    gain.gain.linearRampToValueAtTime(0, t + largo);
    let salida = fuente;
    if (agudos) { // quita el ruido de fondo de la grabación
      const filtro = this.ctx.createBiquadFilter();
      filtro.type = 'highpass';
      filtro.frequency.value = agudos;
      salida = fuente.connect(filtro);
    }
    salida.connect(gain).connect(this.ctx.destination);
    fuente.start(t, desde, dur);
    return true;
  }

  // Lanzar: el roce del papel saliendo de la mano
  playThrow() {
    this.trozo('papel', 2.55, 0.22, 0.22, { tono: 1.5, agudos: 500 });
  }

  // Golpe de la bola: 'adentro', 'borde' o 'piso'. `fuerza` va de 0 a 1
  playHit(donde = 'adentro', fuerza = 1, en = 0) {
    const [tono, volumen] = { adentro: [1, 0.45], borde: [1.35, 0.3], piso: [0.8, 0.22] }[donde];
    this.trozo('papel', 3.55, 0.25, volumen * Math.max(0.3, Math.min(1, fuerza)), { tono, en });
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

    // trazos buenos de la grabación del lápiz; cada pluma los toca distinto
    const ahora = this.ctx.currentTime;
    if (ahora - (this.ultimoTrazo ?? 0) < 0.06) return; // tecleando rápido no se amontonan
    const trazos = [5.47, 8.82, 10.76, 21.26, 22.17, 23.07, 23.4]; // los que se oyen por encima del ruido
    this.iTrazo = ((this.iTrazo ?? 0) + 1 + Math.floor(Math.random() * 3)) % trazos.length;
    const [tono, dur, vol] = { pencil: [1, 0.13, 0.16], gel: [1.3, 0.1, 0.12], fountain: [0.75, 0.13, 0.17], davinci: [0.9, 0.14, 0.17] }[toolType] ?? [1, 0.12, 0.14];
    if (this.trozo('lapiz', trazos[this.iTrazo], dur, vol, { tono, agudos: 700 })) {
      this.ultimoTrazo = ahora;
      return;
    }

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
    // la hoja se hace bola en 400 ms: el crujido dura eso y un poquito más
    if (this.trozo('papel', 1.58, 0.55, 0.4)) return;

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
