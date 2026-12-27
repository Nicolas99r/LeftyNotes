/* Secreto de la papelera: el escritorio se despeja y lanzas tus hojas arrugadas. Unidades: px de pantalla. */

// La dificultad sube con cada canasta: más lejos, papelera más chica, viento y al final se mueve
function nivel(puntos, W, H) {
  const s = Math.max(0.55, Math.min(1.2, Math.min(W, H * 1.4) / 1000));
  const chica = Math.max(0.72, 1 - puntos * 0.028);
  return {
    s, W, H,
    g: 1800 * s,
    r: 28 * s,
    piso: H * 0.86,
    salida: { x: W * 0.16, y: H * 0.86 - 150 * s },
    aro: { x: W * Math.min(0.84, 0.58 + puntos * 0.035), w: 150 * s * chica, h: 170 * s * chica },
    viento: puntos < 3 ? 0 : Math.min(1, 0.25 + (puntos - 3) * 0.1) * (puntos % 2 ? 1 : 0.6),
    vaiven: puntos < 6 ? 0 : Math.min(90, 25 + (puntos - 6) * 10) * s,
  };
}

// El gesto va hacia donde quieres que vaya; más largo, más duro
function lanzar(dx, dy, m) {
  const largo = Math.hypot(dx, dy);
  const k = (7 * Math.min(largo, 270 * m.s)) / (largo || 1);
  return { x: m.salida.x, y: m.salida.y, vx: dx * k, vy: dy * k, giro: 0, dentro: false, quieta: false };
}

// Rebote contra un segmento (las paredes de la papelera; sus puntas son el aro)
function rebotar(b, r, ax, ay, bx, by) {
  const ux = bx - ax, uy = by - ay;
  const t = Math.max(0, Math.min(1, ((b.x - ax) * ux + (b.y - ay) * uy) / (ux * ux + uy * uy)));
  const nx = b.x - ax - ux * t, ny = b.y - ay - uy * t;
  const d = Math.hypot(nx, ny);
  if (d >= r || !d) return;
  const x = nx / d, y = ny / d, choque = b.vx * x + b.vy * y;
  b.x += x * (r - d);
  b.y += y * (r - d);
  if (choque < 0) {
    b.golpe = { donde: 'borde', fuerza: -choque / 600 };
    b.vx -= 1.5 * choque * x;
    b.vy -= 1.5 * choque * y;
  }
}

function paso(b, m, aroX, dt) {
  if (b.quieta) return b;
  const antes = b.y;
  b.vx -= m.viento * 420 * m.s * dt * (b.dentro ? 0 : 1);
  b.vy += m.g * dt;
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  b.giro += (b.vx * dt) / m.r;
  const { w, h } = m.aro;
  const arriba = m.piso - h;
  if (!b.dentro && b.vy > 0 && antes <= arriba && b.y > arriba && Math.abs(b.x - aroX) < w / 2 - m.r * 0.35) b.dentro = true;
  if (b.dentro) { // ya no sale: se asienta al fondo
    const margen = Math.max(0, w * 0.38 - m.r);
    b.x = Math.max(aroX - margen, Math.min(aroX + margen, b.x));
    b.vx *= 0.9;
    if (b.y >= m.piso - m.r) {
      b.golpe = { donde: 'adentro', fuerza: 1 };
      b.y = m.piso - m.r;
      b.quieta = true;
    }
    return b;
  }
  rebotar(b, m.r, aroX - w / 2, arriba, aroX - w * 0.38, m.piso);
  rebotar(b, m.r, aroX + w / 2, arriba, aroX + w * 0.38, m.piso);
  if (b.x < m.r) { b.x = m.r; b.vx = Math.abs(b.vx) * 0.5; }
  if (b.x > m.W - m.r) { b.x = m.W - m.r; b.vx = -Math.abs(b.vx) * 0.5; }
  if (b.y > m.piso - m.r) {
    if (b.vy > 120) b.golpe = { donde: 'piso', fuerza: b.vy / 800 };
    b.y = m.piso - m.r;
    b.vy = b.vy > 120 ? -b.vy * 0.4 : 0;
    b.vx *= b.vy ? 0.7 : 0.94;
    if (!b.vy && Math.abs(b.vx) < 12) b.quieta = true;
  }
  return b;
}

if (typeof document !== 'undefined') (() => {
  document.body.insertAdjacentHTML('beforeend', `
    <dialog id="tiro" aria-label="Lanzamiento de bolas de papel">
      <canvas>Arrastra desde la hoja hacia la papelera y suelta.</canvas>
      <p class="letrero titulo">modo lanzamiento</p>
      <p class="letrero marcador" aria-live="polite"></p>
      <p class="letrero aviso" aria-live="polite"></p>
      <button type="button" class="letrero">‹ volver al cuaderno</button>
    </dialog>`);
  const dialogo = document.getElementById('tiro');
  const lienzo = dialogo.querySelector('canvas');
  const marcador = dialogo.querySelector('.marcador');
  const aviso = dialogo.querySelector('.aviso');
  const g = lienzo.getContext('2d');
  const foto = new Image();
  foto.src = 'assets/arrugado.jpg';
  const caneca = document.querySelector('.caneca');

  let puntos = 0, bola = null, tiradas = [], gesto = null, tiempo = 0, antes = 0, cuadro = 0, entrada = 0, saliendo = false, cierre = 0;
  let desde = null; // dónde estaba la papelera del cuaderno: desde ahí viaja
  const record = () => { try { return Number(localStorage.getItem('lefty-record-canastas')) || 0; } catch { return 0; } };
  const actual = () => nivel(puntos, lienzo.clientWidth, lienzo.clientHeight);
  const aroX = (m) => m.aro.x + Math.sin(tiempo * 1.4) * m.vaiven;
  const anunciar = (texto) => { aviso.textContent = texto; aviso.hidden = !texto; };
  const marcar = () => { marcador.textContent = `canastas ${puntos} · récord ${record()} · bolas ${disponibles}`; };

  const hoja = (x, y, w, h, giro) => {
    g.save();
    g.translate(x, y);
    g.rotate(giro);
    g.shadowColor = 'rgba(0,0,0,0.4)';
    g.shadowBlur = 14;
    g.shadowOffsetY = 8;
    g.fillStyle = '#faf6ee';
    g.fillRect(-w / 2, -h / 2, w, h);
    g.shadowColor = 'transparent';
    g.fillStyle = '#cfdde6';
    for (let l = -h / 2 + 24; l < h / 2; l += 18) g.fillRect(-w / 2, l, w, 1);
    g.fillStyle = '#efa7a7';
    g.fillRect(-w / 2 + 26, -h / 2, 2, h);
    g.restore();
  };

  const dibujarBola = (x, y, r, giro) => {
    g.save();
    g.translate(x, y);
    g.rotate(giro);
    g.beginPath();
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2, k = r * (1 + 0.09 * Math.sin(i * 4.3));
      g.lineTo(Math.cos(a) * k, Math.sin(a) * k);
    }
    g.closePath();
    g.shadowColor = 'rgba(0,0,0,0.45)';
    g.shadowBlur = 8;
    g.shadowOffsetY = 5;
    g.fillStyle = '#e6e4e0';
    g.fill();
    g.shadowColor = 'transparent';
    g.clip();
    g.drawImage(foto, 1150, 312, 128, 132, -r * 1.1, -r * 1.1, r * 2.2, r * 2.2);
    g.restore();
  };

  // papelera de malla vista de lado; `parte` separa fondo y frente para que la bola quede adentro
  const papelera = (x, base, w, h, parte) => {
    const arriba = base - h, ry = w * 0.11;
    const metal = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
    ['#5b616a', '#f4f6f9', '#9aa1ab', '#e4e7ec', '#4d535c'].forEach((c, i) => metal.addColorStop(i / 4, c));
    const cuerpo = () => {
      g.beginPath();
      g.moveTo(x - w / 2, arriba);
      g.lineTo(x - w * 0.38, base);
      g.ellipse(x, base, w * 0.38, ry * 0.7, 0, Math.PI, 0, true);
      g.lineTo(x + w / 2, arriba);
      g.ellipse(x, arriba, w / 2, ry, 0, 0, Math.PI);
    };
    g.strokeStyle = metal;
    if (parte === 'atras') {
      g.fillStyle = 'rgba(0,0,0,0.35)';
      g.beginPath(); g.ellipse(x + w * 0.08, base + 4, w * 0.6, ry, 0, 0, 7); g.fill();
      g.fillStyle = 'rgba(15,10,6,0.6)';
      cuerpo(); g.fill();
      g.lineWidth = w * 0.035;
      g.beginPath(); g.ellipse(x, arriba, w / 2, ry, 0, Math.PI, Math.PI * 2); g.stroke();
      return;
    }
    g.save();
    cuerpo();
    g.clip();
    g.strokeStyle = 'rgba(214,219,226,0.85)';
    g.lineWidth = Math.max(1, w * 0.011);
    g.beginPath();
    for (let i = -w * 1.6; i < w * 1.6; i += w / 8) {
      g.moveTo(x + i, arriba - ry); g.lineTo(x + i + h * 0.7, base + ry);
      g.moveTo(x + i, arriba - ry); g.lineTo(x + i - h * 0.7, base + ry);
    }
    g.stroke();
    g.restore();
    g.lineCap = 'round';
    g.lineWidth = w * 0.06;
    g.beginPath(); g.ellipse(x, base, w * 0.38, ry * 0.7, 0, 0, Math.PI); g.stroke();
    g.beginPath(); g.ellipse(x, arriba, w / 2, ry, 0, 0, Math.PI); g.stroke();
  };

  const ventilador = (m) => {
    const R = 52 * m.s, x = m.W - R * 0.9, y = m.H * 0.3;
    g.save();
    g.translate(x, y);
    g.scale(0.55, 1);
    g.fillStyle = 'rgba(20,20,24,0.45)';
    g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill();
    g.save();
    g.rotate(tiempo * (6 + m.viento * 22));
    g.fillStyle = '#8fc3d6';
    for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); g.beginPath(); g.ellipse(0, -R * 0.48, R * 0.27, R * 0.45, 0, 0, 7); g.fill(); }
    g.restore();
    g.strokeStyle = '#d9dde2';
    g.lineWidth = 3;
    for (const k of [1, 0.65, 0.3]) { g.beginPath(); g.arc(0, 0, R * k, 0, 7); g.stroke(); }
    g.restore();
    g.strokeStyle = 'rgba(230,245,255,0.45)';
    g.lineWidth = 3;
    g.lineCap = 'round';
    for (let i = 0; i < 3 + m.viento * 7; i++) {
      const avance = (tiempo * (0.3 + m.viento) + i * 0.31) % 1;
      const px = x - R - avance * m.W * 0.55, py = y - R + ((i * 47) % 100) / 50 * R * 2;
      g.globalAlpha = 1 - avance;
      g.beginPath(); g.moveTo(px, py); g.lineTo(px + 20 + m.viento * 36, py); g.stroke();
    }
    g.globalAlpha = 1;
  };

  const dibujar = () => {
    const dpr = window.devicePixelRatio || 1;
    const W = lienzo.clientWidth, H = lienzo.clientHeight;
    if (lienzo.width !== Math.round(W * dpr) || lienzo.height !== Math.round(H * dpr)) {
      lienzo.width = Math.round(W * dpr);
      lienzo.height = Math.round(H * dpr);
    }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    const m = actual();
    const p = 1 - (1 - entrada) ** 3; // todo llega frenando
    const lejos = (1 - p) * W * 0.4;

    hoja(m.salida.x - lejos - 20 * m.s, m.salida.y + 40 * m.s, 190 * m.s, 250 * m.s, -0.22);
    hoja(m.salida.x - lejos, m.salida.y + 46 * m.s, 190 * m.s, 250 * m.s, -0.08);
    g.globalAlpha = p;
    if (m.viento) ventilador(m);
    g.globalAlpha = 1;

    // la papelera viaja desde su esquina del cuaderno hasta el juego
    const x = desde.x + (aroX(m) - desde.x) * p;
    const base = desde.base + (m.piso - desde.base) * p;
    const w = desde.w + (m.aro.w - desde.w) * p;
    const h = desde.h + (m.aro.h - desde.h) * p;
    tiradas.forEach((t) => !t.dentro && dibujarBola(t.x, t.y, m.r, t.giro));
    papelera(x, base, w, h, 'atras');
    // las que entraron se mueven con la papelera
    tiradas.filter((t) => t.dentro).slice(-6).forEach((t, i) => dibujarBola(x + t.corrida, base - m.r - (i % 3) * m.r * 0.7, m.r * 0.9, t.giro));
    if (bola?.dentro) dibujarBola(bola.x, bola.y, m.r, bola.giro);
    papelera(x, base, w, h, 'frente');
    if (bola && !bola.dentro) dibujarBola(bola.x, bola.y, m.r, bola.giro);

    if (!bola && disponibles && p === 1) {
      dibujarBola(m.salida.x, m.salida.y, m.r, 0);
      if (gesto) { // solo dirección y fuerza: nada de dónde va a caer
        const v = lanzar(gesto.dx, gesto.dy, m);
        g.setLineDash([9, 9]);
        g.strokeStyle = 'rgba(250,246,238,0.8)';
        g.lineWidth = 4;
        g.beginPath(); g.moveTo(m.salida.x, m.salida.y); g.lineTo(m.salida.x + v.vx * 0.13, m.salida.y + v.vy * 0.13); g.stroke();
        g.setLineDash([]);
      }
    }
  };

  const terminar = () => {
    const m = actual();
    if (bola.dentro) {
      const antesM = m;
      puntos++;
      const despues = actual();
      anunciar(!antesM.viento && despues.viento ? '¡ojo! prendieron el ventilador'
        : !antesM.vaiven && despues.vaiven ? 'alguien está moviendo la papelera'
        : puntos > 2 && puntos % 3 === 0 ? '¡qué chimba!' : '¡adentro!');
      try { localStorage.setItem('lefty-record-canastas', Math.max(record(), puntos)); } catch { /* sin almacenamiento */ }
    } else {
      anunciar('ni cerca jaja');
    }
    tiradas = [...tiradas, { ...bola, corrida: bola.x - aroX(m) }].slice(-20);
    bola = null;
    marcar();
    if (!disponibles) anunciar('sin bolas: ve a arruinar más hojas');
  };

  const animar = (ahora) => {
    const dt = Math.min(0.05, (ahora - antes) / 1000 || 0);
    antes = ahora;
    tiempo += dt;
    entrada = Math.max(0, Math.min(1, entrada + (saliendo ? -dt : dt) / 0.7));
    if (saliendo && !entrada) return dialogo.close();
    if (bola) {
      const m = actual();
      for (let i = 0; i < 6; i++) paso(bola, m, aroX(m), dt / 6); // pasos cortos para no atravesar la malla
      // un golpe suena una vez: la malla puede tocarse varios cuadros seguidos
      if (bola.golpe) {
        if (bola.golpe.fuerza > 0.12 && tiempo - (bola.sono ?? 0) > 0.12) {
          LeftyAudio.playHit(bola.golpe.donde, bola.golpe.fuerza);
          bola.sono = tiempo;
        }
        bola.golpe = null;
      }
      if (bola.quieta || tiempo - bola.salio > 4) terminar();
    }
    dibujar();
    cuadro = requestAnimationFrame(animar);
  };

  lienzo.addEventListener('pointerdown', (e) => {
    if (bola || !disponibles || saliendo) return;
    lienzo.setPointerCapture(e.pointerId);
    gesto = { x: e.clientX, y: e.clientY, dx: 0, dy: 0 };
  });
  lienzo.addEventListener('pointermove', (e) => {
    if (!gesto) return;
    gesto.dx = e.clientX - gesto.x;
    gesto.dy = e.clientY - gesto.y;
  });
  lienzo.addEventListener('pointercancel', () => { gesto = null; });
  lienzo.addEventListener('pointerup', () => {
    if (!gesto) return;
    const { dx, dy } = gesto;
    gesto = null;
    if (Math.hypot(dx, dy) < 30) return; // un toque no gasta bola
    bola = { ...lanzar(dx, dy, actual()), salio: tiempo };
    anunciar('');
    LeftyAudio.playThrow();
    gastarBola();
    marcar();
  });

  const salir = () => {
    saliendo = true;
    gesto = null;
    document.body.classList.remove('lanzando'); // el cuaderno vuelve mientras el juego se va
    dialogo.classList.add('saliendo');
    // con la pestaña oculta no hay cuadros: el temporizador cierra igual
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) dialogo.close();
    else cierre = setTimeout(() => dialogo.close(), 900);
  };
  dialogo.querySelector('button').addEventListener('click', salir);
  dialogo.addEventListener('cancel', (e) => { e.preventDefault(); salir(); });
  dialogo.addEventListener('close', () => {
    cancelAnimationFrame(cuadro);
    clearTimeout(cierre);
    document.body.classList.remove('lanzando');
    document.getElementById('hidden-input').focus();
  });

  // Se descubre tocando la papelera tres veces seguidas
  let toques = [];
  const tocar = () => {
    toques = [...toques.filter((t) => Date.now() - t < 1500), Date.now()];
    caneca.animate([0, -7, 6, -3, 0].map((r) => ({ rotate: `${r}deg` })), { duration: 300 });
    if (toques.length < 3) return;
    toques = [];
    const c = caneca.getBoundingClientRect();
    desde = { x: c.left + c.width / 2, base: c.bottom - 6, w: c.width * 0.92, h: c.height * 0.8 };
    puntos = 0;
    tiradas = [];
    bola = null;
    saliendo = false;
    entrada = matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 0;
    dialogo.classList.remove('saliendo');
    dialogo.showModal();
    document.body.classList.add('lanzando');
    marcar();
    anunciar(disponibles ? 'arrastra hacia la papelera y suelta' : 'sin bolas: ve a arruinar más hojas');
    antes = performance.now();
    cuadro = requestAnimationFrame(animar);
  };
  caneca.tabIndex = 0;
  caneca.setAttribute('role', 'button');
  caneca.setAttribute('aria-label', 'Papelera');
  caneca.addEventListener('click', tocar);
  caneca.addEventListener('keydown', (e) => { if (e.key === 'Enter') tocar(); });
})();

if (typeof module !== 'undefined') module.exports = { nivel, lanzar, paso };
