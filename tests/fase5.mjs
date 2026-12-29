import assert from "node:assert/strict"; import * as U from "./util.mjs"; import { muestra } from "./muestra.mjs"; import { reglas } from "../herramientas/generar-reglas.mjs"; import { readFile } from "node:fs/promises";
const err = [], { s, url } = await U.sirve(); await U.prepara(); const b = await U.chromium.launch(), F = process.env.FOTOS || "/tmp";
const poneReglas = (r) => fetch(`http://127.0.0.1:9000/.settings/rules.json?ns=${U.PID}-default-rtdb`, { method: "PUT", headers: { Authorization: "Bearer owner" }, body: JSON.stringify(r) });
try {
  const { o, enlace } = await U.creaFiesta(b, url, err), code = enlace.split("=")[1]; await muestra(code); const a = await U.invitado(b, enlace, err, "Marta", ["m1", "m4"]);
  // Horario
  for (const p of [o, a]) { await p.click(".abajo [data-v=horario]"); await p.click(".sel.c-m4"); }
  assert.equal(await a.locator("[data-a=hora]").count(), 0);
  const hora = async (n, h, min) => { await o.click(`[aria-label='Horario de ${n}']`); await o.fill("#hoja [name=cookH]", "18:00"); await o.fill("#hoja [name=cookMin]", "45"); await o.check("#hoja [name=horno]"); await o.fill("#hoja [name=ovenH]", h); await o.fill("#hoja [name=ovenMin]", min); await o.fill("#hoja [name=ahead]", "El adobo, la víspera"); await o.click("#hoja button[type=submit]"); };
  await hora("Cordero asado con patatas panaderas", "19:00", "120"); await hora("Croquetas de setas", "20:30", "20"); await a.waitForSelector("text=Dos platos en el horno a la vez"); await a.waitForSelector("text=hasta las 21:00"); await a.evaluate(() => scrollTo(0, 0)); await a.waitForTimeout(100); await a.screenshot({ path: F + "/horario.png", fullPage: true });
  // Cartas
  await a.click(".abajo [data-v=menus]"); await a.click("text=Ver la carta final"); await a.waitForSelector(".carta-img"); assert.match(await a.getAttribute(".carta-img", "alt"), /Cordero asado/); assert.doesNotMatch(await a.getAttribute(".carta-img", "alt"), /Croquetas/);
  const baja = async (n) => { const [d] = await Promise.all([a.waitForEvent("download"), a.click("[data-a=carta-baja]")]); await d.saveAs(`${F}/${n}.png`); const f = await readFile(`${F}/${n}.png`); assert.equal(f.readUInt32BE(0), 0x89504e47); }; await baja("carta-m4");
  await a.pdf({ path: F + "/carta.pdf", format: "A4", preferCSSPageSize: true });
  await a.click("text=Volver a los menús"); await a.click(".sel.todas"); await a.click("text=Carta de todas las comidas"); await a.waitForSelector(".carta-img"); await baja("carta-todas");
  // Propósitos
  for (const [p, t] of [[a, "Aprender a bailar <i>"], [o, "Llegar puntual"]]) { await p.click(".abajo [data-v=juegos]"); await p.click("[data-a=proposito]"); await p.fill("#hoja [name=t]", t); await p.click("#hoja button[type=submit]"); }
  await o.waitForSelector("text=Marta, Pau"); assert.ok(!(await o.textContent("#vista")).includes("bailar")); await a.waitForSelector("text=La votación se abre el 30 dic"); await a.screenshot({ path: F + "/juegos.png" });
  // Tras las campanadas: se adelanta la medianoche en el simulador y en la web
  await poneReglas(reglas({ revelar: Date.now() - 5000 }));
  for (const p of [o, a]) { await p.route("**/js/logica.js", async (r) => { let t = await readFile(new URL("../js/logica.js", import.meta.url), "utf8"); t = t.replace(/CAMPANADAS = Date.parse\("[^"]+"\)/, `CAMPANADAS = ${Date.now() - 60000}`).replace(/date: "202\d-\d\d-\d\d"/g, 'date: "2026-12-20"'); await r.fulfill({ contentType: "text/javascript", body: t }); }); await p.reload(); await p.click(".abajo [data-v=juegos]"); await p.waitForSelector("text=Aprender a bailar <i>"); }
  // Premios. Pau trae el cordero; Marta vota; Pau no puede votar lo suyo.
  assert.ok(await o.locator("[data-k=m4][data-id=d7]").isDisabled()); assert.equal(await a.locator("[data-a=premio][data-k=m2]").count(), 0);
  await a.click("[data-k=m4][data-id=d7]"); await a.click("[data-k=best][data-id=d5]"); await o.click("[data-k=m4][data-id=d5]"); await o.click("[data-k=m4][data-id=d9]"); await o.click("[data-k=best][data-id=d5]");
  await o.evaluate(() => scrollTo(0, 0)); await o.screenshot({ path: F + "/juegos2.png" });
  await a.click("text=Ver los ganadores"); await a.waitForSelector("text=¡Empate!"); assert.match(await a.textContent(".premio"), /Langostinos a la plancha.*2 votos/s); await a.waitForTimeout(400); await a.screenshot({ path: F + "/ganadores.png" });
  for (const p of [a, o]) assert.equal(await U.desborde(p), null);
  assert.deepEqual(err, []); console.log("fase 5 correcta");
} catch (e) { console.log(e.stack, err); for (const [i, c] of b.contexts().entries()) for (const p of c.pages()) await p.screenshot({ path: `${F}/fallo${i}.png` }); process.exitCode = 1; } finally { await b.close(); s.close(); }
