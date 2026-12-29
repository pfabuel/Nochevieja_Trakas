// El reloj de la Puerta del Sol con doce uvas, la cuenta atrás y el confeti.
import { ahora } from "./datos.js";
import { CAMPANADAS } from "./logica.js";
import { html, crudo, $ } from "./ui.js";
const R = 41, uvas = Array.from({ length: 12 }, (_, i) => { const a = ((i + 1) * Math.PI) / 6; return [60 + R * Math.sin(a), 92 - R * Math.cos(a)]; });
// Las doce uvas maduran una por hora desde el mediodía del 31 y se comen una por campanada.
function estado(t) {
  const falta = CAMPANADAS - t;
  if (falta > 0) return { maduras: Math.max(0, Math.min(12, Math.floor(12 - falta / 3600e3))), comidas: 0, bola: falta < 25000 ? 1 - falta / 25000 : 0 };
  return { maduras: 12, comidas: Math.min(12, Math.floor(-falta / 3000) + 1), bola: 1 };
}
export function cabecera(titulo, sub) {
  return html`<section class="torre" aria-label="Cuenta atrás">${crudo(`<svg class="reloj" viewBox="0 0 120 150" aria-hidden="true">
  <path class="mastil" d="M60 2v36"/><circle id="r-bola" class="bola" cx="60" cy="9" r="5"/>
  <path class="casa" d="M8 150V66l8-6C22 44 40 37 60 37s38 7 44 23l8 6v84z"/><path class="filo" d="M8 66l8-6C22 44 40 37 60 37s38 7 44 23l8 6M2 146h116"/>
  <circle class="esfera" cx="60" cy="92" r="51"/>${uvas.map(([x, y], i) => `<g class="uva" id="r-u${i}"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="6.6"/><path d="M${(x - 2.6).toFixed(1)} ${(y - 2.4).toFixed(1)}q1.500-1.800 3.600-1.200"/></g>`).join("")}
  <path id="r-h" class="aguja h" d="M60 95V68"/><path id="r-m" class="aguja m" d="M60 97V58"/><circle class="eje" cx="60" cy="92" r="3.2"/></svg>`)}
  <div class="torre-t">${titulo ? html`<h1>${titulo}</h1>` : ""}<p id="r-frase"></p><div class="cuenta" id="r-cuenta" role="timer"></div>${sub ? html`<p class="sub">${sub}</p>` : ""}</div></section>`;
}
const dos = (n) => String(n).padStart(2, "0");
let antes = null;
export function late() {
  const t = ahora(), f = CAMPANADAS - t;
  if (antes !== null && antes > 0 && f <= 0) { confeti(260); setTimeout(() => dispatchEvent(new Event("campanadas")), 2000); } antes = f;
  if (!$("#r-cuenta")) return;
  const e = estado(t), s = Math.max(0, Math.ceil(f / 1000)), madrid = new Date(t + 3600e3), h = madrid.getUTCHours(), m = madrid.getUTCMinutes();
  $("#r-h").style.transform = `rotate(${(h % 12) * 30 + m / 2}deg)`; $("#r-m").style.transform = `rotate(${m * 6}deg)`;
  $("#r-bola").style.transform = `translateY(${e.bola * 22}px)`;
  for (let i = 0; i < 12; i++) $(`#r-u${i}`).setAttribute("class", "uva" + (i < e.comidas ? " comida" : i < e.maduras ? " madura" : ""));
  const frase = f > 0 ? "Para las campanadas faltan" : -f < 36000 ? "¡A por las uvas!" : "¡Feliz 2027!", d = Math.floor(s / 86400);
  $("#r-frase").textContent = frase;
  const partes = f > 0 ? [...(d ? [[d, d === 1 ? "día" : "días"]] : []), [dos(Math.floor(s / 3600) % 24), "h"], [dos(Math.floor(s / 60) % 60), "min"], [dos(s % 60), "s"]] : -f < 36000 ? [[e.comidas, "de 12"]] : [["2027", ""]];
  $("#r-cuenta").innerHTML = partes.map(([n, u]) => `<span><b>${n}</b>${u ? `<small>${u}</small>` : ""}</span>`).join("");
}
setInterval(late, 1000);

const quieto = matchMedia("(prefers-reduced-motion: reduce)");
export function confeti(n = 130) {
  if (quieto.matches || document.hidden) return;
  $("#confeti")?.remove();
  const c = document.createElement("canvas"); c.id = "confeti"; c.setAttribute("aria-hidden", "true"); document.body.append(c); try { c.popover = "manual"; c.showPopover(); } catch {}
  const k = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = innerHeight, g = c.getContext("2d"); c.width = W * k; c.height = H * k; g.scale(k, k);
  const col = ["#e2b85c", "#fff3cf", "#bcd06a", "#d8344f", "#5fb3a8"];
  const p = Array.from({ length: n }, (_, i) => { const izq = i % 2, a = (izq ? -60 : -120) * Math.PI / 180 + (Math.random() - .5) * .8, v = 9 + Math.random() * 11; return { x: izq ? 0 : W, y: H * .75, vx: Math.cos(a) * v * (W > 600 ? 1.5 : .8), vy: Math.sin(a) * v * 1.25, r: Math.random() * 6, vr: (Math.random() - .5) * .35, c: col[i % 5], t: i % 7 === 0 ? 2 : i % 3 === 0 ? 1 : 0, s: 5 + Math.random() * 6 }; });
  const t0 = performance.now(); let u = t0;
  (function pinta(t) {
    const dt = Math.min(2.5, (t - u) / 16.7); u = t; g.clearRect(0, 0, W, H); g.globalAlpha = Math.max(0, Math.min(1, (3200 - (t - t0)) / 700));
    for (const q of p) {
      q.vy += .28 * dt; q.vx *= 1 - .012 * dt; if (q.vy > 4.5) q.vy = 4.5; q.x += q.vx * dt; q.y += q.vy * dt; q.r += q.vr * dt;
      g.save(); g.translate(q.x, q.y); g.rotate(q.r); g.fillStyle = g.strokeStyle = q.c;
      if (q.t === 1) { g.beginPath(); g.arc(0, 0, q.s / 2, 0, 7); g.fill(); } else if (q.t === 2) { g.lineWidth = 2.5; g.beginPath(); for (let i = 0; i < 26; i++) g.lineTo(i - 13, Math.sin(i / 2.2 + q.r * 2) * 4); g.stroke(); } else { g.scale(1, Math.cos(q.r * 3)); g.fillRect(-q.s / 2, -q.s / 3, q.s, q.s * .66); }
      g.restore();
    }
    if (t - t0 < 3200) requestAnimationFrame(pinta); else c.remove();
  })(t0);
}
