// Utilidades de pantalla. La plantilla html`` escapa todo lo que se inserta.
class Crudo { constructor(s) { this.s = s; } toString() { return this.s; } }
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const val = (v) => (v == null || v === false || v === true ? "" : v instanceof Crudo ? v.s : Array.isArray(v) ? v.map(val).join("") : esc(v));
export const html = (t, ...v) => new Crudo(t.reduce((a, s, i) => a + val(v[i - 1]) + s));
export const crudo = (s) => new Crudo(s);
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];

const I = {
  menus: '<path d="M6 3h12v18H6zM9 7h6M9 11h6M9 15h3"/>', compra: '<path d="M3 5h2l2.2 11h10.6L20 8H6"/><circle cx="9" cy="20" r="1.3"/><circle cx="16" cy="20" r="1.3"/>',
  gastos: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5a4.5 4.5 0 1 0 0 7M7 11h6M7 13.5h6"/>', horario: '<circle cx="12" cy="12" r="9"/><path d="M12 6.5V12l3.5 2.5"/>',
  juegos: '<path d="M4 20 9 8l7 7zM13 4c2 1 1 3 0 4M20 11c-2-1-3 0-4 1M18 4l.01.01M20 7l.01.01M15 6l.01.01"/>', ajustes: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  yo: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 4-7 8-7s7 2 8 7"/>', mas: '<path d="M12 5v14M5 12h14"/>', puntos: '<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>', voto: '<path d="M12 20S4 15 4 9.2A4.2 4.2 0 0 1 12 7a4.2 4.2 0 0 1 8 2.2C20 15 12 20 12 20z"/>', aviso: '<path d="M12 3 2 20h20zM12 10v4M12 17v.01"/>', candado: '<path d="M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3"/>',
  idea: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16v4M17 18h4"/>', lapiz: '<path d="M4 20l1-4L16 5l3 3L8 19z"/>', whats: '<path d="M4 20l1.3-4A8 8 0 1 1 8 18.7zM9 9c0 3 3 6 6 6l1-2-2-1-1 1c-1-.5-1.500-1-2-2l1-1-1-2z"/>',
};
export const icono = (n) => crudo(`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`);

let t;
export function aviso(txt, tipo = "") { const e = $("#aviso"); try { e.hidePopover(); } catch {} try { e.showPopover(); } catch {} e.textContent = txt; e.className = "ver " + tipo; clearTimeout(t); t = setTimeout(() => (e.className = ""), tipo === "mal" ? 6500 : 3200); }
export function mensajeError(e) {
  const c = String(e?.code || e?.message || e);
  if (/permission/i.test(c)) return "No tienes permiso para hacer ese cambio, o el menú está cerrado.";
  if (/network|offline|disconnected/i.test(c)) return "No hay conexión. Inténtalo de nuevo.";
  if (/invalid-credential|wrong-password|user-not-found|invalid-email|invalid-login/i.test(c)) return "Email o contraseña incorrectos.";
  if (/too-many-requests/i.test(c)) return "Demasiados intentos. Espera unos minutos.";
  if (/operation-not-allowed|admin-restricted/i.test(c)) return "Ese tipo de acceso no está activado en Firebase.";
  return "Algo ha fallado. Inténtalo otra vez.";
}
export const haz = (p, ok) => Promise.resolve(p).then(() => { if (ok) aviso(ok); return true; }, (e) => { aviso(mensajeError(e), "mal"); return false; });

// Hoja inferior (formularios y menús de acciones). No se repinta con los datos: así no se pierde lo escrito.
let alEnviar;
export function hoja(titulo, cuerpo, enviar) {
  const d = $("#hoja"); alEnviar = enviar; $("#hoja-t").textContent = titulo;
  $("#hoja-c").innerHTML = cuerpo; if (!d.open) d.showModal(); d.scrollTop = 0; $("#hoja-c").scrollTop = 0;
}
export const cierra = () => $("#hoja").open && $("#hoja").close();
export function preparaHoja() {
  const d = $("#hoja");
  d.addEventListener("click", (e) => { if (e.target === d) d.close(); });
  $("#hoja-x").addEventListener("click", () => d.close());
  d.addEventListener("submit", async (e) => {
    e.preventDefault(); if (!alEnviar) return;
    const b = $("button[type=submit]", d); if (b?.disabled) return; if (b) b.disabled = true;
    try { if ((await alEnviar(e.target)) !== false) d.close(); } catch (err) { aviso(mensajeError(err), "mal"); } finally { if (b) b.disabled = false; }
  });
}
export const confirma = (titulo, texto, boton, f) => hoja(titulo, html`<form><p>${texto}</p><div class="fila"><button type="submit" class="b peligro">${boton}</button><button type="button" class="b sec" data-a="cierra">Cancelar</button></div></form>`, () => { f(); });
export const campo = (l, ctl, ayuda) => html`<label class="campo"><span>${l}</span>${ctl}${ayuda ? html`<small>${ayuda}</small>` : ""}</label>`;
export const opciones = (pares, sel) => pares.map(([v, l]) => html`<option value="${v}" ${v === (sel ?? "") ? crudo("selected") : ""}>${l}</option>`);
export const fichas = (nombre, pares, sel, tipo = "checkbox") => html`<div class="fichas">${pares.map(([v, l]) => html`<label class="ficha"><input type="${tipo}" name="${nombre}" value="${v}" ${(tipo === "radio" ? sel === v : sel?.[v]) ? crudo("checked") : ""}><span>${l}</span></label>`)}</div>`;
export const marcadas = (f, n) => { const r = {}; for (const i of f.querySelectorAll(`[name="${n}"]:checked`)) r[i.value] = true; return Object.keys(r).length ? r : null; };
