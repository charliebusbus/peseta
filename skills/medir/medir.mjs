// Mide a dónde se van los tokens leyendo las sesiones guardadas de Claude Code.
// Uso: node medir.mjs [días=30]
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import os from 'node:os';
import { leerAjustes, topes, topeDe } from '../../lib/topes.mjs';

const ROOT = path.join(process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude'), 'projects');
const DAYS = Number(process.argv[2] || 30);
if (!Number.isInteger(DAYS) || DAYS < 1 || DAYS > 3650) { console.error('Los días tienen que ser un número entero, por ejemplo 7 o 30.'); process.exit(1); }
const since = Date.now() - DAYS * 864e5;

// $ por millón de tokens (precio de API, usado solo como peso relativo).
// Comprobado el 22-12-2026 en https://platform.claude.com/docs/en/about-claude/pricing
// i entrada, o salida, r caché leída. La caché escrita va aparte: 1,25 × i la de 5 min y 2 × i la de 1 h.
const PRICES = [
  [/(fable|mythos)-5-2/, { n: 'Fable 5.2', i: 8, o: 40, r: 0.2 }],
  [/(fable|mythos)-5-1/, { n: 'Fable 5.1', i: 10, o: 50, r: 0.25 }],
  [/(fable|mythos)-5(?!-\d(?!\d))/, { n: 'Fable 5', i: 10, o: 50, r: 1 }],
  [/opus-5-6/, { n: 'Opus 5.6', i: 4, o: 20, r: 0.2 }],
  [/opus-5-5/, { n: 'Opus 5.5', i: 4, o: 20, r: 0.2 }],
  [/opus-5(?!-\d(?!\d))|opus-4-[5-8]/, { n: 'Opus 4.5 a 5', i: 5, o: 25, r: 0.5 }],
  [/opus-4/, { n: 'Opus 4 y 4.1', i: 15, o: 75, r: 1.5 }],
  [/sonnet-5-6/, { n: 'Sonnet 5.6', i: 2, o: 10, r: 0.1 }],
  [/sonnet-5-5/, { n: 'Sonnet 5.5', i: 2, o: 10, r: 0.1 }],
  [/sonnet-5(?!-\d(?!\d))/, { n: 'Sonnet 5', i: 2, o: 10, r: 0.2 }],
  [/sonnet-4/, { n: 'Sonnet 4 a 4.6', i: 3, o: 15, r: 0.3 }],
  [/haiku-5-5/, { n: 'Haiku 5.5', i: 0.1, o: 0.5, r: 0.01, largo: { i: 0.5, o: 2.5, r: 0.05 } }], // más caro si la llamada pasa de 100 k
  [/haiku-4-5/, { n: 'Haiku 4.5', i: 1, o: 5, r: 0.1 }],
];
// Un modelo que no esté en la tabla se cuenta como el más reciente de su familia, y se avisa
const sinPrecio = new Set();
const priceOf = (m, ctx = 0) => {
  let p = PRICES.find(([re]) => re.test(m))?.[1];
  if (!p) {
    sinPrecio.add(m);
    const fam = ['fable', 'opus', 'sonnet', 'haiku'].find((f) => m.includes(f)) || (m.includes('mythos') ? 'fable' : 'opus');
    p = { ...PRICES.find(([re]) => re.source.includes(fam))[1], n: m };
  }
  return p.largo && ctx > 1e5 ? { ...p, ...p.largo } : p;
};

// ¿Cambiaría este subagente con el ajuste de Peseta? No, si la llamada que lo lanzó ya pedía un modelo
// o si es de los que lo traen fijado. Si no hay ficha, o es un agente propio
// con su modelo, aquí no se sabe y se cuenta que sí: por eso el ahorro se da como máximo.
const FIJOS = /^(peseta:.+|Explore|Plan|fork|web-fetch|claude-code-guide|statusline-setup)$/;
const cambiable = (file) => {
  try {
    const m = JSON.parse(fs.readFileSync(file.replace(/\.jsonl$/, '.meta.json'), 'utf8'));
    return !m.launchedOnNamedModel && !FIJOS.test(m.agentType);
  } catch { return true; }
};

function* walk(dir) {
  let ents = [];
  try { ents = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
  for (const e of ents) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* walk(p);
    else if (e.name.endsWith('.jsonl')) yield p;
  }
}

const recs = new Map();
const resumenes = new Map(); // cuándo se ha resumido sola cada sesión: Claude Code deja una marca
let files = 0;
for (const file of walk(ROOT)) {
  let st; try { st = fs.statSync(file); } catch { continue; }
  if (st.mtimeMs < since) continue;
  files++;
  const [proj, ...resto] = path.relative(ROOT, file).split(path.sep);
  const sideByPath = resto.includes('subagents') || resto.at(-1)?.startsWith('agent-');
  const mueve = cambiable(file);
  const rl = readline.createInterface({ input: fs.createReadStream(file, 'utf8'), crlfDelay: Infinity });
  for await (const line of rl) {
    if (!sideByPath && line.includes('"compact_boundary"')) {
      let o; try { o = JSON.parse(line); } catch { continue; }
      if (o.subtype === 'compact_boundary' && o.compactMetadata?.trigger !== 'manual') (resumenes.get(o.sessionId) || resumenes.set(o.sessionId, new Set()).get(o.sessionId)).add(Date.parse(o.timestamp));
    }
    if (!line.includes('"usage":{') || !line.includes('"type":"assistant"')) continue;
    let o; try { o = JSON.parse(line); } catch { continue; }
    const u = o?.message?.usage; const model = o?.message?.model;
    if (o.type !== 'assistant' || !u || !model || model.startsWith('<')) continue;
    const t = Date.parse(o.timestamp); if (!t) continue;
    const id = o.message.id || o.uuid;
    const cw = u.cache_creation_input_tokens || 0;
    const cw1 = u.cache_creation?.ephemeral_1h_input_tokens || 0;
    const r = {
      t, model, side: !!o.isSidechain || sideByPath, mueve, sid: o.sessionId || file, proj,
      in: u.input_tokens || 0, cw5: Math.max(0, cw - cw1), cw1, cr: u.cache_read_input_tokens || 0,
      out: u.output_tokens || 0,
    };
    const prev = recs.get(id);
    if (!prev || r.out > prev.out) recs.set(id, prev ? { ...r, t: Math.min(prev.t, r.t) } : r);
  }
}

const all = [...recs.values()].filter((r) => r.t >= since);
for (const r of all) {
  r.ctx = r.in + r.cw5 + r.cw1 + r.cr;
  const p = priceOf(r.model, r.ctx);
  r.fam = p.n;
  r.cIn = (r.in * p.i) / 1e6;
  r.cW = ((r.cw5 * 1.25 + r.cw1 * 2) * p.i) / 1e6;
  r.cR = (r.cr * p.r) / 1e6;
  r.cOut = (r.out * p.o) / 1e6;
  r.c = r.cIn + r.cW + r.cR + r.cOut;
}
const sum = (a, f) => a.reduce((s, x) => s + f(x), 0);
// Subagentes en Opus o Fable: cuánto pesan, y cuánto se ahorraría como mucho con el ajuste en Sonnet.
// Supone que Sonnet haría el mismo trabajo con los mismos tokens, y solo cuenta los que el ajuste cambia.
const ahorroSonnet = (rows) => {
  const S = priceOf('claude-sonnet-5-6');
  const caros = rows.filter((r) => r.side && /opus|fable|mythos/.test(r.model));
  const enSonnet = (r) => ((r.in + r.cw5 * 1.25 + r.cw1 * 2) * S.i + r.cr * S.r + r.out * S.o) / 1e6;
  return { peso: sum(caros, (r) => r.c), ahorro: sum(caros.filter((r) => r.mueve), (r) => Math.max(0, r.c - enSonnet(r))) };
};
const pct = (x, tot) => (tot ? ((100 * x) / tot).toFixed(1).padStart(5) + ' %' : '   -  ');
const fmt = (n) => (n >= 1e9 ? (n / 1e9).toFixed(2) + ' mil M' : n >= 1e6 ? (n / 1e6).toFixed(1) + ' M' : n >= 1e3 ? (n / 1e3).toFixed(0) + ' k' : String(n));
const group = (a, k) => { const m = new Map(); for (const x of a) { const key = k(x); (m.get(key) || m.set(key, []).get(key)).push(x); } return m; };

function report(rows, title) {
  const T = sum(rows, (r) => r.c);
  console.log(`\n===== ${title} =====`);
  console.log(`Llamadas al modelo: ${rows.length} | sesiones: ${group(rows, (r) => r.sid).size} | peso total (equivalente API): ${T.toFixed(0)} $`);
  console.log('\n-- Por modelo --');
  for (const [k, v] of [...group(rows, (r) => r.fam)].sort((a, b) => sum(b[1], (r) => r.c) - sum(a[1], (r) => r.c)))
    console.log(`${k.padEnd(16)} ${pct(sum(v, (r) => r.c), T)}  llamadas ${String(v.length).padStart(6)}  salida ${fmt(sum(v, (r) => r.out))}`);
  console.log('\n-- Por tipo de token --');
  console.log(`Releer contexto (caché leída)   ${pct(sum(rows, (r) => r.cR), T)}  ${fmt(sum(rows, (r) => r.cr))} tokens`);
  console.log(`Guardar contexto (caché escrita) ${pct(sum(rows, (r) => r.cW), T)}  ${fmt(sum(rows, (r) => r.cw5 + r.cw1))} tokens (1 h: ${fmt(sum(rows, (r) => r.cw1))})`);
  console.log(`Entrada nueva sin caché          ${pct(sum(rows, (r) => r.cIn), T)}  ${fmt(sum(rows, (r) => r.in))} tokens`);
  console.log(`Salida (respuestas + pensar)     ${pct(sum(rows, (r) => r.cOut), T)}  ${fmt(sum(rows, (r) => r.out))} tokens`);
  console.log('\n-- Sesión principal frente a subagentes --');
  const main = rows.filter((r) => !r.side), side = rows.filter((r) => r.side);
  console.log(`Principal  ${pct(sum(main, (r) => r.c), T)}  llamadas ${main.length}`);
  console.log(`Subagentes ${pct(sum(side, (r) => r.c), T)}  llamadas ${side.length}`);
  for (const [k, v] of group(side, (r) => r.fam)) console.log(`   subagentes en ${k.padEnd(14)} ${pct(sum(v, (r) => r.c), T)}  llamadas ${v.length}`);
  console.log('\n-- Tamaño del contexto en cada llamada (solo principal) --');
  const B = [[0, 5e4, '< 50 k'], [5e4, 1e5, '50-100 k'], [1e5, 2e5, '100-200 k'], [2e5, 4e5, '200-400 k'], [4e5, 9e9, '> 400 k']];
  for (const [a, b, l] of B) { const v = main.filter((r) => r.ctx >= a && r.ctx < b); console.log(`${l.padEnd(10)} ${pct(sum(v, (r) => r.c), T)} del peso  llamadas ${pct(v.length, main.length)}`); }
  // por sesión
  const ses = [...group(main, (r) => r.sid)].map(([sid, v]) => { v.sort((a, b) => a.t - b.t); return { sid, v, c: sum(v, (r) => r.c), first: v[0].ctx, max: Math.max(...v.map((r) => r.ctx)) }; });
  const firsts = ses.map((s) => s.first).sort((a, b) => a - b);
  const med = (a) => (a.length ? a[Math.floor(a.length / 2)] : 0);
  console.log(`\n-- Arranque de sesión -- contexto en la PRIMERA llamada: mediana ${fmt(med(firsts))}, máximo ${fmt(firsts.at(-1) || 0)}`);
  const calls = ses.map((s) => s.v.length).sort((a, b) => a - b);
  console.log(`Llamadas por sesión: mediana ${med(calls)}, p90 ${calls[Math.floor(calls.length * 0.9)] || 0}, máximo ${calls.at(-1) || 0}`);
  // reescrituras en frío
  let coldN = 0, coldC = 0;
  for (const s of ses) for (let k = 1; k < s.v.length; k++) { const r = s.v[k]; if (r.ctx > 4e4 && r.cr / r.ctx < 0.3) { coldN++; coldC += r.cW + r.cIn; } }
  console.log(`Reescrituras en frío (volver a una sesión con la caché caducada o tras compactar): ${coldN} veces, ${pct(coldC, T)} del peso`);
  console.log('\n-- Las 8 sesiones que más pesan --');
  ses.sort((a, b) => b.c - a.c);
  const top8 = sum(ses.slice(0, 8), (s) => s.c), top20pct = sum(ses.slice(0, Math.ceil(ses.length * 0.2)), (s) => s.c);
  for (const s of ses.slice(0, 8)) {
    const fams = [...group(s.v, (r) => r.fam)].map(([k, v]) => `${k} ${v.length}`).join(', ');
    const h = ((s.v.at(-1).t - s.v[0].t) / 36e5).toFixed(1);
    console.log(`${pct(s.c, T)}  ${new Date(s.v[0].t).toISOString().slice(0, 10)}  llamadas ${String(s.v.length).padStart(5)}  ctx máx ${fmt(s.max).padStart(6)}  ${h} h  ${s.v[0].proj.slice(-28)}  [${fams}]`);
  }
  console.log(`Las 8 primeras suman ${pct(top8, T)}; el 20 % de sesiones más caras suma ${pct(top20pct, T)}`);
}

console.log(`Archivos leídos: ${files}`);
if (sinPrecio.size) console.log(`Ojo: sin precio en la tabla, contados como el más reciente de su familia: ${[...sinPrecio].join(', ')}`);
report(all, `ÚLTIMOS ${DAYS} DÍAS`);
report(all.filter((r) => r.t >= Date.now() - 7 * 864e5), 'ÚLTIMOS 7 DÍAS');
console.log('\n-- Peso por semana --');
const wk = group(all, (r) => new Date(r.t - ((new Date(r.t).getUTCDay() + 6) % 7) * 864e5).toISOString().slice(0, 10));
for (const [k, v] of [...wk].sort()) console.log(`semana del ${k}: ${sum(v, (r) => r.c).toFixed(0).padStart(6)} $  llamadas ${v.length}`);

// Diagnóstico: las cifras que deciden dónde recortar, y cuánto se habría ahorrado
{
  const T = sum(all, (r) => r.c), main = all.filter((r) => !r.side), CAP = 2e5;
  const gordas = main.filter((r) => r.ctx > CAP);
  const sub = ahorroSonnet(all);
  console.log(`\n===== DIAGNÓSTICO (${DAYS} días) =====`);
  console.log(`Contexto (releer + guardar): ${pct(sum(all, (r) => r.cR + r.cW), T)} | salida: ${pct(sum(all, (r) => r.cOut), T)}`);
  console.log(`Llamadas de la sesión principal con más de 200 k de contexto: ${pct(sum(gordas, (r) => r.c), T)} del peso`);
  console.log(`Subagentes en Opus o Fable: ${pct(sub.peso, T)} del peso; con el ajuste en Sonnet, como mucho ${pct(sub.ahorro, T)} menos`);
}

// Ajuste: simula el tope de contexto con los datos de este usuario y recomienda el suyo.
// Repite las mismas llamadas con el contexto limitado y cobra cada resumen que haría falta.
// Si ya hay un tope puesto, compara contra él y solo prueba topes menores: las sesiones se resumen ahí,
// así que estos datos no enseñan lo que habrían gastado con uno mayor o sin ninguno.
{
  const T = sum(all, (r) => r.c);
  const main = all.filter((r) => !r.side);
  const ses = [...group(main, (r) => r.sid).values()].map((v) => v.sort((a, b) => a.t - b.t));
  const med = (a) => a.sort((x, y) => x - y)[a.length >> 1] || 0;
  const ini = ses.map((v) => v[0]).filter((r) => r.ctx < 13e4);
  const BASE = med(ini.map((r) => r.ctx)) || 60000; // con cuánto arranca una sesión
  const COMUN = med(ini.map((r) => r.cr)) || BASE / 2; // parte que ya está en caché al arrancar
  const puestos = topes(leerAjustes());
  const actual = (modelo) => topeDe(puestos, modelo) ?? Infinity;
  const enUso = ses.length ? ses.map((v) => actual(v[0].model)) : [actual('')];
  const yaHayTope = enUso.some(Number.isFinite), techo = enUso.reduce((a, b) => Math.max(a, b));
  // Llamadas que vienen justo después de un resumen que hizo el tope actual
  const resumida = new Set();
  for (const v of ses) {
    const suyo = actual(v[0].model), marcas = [...(resumenes.get(v[0].sid) || [])];
    if (Number.isFinite(suyo)) for (const t of marcas) { const k = v.findIndex((r) => r.t > t); if (k > 0 && v[k - 1].ctx <= suyo && v[k].ctx < v[k - 1].ctx) resumida.add(v[k]); }
  }
  // Tamaño de la sesión después de un resumen: el medido, si ya hay tope y resúmenes suficientes; si no, un supuesto
  const TRAS = resumida.size >= 5 ? med([...resumida].map((r) => r.ctx)) : BASE + 25000;
  const RESUMEN = 6000, HORA = 36e5; // tokens de salida de un resumen; caducidad de la caché
  const coste = (limite) => {
    let c = 0, n = 0, calls = 0;
    for (const v of ses) {
      const suyo = actual(v[0].model), CAP = Math.min(limite, suyo);
      const precio = (ctx) => { const p = priceOf(v[0].model, ctx); return { r: p.r / 1e6, W: (p.i * 2) / 1e6, O: p.o / 1e6 }; };
      const tras = precio(TRAS);
      let s = CAP === Infinity || v[0].ctx <= CAP ? v[0].ctx : TRAS;
      for (let k = 0; k < v.length; k++) {
        const frio = k > 0 && v[k].t - v[k - 1].t > HORA;
        if (CAP === Infinity) s = v[k].ctx;
        else if (resumida.has(v[k])) {
          // Con el tope actual ese resumen se paga; con uno menor no llega a hacer falta, porque se resume antes
          if (CAP === suyo) { const a = precio(s); c += s * a.r + RESUMEN * a.O + Math.max(0, v[k].ctx - COMUN) * tras.W; s = v[k].ctx; n++; }
        } else if (k > 0) { const x = v[k].ctx - v[k - 1].ctx; if (x > 0) s += Math.min(x, 1e5); else s = Math.min(s, v[k].ctx); }
        const { r, W, O } = precio(s);
        if (s > CAP) { c += s * (frio ? W : r) + RESUMEN * O + (TRAS - COMUN) * tras.W; s = TRAS; n++; c += s * tras.r; }
        else c += s * (frio ? W : r);
        calls++;
      }
    }
    return { c, n, calls };
  };
  const ahora = coste(Infinity); // con lo que hay puesto hoy
  const filas = [15e4, 2e5, 25e4, 3e5, 35e4, 4e5, 5e5]
    .filter((CAP) => CAP > TRAS + 3e4 && CAP < techo)
    .map((CAP) => { const x = coste(CAP); return { CAP, ...x, ahorro: T ? (100 * (ahora.c - x.c)) / T : 0 }; });
  console.log(`\n===== AJUSTE (${DAYS} días) =====`);
  console.log(`Arranque de sesión: ${fmt(BASE)} (ya en caché ${fmt(COMUN)}) | llamadas de la sesión principal: ${main.length}`);
  if (puestos.variable !== null) console.log(`Tope ya puesto: ${fmt(puestos.variable)} en todos los modelos, por la variable CLAUDE_CODE_AUTO_COMPACT_WINDOW`);
  else {
    if (puestos.general !== null) console.log(`Tope ya puesto: ${fmt(puestos.general)}, el general de settings.json`);
    for (const [m, x] of puestos.modelos) console.log(`Tope ya puesto para ${m}: ${x === 'auto' ? '«auto», o sea, lo elige Claude Code' : fmt(x)}; guardado con /autocompact, manda sobre el general`);
  }
  if (yaHayTope) {
    if (ahora.n) console.log(`Con lo que hay puesto, la sesión se resume cada ${Math.round(ahora.calls / ahora.n)} llamadas${resumida.size >= 5 ? ` y se queda en ${fmt(TRAS)}` : ''}`);
    console.log(filas.length ? 'El ahorro de abajo es lo que se ganaría de más con cada tope, no lo que ya ahorra el que hay:' : 'No hay topes menores que probar: el que hay ya es de los más bajos que tienen sentido con estas sesiones.');
  }
  for (const x of filas) console.log(`Tope ${fmt(x.CAP).padStart(5)}: ahorro ${x.ahorro.toFixed(1).padStart(5)} % del total | se resume cada ${x.n ? Math.round(x.calls / x.n) : '-'} llamadas`);
  const mejor = Math.max(0, ...filas.map((x) => x.ahorro));
  const elegido = mejor >= 3 ? filas.filter((x) => x.ahorro >= mejor - 1.5).at(-1) : null;
  const sub = ahorroSonnet(all);
  const ahorroSub = T ? +((100 * sub.ahorro) / T).toFixed(1) : 0;
  const rec = {
    tope: elegido ? elegido.CAP : null,
    ahorroTope: elegido ? +elegido.ahorro.toFixed(1) : 0,
    subagentes: ahorroSub >= 2.5 ? 'sonnet' : null,
    ahorroSubagentes: ahorroSub >= 2.5 ? ahorroSub : 0,
    yaHayTope,
    pocosDatos: main.length < 300,
  };
  if (yaHayTope && !elegido) console.log(`Tope: ya hay uno puesto y conviene dejarlo como está. ${filas.length ? 'Bajarlo no compensa, y eso' : 'Eso'} no quiere decir que sobre: las sesiones se resumen al llegar a él, y aquí no se ve lo que gastarían si no estuviera.`);
  else console.log(elegido ? `Tope recomendado: ${Number.isFinite(techo) ? 'bajar el que hay a ' : ''}${fmt(elegido.CAP)} (el mayor que queda a menos de 1,5 puntos del mejor, para interrumpir menos)` : 'Tope: no compensa ponerlo; las sesiones ya son ligeras');
  console.log(rec.subagentes ? `Subagentes: en Sonnet ahorrarían como mucho un ${rec.ahorroSubagentes} % (hoy pesan ${pct(sub.peso, T).trim()} en Opus o Fable)` : 'Subagentes: no hace falta cambiarlos');
  if (rec.subagentes) console.log('Qué supone esa cifra: que Sonnet haría lo mismo con los mismos tokens, y que solo cambian los subagentes a los que nadie les ha fijado modelo.');
  if (rec.pocosDatos) console.log('Pocos datos: con menos de 300 llamadas la recomendación vale poco.');
  console.log('RECOMENDACION ' + JSON.stringify(rec));
}
