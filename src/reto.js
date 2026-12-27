/* LeftyNotes — El reto: copia la frase y mira cuánto arruinas la hoja */

// Para agregar un reto, suma una frase (máximo 70 caracteres) a su categoría o crea otra.
const BANCO = {
  '¿Aguantas copiar esto siendo zurdo?': [
    'El mundo fue hecho para los diestros',
    'Ser zurdo es un deporte de alto riesgo',
    'Mi mano izquierda sabe lo que hace, casi',
    'Nadie pensó en mí al inventar este cuaderno',
    'La argolla del cuaderno es mi enemiga',
    'Escribo de lado porque la vida me obligó',
    'Tengo tinta hasta el codo y es martes',
    'Las tijeras del colegio me deben una disculpa',
    'Un diestro jamás entenderá este dolor',
    'Nací del lado correcto, o sea, el izquierdo',
  ],
  'Carta de amor. No la arruines.': [
    'Desde que te vi no dejo de pensar en ti',
    'Me gustas más que el arroz con huevo',
    'Si fueras tinta, me dejaría manchar',
    'Te escribo con la mano más cerca al corazón',
    'Contigo hasta el lunes se siente viernes',
    'Guardé tu nombre donde nadie lo borra',
    'Quería decirlo bonito y me salió esto',
    '¿Vamos por un helado o me declaro ya?',
  ],
  'Te están dictando un recado': [
    'Llamó tu mamá: que no olvides el arroz',
    'Que saques la carne del congelador ya',
    'Dice tu jefe que la reunión era ayer',
    'Llegó el recibo de la luz y vino furioso',
    'La vecina pide que bajes la guitarra',
    'Que si vas a venir o no, que respondas',
    'El perro ya comió, no le creas la cara',
    'Tu tía manda saludos y una cadena',
  ],
  'Lista del mercado': [
    'huevos, arepas, café, aguacate y papel',
    'plátano maduro, queso, panela y limones',
    'jabón, lentejas, cilantro y un antojo',
    'leche, pan, tomate y algo rico para hoy',
    'mazorca, pollo, papa criolla y guascas',
    'chocolate, galletas y cero remordimientos',
    'cebolla larga, ajo, arroz y bocadillo',
    'comida del gato antes que la mía',
  ],
  'Castigo de colegio': [
    'No debo manchar el cuaderno de nadie más',
    'No debo dibujar al profesor en el examen',
    'Prometo no copiar la tarea en el bus',
    'No debo pelear por el pupitre de la punta',
    'Entregaré los trabajos antes de la medianoche',
    'No volveré a decir que la impresora falló',
    'Debo traer mi propio esfero a clase',
  ],
  'Trabalenguas, sin prisa (o sí)': [
    'Tres tristes tigres tragan trigo en un trigal',
    'Pablito clavó un clavito en la calva de un calvito',
    'El cielo está enladrillado, quién lo desenladrillará',
    'Como poco coco como, poco coco compro',
    'Erre con erre cigarro, erre con erre barril',
    'Pepe Pecas pica papas con un pico',
    'Me han dicho un dicho que dicen que he dicho yo',
  ],
  'Firma este contrato': [
    'Acepto los términos sin haberlos leído',
    'Prometo devolver el esfero que me presten',
    'Juro que mañana sí empiezo el gimnasio',
    'Me comprometo a lavar la loza sin quejarme',
    'Cedo mi porción de pizza solo bajo amenaza',
    'Autorizo que me despierten a punta de café',
    'Declaro que la mancha ya estaba ahí',
  ],
  'Examen final': [
    'La mitocondria es la central de energía',
    'El agua hierve antes en Bogotá que en la costa',
    'La hipotenusa es el lado más largo',
    'Las plantas fabrican su comida con la luz',
    'La Tierra tarda un año en rodear al Sol',
    'Un píxel es la unidad mínima de una imagen',
    'El sonido no viaja por el vacío',
  ],
  'Nota para la nevera': [
    'El último pedazo de torta es mío, gracias',
    'Quien se acabó el hielo, que haga más',
    'Hay sopa, caliéntala y no la mires feo',
    'No es yogur, es mi experimento',
    'Salí a correr. Mentira, fui por pan',
    'Riega la mata antes de que me demande',
    'Si tocas mi arequipe, lo sabré',
  ],
  'Dedicatoria de cumpleaños': [
    'Que cumplas muchos más, con mucho cariño',
    'Un año más viejo y todavía sin instrucciones',
    'Te regalo mi presencia, que está carísima',
    'Que la torta te alcance y los años no pesen',
    'Feliz vuelta al sol, no te marees',
    'Brindo por ti y por quien pague la cuenta',
  ],
  'Refrán de la abuela': [
    'Camarón que se duerme se lo lleva la corriente',
    'Al que madruga Dios le ayuda',
    'En casa de herrero, cuchillo de palo',
    'Más vale pájaro en mano que ciento volando',
    'Árbol que nace torcido jamás su tronco endereza',
    'No por mucho madrugar amanece más temprano',
    'Perro que ladra no muerde',
    'A caballo regalado no se le mira el diente',
  ],
  'Diario secreto': [
    'Hoy fingí que entendía todo en la reunión',
    'Saludé a alguien que no me estaba saludando',
    'Ensayé una pelea en la ducha y la gané',
    'Dije que ya iba y seguía en pijama',
    'Abrí la nevera cuatro veces buscando nada',
    'Me reí de un chiste que no escuché',
    'Hoy casi soy una persona organizada',
  ],
  'Receta urgente': [
    'Dos tazas de harina, un huevo y mucha fe',
    'Sofría la cebolla hasta que huela a hogar',
    'Arepa, mantequilla, queso y silencio',
    'Si se quema, se llama ahumado',
    'Agregue sal al gusto y luego pida perdón',
    'El chocolate se bate hasta que haga espuma',
  ],
  'Excusa para el profe': [
    'Mi perro se comió la tarea, lo juro',
    'Se fue la luz justo cuando iba a guardar',
    'La hice, pero se quedó en la otra maleta',
    'Mi computador decidió actualizarse solo',
    'Había trancón, hasta en mi cabeza',
    'La tinta se corrió y con ella mis respuestas',
  ],
  'Mensaje en una botella': [
    'Si lees esto, manden tijeras para zurdos',
    'Estoy bien, pero se acabó el café',
    'Llevo tres días en esta isla sin internet',
    'El coco ya me responde cuando le hablo',
    'Traigan un cargador antes que un barco',
  ],
  'Disculpa formal': [
    'Perdón por dejar tu cuaderno todo azul',
    'Lamento haber chocado tu codo en el almuerzo',
    'Siento haber respondido el mensaje un mes tarde',
    'Perdóname, pensé que la empanada era de todos',
    'No fue mi intención borrar el tablero entero',
  ],
  'Profecía': [
    'Algún día los pupitres serán de los nuestros',
    'Llegará un cuaderno que abra al otro lado',
    'En el futuro ninguna tinta se correrá',
    'Un zurdo gobernará y prohibirá las argollas',
    'Pronto los abrelatas pedirán perdón',
  ],
  'Poema de medianoche': [
    'La luna también escribe con la izquierda',
    'La lluvia dicta y yo apenas copio',
    'Hay canciones que suenan a volver a casa',
    'El silencio también tiene su ritmo',
    'Se me fue el sueño detrás de una idea',
    'Guardo un atardecer para los días grises',
  ],
};
const RETOS = Object.entries(BANCO).flatMap(([titulo, frases]) => frases.map((f) => [titulo, f]));

// shortcut: ritmo fijo para todos; si en celular se siente imposible, dar más segundos a pantallas táctiles
// al revés toca leer en el espejo: el doble de tiempo
const segundosPara = (frase, espejo) => Math.round(3 + frase.length * 0.25) * (espejo ? 2 : 1);

let bolsa = [];
// Salen todos antes de que se repita alguno
function sacarReto() {
  if (!bolsa.length) bolsa = [...RETOS].sort(() => Math.random() - 0.5);
  return bolsa.pop();
}

// Solo cuentan letras y números: tildes, mayúsculas, signos y espacios se perdonan (teclados de celular)
const limpiar = (texto) => texto.normalize('NFD').toLowerCase().replace(/[^a-z0-9]/g, '');

// copiado: hasta qué letra de la frase va bien; error: escribió algo distinto; listo: la copió toda
function avance(frase, escrito) {
  const meta = limpiar(frase);
  const hecho = limpiar(escrito);
  let ok = 0;
  while (ok < hecho.length && hecho[ok] === meta[ok]) ok++;
  let copiado = 0;
  for (let vistas = 0; copiado < frase.length && vistas + limpiar(frase[copiado]).length <= ok; copiado++) {
    vistas += limpiar(frase[copiado]).length;
  }
  return { copiado, error: ok < hecho.length, listo: ok === meta.length && hecho.length === meta.length };
}

function porcentajeArruinado(lines) {
  const letras = lines.flat().filter((c) => c.char !== ' ');
  return letras.length ? Math.round((100 * letras.filter((c) => c.smudged).length) / letras.length) : 0;
}

function veredicto(pct, hizoTrampa) {
  if (hizoTrampa) return 'Escribiste al revés. Da Vinci estaría orgulloso.';
  if (pct < 20) return 'Sospechosamente limpio. ¿Seguro que eres de los nuestros?';
  if (pct < 55) return 'Una mancha digna. La palma ya lo sabe.';
  return 'Desastre total. Bienvenido al club zurdo.';
}

// La hoja se redibuja a mano: una captura del DOM necesitaría una librería.
function dibujarTarjeta(pct, nota) {
  const card = document.createElement('canvas');
  card.width = card.height = 1080;
  const g = card.getContext('2d');
  const paper = document.querySelector('.paper');
  const letras = [...paper.querySelectorAll('.char-span:not(.dummy-char)')];
  // Recorta la hoja a lo escrito, para que se lea en un chat
  const cajas = letras.map((span) => {
    const caja = { span, ...offsetWithin(span, paper) };
    const linea = span.closest('.espejo'); // offsetLeft ignora el volteo: se refleja a mano
    if (linea) caja.left = 2 * offsetWithin(linea, paper).left + linea.offsetWidth - caja.left - span.offsetWidth;
    return caja;
  });
  const desde = Math.max(0, Math.min(...cajas.map((c) => c.left)) - 24);
  const hasta = Math.max(desde + 240, ...cajas.map((c) => c.left + c.span.offsetWidth + 24));
  const escala = 1000 / (hasta - desde);

  g.fillStyle = '#2b1a0e';
  g.fillRect(0, 0, 1080, 1080);
  g.textAlign = 'center';
  g.fillStyle = '#fff';
  g.font = '600 64px Outfit, sans-serif';
  g.fillText(`Arruiné el ${pct}% de mi hoja`, 540, 130);
  g.fillStyle = '#d1b89d';
  g.font = '32px Outfit, sans-serif';
  g.fillText(nota || 'escribiendo como zurdo', 540, 185);

  g.save();
  g.translate(40, 260);
  g.beginPath();
  g.rect(0, 0, 1000, 700);
  g.clip();
  g.scale(escala, escala);
  g.translate(-desde, 0);
  const alto = 700 / escala;
  g.fillStyle = '#f9f6ee';
  g.fillRect(0, 0, paper.offsetWidth, alto);
  g.fillStyle = '#cfdde6';
  for (let y = 62; y < alto; y += 32) g.fillRect(0, y, paper.offsetWidth, 1);
  g.drawImage(Stains.offscreenCanvas, 0, 0, paper.offsetWidth, paper.offsetHeight);

  g.textAlign = 'left';
  g.textBaseline = 'middle';
  g.font = '500 26px Caveat, cursive';
  cajas.forEach(({ span, left, top }) => {
    g.save();
    g.translate(left + span.offsetWidth / 2, top + span.offsetHeight / 2);
    if (span.classList.contains('ink-davinci')) g.scale(-1, 1);
    g.fillStyle = getComputedStyle(span).color;
    const x = -span.offsetWidth / 2;
    g.fillText(span.textContent, x, 0);
    g.restore();
  });
  g.restore();

  g.textAlign = 'center';
  g.fillStyle = '#fff';
  g.font = '36px Outfit, sans-serif';
  g.fillText('¿Tú aguantas? — LeftyNotes', 540, 1025);
  return card;
}

function iniciarReto() {
  const input = document.getElementById('hidden-input');
  const meta = document.getElementById('reto-frase');
  const dialog = document.getElementById('resultado');
  const imagen = document.getElementById('resultado-img');
  const compartir = document.getElementById('btn-compartir');
  const titulo = document.getElementById('reto-titulo');
  const paper = document.querySelector('.paper');
  let terminado = false;
  let tarjeta = null;
  let frase = '';
  const botonReloj = document.getElementById('btn-reloj');
  let conReloj = false;
  let tictac = null; // intervalo de la cuenta regresiva
  let limite = 0; // hora a la que se acaba el tiempo
  let final = null; // espera entre levantar la mano y mostrar el resultado

  const detener = () => {
    clearInterval(tictac);
    clearTimeout(final);
    tictac = null;
  };
  const reloj = document.getElementById('reloj');
  const enEspejo = () => document.getElementById('pen-davinci').classList.contains('active');
  let total = 1; // segundos de esta ronda
  const tiempoNuevo = () => {
    total = segundosPara(frase, enEspejo());
    marcarReloj(total);
  };
  const marcarReloj = (s) => {
    reloj.hidden = !conReloj;
    reloj.firstElementChild.textContent = s;
    reloj.style.setProperty('--resto', s / total);
    reloj.classList.toggle('urgente', s <= 3);
  };

  const nuevoReto = () => {
    detener();
    [titulo.textContent, frase] = sacarReto();
    terminado = false;
    input.readOnly = false;
    paper.classList.remove('revelar');
    tiempoNuevo();
    pintar();
  };

  const pintar = () => {
    const escrito = Editor.lines.map((l) => l.map((c) => c.char).join('')).join('');
    const a = avance(frase, escrito);
    meta.querySelector('.hecho').textContent = frase.slice(0, a.copiado);
    meta.querySelector('.falta').textContent = frase.slice(a.copiado);
    meta.classList.toggle('error', a.error);
    return { ...a, letras: escrito.length };
  };

  const acabar = (sinTiempo) => {
    const sobra = Math.max(0, Math.ceil((limite - Date.now()) / 1000));
    const nota = !conReloj ? '' : sinTiempo ? 'y el reloj me ganó' : `contra reloj, con ${sobra} s de sobra`;
    detener();
    terminado = true;
    input.readOnly = true;
    paper.classList.add('revelar'); // la mano se levanta: ahí se descubre el daño
    document.dispatchEvent(new Event('reto-terminado'));
    final = setTimeout(() => terminar(nota), 2000);
  };

  const empezarReloj = () => {
    limite = Date.now() + total * 1000;
    tictac = setInterval(() => {
      const quedan = Math.ceil((limite - Date.now()) / 1000);
      marcarReloj(Math.max(0, quedan));
      if (quedan <= 0) acabar(true);
    }, 200);
  };

  const terminar = (nota) => {
    const chars = Editor.lines.flat();
    const pct = porcentajeArruinado(Editor.lines);
    const trampa = chars.filter((c) => c.tool === 'davinci').length > chars.length / 2;
    document.getElementById('resultado-titulo').textContent = `${pct}% arruinado`;
    document.getElementById('resultado-texto').textContent = nota ? `${veredicto(pct, trampa)} (${nota})` : veredicto(pct, trampa);
    const card = dibujarTarjeta(pct, nota);
    imagen.src = card.toDataURL('image/png');
    card.toBlob((blob) => { tarjeta = new File([blob], 'leftynotes.png', { type: 'image/png' }); });
    dialog.showModal();
  };

  // Registrado después del editor: la letra y su mancha ya existen cuando corre.
  input.addEventListener('input', () => {
    const { listo, letras } = pintar();
    if (terminado) return;
    if (listo) acabar(false);
    else if (conReloj && !tictac && letras > 0) empezarReloj(); // corre desde la primera letra
  });
  // keyup: después de que el editor ya borró con Backspace
  ['keydown', 'keyup'].forEach((e) => input.addEventListener(e, pintar));

  compartir.addEventListener('click', async () => {
    if (tarjeta && navigator.canShare?.({ files: [tarjeta] })) {
      try {
        await navigator.share({ files: [tarjeta], text: `¿Tú aguantas escribir como zurdo? ${location.href}` });
        return;
      } catch (e) {
        if (e.name === 'AbortError') return; // canceló el menú de compartir
      }
    }
    const a = document.createElement('a');
    a.href = imagen.src;
    a.download = 'leftynotes.png';
    a.click();
  });

  document.addEventListener('hoja-nueva', nuevoReto);
  // cambiar de pluma antes de empezar ajusta el tiempo
  document.querySelectorAll('.pen-btn').forEach((b) => b.addEventListener('click', () => {
    if (!tictac && !terminado) tiempoNuevo();
  }));
  // al arrugar, nada de la hoja vieja debe dispararse
  document.getElementById('btn-clear-paper').addEventListener('click', detener);
  const ponerModo = (reloj) => {
    conReloj = reloj;
    botonReloj.setAttribute('aria-pressed', conReloj);
    tiempoNuevo();
  };
  botonReloj.addEventListener('click', () => {
    ponerModo(!conReloj);
    // con la hoja ya empezada, se arranca limpio
    if (Editor.lines.flat().length) document.getElementById('btn-clear-paper').click();
    else input.focus();
  });
  document.getElementById('btn-otra-vez').addEventListener('click', () => {
    dialog.close();
    document.getElementById('btn-clear-paper').click();
  });

  nuevoReto();

  const inicio = document.getElementById('inicio');
  inicio.querySelectorAll('.modo').forEach((boton) => boton.addEventListener('click', () => {
    ponerModo(boton.dataset.reloj === 'true');
    inicio.close();
    input.focus(); // dentro del toque, para que el celular abra el teclado
  }));
  inicio.showModal();
}

if (typeof document !== 'undefined') document.addEventListener('DOMContentLoaded', iniciarReto);
if (typeof module !== 'undefined') module.exports = { RETOS, avance, segundosPara, sacarReto, porcentajeArruinado, veredicto };
