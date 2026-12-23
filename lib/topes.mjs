// Qué tope de contexto manda en Claude Code. De más a menos:
//   1. la variable CLAUDE_CODE_AUTO_COMPACT_WINDOW
//   2. el guardado para un modelo con /autocompact: modelSettings.<modelo>.autoCompactWindow
//   3. el general, autoCompactWindow, que es el que escribe Peseta
// Documentado en https://code.claude.com/docs/en/model-config y comprobado con Claude Code 2.1.355.
// No mira los ajustes de cada proyecto ni los de empresa, que también pueden fijar el suyo.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const VARIABLE = 'CLAUDE_CODE_AUTO_COMPACT_WINDOW';

export function leerAjustes() {
  const carpeta = process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude');
  try { return JSON.parse(fs.readFileSync(path.join(carpeta, 'settings.json'), 'utf8').replace(/^\uFEFF/, '')) || {}; } catch { return {}; }
}

// Claude Code ignora los topes de menos de 100000 en settings.json; en la variable los sube a 100000
const MINIMO = 100000;
const numero = (v) => (typeof v === 'number' && v >= MINIMO ? v : null);
const deVariable = (v) => {
  const m = /^\s*(\d+(?:\.\d+)?)\s*([km]?)\s*$/i.exec(v ?? '');
  const n = m ? Math.round(m[1] * { '': 1, k: 1e3, m: 1e6 }[m[2].toLowerCase()]) : 0;
  return n > 0 ? Math.max(n, MINIMO) : null;
};

// Los tres topes que hay puestos. En `modelos`, el valor puede ser 'auto': que elija Claude Code
export function topes(ajustes) {
  return {
    variable: deVariable(process.env[VARIABLE] ?? ajustes.env?.[VARIABLE]),
    modelos: Object.entries(ajustes.modelSettings || {})
      .map(([modelo, x]) => [modelo, x?.autoCompactWindow === 'auto' ? 'auto' : numero(x?.autoCompactWindow)])
      .filter(([, v]) => v !== null),
    general: numero(ajustes.autoCompactWindow),
  };
}

// El mismo modelo puede venir con fecha, con [1m] o con el prefijo de Bedrock o Vertex
const nombre = (m) => String(m).replace(/^.*(?=claude-)/, '').replace(/\[1m\]$/i, '').replace(/(@|-20\d{6}|-v\d).*$/, '');

// El tope que vale para un modelo, o null si no hay ninguno y decide Claude Code
export function topeDe(t, modelo) {
  if (t.variable !== null) return t.variable;
  const suyo = t.modelos.find(([m]) => m === modelo) || t.modelos.find(([m]) => nombre(m) === nombre(modelo));
  if (suyo) return suyo[1] === 'auto' ? null : suyo[1];
  return t.general;
}

// 300000 → «300k», que es como lo entiende /autocompact
export const enK = (n) => (n % 1000 ? String(n) : `${n / 1000}k`);
