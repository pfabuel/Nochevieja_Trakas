// Gemini se simula: aquí nunca se usa una clave real.
import assert from "node:assert/strict"; import * as U from "./util.mjs"; import { muestra } from "./muestra.mjs";
const err = [], { s, url } = await U.sirve(); await U.prepara(); const b = await U.chromium.launch(), F = process.env.FOTOS || "/tmp";
const CLAVE = "clave-simulada-para-las-pruebas-123"; let modo = "ok"; const vistas = [];
const plato = (nombre, seccion, x = {}) => ({ nombre, descripcion: "Una idea rica.", seccion, ingredientes: ["200 g de harina", "2 huevos"], raciones: 5, minutos: 40, alergenos: ["gluten", "huevos"], dieta: "vegetariano", sobras_de: "ninguna", ...x });
async function finge(p) {
  await p.route("https://generativelanguage.googleapis.com/**", async (r) => {
    const q = r.request(), h = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "content-type": "application/json" }; if (q.method() === "OPTIONS") return r.fulfill({ status: 204, headers: h });
    vistas.push({ url: q.url(), clave: q.headers()["x-goog-api-key"], cuerpo: q.postDataJSON() }); const da = (status, x) => r.fulfill({ status, headers: h, body: typeof x === "string" ? x : JSON.stringify(x) });
    if (modo === "red") return r.abort(); if (modo === "clave" || q.headers()["x-goog-api-key"] !== CLAVE) return da(400, { error: { code: 400, message: "API key not valid.", details: [{ reason: "API_KEY_INVALID" }] } });
    if (modo === "429") return da(429, { error: { code: 429, status: "RESOURCE_EXHAUSTED" } }); if (modo === "404") return da(404, { error: { code: 404 } });
    if (q.url().includes("/models?")) return da(200, { models: [{ name: "models/gemini-3.8-flash", supportedGenerationMethods: ["generateContent"] }, { name: "models/gemini-9-flash", supportedGenerationMethods: ["generateContent"] }, { name: "models/gemini-9-flash-image", supportedGenerationMethods: ["generateContent"] }] });
    const t = modo === "basura" ? "esto no es json" : JSON.stringify({ resumen: "Van bien.", consejos: ["Falta algo vegetariano"], platos: [plato("Hojaldre de verduras", "entrantes"), plato("<img src=x onerror=alert(1)>", "postres", { alergenos: [] }), plato("Mal", "inventada"), { nombre: 3 }] });
    return da(200, { candidates: [{ content: { parts: [{ text: t }] } }] });
  });
}
try {
  const { o, enlace } = await U.creaFiesta(b, url, err), code = enlace.split("=")[1]; await muestra(code); await finge(o);
  const a = await U.invitado(b, enlace, err, "Marta", ["m4"]); await finge(a); await a.click(".sel.c-m4"); assert.equal(await a.locator(".ia").count(), 0);
  await o.click("[aria-label=Ajustes]"); await o.waitForSelector("text=Aún no hay clave"); await o.fill("#ia-clave", "clave-mala-pero-con-largo-suficiente"); await o.click("text=Probar clave"); await o.waitForSelector("text=La clave de Gemini no es válida");
  await o.fill("#ia-clave", CLAVE); await o.click("text=Probar clave"); await o.waitForSelector("text=La clave funciona"); assert.equal(await o.inputValue("#ia-clave"), CLAVE); assert.match(await o.textContent("#ia-modelo"), /gemini-9-flash(?!-image)/); assert.doesNotMatch(await o.textContent("#ia-modelo"), /image/);
  await o.click("[data-a=ia-guardar]"); await o.waitForSelector("text=No se vuelve a mostrar"); assert.equal(await o.inputValue("#ia-clave"), ""); await o.check("[data-c=ia-activa]"); await o.screenshot({ path: F + "/ajustes-ia.png", fullPage: true });
  await a.waitForSelector(".ia"); await a.click("[data-a=ia-ideas]"); await a.selectOption("#hoja [name=s]", "entrantes"); await a.check("#hoja [name=h]"); await a.click("#hoja button[type=submit]"); await a.waitForSelector("text=Son ideas de una IA");
  assert.equal(await a.locator(".idea").count(), 2); await a.waitForSelector("text=Te quedan 9 de 10");
  const v = vistas.at(-1), t = JSON.stringify(v.cuerpo); assert.equal(v.clave, CLAVE); assert.ok(!v.url.includes(CLAVE)); for (const n of ["Ana", "Blas", "Carmela", "Pau", "Marta"]) assert.ok(!new RegExp(`\\b${n}\\b`).test(t), "nombre enviado: " + n);
  assert.match(t, /SIN usar el horno/); assert.match(t, /crustaceos/); assert.match(t, /kiwi/); assert.match(t, /asistentes\\":5/); assert.match(t, /Langostinos/); assert.match(t, /Gildas/);
  await a.locator(".ia").screenshot({ path: F + "/ia.png" });
  await a.click(".idea:has-text('Hojaldre') [data-a=ia-poner]"); await o.click(".abajo [data-v=menus]"); await o.click(".sel.c-m4"); await o.waitForSelector(".plato:has-text('Hojaldre de verduras')"); assert.match(await o.textContent(".plato:has-text('Hojaldre')"), /Idea de IA.*Gluten, Huevo \(según la IA/s);
  await o.click(".plato:has-text('Hojaldre') .voto"); await a.click(".idea:has-text('img') [data-a=ia-poner]"); await o.waitForSelector(".plato:has-text('onerror')"); assert.match(await o.textContent(".plato:has-text('onerror')"), /Alérgenos sin indicar/);
  for (const [k, x] of [["429", /límite gratuito/], ["red", /No hay conexión con Gemini/], ["clave", /no es válida/], ["basura", /no se entiende/], ["404", /no está disponible/]]) { modo = k; await a.click("[data-a=ia-menu]"); await a.waitForFunction((r) => new RegExp(r).test(document.querySelector(".ia").textContent), x.source); }
  modo = "ok"; const dia = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Madrid" }), uid = await a.evaluate(async () => (await import("/js/datos.js")).yo());
  assert.equal(await U.admin(`aiUse/${code}/${uid}/${dia}`), 2); await U.admin(`aiUse/${code}/${uid}/${dia}`, "PUT", 9); await a.waitForSelector("text=Te quedan 1 de 10"); await a.click("[data-a=ia-falta]"); await a.waitForSelector("text=Has gastado tus 10 peticiones"); assert.ok(await a.locator("[data-a=ia-menu]").isDisabled());
  // La clave no queda en el móvil del invitado ni en la pantalla
  const rastro = await a.evaluate(async () => { let r = JSON.stringify({ ...localStorage, ...sessionStorage }) + document.documentElement.outerHTML + location.href; for (const { name } of await indexedDB.databases()) { const d = await new Promise((k) => { const q = indexedDB.open(name); q.onsuccess = () => k(q.result); }); for (const s of d.objectStoreNames) r += JSON.stringify(await new Promise((k) => { const q = d.transaction(s).objectStore(s).getAll(); q.onsuccess = () => k(q.result); })); d.close(); } return r; }); assert.ok(!rastro.includes(CLAVE));
  await o.click("[aria-label=Ajustes]"); await o.uncheck("[data-c=ia-activa]"); await a.waitForFunction(() => !document.querySelector(".ia")); await a.click(".plato:has-text('Hojaldre') .voto");
  await o.click("[data-a=ia-borrar]"); await o.click("#hoja button[type=submit]"); await o.waitForSelector("text=Aún no hay clave"); assert.equal(await U.admin(`secrets/${code}`), null);
  for (const p of [a, o]) assert.equal(await U.desborde(p), null);
  const otros = err.filter((e) => !/Failed to load resource/.test(e)); assert.deepEqual(otros, []); console.log("fase 4 correcta");
} catch (e) { console.log(e.stack, err); for (const [i, c] of b.contexts().entries()) for (const p of c.pages()) await p.screenshot({ path: `${F}/fallo${i}.png` }); process.exitCode = 1; } finally { await b.close(); s.close(); }
