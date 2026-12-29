// Servidor local y ayudas para las pruebas con navegador. Necesitan el simulador de Firebase en marcha y Playwright.
import http from "node:http"; import { readFile } from "node:fs/promises"; import { createRequire } from "node:module"; import path from "node:path";
const raiz = new URL("..", import.meta.url).pathname, tipos = { html: "text/html", js: "text/javascript", css: "text/css", woff2: "font/woff2", png: "image/png", svg: "image/svg+xml", json: "application/json" };
export const ORG = "xSWsLW28P6SKQyfpy6RFM4jl4F43", PID = "nochevieja-trakas", CLAVE = "contrasena-de-pruebas";
export async function sirve() {
  const s = http.createServer(async (q, r) => { const p = path.normalize(decodeURIComponent(q.url.split("?")[0])); try { const f = await readFile(raiz + (p === "/" ? "index.html" : p)); r.writeHead(200, { "content-type": tipos[p.split(".").pop()] || "text/html", "cache-control": "no-store" }); r.end(f); } catch { r.writeHead(p === "/favicon.ico" ? 204 : 404); r.end(); } });
  await new Promise((ok) => s.listen(0, "127.0.0.1", ok)); return { s, url: `http://127.0.0.1:${s.address().port}/` };
}
export async function prepara() {
  const h = { Authorization: "Bearer owner", "content-type": "application/json" };
  await fetch(`http://127.0.0.1:9099/emulator/v1/projects/${PID}/accounts`, { method: "DELETE", headers: h });
  const r = await fetch(`http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/projects/${PID}/accounts`, { method: "POST", headers: h, body: JSON.stringify({ localId: ORG, email: "orga@example.com", password: CLAVE }) });
  if (!r.ok) throw new Error(await r.text());
  const reglas = await readFile(raiz + "database.rules.json", "utf8");
  await fetch(`http://127.0.0.1:9000/.settings/rules.json?ns=${PID}-default-rtdb`, { method: "PUT", headers: h, body: reglas });
}
export const admin = async (ruta, metodo = "GET", v) => (await fetch(`http://127.0.0.1:9000/${ruta}.json?ns=${PID}-default-rtdb`, { method: metodo, headers: { Authorization: "Bearer owner" }, body: v === undefined ? undefined : JSON.stringify(v) })).json();
export const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || "/opt/node-tools/node_modules/playwright");
export async function movil(b, errores, quien, mas = {}) {
  const c = await b.newContext({ viewport: { width: 375, height: 740 }, locale: "es-ES", hasTouch: true, isMobile: true, ...mas }), p = await c.newPage(); p.setDefaultTimeout(8000);
  p.on("console", (m) => { if (m.type() === "error" || (m.type() === "warning" && !/permission_denied/i.test(m.text()))) errores.push(`${quien}: ${m.text()}`); }); p.on("pageerror", (e) => errores.push(`${quien}: ${e.stack}`));
  return p;
}
export const desborde = (p) => p.evaluate(() => { const w = document.documentElement.clientWidth; return document.documentElement.scrollWidth > w ? [...document.querySelectorAll("body *")].filter((e) => e.getBoundingClientRect().right > w + 1).slice(0, 5).map((e) => e.outerHTML.slice(0, 90)) : null; });
export async function creaFiesta(b, url, errores) {
  const o = await movil(b, errores, "orga"); await o.goto(url); await o.click("text=Soy el organizador"); await o.fill("[name=email]", "orga@example.com"); await o.fill("[name=pass]", CLAVE); await o.click("#hoja button[type=submit]");
  await o.click("text=Crear fiesta"); await o.fill("#hoja [name=name]", "Pau"); await o.click("#hoja button[type=submit]"); await o.waitForSelector(".selector"); return { o, enlace: o.url() };
}
export async function invitado(b, enlace, errores, n, comidas, mas) {
  const p = await movil(b, errores, n, mas); await p.goto(enlace); await p.fill("#ap-nombre", n); for (const m of comidas) await p.check(`[name=attending][value=${m}]`); await p.click("text=Entrar en la fiesta"); await p.waitForSelector(".selector"); return p;
}
