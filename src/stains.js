/* ----------------------------------------------------
   LeftyNotes — Canvas Stain & Smear Layer
   Manages background stains, permanent erasures, and hand drag trails.
   ---------------------------------------------------- */

class StainController {
  constructor() {
    this.canvas = null;
    this.ctx = null;
    
    // Offscreen canvas to persist stains across resizes
    this.offscreenCanvas = document.createElement('canvas');
    this.offscreenCtx = this.offscreenCanvas.getContext('2d');
  }

  init(canvasElement) {
    this.canvas = canvasElement;
    this.ctx = this.canvas.getContext('2d');
    
    this.resize();
    
    // Resize listener
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    if (!this.canvas) return;

    // Get exact pixel size of the container bounding box
    // offset*, not getBoundingClientRect: the paper is rotated and the canvas rotates with it
    const width = this.canvas.parentElement.offsetWidth;
    const height = this.canvas.parentElement.offsetHeight;

    // Save current content of offscreen canvas
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = this.offscreenCanvas.width;
    tempCanvas.height = this.offscreenCanvas.height;
    const tempCtx = tempCanvas.getContext('2d');
    if (this.offscreenCanvas.width > 0 && this.offscreenCanvas.height > 0) {
      tempCtx.drawImage(this.offscreenCanvas, 0, 0);
    }

    // Resize main canvas and offscreen canvas
    const dpr = window.devicePixelRatio || 1;
    this.canvas.width = width * dpr;
    this.canvas.height = height * dpr;
    this.canvas.style.width = `${width}px`;
    this.canvas.style.height = `${height}px`;

    this.offscreenCanvas.width = width * dpr;
    this.offscreenCanvas.height = height * dpr;

    // Scale contexts
    this.ctx.scale(dpr, dpr);
    this.offscreenCtx.scale(dpr, dpr);

    // Restore saved drawing (stretching slightly if size changed, which is fine for organic stains)
    if (tempCanvas.width > 0 && tempCanvas.height > 0) {
      this.offscreenCtx.drawImage(tempCanvas, 0, 0, tempCanvas.width / dpr, tempCanvas.height / dpr);
      this.redraw();
    }
  }

  // Draw offscreen content onto display canvas
  redraw() {
    if (!this.ctx || !this.canvas) return;
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    
    const dpr = window.devicePixelRatio || 1;
    this.ctx.drawImage(this.offscreenCanvas, 0, 0, this.canvas.width / dpr, this.canvas.height / dpr);
  }

  // Draw permanent graphite or ink smudge when erasing (Cicatrices Eternas)
  drawEraserMark(x, y, radius = 25) {
    if (!this.offscreenCtx) return;
    const ctx = this.offscreenCtx;

    ctx.save();
    
    // Create an eraser shadow gradient
    // Outer edge is soft, inner edge is a mix of graphite gray and paper cream
    const grad = ctx.createRadialGradient(x, y, 2, x, y, radius);
    grad.addColorStop(0, 'rgba(80, 75, 70, 0.12)'); // core grey
    grad.addColorStop(0.3, 'rgba(100, 95, 90, 0.08)'); // smear ring
    grad.addColorStop(0.7, 'rgba(120, 115, 110, 0.03)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();

    // Add a bit of rubber "eraser roll shavings" texture
    // tiny dark crumbs around the erasure center
    ctx.fillStyle = 'rgba(40, 40, 40, 0.25)';
    const crumbs = 2 + Math.floor(Math.random() * 4);
    for (let i = 0; i < crumbs; i++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = (0.2 + Math.random() * 0.7) * radius;
      const cx = x + Math.cos(angle) * dist;
      const cy = y + Math.sin(angle) * dist;
      const size = 0.5 + Math.random() * 1.5;
      
      ctx.beginPath();
      ctx.arc(cx, cy, size, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
    this.redraw();
  }

  // La mano arrastra la tinta fresca hacia la derecha: la letra queda nítida y deja vetas finas
  drawDragSmudge(x, y, { char, font, width, length, tool }) {
    if (!this.offscreenCtx) return;
    const ctx = this.offscreenCtx;
    const rgb = { pencil: '75, 75, 78', fountain: '0, 47, 167' }[tool] || '32, 52, 120';
    const azar = (min, max) => min + Math.random() * (max - min);

    ctx.save();
    ctx.font = font;
    ctx.textBaseline = 'middle';

    // 1. la forma de la letra, estirada y cada vez más pálida
    const pasos = Math.ceil(length);
    for (let i = 1; i <= pasos; i++) {
      ctx.fillStyle = `rgba(${rgb}, ${0.05 * (1 - i / pasos) ** 1.5})`;
      ctx.fillText(char, x + i, y + i * 0.04);
    }

    // 2. hilos secos que se escapan más lejos que la mancha
    for (let k = 0; k < 4; k++) {
      const desde = x + width * azar(0.2, 0.9);
      const hasta = desde + length * azar(0.6, 1.7);
      const alto = y + azar(-5, 8);
      const veta = ctx.createLinearGradient(desde, alto, hasta, alto);
      veta.addColorStop(0, `rgba(${rgb}, ${azar(0.12, 0.3)})`);
      veta.addColorStop(1, `rgba(${rgb}, 0)`);
      ctx.strokeStyle = veta;
      ctx.lineWidth = azar(0.4, 1.4);
      ctx.beginPath();
      ctx.moveTo(desde, alto);
      ctx.quadraticCurveTo((desde + hasta) / 2, alto + azar(-1, 2), hasta, alto + azar(0, 3));
      ctx.stroke();
    }

    // 3. de vez en cuando, la sombra ancha que deja el canto de la mano
    if (Math.random() < 0.12) {
      ctx.translate(x + length, y + azar(4, 14));
      ctx.rotate(azar(0.1, 0.45));
      ctx.scale(azar(2.5, 4), 1);
      const nube = ctx.createRadialGradient(0, 0, 0, 0, 0, 11);
      nube.addColorStop(0, `rgba(${rgb}, 0.09)`);
      nube.addColorStop(1, `rgba(${rgb}, 0)`);
      ctx.fillStyle = nube;
      ctx.fillRect(-11, -11, 22, 22);
    }

    ctx.restore();
    this.redraw();
  }

  // Draw splatters when "Mano Sucia" drops ink
  addInkDrip(x, y, size = 3) {
    if (!this.offscreenCtx) return;
    const ctx = this.offscreenCtx;

    ctx.save();
    
    // Fountain pen blue ink color
    const baseColor = 'rgba(0, 47, 167, 0.85)';
    const bleedColor = 'rgba(0, 47, 167, 0.15)';

    // 1. Draw outer bleeding halo
    ctx.fillStyle = bleedColor;
    ctx.beginPath();
    ctx.arc(x, y, size * 2.2, 0, Math.PI * 2);
    ctx.fill();

    // 2. Draw dense core
    ctx.fillStyle = baseColor;
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fill();

    // 3. Add tiny satellite droplets
    const satelliteCount = 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < satelliteCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = size * (1.5 + Math.random() * 2.0);
      const sx = x + Math.cos(angle) * dist;
      const sy = y + Math.sin(angle) * dist;
      const sSize = size * (0.15 + Math.random() * 0.3);

      // Core
      ctx.fillStyle = baseColor;
      ctx.beginPath();
      ctx.arc(sx, sy, sSize, 0, Math.PI * 2);
      ctx.fill();
      
      // Feathered tail dragging outwards
      ctx.strokeStyle = bleedColor;
      ctx.lineWidth = sSize;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(sx, sy);
      ctx.stroke();
    }

    ctx.restore();
    this.redraw();
  }

  // Tints the right margin metallic grey for "Mano de Plata" pencil sheen
  drawGraphiteSheen(intensity = 0) {
    if (!this.offscreenCtx || !this.canvas) return;
    const ctx = this.offscreenCtx;
    const dpr = window.devicePixelRatio || 1;
    const w = this.canvas.width / dpr;
    const h = this.canvas.height / dpr;

    // We clear the old sheen area and draw it based on intensity
    // The sheen sits on the right hand side of the paper
    ctx.save();
    
    // Create metal gradient
    // Starts from right side and blends inwards
    const grad = ctx.createLinearGradient(w - 120, 0, w, 0);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(0.5, `rgba(120, 125, 130, ${intensity * 0.05})`);
    grad.addColorStop(0.85, `rgba(180, 185, 190, ${intensity * 0.12})`);
    grad.addColorStop(1, `rgba(140, 145, 150, ${intensity * 0.18})`);

    ctx.fillStyle = grad;
    // Fill vertical rectangle on right edge
    ctx.fillRect(w - 150, 0, 150, h);

    ctx.restore();
    this.redraw();
  }

  // Clear everything on crumpled paper
  clear() {
    if (!this.ctx || !this.offscreenCtx || !this.canvas) return;
    
    const dpr = window.devicePixelRatio || 1;
    const w = this.canvas.width / dpr;
    const h = this.canvas.height / dpr;

    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.offscreenCtx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    
    // Re-fill offscreen with transparent black
    this.offscreenCtx.clearRect(0, 0, w, h);
    this.redraw();
  }
}

// Instantiate globally
const Stains = new StainController();
