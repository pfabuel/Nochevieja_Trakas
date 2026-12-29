// Carta final como imagen: la misma sirve para verla, compartirla e imprimirla.
import * as D from "./datos.js";
import * as L from "./logica.js";
import { html, aviso } from "./ui.js";
const { S } = D;
const T = {
  m1: ["#fbeedc", "#9c3d17", "#2a1a1f"], m2: ["#eef2ee", "#1d5270", "#1a2429"], m3: ["#f5f5dc", "#4c6414", "#22260f"], m4: ["#24111b", "#efc76c", "#fdf1d6"], m5: ["#fdebe3", "#9d3350", "#2e161c"], todas: ["#0b1f1c", "#e2b85c", "#f7efdc"],
};
let hecha = { clave: "", url: "", blob: null }, haciendo = "", repinta = () => {};
export const alPintar = (f) => (repinta = f);
const datos = (m) => L.seccionesDe(m).map((s) => [L.SECCIONES[s], L.platosDe(S.P, m).filter((d) => d.section === s && L.confirmado(d))]).filter((x) => x[1].length);
const pie = (d) => [d.diet && d.diet !== "carne" ? L.DIETAS[d.diet] : "", d.allergenState === "some" ? `Lleva ${Object.keys(d.allergens || {}).map((a) => L.ALERGENOS[a].toLowerCase()).join(", ")}` : d.allergenState === "none" ? "" : "Alérgenos sin indicar"].filter(Boolean).join(" · ");
const texto = (m) => `${L.COMIDAS[m].n}, ${L.COMIDAS[m].dia} a las ${S.P.meals[m].time}. ${datos(m).map(([s, l]) => `${s}: ${l.map((d) => `${d.name}${pie(d) ? ` (${pie(d)})` : ""}`).join("; ")}`).join(". ") || "Aún no hay platos confirmados"}.`;

function lineas(g, t, w) { const r = []; let l = ""; for (const p of t.split(/\s+/)) { const x = l ? `${l} ${p}` : p; if (g.measureText(x).width > w && l) { r.push(l); l = p; } else l = x; } if (l) r.push(l); return r; }
function escribe(g, t, x, y, w, font, col, alto) { g.font = font; g.fillStyle = col; for (const l of lineas(g, t, w)) { const a = g.measureText(l).width, k = Math.min(1, w / a); g.save(); g.translate(x, y); g.scale(k, k); g.fillText(l, 0, 0); g.restore(); y += alto; } return y; }
function marco(g, x, y, w, h, col, r = 34) {
  g.strokeStyle = col; const f = (d, r, a) => { g.lineWidth = a; g.beginPath(); g.moveTo(x + d + r, y + d); g.lineTo(x + w - d - r, y + d); g.arc(x + w - d, y + d, r, Math.PI, Math.PI / 2, true); g.lineTo(x + w - d, y + h - d - r); g.arc(x + w - d, y + h - d, r, -Math.PI / 2, Math.PI, true); g.lineTo(x + d + r, y + h - d); g.arc(x + d, y + h - d, r, 0, -Math.PI / 2, true); g.lineTo(x + d, y + d + r); g.arc(x + d, y + d, r, Math.PI / 2, 0, true); g.closePath(); g.stroke(); };
  f(0, r, 5); f(11, r, 2);
}
// Escribe una comida centrada en x y devuelve dónde acaba. e = escala del texto.
function comida(g, m, x, y, w, e, tema) {
  const [, ac, ti] = tema, c = L.COMIDAS[m], P = S.P.meals[m];
  y = escribe(g, c.lema, x, y, w, `italic 500 ${36 * e}px Alegreya`, ti, 44 * e) + (m === "m4" ? 58 : 40) * e;
  y = escribe(g, c.n, x, y, w, `400 ${(m === "m4" ? 104 : 82) * e}px Limelight`, ac, (m === "m4" ? 108 : 88) * e) - 20 * e;
  y = escribe(g, `${c.dia}, ${P.time}${P.place ? ` · ${P.place}` : ""}`, x, y, w, `500 ${34 * e}px "Alegreya Sans"`, ti, 42 * e) + 8 * e;
  g.fillStyle = ac; for (let i = -4; i < 5; i++) { g.beginPath(); g.arc(x + i * 24 * e, y, 5 * e, 0, 7); g.fill(); } y += 66 * e;
  const l = datos(m); if (!l.length) return escribe(g, "Aún no hay platos confirmados", x, y, w, `italic 500 ${40 * e}px Alegreya`, ti, 50 * e);
  for (const [s, ds] of l) {
    y = escribe(g, s, x, y, w, `400 ${42 * e}px Limelight`, ac, 58 * e) + 2 * e;
    for (const d of ds) { y = escribe(g, d.name, x, y, w, `700 ${44 * e}px Alegreya`, ti, 48 * e); const p = pie(d); if (p) y = escribe(g, p, x, y - 8 * e, w, `500 ${27 * e}px "Alegreya Sans"`, ti, 33 * e); y += 14 * e; }
    y += 34 * e;
  }
  return y;
}
async function dibuja(que) {
  await Promise.all(["400 80px Limelight", "700 44px Alegreya", "italic 500 36px Alegreya", '500 30px "Alegreya Sans"'].map((f) => document.fonts.load(f, "Añé")));
  const c = document.createElement("canvas"), g = c.getContext("2d"), W = que === "todas" ? 1500 : 1080, prep = () => { g.textAlign = "center"; g.textBaseline = "alphabetic"; };
  const papel = (h, t) => { g.fillStyle = t[0]; g.fillRect(0, 0, W, h); };
  if (que !== "todas") {
    const t = T[que]; prep(); const y = comida(g, que, W / 2, 170, W - 220, 1, t), H = Math.max(1527, Math.ceil(y + 130)), baja = Math.max(0, (H - y - 130) / 3);
    c.width = W; c.height = H; prep(); papel(H, t);
    if (que === "m4") for (let i = 0; i < 70; i++) { const x = (i * 197) % W, yy = (i * 311) % H; if (x > 90 && x < W - 90 && yy > 90 && yy < H - 90) continue; g.fillStyle = ["#efc76c", "#d8344f", "#bcd06a", "#5fb3a8"][i % 4]; g.save(); g.translate(x, yy); g.rotate(i); g.fillRect(-6, -4, 12, 8); g.restore(); }
    marco(g, 42, 42, W - 84, H - 84, t[1]); comida(g, que, W / 2, 170 + baja, W - 220, 1, t);
    g.font = '500 28px "Alegreya Sans"'; g.fillStyle = t[2]; g.fillText(S.P.meta.title, W / 2, H - 84);
  } else {
    const act = L.activas(S.P), pares = act.length === 5 ? [["m1", "m2"], ["m3"], ["m4"], ["m5"]] : act.map((m) => [m]), hueco = 34, M = 46;
    const pasa = (pinta) => {
      let y = 150; if (pinta) escribe(g, S.P.meta.title, W / 2, y, W - 140, "400 92px Limelight", T.todas[1], 92); y += 62; if (pinta) escribe(g, "Los menús de fin de año", W / 2, y, W - 140, "italic 500 40px Alegreya", T.todas[2], 40); y += 46;
      for (const f of pares) {
        const w = (W - 2 * M - hueco * (f.length - 1)) / f.length, hs = f.map((m) => comida(g, m, -5000, 84, w - 90, f.length > 1 ? .8 : 1, T[m])), h = Math.max(...hs) + 34;
        if (pinta) f.forEach((m, i) => { const x = M + i * (w + hueco); g.fillStyle = T[m][0]; g.fillRect(x, y, w, h); marco(g, x + 14, y + 14, w - 28, h - 28, T[m][1], 26); g.save(); g.translate(0, y); comida(g, m, x + w / 2, 84 + (h - 34 - hs[i]) / 2, w - 90, f.length > 1 ? .8 : 1, T[m]); g.restore(); });
        y += h + hueco;
      } return y + 14;
    };
    prep(); const H = Math.ceil(pasa(false)); c.width = W; c.height = H; prep(); papel(H, T.todas); pasa(true);
  }
  return new Promise((ok, mal) => c.toBlob((b) => (b ? ok(b) : mal(new Error("imagen"))), "image/png"));
}
export function vista(que) {
  const lista = que === "todas" ? L.activas(S.P) : [que], alt = lista.map(texto).join(" "), clave = que + S.P.meta.title + alt + JSON.stringify(lista.map((m) => S.P.meals[m]));
  if (hecha.clave !== clave && haciendo !== clave) { haciendo = clave; dibuja(que).then((b) => { if (haciendo !== clave) return; if (hecha.url) URL.revokeObjectURL(hecha.url); hecha = { clave, blob: b, url: URL.createObjectURL(b), nombre: `carta-${que === "todas" ? "todas" : L.norm(L.COMIDAS[que].n).replace(/ /g, "-")}.png` }; haciendo = ""; repinta(); }, () => { haciendo = ""; aviso("No se ha podido crear la imagen.", "mal"); }); }
  const lista1 = hecha.clave === clave;
  return html`<div class="fila no-imp"><button class="enlace" data-a="ir" data-v="menus">← Volver a los menús</button></div><h1 class="vista-t no-imp">${que === "todas" ? "Las cinco cartas" : "La carta"}</h1>
  <div class="fila no-imp"><button class="b oro" data-a="carta-comparte" ${lista1 ? "" : html`disabled`}>Compartir imagen</button><button class="b oro sec" data-a="carta-baja" ${lista1 ? "" : html`disabled`}>Descargar</button><button class="b oro sec" data-a="carta-imprime" ${lista1 ? "" : html`disabled`}>Imprimir</button></div>
  <p class="nota claro no-imp">Solo salen los platos confirmados o listos.</p>${lista1 ? html`<img class="carta-img" src="${hecha.url}" alt="${alt}">` : html`<p class="cargando">Imprimiendo la carta…</p>`}`;
}
const baja = () => { const a = document.createElement("a"); a.href = hecha.url; a.download = hecha.nombre; document.body.append(a); a.click(); a.remove(); };
export const acciones = {
  "carta-comparte"() { const f = new File([hecha.blob], hecha.nombre, { type: "image/png" }); if (navigator.canShare?.({ files: [f] })) navigator.share({ files: [f], title: S.P.meta.title }).catch((e) => { if (e.name !== "AbortError") baja(); }); else { baja(); aviso("Imagen descargada: ya puedes mandarla"); } },
  "carta-baja": () => { baja(); aviso("Imagen descargada"); }, "carta-imprime": () => print(),
};
