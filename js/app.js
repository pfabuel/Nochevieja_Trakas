import * as D from "./datos.js";
import * as L from "./logica.js";
import { html, icono, $, $$, preparaHoja, aviso, mensajeError, cierra } from "./ui.js";
import * as Acc from "./acceso.js";
import * as Men from "./menus.js";
import { cabecera, late, confeti } from "./reloj.js";
import * as Com from "./compra.js";
import * as IA from "./ia.js";
import * as Hor from "./horario.js";
import * as Car from "./cartas.js";
import * as Jue from "./juegos.js";
import * as Gas from "./gastos.js";
const { S } = D;
export const V = { vista: "menus", comida: null };
const PESTANAS = [["menus", "Menús"], ["compra", "Compra"], ["gastos", "Gastos"], ["horario", "Horario"], ["juegos", "Juegos"]];
const hero = () => { const p = L.proxima(S.P, D.ahora()); return cabecera("", p ? html`Próxima: <b>${L.COMIDAS[p].n}</b>, ${L.COMIDAS[p].dia} a las ${S.P.meals[p].time}` : "Hasta la próxima Nochevieja"); };
const vistas = { menus: () => { const m = V.comida; return html`${hero()}${Men.selector(m)}${m === "todas" ? Men.general() : Men.comida(m, IA.bloque(m))}`; }, ajustes: () => Acc.ajustes(IA.ajustes()), compra: Com.vista, gastos: Gas.vista, horario: () => Hor.vista(V.comida === "todas" ? L.proxima(S.P, D.ahora()) || L.activas(S.P)[0] : V.comida), carta: () => Car.vista(V.carta), juegos: Jue.vista, ganadores: Jue.ganadores };
const PADRE = { carta: "menus", ganadores: "juegos" };
Men.extrasMas.push(Com.extraPlato);
const cambios = { ...Acc.cambios, ...Com.cambios, ...Gas.cambios, ...IA.cambios };
const acciones = {
  ...Acc.acciones, ...Men.acciones, ...Com.acciones, ...Gas.acciones, ...Hor.acciones, ...Car.acciones, ...Jue.acciones, ...IA.acciones, cierra,
  ir: ({ v }) => { V.vista = v; pinta(); scrollTo(0, 0); if (v === "ganadores") Jue.alEntrar(); },
  carta: ({ m }) => { V.vista = "carta"; V.carta = m; pinta(); scrollTo(0, 0); },
  "ir-comida": ({ m }) => { V.vista = V.vista === "ajustes" ? "menus" : V.vista; V.comida = m; pinta(); scrollTo(0, 0); },
};

function pantalla() {
  if (S.error) return Acc.mensaje("No hemos podido entrar", /permission/i.test(S.error.code + S.error.message) ? "La base de datos no permite el acceso. Recarga la página y, si sigue igual, avisa al organizador." : mensajeError(S.error));
  if (S.user === undefined) return Acc.cargando();
  if (!S.code) return Acc.portada();
  if (!S.user || S.meta === undefined || S.soyMiembro === undefined) return Acc.cargando();
  if (S.meta === null) return Acc.mensaje("Esta fiesta no existe", "Comprueba que el enlace está completo o pide que te lo manden otra vez.");
  if (S.expulsado) return Acc.mensaje("Ya no estás en esta fiesta", "Si crees que es un error, habla con el organizador.");
  if (!S.soyMiembro) return Acc.apuntarse();
  if (!S.P?.members) return Acc.cargando();
  if (!V.comida || (V.comida !== "todas" && S.P.meals[V.comida]?.active === false)) V.comida = L.proxima(S.P, D.ahora()) || "todas";
  return html`<header class="barra"><button class="marca plano" data-a="ir" data-v="menus">${S.P.meta.title}</button><div class="fila junto"><button class="redondo" data-a="perfil" aria-label="Tu perfil">${icono("yo")}</button><button class="redondo" data-a="ir" data-v="ajustes" aria-label="Ajustes" ${V.vista === "ajustes" ? html`aria-current="page"` : ""}>${icono("ajustes")}</button></div></header>
  ${S.conectado ? "" : html`<p class="sinred" role="status">Sin conexión. Lo que cambies se enviará al volver.</p>`}
  <main id="vista" class="v-${V.vista}">${vistas[V.vista]()}</main>
  <nav class="abajo" aria-label="Secciones">${PESTANAS.map(([v, t]) => html`<button data-a="ir" data-v="${v}" ${(PADRE[V.vista] || V.vista) === v ? html`aria-current="page"` : ""}>${icono(v)}<span>${t}</span></button>`)}</nav>`;
}
const plegado = {};
let ultimo = "";
export function pinta() {
  const app = $("#app"), t = String(pantalla()); if (t === ultimo) return; ultimo = t;
  const foco = document.activeElement?.id, sel = document.activeElement?.selectionStart;
  // Formularios de la página (no de la hoja): se conserva lo que se esté escribiendo.
  const escrito = $$("#app form[data-f]").map((f) => [f.dataset.f, [...f.elements].map((e) => [e.name, e.type === "checkbox" ? e.checked : e.value])]);
  app.innerHTML = t; late();
  for (const [n, v] of escrito) { const f = $(`#app form[data-f="${n}"]`); if (f && f.elements.length === v.length) v.forEach(([, x], i) => { const e = f.elements[i]; if (e.type === "checkbox") e.checked = x; else if (e.name) e.value = x; }); }
  for (const d of $$("#app details[data-k]")) if (d.dataset.k in plegado) d.open = plegado[d.dataset.k];
  if (foco) { const e = document.getElementById(foco); if (e && app.contains(e)) { e.focus({ preventScroll: true }); try { if (sel != null) e.setSelectionRange(sel, sel); } catch {} } }
}
document.addEventListener("click", (e) => {
  const s = e.target.closest("details[data-k] > summary"); if (s) setTimeout(() => (plegado[s.parentElement.dataset.k] = s.parentElement.open));
  const b = e.target.closest("[data-a]"); if (!b || b.disabled) return;
  const f = acciones[b.dataset.a]; if (f) { e.preventDefault(); f(b.dataset, b); }
});
document.addEventListener("change", (e) => { const i = e.target.closest("[data-c]"); if (i) { cambios[i.dataset.c]?.(i); ultimo = ""; pinta(); } });
document.addEventListener("submit", (e) => { const f = e.target.closest("form[data-f]"); if (f) { e.preventDefault(); Acc.formularios[f.dataset.f]?.(f); } });
preparaHoja(); IA.alPintar(() => pinta()); Car.alPintar(() => pinta());

function ruta() {
  const c = location.hash.match(/^#f=([A-Za-z0-9]{24,40})$/)?.[1] || null;
  if (!c && !location.hash) { let g; try { g = localStorage.getItem("fiesta"); } catch {} if (g && !ruta.ya) { ruta.ya = 1; location.replace(`#f=${g}`); return; } }
  ruta.ya = 1; cierra(); V.comida = null; V.vista = "menus";
  if (location.hash && !c) aviso("El enlace no está completo.", "mal");
  D.abreFiesta(c); pinta();
}
// Confeti cuando un plato pasa a confirmado, para todos los que tengan la web abierta.
let estados = null;
function celebra() {
  if (!S.P) return void (estados = null);
  const n = Object.fromEntries(L.valores(S.P.dishes).map((d) => [d.id, d.status]));
  if (estados && Object.keys(n).some((id) => n[id] === "confirmado" && estados[id] && estados[id] === "propuesto")) confeti();
  estados = n;
}
D.alCambiar(() => { celebra(); if (S.soyMiembro && S.code) { try { localStorage.setItem("fiesta", S.code); } catch {} } pinta(); });
addEventListener("hashchange", ruta); ruta();
// Al cambiar de día vuelven a contar las 10 peticiones de IA.
let dia = D.diaMadrid();
setInterval(() => { if (dia !== D.diaMadrid() && S.P) { dia = D.diaMadrid(); D.refrescaUso(); } pinta(); }, 30000);
addEventListener("campanadas", () => { ultimo = ""; pinta(); });
