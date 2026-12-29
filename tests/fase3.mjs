import assert from "node:assert/strict"; import * as U from "./util.mjs"; import { muestra } from "./muestra.mjs";
const err = [], { s, url } = await U.sirve(); await U.prepara(); const b = await U.chromium.launch(), F = process.env.FOTOS || "/tmp";
try {
  const { o, enlace } = await U.creaFiesta(b, url, err); await muestra(enlace.split("=")[1]);
  const n = await U.movil(b, err, "n", { reducedMotion: "reduce" }); await n.goto(enlace); await n.waitForSelector("#ap-nombre"); await n.screenshot({ path: F + "/apuntarse.png" });
  await n.fill("#ap-nombre", "Nora"); await n.check("[name=attending][value=m4]"); await n.click("text=Entrar en la fiesta"); await n.waitForSelector(".selector");
  assert.match(await o.textContent(".torre"), /faltan.*min.*Próxima: Comida del 30/s);
  for (const m of ["m1", "m2", "m3", "m4", "m5", "todas"]) { await o.click(m === "todas" ? ".sel.todas" : `.sel.c-${m}`); assert.equal(await U.desborde(o), null, m); await o.evaluate(() => scrollTo(0, 0)); await o.waitForTimeout(60); await o.screenshot({ path: `${F}/v-${m}.png`, fullPage: m === "m4" || m === "todas" }); }
  await n.click(".sel.c-m4"); await o.click(".sel.c-m4"); await o.click("#p-d6 [data-a=estado]"); await o.waitForSelector("#confeti"); await o.waitForTimeout(500); await o.screenshot({ path: F + "/confeti.png" }); assert.equal(await n.locator("#confeti").count(), 0);
  // Botones de al menos 44 px y contraste AA de los textos
  const mal = await o.evaluate(() => { const L = (c) => { const v = c.map((x) => { x /= 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; }, rgb = (s) => s.match(/[\d.]+/g).map(Number), r = [];
    for (const e of document.querySelectorAll("#app button,#app a,#app summary")) { const q = e.getBoundingClientRect(); if (q.width && q.height < 43.5 && !e.classList.contains("plano")) r.push(`alto ${q.height} ${e.outerHTML.slice(0, 80)}`); }
    for (const e of document.querySelectorAll("#app *")) { if (![...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) || e.closest("svg,.sel,:disabled")) continue; let f = e, bg; while (f && (!(bg = rgb(getComputedStyle(f).backgroundColor))[3] && bg.length === 4)) f = f.parentElement; const a = L(rgb(getComputedStyle(e).color)), c = L(bg || [11, 31, 28]), k = (Math.max(a, c) + .05) / (Math.min(a, c) + .05); if (k < 4.5) r.push(`contraste ${k.toFixed(2)} ${e.outerHTML.slice(0, 90)}`); } return [...new Set(r)]; });
  assert.deepEqual(mal, []);
  const pc = await b.newPage({ viewport: { width: 1200, height: 800 } }); await pc.goto(url); await pc.waitForSelector(".torre"); await pc.screenshot({ path: F + "/pc.png" });
  await o.setViewportSize({ width: 1100, height: 900 }); await o.waitForTimeout(3500); await o.evaluate(() => scrollTo(0, 0)); await o.screenshot({ path: F + "/pc2.png" });
  assert.deepEqual(err, []); console.log("fase 3 correcta");
} catch (e) { console.log(e.stack, err); for (const [i, c] of b.contexts().entries()) for (const p of c.pages()) await p.screenshot({ path: `${F}/fallo${i}.png` }); process.exitCode = 1; } finally { await b.close(); s.close(); }
