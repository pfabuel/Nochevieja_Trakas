// Horario de cocina de cada comida y avisos del horno.
import * as D from "./datos.js";
import * as L from "./logica.js";
import { html, icono, hoja, campo, opciones, aviso, haz, $ } from "./ui.js";
import { selector } from "./menus.js";
const { S } = D;
const DIAS = [["2026-12-29", "29 dic"], ["2026-12-30", "30 dic"], ["2026-12-31", "31 dic"], ["2027-01-01", "1 ene"], ["2027-01-02", "2 ene"]];
const dia = (s) => DIAS.find((d) => s.startsWith(d[0]))?.[1] || "";
const puede = (d) => D.soyOrganizador() || d.proposer === D.yo() || d.bringer === D.yo();
const dura = (m) => (m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ""}` : `${m} min`);
const servir = (d) => S.P.timing?.[d.id]?.serveAt || `${L.COMIDAS[d.meal].date}T${S.P.meals[d.meal].time}`;

export function vista(m) {
  const P = S.P, c = L.COMIDAS[m], ds = L.platosDe(P, m), ch = L.choquesHorno(P).filter((x) => x.some((y) => y.d.meal === m)), ev = [];
  for (const d of ds) {
    const t = P.timing?.[d.id] || {};
    if (t.cookAt) ev.push({ t: t.cookAt, q: "Cocinar", d, x: t.cookMin ? `${dura(t.cookMin)}, hasta las ${L.sumaMin(t.cookAt, t.cookMin).slice(11)}` : "" });
    if (t.ovenAt && t.ovenMin) ev.push({ t: t.ovenAt, q: "Al horno", horno: true, d, x: `${dura(t.ovenMin)}, hasta las ${L.sumaMin(t.ovenAt, t.ovenMin).slice(11)}`, mal: ch.some((x) => x.some((y) => y.id === d.id)) });
    if (P.timing?.[d.id]) ev.push({ t: servir(d), q: "Servir", d, x: "" });
  }
  ev.sort((a, b) => a.t.localeCompare(b.t)); const antes = ds.filter((d) => P.timing?.[d.id]?.ahead), sin = ds.filter((d) => !P.timing?.[d.id]); let u = "";
  return html`<h1 class="vista-t">El horario</h1>${selector(m, false)}<article class="papel c-${m} ${m === "m4" ? "gala" : ""}"><h2>${c.n}</h2><p>${c.dia}, se empieza a las ${P.meals[m].time}</p>
  ${ch.map(([x, y]) => html`<p class="alerta">${icono("aviso")} <span><b>Dos platos en el horno a la vez:</b> ${x.d.name} (${x.d.meal !== m ? `${L.COMIDAS[x.d.meal].n}, ` : ""}${P.timing[x.id].ovenAt.slice(11)}) y ${y.d.name} (${y.d.meal !== m ? `${L.COMIDAS[y.d.meal].n}, ` : ""}${P.timing[y.id].ovenAt.slice(11)}).</span></p>`)}
  ${antes.length ? html`<section class="sec-menu"><h2>Se puede dejar hecho</h2><ul>${antes.map((d) => html`<li><b>${d.name}</b>: ${P.timing[d.id].ahead}</li>`)}</ul></section>` : ""}
  ${ev.length ? html`<ol class="tiempo">${ev.map((e) => { const nd = e.t.slice(0, 10) !== u ? ((u = e.t.slice(0, 10)), html`<li class="t-dia">${dia(e.t)}</li>`) : ""; return html`${nd}<li class="${e.mal ? "mal" : ""}"><time>${e.t.slice(11)}</time><div><b>${e.q}: ${e.d.name}</b>${e.x ? html`<small>${e.x}</small>` : ""}${e.mal ? html`<small class="tarde">Coincide con otro plato en el horno</small>` : ""}</div></li>`; })}</ol>` : html`<p class="vacio">${ds.length ? "Aún no hay horas. Ponlas plato a plato aquí abajo." : "Cuando haya platos en el menú podrás ponerles hora."}</p>`}
  ${ds.length ? html`<section class="sec-menu"><h2>Plato a plato</h2>${ds.map((d) => html`<div class="renglon"><div><b>${d.name}</b><small>${sin.includes(d) ? "Sin horario" : `Se sirve a las ${servir(d).slice(11)}`} · ${L.responsable(P, d) ? `lo trae ${L.nombre(P, d.bringer)}` : "sin responsable"}</small></div>${puede(d) ? html`<button class="b sec chico" data-a="hora" data-id="${d.id}" aria-label="Horario de ${d.name}">${sin.includes(d) ? "Poner hora" : "Editar"}</button>` : ""}</div>`)}</section>` : ""}</article>`;
}
export const acciones = {
  hora({ id }) {
    const d = { id, ...S.P.dishes[id] }, t = S.P.timing?.[id] || {}, base = L.COMIDAS[d.meal].date;
    const cuando = (n, l, v) => html`<div class="dos">${campo(l, html`<input type="time" name="${n}H" value="${v?.slice(11)}">`)}${campo("Día", html`<select name="${n}D">${opciones(DIAS, v?.slice(0, 10) || base)}</select>`)}</div>`;
    const min = (n, l, v) => campo(l, html`<input name="${n}" type="number" inputmode="numeric" min="0" max="1440" step="1" value="${v}">`);
    hoja(`Horario: ${d.name}`, html`<form>${cuando("cook", "Empezar a cocinar", t.cookAt)}${min("cookMin", "Minutos cocinando", t.cookMin)}
    <label class="inter"><input type="checkbox" name="horno" ${t.ovenAt ? html`checked` : ""}><span>Usa el horno</span></label><div id="h-horno">${cuando("oven", "Meter en el horno", t.ovenAt)}${min("ovenMin", "Minutos de horno", t.ovenMin)}</div>
    ${cuando("serve", "Servir", servir(d))}${campo("Qué se puede dejar hecho antes", html`<textarea name="ahead" maxlength="300" rows="2" placeholder="La salsa, el día anterior">${t.ahead}</textarea>`)}<button type="submit" class="b grande">Guardar horario</button></form>`, (f) => {
      const ins = (n) => (f[n + "H"].value ? `${f[n + "D"].value}T${f[n + "H"].value}` : null), n = (x) => Math.min(1440, Math.max(0, Math.round(+f[x].value || 0))) || null, h = f.horno.checked;
      if (h && (!ins("oven") || !n("ovenMin"))) { aviso("Pon a qué hora entra en el horno y cuántos minutos.", "mal"); return false; }
      const v = { cookAt: ins("cook"), cookMin: ins("cook") ? n("cookMin") : null, ovenAt: h ? ins("oven") : null, ovenMin: h ? n("ovenMin") : null, serveAt: ins("serve") || servir(d), ahead: f.ahead.value.trim() || null };
      haz(D.cambia({ [`timing/${id}`]: v })).then((ok) => { if (!ok) return; const c = L.choquesHorno(S.P).some((x) => x.some((y) => y.id === id)); aviso(c ? "Guardado, pero coincide con otro plato en el horno." : "Horario guardado", c ? "mal" : ""); });
    });
    const f = $("#hoja form"), m = () => ($("#h-horno").hidden = !f.horno.checked); f.addEventListener("change", m); m();
  },
};
