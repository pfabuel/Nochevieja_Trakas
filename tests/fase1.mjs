import assert from "node:assert/strict"; import * as U from "./util.mjs";
const err = [], { s, url } = await U.sirve(); await U.prepara(); const b = await U.chromium.launch(), F = process.env.FOTOS;
try {
  const { o, enlace } = await U.creaFiesta(b, url, err); assert.match(enlace, /#f=[A-Za-z0-9]{28}$/);
  const [a, c] = await Promise.all([U.invitado(b, enlace, err, "Ana", ["m2", "m4"]), U.invitado(b, enlace, err, "Blas", ["m1"])]);
  await a.click("[aria-label='Tu perfil']"); await a.check("#hoja [name=allergies][value=gluten]"); await a.click("#hoja button[type=submit]");
  for (const p of [a, c, o]) await p.click(".sel.c-m2");
  await c.click("[aria-label='Añadir a Entrantes']"); await c.fill("#hoja [name=name]", "Croquetas <b>"); await c.fill("#hoja [name=ingredients]", "200 g de harina\n1 l de leche"); await c.fill("#hoja [name=servings]", "4");
  assert.match(await c.textContent("#al-pista"), /Gluten, Lácteos|Gluten/); await c.click("#hoja button[type=submit]");
  for (const p of [a, o]) await p.waitForSelector("h3:has-text('Croquetas <b>')");
  assert.match(await a.textContent(".plato"), /Podría llevar.*Ana \(Gluten\).*Alérgenos sin indicar/s);
  await a.click("text=Me lo pido"); await c.waitForSelector("text=Lo trae Ana"); await a.click(".voto"); await o.click(".voto"); await c.waitForSelector(".voto:has-text('2')");
  await a.click("[aria-label^='Más opciones']"); assert.equal(await a.locator("#hoja [data-a=editar], #hoja [data-a=borrar]").count(), 0); await a.click("#hoja-x");
  await c.click("[data-a=estado]"); await a.waitForSelector(".s-confirmado");
  await a.click("[aria-label^='Más opciones']"); await a.click("text=Copiar a otra comida"); await a.click("#hoja [data-m=m4]"); await a.click(".sel.c-m4"); await a.waitForSelector(".plato");
  assert.ok(await a.isVisible("text=Uvas y cotillón"));
  await a.click("[aria-label^='Más opciones']"); await a.click("text=Aprovecha sobras de…"); await a.click("#hoja [data-m=m2]"); await a.waitForSelector("text=Sobras de la cena del 30");
  await o.click("[data-a=cerrar-menu]"); await a.click(".sel.c-m2"); await a.waitForSelector(".cerrado"); assert.equal(await a.locator("[data-a=nuevo]").count(), 0);
  await o.click("[aria-label=Ajustes]"); if (F) await o.screenshot({ path: F + "/ajustes.png", fullPage: true });
  await o.click("[aria-label='Editar Comida del 30']"); await o.fill("#hoja [name=place]", "Casa de Ana"); await o.click("#hoja button[type=submit]");
  await a.click(".sel.todas"); await a.waitForSelector("text=Casa de Ana"); for (const p of [a, o]) assert.equal(await U.desborde(p), null); if (F) await a.screenshot({ path: F + "/todas.png", fullPage: true });
  await a.click(".sel.c-m2"); if (F) await a.screenshot({ path: F + "/cena30.png", fullPage: true });
  await o.click(".renglon:has-text('Blas') [data-a=expulsar]"); await o.click("#hoja button[type=submit]"); await c.waitForSelector("text=Ya no estás en esta fiesta");
  await a.reload(); await a.waitForSelector(".selector");
  const f = await U.movil(b, err, "x"); await f.goto(url + "#f=" + "x".repeat(28)); await f.waitForSelector("text=Esta fiesta no existe");
  assert.deepEqual(err, []); console.log("fase 1 correcta");
} catch (e) { console.log(e.stack, err); for (const [i, c] of b.contexts().entries()) for (const p of c.pages()) await p.screenshot({ path: `${F || "/tmp"}/fallo${i}.png` }); process.exitCode = 1; } finally { await b.close(); s.close(); }
