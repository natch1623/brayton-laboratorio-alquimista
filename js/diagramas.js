// Diagramas P–v y T–s en SVG, trazados desde el motor (no son dibujos libres).
import { fmt, R, REF } from "./termo.js";

const NS = "http://www.w3.org/2000/svg";
const el = (tag, attrs = {}, parent) => {
  const node = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  if (parent) parent.appendChild(node);
  return node;
};

// Color y estilo por tramo: violeta (compresión), carmesí (combustión), oro (expansión), añil (rechazo).
export const TRAMOS = [
  { color: "#B993FF", guion: "12 8", nombre: "Compresión isentrópica" },
  { color: "#FF7448", guion: "", nombre: "Adición de calor a presión constante" },
  { color: "#F5C542", guion: "12 8", nombre: "Expansión isentrópica" },
  { color: "#9FAAE0", guion: "", nombre: "Rechazo de calor a presión constante" },
];

const CONFIG = {
  pv: {
    titulo: "Diagrama P–v", x: "v", y: "p", xDom: [0, 2.45], yDom: [0, 900],
    xTicks: [0, 0.5, 1, 1.5, 2], yTicks: [0, 200, 400, 600, 800],
    xNombre: "v  (m³/kg)", yNombre: "p  (kPa)",
    etiqueta: [[-30, -14], [-30, -14], [12, -14], [12, 30]],
  },
  ts: {
    titulo: "Diagrama T–s", x: "s", y: "T", xDom: [-0.12, 1.12], yDom: [200, 1520],
    xTicks: [0, 0.25, 0.5, 0.75, 1], yTicks: [300, 600, 900, 1200, 1500],
    xNombre: "s − s₁  (kJ/kg·K)", yNombre: "T  (K)",
    etiqueta: [[14, 30], [-32, -10], [-34, -10], [14, 8]],
  },
};

export class Diagrama {
  constructor(svg, tipo, sol, puntos, opciones = {}) {
    const c = { ...CONFIG[tipo], ...opciones };
    this.c = c;
    this.W = 700; this.H = 390;
    const m = { l: 96, r: 26, t: 50, b: 66 };
    this.px = x => m.l + (x - c.xDom[0]) / (c.xDom[1] - c.xDom[0]) * (this.W - m.l - m.r);
    this.py = y => this.H - m.b - (y - c.yDom[0]) / (c.yDom[1] - c.yDom[0]) * (this.H - m.t - m.b);
    svg.setAttribute("viewBox", `0 0 ${this.W} ${this.H}`);
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", c.titulo + " del ciclo Brayton ideal con los estados 1 a 4");
    svg.innerHTML = "";

    const rejilla = el("g", { class: "rejilla" }, svg);
    for (const y of c.yTicks) {
      el("line", { x1: this.px(c.xDom[0]), x2: this.px(c.xDom[1]), y1: this.py(y), y2: this.py(y) }, rejilla);
      el("text", { x: m.l - 14, y: this.py(y) + 7, "text-anchor": "end", class: "tick" }, svg).textContent = fmt(y, 0);
    }
    for (const x of c.xTicks) {
      el("line", { x1: this.px(x), x2: this.px(x), y1: this.py(c.yDom[0]), y2: this.py(c.yDom[1]) }, rejilla);
      el("text", { x: this.px(x), y: this.H - m.b + 30, "text-anchor": "middle", class: "tick" }, svg).textContent =
        x % 1 ? fmt(x, 2).replace(/0$/, "") : String(x);
    }
    el("text", { x: m.l - 14, y: 30, "text-anchor": "end", class: "eje" }, svg).textContent = c.yNombre;
    el("text", { x: this.W - m.r, y: this.H - 8, "text-anchor": "end", class: "eje" }, svg).textContent = c.xNombre;
    el("text", { x: m.l + 6, y: 30, class: "titulo-diagrama" }, svg).textContent = c.titulo;

    // Área encerrada (trabajo neto del ciclo ideal), visible solo al cerrar el ciclo.
    const contorno = puntos.flat().map(q => `${this.px(q[c.x]).toFixed(1)},${this.py(q[c.y]).toFixed(1)}`).join(" ");
    this.area = el("polygon", { points: contorno, class: "area" }, svg);

    this.puntos = puntos.map(tramo => tramo.map(q => [this.px(q[c.x]), this.py(q[c.y])]));
    this.lineas = TRAMOS.map((t, i) => el("polyline", {
      class: "tramo", stroke: t.color, "stroke-dasharray": t.guion, points: "", "data-tramo": i,
    }, svg));
    this.flechas = TRAMOS.map(t => el("path", { d: "M10 0 L-8 -8 L-8 8 Z", fill: t.color, class: "flecha", opacity: 0 }, svg));

    this.estados = sol.estados.map((e, i) => {
      const g = el("g", { class: "estado", opacity: 0 }, svg);
      const x = this.px(e[c.x]); const y = this.py(e[c.y]);
      el("circle", { cx: x, cy: y, r: 7 }, g);
      const [dx, dy] = c.etiqueta[i];
      el("text", { x: x + dx, y: y + dy, "text-anchor": dx < 0 ? "end" : "start" }, g).textContent = String(i + 1);
      return g;
    });
    this.marcador = el("circle", { r: 11, class: "marcador", opacity: 0 }, svg);
    this.progreso = [0, 0, 0, 0];
  }

  ponerProgreso(i, f) {
    this.progreso[i] = f;
    const pts = this.puntos[i];
    const n = pts.length - 1;
    const pos = Math.max(0, Math.min(1, f)) * n;
    const k = Math.floor(pos);
    const visibles = pts.slice(0, k + 1);
    if (k < n) {
      const t = pos - k;
      visibles.push([pts[k][0] + (pts[k + 1][0] - pts[k][0]) * t, pts[k][1] + (pts[k + 1][1] - pts[k][1]) * t]);
    }
    this.lineas[i].setAttribute("points", f > 0 ? visibles.map(p => p.join(",")).join(" ") : "");
    const fin = visibles[visibles.length - 1];
    if (f > 0 && f < 1) {
      this.marcador.setAttribute("cx", fin[0]); this.marcador.setAttribute("cy", fin[1]);
      this.marcador.setAttribute("fill", TRAMOS[i].color);
    }
    const flecha = this.flechas[i];
    if (f >= 1) {
      const a = pts[Math.floor(n / 2)]; const b = pts[Math.floor(n / 2) + 1];
      const ang = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI;
      flecha.setAttribute("transform", `translate(${a[0]},${a[1]}) rotate(${ang})`);
      flecha.setAttribute("opacity", 1);
    } else flecha.setAttribute("opacity", 0);
  }

  // Trazar un tramo con animación; devuelve el tween para encadenarlo.
  trazar(i, duracion) {
    const obj = { f: this.progreso[i] };
    this.marcador.setAttribute("opacity", 1);
    return gsap.to(obj, {
      f: 1, duration: duracion, ease: "power1.inOut",
      onUpdate: () => this.ponerProgreso(i, obj.f),
      onComplete: () => this.marcador.setAttribute("opacity", 0),
    });
  }

  // Estado fijo sin animación: n tramos completos y los estados indicados visibles.
  fijar(n, estadosVisibles) {
    for (let i = 0; i < 4; i++) this.ponerProgreso(i, i < n ? 1 : 0);
    this.estados.forEach((g, i) => g.setAttribute("opacity", estadosVisibles.includes(i) ? 1 : 0));
    this.marcador.setAttribute("opacity", 0);
  }

  mostrarEstado(i) { gsap.to(this.estados[i], { attr: { opacity: 1 }, duration: 0.4 }); }

  resaltar(i) {
    this.lineas.forEach((l, k) => l.classList.toggle("tenue", i !== null && k !== i));
  }

  // Ciclo con irreversibilidades sobre el ideal. Las uniones 1→2 y 3→4 son guía visual:
  // los estados extremos no fijan la trayectoria real.
  agregarReal(real) {
    const c = this.c;
    const e = real.estados;
    const P = q => [this.px(q[c.x]), this.py(q[c.y])];
    const svg = this.area.ownerSVGElement;
    const g = el("g", { class: "real", opacity: 0 }, svg);
    const color = "#ff5d73";
    const linea = (pts, guion) => el("polyline", { points: pts.map(p => p.join(",")).join(" "), fill: "none",
      stroke: color, "stroke-width": 3.5, "stroke-dasharray": guion, "stroke-linecap": "round" }, g);
    const isobara = (a, b) => Array.from({ length: 40 }, (_, i) => {
      const T = a.T * (b.T / a.T) ** (i / 39);
      return P({ T, p: a.p, v: R * T / a.p, s: REF.cp * Math.log(T / REF.t1) - R * Math.log(a.p / REF.p1) });
    });
    linea([P(e[0]), P(e[1])], "3 9");
    linea(isobara(e[1], e[2]), "");
    linea([P(e[2]), P(e[3])], "3 9");
    linea(isobara(e[3], e[0]), "");
    for (const i of [1, 3]) {
      const [x, y] = P(e[i]);
      el("circle", { cx: x, cy: y, r: 7, fill: color }, g);
      el("text", { x: x + 14, y: y + (i === 1 ? -8 : 26), fill: color, class: "etiqueta-real" }, g).textContent = String(i + 1);
    }
    // Los estados ideales pasan a llamarse 2s y 4s.
    for (const i of [1, 3]) {
      const t = this.estados[i].querySelector("text");
      t.textContent = (i + 1) + "s";
      t.setAttribute("text-anchor", "end");
      t.setAttribute("x", Number(this.estados[i].querySelector("circle").getAttribute("cx")) - 14);
    }
    this.real = g;
    return g;
  }

  mostrarArea(visible, duracion = 1) {
    gsap.to(this.area, { opacity: visible ? 1 : 0, duration: duracion });
  }
}
