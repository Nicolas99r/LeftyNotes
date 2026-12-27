const assert = require('node:assert');
const { RETOS, avance, segundosPara, sacarReto, porcentajeArruinado, veredicto } = require('./src/reto.js');

const c = (char, smudged = false) => ({ char, smudged });
assert.strictEqual(porcentajeArruinado([[]]), 0);
assert.strictEqual(porcentajeArruinado([[c('a', true), c(' '), c('b')]]), 50);
assert.strictEqual(porcentajeArruinado([[c('a', true)], [c('b', true)]]), 100);
assert.match(veredicto(0, true), /Da Vinci/);
assert.match(veredicto(80, false), /Desastre/);
const vistos = new Set(RETOS.map(() => sacarReto()[1]));
assert.strictEqual(vistos.size, RETOS.length);
assert.strictEqual(new Set(RETOS.map(([, f]) => f)).size, RETOS.length); // sin frases repetidas
assert.ok(RETOS.every(([, texto]) => texto.length <= 70));
assert.strictEqual(segundosPara('a'.repeat(40)), 13);
assert.strictEqual(segundosPara('a'.repeat(40), true), 26);
assert.deepStrictEqual(avance('¿Sí, ya?', 'si ya'), { copiado: 8, error: false, listo: true });
assert.deepStrictEqual(avance('Hola', 'xxxx'), { copiado: 0, error: true, listo: false });
assert.strictEqual(avance('Hola mundo', 'Hola mi').error, true);
assert.strictEqual(avance('Hola mundo', 'Hola ').copiado, 5);
assert.strictEqual(avance('Hola', 'Holaaa').listo, false);
RETOS.forEach(([, f]) => assert.ok(avance(f, f).listo, f));
const { reemplazaTilde } = require('./src/editor.js');
assert.ok(reemplazaTilde('a', 'á', 700));
assert.ok(reemplazaTilde('n', 'ñ', 700));
assert.ok(!reemplazaTilde('e', 'é', 90)); // "creé" tecleado normal
assert.ok(!reemplazaTilde('a', 'é', 700));
assert.ok(!reemplazaTilde('a', 'a', 700));
const tiro = require('./src/tiro.js');
// en cada nivel, escritorio y celular, existe algún gesto que encesta (con la papelera quieta en el centro)
for (const [W, H] of [[1200, 900], [375, 700]]) {
  for (const puntos of [0, 3, 6, 12]) {
    const m = tiro.nivel(puntos, W, H);
    const entra = (dx, dy) => { const b = tiro.lanzar(dx, dy, m); for (let i = 0; i < 800 && !b.quieta; i++) tiro.paso(b, m, m.aro.x, 0.005); return b.dentro; };
    let hay = false;
    for (let dx = 20; dx <= 260 && !hay; dx += 6) for (let dy = -260; dy <= -20 && !hay; dy += 6) hay = entra(dx, dy);
    assert.ok(hay, `sin tiro posible: ${W}x${H} nivel ${puntos}`);
    assert.ok(!entra(-100, -20), 'lanzar hacia atrás no encesta');
  }
}
// SEO: el JSON-LD y el manifiesto se leen, y todo archivo que anuncian existe
const fs = require('fs');
const html = fs.readFileSync(__dirname + '/index.html', 'utf8');
const sitio = html.match(/rel="canonical" href="([^"]+)"/)[1];
JSON.parse(html.match(/application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
const archivos = [
  ...[...html.matchAll(/<link rel="(?:icon|apple-touch-icon|manifest)" href="([^"]+)"/g)].map((m) => m[1]),
  ...JSON.parse(fs.readFileSync(__dirname + '/site.webmanifest', 'utf8')).icons.map((i) => i.src),
  html.match(/og:image" content="([^"]+)"/)[1].replace(sitio, ''),
];
assert.equal(archivos.length, 8);
archivos.forEach((a) => assert.ok(fs.existsSync(__dirname + '/' + a), 'falta ' + a));
console.log('ok');
