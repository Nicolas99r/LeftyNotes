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
console.log('ok');
