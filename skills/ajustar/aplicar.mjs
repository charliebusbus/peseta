// Aplica (o quita) los ajustes que recomienda Peseta en la configuración de Claude Code.
// Al aplicar apunta qué había antes; al quitar devuelve exactamente eso.
// Uso: node aplicar.mjs [--tope 300000] [--subagentes sonnet] [--quitar]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { VARIABLE, enK, topes } from '../../lib/topes.mjs';

const carpeta = process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude');
const p = process.env.PESETA_SETTINGS || path.join(carpeta, 'settings.json');
const copia = p + '.bak-peseta'; // los ajustes enteros, tal como estaban antes de Peseta
const registro = p + '.antes-peseta'; // solo los valores que cambia Peseta: qué había y qué puso
const arg = (n) => { const i = process.argv.indexOf(n); return i > -1 ? process.argv[i + 1] : undefined; };
const quitar = process.argv.includes('--quitar');
const tope = arg('--tope');
const sub = arg('--subagentes');
const salir = (msg) => { console.error(msg); process.exit(1); };

if (!quitar && tope === undefined && sub === undefined) salir('Nada que aplicar. Opciones: --tope <tokens>, --subagentes <sonnet|haiku|opus>, --quitar');
if (tope !== undefined && !(Number.isInteger(Number(tope)) && Number(tope) >= 100000 && Number(tope) <= 1000000)) salir('El tope tiene que ser un número entero entre 100000 y 1000000.');
if (sub !== undefined && !['sonnet', 'haiku', 'opus'].includes(sub)) salir('Subagentes: sonnet, haiku u opus.');

const TOPE = 'autoCompactWindow';
const SUB = 'CLAUDE_CODE_SUBAGENT_MODEL';
const leer = (f) => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, ''));
const escribir = (f, o) => fs.writeFileSync(f, JSON.stringify(o, null, 2) + '\n');
const valor = (s, k) => (k === SUB ? s.env?.[SUB] : s[TOPE]) ?? null; // null = no estaba puesto
const poner = (s, k, v) => {
  if (k === TOPE) { if (v === null) delete s[TOPE]; else s[TOPE] = v; return; }
  if (v !== null) s.env = { ...(s.env || {}), [SUB]: v };
  else if (s.env) { delete s.env[SUB]; if (!Object.keys(s.env).length) delete s.env; }
};
const decir = (k, v) => (k === TOPE ? `tope de contexto: ${v ?? 'sin tope'}` : `modelo de los subagentes: ${v ?? 'el de la sesión'}`);

const s = fs.existsSync(p) ? leer(p) : {};
let reg = {};
if (fs.existsSync(registro)) reg = leer(registro);
else if (fs.existsSync(copia)) {
  // Peseta 0.3.0 no apuntaba lo de antes, pero sí dejó la copia: se saca de ahí
  const viejo = leer(copia);
  for (const k of [TOPE, SUB]) if (valor(viejo, k) !== valor(s, k)) reg[k] = { antes: valor(viejo, k), puesto: valor(s, k) };
}

if (quitar) {
  const claves = Object.keys(reg);
  if (!claves.length) {
    if (valor(s, TOPE) === null && valor(s, SUB) === null) console.log('No hay ajustes de Peseta que quitar.');
    else console.log(`No toco nada: no tengo apuntado qué había antes en ${p}, y estos valores podrían ser tuyos.\n  ${decir(TOPE, valor(s, TOPE))}\n  ${decir(SUB, valor(s, SUB))}\nSi no los quieres, borra a mano "${TOPE}" y, dentro de "env", "${SUB}".`);
    process.exit(0);
  }
  for (const k of claves) {
    const actual = valor(s, k);
    if (actual !== reg[k].puesto) { console.log(`Se queda como está, porque se cambió después de Peseta: ${decir(k, actual)}`); continue; }
    poner(s, k, reg[k].antes);
    console.log(`Como estaba antes de Peseta: ${decir(k, reg[k].antes)}`);
  }
  if (fs.existsSync(p)) escribir(p, s);
  escribir(registro, {}); // vacío y no borrado: así no se vuelve a tirar de la copia antigua
} else {
  fs.mkdirSync(path.dirname(p), { recursive: true });
  if (fs.existsSync(p) && !fs.existsSync(copia)) fs.copyFileSync(p, copia);
  const nuevos = {};
  if (tope !== undefined) nuevos[TOPE] = Number(tope);
  if (sub !== undefined) nuevos[SUB] = sub;
  for (const [k, v] of Object.entries(nuevos)) {
    const actual = valor(s, k);
    // Si lo que hay ahora no lo puso Peseta, es de la persona: eso es lo que habrá que devolver
    reg[k] = { antes: reg[k] && actual === reg[k].puesto ? reg[k].antes : actual, puesto: v };
    poner(s, k, v);
  }
  escribir(registro, reg); // primero lo de antes, por si el siguiente paso falla
  escribir(p, s);
}

console.log(`Ajustes en ${p}`);
console.log(`  ${decir(TOPE, valor(s, TOPE))}`);
console.log(`  ${decir(SUB, valor(s, SUB))}`);
// Otros topes que mandan sobre el general. Son de la persona: se avisa y no se tocan
{
  const { variable, modelos, general } = topes(s);
  const lineas = [];
  if (variable !== null && variable !== general) {
    lineas.push(`La variable ${VARIABLE} vale ${enK(variable)} y manda en todos los modelos.`);
    if (general !== null) lineas.push(`  Para que valga el de ${enK(general)} hay que quitarla de donde esté puesta: ${s.env?.[VARIABLE] !== undefined ? `el apartado "env" de ${p}` : 'la terminal, el sistema o los ajustes del proyecto'}.`);
  }
  // Si la variable ya vale lo mismo que el general, lo guardado por modelo no llega a contar
  for (const [m, v] of variable !== null && variable === general ? [] : modelos) {
    if (v === general || (v === 'auto' && general === null)) continue;
    lineas.push(`Con ${m} ${v === 'auto' ? 'está guardado «auto», y el tope lo elige Claude Code' : `el tope es ${enK(v)}, guardado con /autocompact`}.`);
    if (general !== null) lineas.push(`  Para que use también ${enK(general)}, abre una sesión con ese modelo y escribe: /autocompact ${enK(general)}`);
  }
  if (lineas.length) {
    console.log(general !== null ? `OJO: el tope de ${enK(general)} no vale en todas partes, porque hay otro que manda sobre él. No lo he cambiado:` : 'OJO: sigue habiendo un tope que no puso Peseta. No lo he cambiado:');
    for (const l of lineas) console.log(`  ${l}`);
  }
}
console.log('Valen para las sesiones que se abran a partir de ahora.');
