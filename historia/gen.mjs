// 2 historias de @carlosai_ para presentar Peseta, con el sistema de los carruseles (motor.mjs):
// naranja #e87811, tinta, papel, Bricolage Grotesque 800/500. Lila #b07cff de los vídeos como acento sobre fondo oscuro.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { logo, TINTA, NARANJA, PAPEL } from '../../carlosai-videos/carruseles/herramientas/motor.mjs';

const require = createRequire('C:/Users/Gaming/Desktop/TopAgents/tools/visual.mjs');
const { chromium } = require('playwright');
const OUT = path.dirname(new URL(import.meta.url).pathname).replace(/^\/([A-Z]:)/, '$1');
const LILA = '#b07cff';

const css = `
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wdth,wght@12..96,75..100,200..800&display=swap" rel="stylesheet">
<style>
  * { box-sizing: border-box; margin: 0; padding: 0 }
  html, body { width: 1080px; height: 1920px; overflow: hidden }
  body { position: relative; font-family: 'Bricolage Grotesque', sans-serif; -webkit-font-smoothing: antialiased; text-rendering: geometricPrecision }
  .marco { position: absolute; left: 100px; right: 84px; top: 400px; bottom: 300px; display: flex; flex-direction: column; justify-content: space-between }
  h2 { font-size: 118px; line-height: 1.04; font-weight: 800; letter-spacing: -.014em; font-variation-settings: 'opsz' 44, 'wdth' 100; margin-left: -.045em }
  p { font-size: 58px; line-height: 1.25; font-weight: 500; font-variation-settings: 'opsz' 24, 'wdth' 100 }
  b { font-weight: 800 }
  .nota { font-size: 36px; line-height: 1.3; font-weight: 500; opacity: .8 }
  .logo { position: absolute; right: 84px; top: 230px; width: 116px; height: 116px; background: #fff; border-radius: 26px; display: flex; align-items: center; justify-content: center }
  .logo img { width: 80px; height: 80px }
  .tarjeta { background: ${PAPEL}; color: ${TINTA}; border-radius: 28px; padding: 44px 56px 52px }
  .tarjeta small { display: block; font-size: 44px; font-weight: 700; color: #b5560a }
  .tarjeta .cifra { font-size: 250px; line-height: 1; font-weight: 800; letter-spacing: -.03em; margin: 6px 0 0 -.04em; font-variation-settings: 'opsz' 96, 'wdth' 100 }
  .tarjeta .pie { font-size: 56px; font-weight: 700; line-height: 1.1 }
  .fila { display: flex; align-items: center; gap: 32px; font-size: 62px; line-height: 1.12; font-weight: 700; letter-spacing: -.008em }
  .fila + .fila { margin-top: 40px }
  .num { flex: none; width: 92px; height: 92px; border-radius: 50%; background: ${LILA}; color: ${TINTA}; display: flex; align-items: center; justify-content: center; font-size: 54px; font-weight: 800; padding-bottom: 4px }
  .cta { background: ${NARANJA}; color: ${TINTA}; border-radius: 28px; padding: 44px 56px 52px; font-size: 76px; line-height: 1.08; font-weight: 800; letter-spacing: -.012em }
  .cta span { color: #fff }
</style>`;

const laminas = [
  { bg: NARANJA, fg: TINTA, cuerpo: `
    <div class="marco">
      <h2>Claude Code, pero gastando menos.</h2>
      <div class="tarjeta"><small>Mi plugin: Peseta</small><div class="cifra"><span style="margin-right:.05em">−</span>30 %</div><div class="pie">de gasto a la semana*</div></div>
      <p>No acorta sus respuestas.<br><b>Tapa las fugas de tokens.</b></p>
      <div class="nota">*Estimación con 30 días de mi uso. La medida real, la semana que viene.</div>
    </div>` },
  { bg: TINTA, fg: '#fff', cuerpo: `
    <div class="marco">
      <h2>Te dejo <span style="color:${NARANJA}">probarla.</span></h2>
      <div>
        <div class="fila"><div class="num">1</div><div>Mide a dónde se van tus tokens.</div></div>
        <div class="fila"><div class="num">2</div><div>Se ajusta a ti, no a mí.</div></div>
        <div class="fila"><div class="num">3</div><div>Te avisa cuando toca sesión nueva.</div></div>
      </div>
      <div class="cta">Responde <span>PESETA</span> a esta historia</div>
      <div class="nota">Está en pruebas. A cambio, tu opinión sincera.</div>
    </div>` },
];

const nav = await chromium.launch();
const p = await nav.newPage({ viewport: { width: 1080, height: 1920 } });
for (const [i, l] of laminas.entries()) {
  await p.setContent(`<!doctype html><html lang="es"><head><meta charset="utf-8">${css}</head>
    <body style="background:${l.bg};color:${l.fg}"><div class="logo" style="right:224px"><img src="${logo('github')}"></div><div class="logo"><img src="${logo('claude-color')}"></div>${l.cuerpo}</body></html>`, { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(150);
  const r = await p.evaluate(() => { const m = document.querySelector('.marco'); return m.scrollHeight - m.clientHeight; });
  if (r > 0) console.log('REVISAR historia', i + 1, 'se desborda', r, 'px');
  await p.screenshot({ path: path.join(OUT, `historia-${i + 1}.png`) }); await p.screenshot({ path: path.join(OUT, `historia-${i + 1}.jpg`), type: 'jpeg', quality: 95 });
  console.log('ok', i + 1);
}
await nav.close();
