// Propósitos secretos y premios al mejor plato.
import * as D from "./datos.js";
import * as L from "./logica.js";
import { html, icono, hoja, campo, haz } from "./ui.js";
import { confeti } from "./reloj.js";
const { S } = D;
const PREMIOS = () => [...L.activas(S.P), "best"];
const titulo = (k) => (k === "best" ? "El mejor de todos los días" : `Mejor plato: ${L.COMIDAS[k].n.toLowerCase()}`);
// Se vota desde que empieza la comida; el premio final, desde la última.
const abre = (k) => { const m = k === "best" ? L.activas(S.P).at(-1) : k; return m ? { m, t: L.instante(S.P, m) } : null; };
export function vista() {
  const P = S.P, u = D.yo(), ya = D.ahora() >= L.CAMPANADAS + 1500, hechos = Object.keys(P.resolutionsDone || {}).filter((x) => P.members[x]);
  if (ya) D.escuchaPropositos();
  return html`<h1 class="vista-t">Los juegos</h1><section class="papel c-m4 gala"><h2>Propósitos secretos</h2>
  ${ya ? (S.propositos ? (Object.keys(S.propositos).length ? Object.entries(S.propositos).map(([x, t]) => html`<blockquote><p>${t}</p><footer>${L.nombre(P, x)}</footer></blockquote>`) : html`<p>Nadie escribió su propósito. Aún estáis a tiempo.</p>`) : html`<p class="vacio">Abriendo los sobres…</p>`)
  : html`<p>Escribe el tuyo. Se abren todos a la vez tras las campanadas; hasta entonces el servidor no deja que nadie del grupo lea los demás.</p>${S.miProposito ? html`<blockquote><p>${S.miProposito}</p><footer>Tu propósito, solo lo ves tú</footer></blockquote>` : ""}<p>${hechos.length ? html`<b>Ya lo han escrito:</b> ${hechos.map((x) => L.nombre(P, x)).join(", ")}` : "Nadie ha escrito el suyo todavía."}</p><p class="nota">El organizador, como dueño de la base de datos, tiene acceso técnico a ella.</p>`}
  ${!ya || !S.miProposito ? html`<button class="b" data-a="proposito">${S.miProposito ? "Cambiar mi propósito" : "Escribir mi propósito"}</button>` : ""}</section>
  <section class="papel"><h2>Premios</h2><p>Un voto por persona en cada premio, y no vale votarse a uno mismo.</p><button class="b" data-a="ir" data-v="ganadores">Ver los ganadores</button></section>
  ${PREMIOS().map((k) => { const a = abre(k), gala = k === "best" || k === "m4", mio = P.awards?.[k]?.[u], ds = L.valores(P.dishes).filter((d) => L.confirmado(d) && P.meals[d.meal]?.active !== false && (k === "best" || d.meal === k)).sort((x, y) => x.meal.localeCompare(y.meal) || x.createdAt - y.createdAt), voy = k === "best" || P.members[u]?.attending?.[k];
    return html`<section class="papel c-${k === "best" ? "m4" : k} ${gala ? "gala" : ""}"><h2>${titulo(k)}</h2>${D.ahora() < a.t ? html`<p class="vacio">La votación se abre el ${L.COMIDAS[a.m].dia} a las ${P.meals[a.m].time}.</p>` : !voy ? html`<p class="vacio">Votan quienes van a esa comida.</p>` : !ds.length ? html`<p class="vacio">No hay platos confirmados.</p>`
    : html`<div class="lista">${ds.map((d) => { const propio = d.proposer === u || d.bringer === u; return html`<button class="opcion ${mio === d.id ? "on" : ""}" data-a="premio" data-k="${k}" data-id="${d.id}" aria-pressed="${mio === d.id ? "true" : "false"}" ${propio ? html`disabled` : ""}><b>${d.name}</b><small>${propio ? "Es tuyo" : `${k === "best" ? `${L.COMIDAS[d.meal].n} · ` : ""}de ${L.nombre(P, L.responsable(P, d) || d.proposer)}`}</small></button>`; })}</div>`}</section>`; })}`;
}
export function ganadores() {
  const P = S.P;
  return html`<div class="fila"><button class="enlace" data-a="ir" data-v="juegos">← Volver a los juegos</button></div><h1 class="vista-t">Y los ganadores son…</h1>${["best", ...L.activas(P)].map((k) => { const g = L.ganadores(P, k); return html`<section class="papel premio c-${k === "best" ? "m4" : k} ${k === "best" || k === "m4" ? "gala" : ""}"><p class="sobre">${k === "best" ? "Premio de los premios" : L.COMIDAS[k].dia}</p><h2>${titulo(k)}</h2>
  ${g.primeros.length ? html`${g.primeros.length > 1 ? html`<p><b>¡Empate!</b></p>` : ""}${g.primeros.map((x) => html`<p class="gana">${x.d.name}</p><p>de ${L.nombre(P, L.responsable(P, x.d) || x.d.proposer)} · ${x.votos === 1 ? "1 voto" : `${x.votos} votos`}</p>`)}${g.lista.length > g.primeros.length ? html`<details data-k="pr-${k}"><summary>Los demás</summary><ul>${g.lista.slice(g.primeros.length).map((x) => html`<li>${x.d.name}: ${x.votos}</li>`)}</ul></details>` : ""}` : html`<p class="vacio">Todavía sin votos.</p>`}</section>`; })}`;
}
export const alEntrar = () => { if (["best", ...L.activas(S.P)].some((k) => L.ganadores(S.P, k).total)) confeti(200); };
export const acciones = {
  proposito() { hoja("Tu propósito para 2027", html`<form>${campo("Este año voy a…", html`<textarea name="t" maxlength="300" rows="4" required>${S.miProposito}</textarea>`)}<button type="submit" class="b grande">Guardar en secreto</button></form>`, (f) => { const t = f.t.value.trim(); if (!t) return false; haz(D.cambiaRaiz({ [`resolutions/${S.code}/${D.yo()}`]: t, [`parties/${S.code}/resolutionsDone/${D.yo()}`]: true }), "Sobre cerrado"); }); },
  premio: ({ k, id }) => haz(D.cambia({ [`awards/${k}/${D.yo()}`]: S.P.awards?.[k]?.[D.yo()] === id ? null : id }), "Voto guardado"),
};
