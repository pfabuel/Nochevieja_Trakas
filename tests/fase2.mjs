import assert from "node:assert/strict"; import * as U from "./util.mjs";
const err = [], { s, url } = await U.sirve(); await U.prepara(); const b = await U.chromium.launch(), F = process.env.FOTOS;
try {
  const { o, enlace } = await U.creaFiesta(b, url, err), code = enlace.split("=")[1];
  const [a, c] = await Promise.all([U.invitado(b, enlace, err, "Ana", ["m2", "m4"]), U.invitado(b, enlace, err, "Blas", ["m2"])]);
  const plato = async (p, n, ing) => { await p.click("[data-v=menus].plano, .abajo [data-v=menus]"); await p.click(".sel.c-m2"); await p.click("[aria-label='Añadir a Postres']"); await p.fill("#hoja [name=name]", n); await p.fill("#hoja [name=ingredients]", ing); await p.selectOption("#hoja [name=status]", "confirmado"); await p.click("#hoja button[type=submit]"); await p.click(`[aria-label='Más opciones de ${n}']`); await p.click("text=Añadir ingredientes a la compra"); await p.waitForSelector(".ver:has-text('Compra:')"); };
  await plato(a, "Flan", "4 huevos\n500 ml leche\nazúcar"); await plato(c, "Natillas", "2 huevos\n1 l de leche\n1 lata de leche");
  await o.click(".abajo [data-v=compra]"); await o.waitForSelector("text=huevos · 6 ud"); await o.waitForSelector("text=1,5 l"); await o.waitForSelector("text=1 lata"); assert.equal(await o.locator(".compra li").count(), 4);
  await c.click(".abajo [data-v=compra]"); await c.click("li:has-text('azúcar') [data-a=compro]"); await a.click(".abajo [data-v=compra]"); await a.waitForSelector("text=lo compra Blas");
  assert.ok(await a.locator("li:has-text('azúcar') input").isEnabled()); assert.ok(await c.locator("li:has-text('azúcar') input").isEnabled());
  await c.check("li:has-text('azúcar') input"); await a.waitForSelector("text=Comprado (1)");
  await a.click("[data-a=producto]"); await a.fill("#hoja [name=name]", "Caldo"); await a.fill("#hoja [name=qty]", "2 l"); await a.selectOption("#hoja [name=meal]", "m5"); await a.selectOption("#hoja [name=due]", "2027-01-01"); await a.click("#hoja button[type=submit]");
  await c.waitForSelector("text=Ese día es festivo"); assert.equal(await c.locator("li:has-text('Caldo') [data-a=producto-mas]").count(), 0);
  await c.selectOption("#f-comida", "m5"); assert.equal(await c.locator(".compra li").count(), 1);
  if (F) await a.screenshot({ path: F + "/compra.png", fullPage: true });
  const gasto = async (p, n, imp, m) => { await p.click(".abajo [data-v=gastos]"); await p.click("button.grande[data-a=gasto]"); await p.fill("#hoja [name=concept]", n); await p.fill("#hoja [name=imp]", imp); await p.selectOption("#hoja [name=meal]", m); if (n === "Hielo") await p.screenshot({ path: (F || "/tmp") + "/gasto.png" }); await p.click("#hoja button[type=submit]"); };
  await gasto(a, "Cava", "30,01", "m4"); await gasto(c, "Hielo", "9", "m2"); // m4: Pau+Ana. m2: Pau+Ana+Blas
  await o.click(".abajo [data-v=gastos]"); await o.waitForSelector("text=Hielo"); assert.match(await o.textContent(".cuentas"), /39,01/);
  assert.equal(await a.locator(".renglon:has-text('Hielo') [data-a=gasto]").count(), 0);
  const plan = await o.locator("[data-c=pagado]").evaluateAll((l) => l.map((i) => +i.dataset.cents)); assert.equal(plan.length, 2); 
  const m = await U.admin(`parties/${code}/members`), an = Object.keys(m).find((k) => m[k].name === "Ana");
  await o.click("[data-c=pagado] >> nth=0"); await a.waitForSelector("text=Pagos hechos"); await a.waitForFunction(() => document.querySelectorAll("[data-c=pagado]:not(:checked)").length === 1);
  await o.click("[data-c=pagado]:checked"); await a.waitForFunction(() => document.querySelectorAll("[data-c=pagado]:not(:checked)").length === 2);
  // Cambia la asistencia y el reparto se recalcula
  await c.click(".abajo [data-v=menus]"); await c.click("[data-a=voy]"); await a.waitForFunction(() => /Entre 2: .*Hielo|Hielo.*Entre 2/s.test(document.querySelector("#vista").textContent)); 
  if (F) await a.screenshot({ path: F + "/gastos.png", fullPage: true });
  for (const p of [a, c, o]) assert.equal(await U.desborde(p), null);
  assert.deepEqual(err, []); console.log("fase 2 correcta");
} catch (e) { console.log(e.stack, err); for (const [i, c] of b.contexts().entries()) for (const p of c.pages()) await p.screenshot({ path: `${F || "/tmp"}/fallo${i}.png` }); process.exitCode = 1; } finally { await b.close(); s.close(); }
