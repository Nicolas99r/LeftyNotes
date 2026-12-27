/* LeftyNotes — La hoja se arruga hasta ser una bola: cuadros recortados de assets/arrugado.jpg */

const FOTO = '<image href="assets/arrugado.jpg" width="1344" height="756"/>';

// Hojas arrugadas (verticales en la foto): se acuestan y se multiplican sobre lo escrito
const pliegues = (paso, x, y, w, h) => `
  <svg class="cuadro pliegues paso-${paso}" viewBox="0 0 ${h} ${w}" preserveAspectRatio="none" aria-hidden="true">
    <g transform="translate(0 ${w}) rotate(-90)">
      <svg width="${w}" height="${h}" viewBox="${x} ${y} ${w} ${h}" preserveAspectRatio="none">${FOTO}</svg>
    </g>
  </svg>`;

const bola = (paso, caja, silueta) => `
  <svg class="cuadro bola paso-${paso}" viewBox="${caja}" aria-hidden="true">
    <clipPath id="silueta-bola-${paso}"><polygon points="${silueta}"/></clipPath>
    <g clip-path="url(#silueta-bola-${paso})">${FOTO}</g>
  </svg>`;

// [paso, ms]: cada vez más apretada; las animaciones del CSS duran lo mismo que su paso
const LADO_BOLA = 32; // px de cada bola dentro de la caneca
let intentos = 0;
const bolasALaVista = () => document.querySelectorAll('.bola-guardada').length;

// Un solo contador: las bolas sin lanzar. Es lo que dice el letrero y la munición del minijuego
let disponibles = 0;

function contarBolas() {
  document.querySelector('.caneca-cuenta').textContent = disponibles ? `${disponibles} ${disponibles === 1 ? 'bola' : 'bolas'}` : '';
}

function gastarBola() {
  disponibles--;
  const bolas = document.querySelectorAll('.bola-guardada');
  if (bolas.length > disponibles) bolas[bolas.length - 1].remove();
  contarBolas();
}

// [x, y] en px desde la esquina inferior izquierda de la caneca: primero caben adentro, el resto queda regado
const ADENTRO = [[34, 8], [70, 9], [52, 11], [30, 30], [73, 32], [51, 35], [28, 54], [76, 55], [52, 59], [39, 77], [65, 79]];
const BORDE_Y = 92; // altura del aro: ahí pegan las bolas que ya no caben
const MAX_PISO = 14; // shortcut: en el piso se ven las últimas 14; el contador sigue
const azar = (min, max) => min + Math.random() * (max - min);
let caida = null; // dónde pega en el aro y dónde termina la bola que está por caer

function puesto(n) {
  if (n < ADENTRO.length) return { x: ADENTRO[n][0], y: ADENTRO[n][1], piso: false };
  return { x: azar(-160, -4), y: azar(-10, 16), borde: azar(10, 94), piso: true };
}

// Le dice al CSS a dónde tiene que caer la bola que se va a lanzar
function apuntar(escena) {
  const bolaEnAire = escena.querySelector('.bola.paso-4');
  const desde = bolaEnAire.getBoundingClientRect();
  const caneca = document.querySelector('.caneca-bolas').getBoundingClientRect();
  caida = puesto(bolasALaVista());
  const x = caida.piso ? caida.borde : caida.x; // si no cabe, primero pega en el aro
  const y = caida.piso ? BORDE_Y : caida.y;
  const dx = caneca.left + x - (desde.left + desde.width / 2);
  const dy = caneca.bottom - y - LADO_BOLA / 2 - (desde.top + desde.height / 2);
  escena.style.setProperty('--dx', `${dx}px`);
  escena.style.setProperty('--dy', `${dy}px`);
  escena.style.setProperty('--fin', LADO_BOLA / bolaEnAire.clientWidth || 0.2);
}

function encestar() {
  const { x, y, piso, borde } = caida ?? puesto(bolasALaVista());
  caida = null;
  const giro = (intentos * 73) % 360;
  const lado = LADO_BOLA + ((intentos * 5) % 7) - 3; // ninguna bola queda igual
  const nueva = document.querySelector('.bola.paso-4').cloneNode(true);
  nueva.setAttribute('class', piso ? 'bola-guardada en-piso' : 'bola-guardada');
  nueva.style.cssText = `left:${x}px;bottom:${y}px;width:${lado}px;rotate:${giro}deg`;
  const bolas = document.querySelector('.caneca-bolas');
  bolas.append(nueva);
  const regadas = bolas.querySelectorAll('.en-piso');
  if (regadas.length > MAX_PISO) regadas[0].remove();
  intentos++;
  disponibles++;
  contarBolas();
  LeftyAudio.playHit(piso ? 'borde' : 'adentro', 0.8);

  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.querySelector('.caneca').animate(
    [0, -4, 3, -2, 1, 0].map((g) => ({ rotate: `${g}deg` })), { duration: 420, easing: 'ease-out' });
  if (piso) rebotar(nueva, borde - x, y - BORDE_Y, giro);
}

// Del aro al piso: un salto, cae, dos botes cada vez más bajos y rueda hasta quedarse quieta.
// Se anima `translate` y no `transform`: transform giraría junto con la bola y saldría de otro lado.
function rebotar(bola, dx, dy, giro) {
  const salto = azar(24, 55);
  const dura = azar(850, 1100);
  // los dos botes que se ven en el piso
  LeftyAudio.playHit('piso', 0.9, dura * 0.48 / 1000);
  LeftyAudio.playHit('piso', 0.45, dura * 0.77 / 1000);
  const sube = 'cubic-bezier(0.33, 0.66, 0.66, 1)';
  const baja = 'cubic-bezier(0.33, 0, 0.66, 0.33)';
  const cuadro = (offset, avance, altura, easing) => ({
    offset,
    easing,
    translate: `calc(-50% + ${dx * (1 - avance)}px) ${altura}px`,
    rotate: `${giro - (1 - avance) * dx * 3}deg`,
  });
  bola.animate([
    cuadro(0, 0, dy, sube),
    cuadro(0.16, 0.2, dy - salto, baja),
    cuadro(0.48, 0.62, 0, sube),
    cuadro(0.63, 0.77, -salto * 0.4, baja),
    cuadro(0.77, 0.89, 0, sube),
    cuadro(0.85, 0.94, -salto * 0.13, baja),
    cuadro(0.92, 0.97, 0, 'ease-out'),
    cuadro(1, 1, 0),
  ], { duration: dura });
}

const PASOS = [[1, 70], [2, 90], [3, 110], [4, 130], [5, 850]];

async function arrugar(escena) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return encestar();
  for (const [paso, ms] of PASOS) {
    if (paso === 5) {
      apuntar(escena);
      LeftyAudio.playThrow(); // justo cuando la bola sale volando
    }
    escena.dataset.paso = paso;
    await new Promise((listo) => setTimeout(listo, ms));
  }
  encestar();
}

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('notebook-sheet').insertAdjacentHTML('beforeend',
    pliegues(1, 306, 238, 194, 280) + pliegues(2, 584, 250, 176, 258));
  document.querySelector('.notebook-perspective').insertAdjacentHTML('beforeend',
    bola(3, '850 284 182 188', '851,380 868,352 862,335 878,312 908,307 930,300 945,285 968,295 988,310 990,332 1012,350 1029,373 1030,402 1008,420 1006,452 985,464 965,456 940,463 918,470 904,455 872,440 868,412') +
    bola(4, '1142 309 139 142', '1143,378 1146,355 1160,335 1178,325 1197,321 1210,310 1232,316 1250,325 1255,345 1275,355 1280,385 1274,412 1262,419 1258,436 1236,445 1198,450 1184,440 1165,432 1155,420 1158,402 1145,394'));
});
