// Un organizador y dos invitados a la vez, que van a comidas distintas. Más un intruso.
import assert from "node:assert/strict"; import * as U from "./util.mjs";
const err = [], { s, url } = await U.sirve(); await U.prepara(); const b = await U.chromium.launch();
try {
  const { o, enlace } = await U.creaFiesta(b, url, err), code = enlace.split("=")[1];
  const [a, c, x] = await Promise.all([U.invitado(b, enlace, err, "Ana", ["m1"]), U.invitado(b, enlace, err, "Blas", ["m2"]), U.movil(b, err, "intruso")]);
  // Ana, celíaca, solo va a la comida del 30; Blas solo a la cena. Pau (organizador) va a todo.
  await a.click("[aria-label='Tu perfil']"); await a.check("#hoja [name=allergies][value=gluten]"); await a.click("#hoja button[type=submit]");
  for (const m of ["m1", "m2"]) { await o.click(`.sel.c-${m}`); await o.click("[aria-label='Añadir a Principales']"); await o.fill("#hoja [name=name]", "Pasta " + m); await o.fill("#hoja [name=servings]", "1"); await o.check("#hoja [name=allergenState][value=some]"); await o.check("#hoja [name=allergens][value=gluten]"); await o.selectOption("#hoja [name=status]", "confirmado"); const t = Date.now(); await o.click("#hoja button[type=submit]"); await a.click(`.sel.c-${m}`); await a.waitForSelector(`h3:has-text('Pasta ${m}')`); console.log(`plato visible en el otro móvil en ${Date.now() - t} ms`); }
  await a.click(".sel.c-m1"); assert.match(await a.textContent(".plato"), /Choca con alergias: Ana \(Gluten\)/); assert.match(await a.textContent("#vista"), /Principales: 1 raciones confirmadas para 2/);
  await a.click(".sel.c-m2"); assert.doesNotMatch(await a.textContent(".plato"), /Choca/); assert.match(await a.textContent(".gente"), /Blas, Pau/);
  for (const [n, imp, m] of [["Cena", "20", "m2"], ["Comida", "10", "m1"], ["Hielo", "3", "general"]]) { await o.click(".abajo [data-v=gastos]"); await o.click("button.grande[data-a=gasto]"); await o.fill("#hoja [name=concept]", n); await o.fill("#hoja [name=imp]", imp); await o.selectOption("#hoja [name=meal]", m); await o.click("#hoja button[type=submit]"); }
  for (const [p, d] of [[a, /Debes6,00/], [c, /Debes11,00/]]) { await p.click(".abajo [data-v=gastos]"); await p.waitForFunction((r) => new RegExp(r).test(document.querySelector(".cuentas").textContent), d.source); }
  // Intentos directos contra la base, saltándose los botones
  const intenta = (p, r, v, leer) => p.evaluate(async ([r, v, leer]) => { const D = await import("/js/datos.js"); try { return leer ? (await D.lee(r), "SÍ") : (await D.cambiaRaiz({ [r]: v }), "SÍ"); } catch { return "no"; } }, [r, v, leer]);
  const P = await U.admin(`parties/${code}`), pl = Object.keys(P.dishes)[0], ga = Object.keys(P.expenses)[0], pau = U.ORG;
  assert.equal(await intenta(c, `parties/${code}/dishes/${pl}/name`, "Hackeo"), "no"); assert.equal(await intenta(c, `parties/${code}/dishes/${pl}`, null), "no"); assert.equal(await intenta(c, `parties/${code}/expenses/${ga}`, null), "no"); assert.equal(await intenta(c, `parties/${code}/members/${pau}/name`, "Tonto"), "no"); assert.equal(await intenta(c, `parties/${code}/ai/enabled`, true), "no");
  await U.admin(`secrets/${code}/gemini`, "PUT", "clave-simulada-para-las-pruebas-123"); await U.admin(`parties/${code}/ai/enabled`, "PUT", true);
  await x.goto(enlace); await x.waitForSelector("#ap-nombre");
  for (const r of [`secrets/${code}/gemini`, `parties/${code}`, `parties/${code}/dishes`, "parties", "secrets", ""]) assert.equal(await intenta(x, r || "/", 0, true), "no", r);
  assert.equal(await intenta(x, "parties/" + "Z".repeat(28), { meta: { owner: "yo", title: "x", createdAt: 1 } }), "no");
  assert.equal(await intenta(c, `secrets/${code}/gemini`, 0, true), "SÍ"); // miembro: necesario para que la IA funcione
  for (const p of [o, a, c]) assert.equal(await U.desborde(p), null); assert.deepEqual(err, []); console.log("prueba final correcta");
} catch (e) { console.log(e.stack, err); process.exitCode = 1; } finally { await b.close(); s.close(); }
