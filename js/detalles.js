// Detalles de acabado: entrada del texto, cifras que cuentan, ornamentos de esquina,
// barra de progreso, indicador de fase y numerales de sección.
import { fmt } from "./termo.js";

const NS = "http://www.w3.org/2000/svg";
const el = (tag, attrs, parent) => {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  parent.appendChild(n);
  return n;
};

// Animaciones que viven fuera de la línea principal: se completan al cambiar de paso.
const sueltas = new Set();
export function registrar(tl) {
  sueltas.add(tl);
  tl.eventCallback("onComplete", () => sueltas.delete(tl));
  return tl;
}
export function completar() {
  for (const tl of sueltas) tl.progress(1).kill();
  sueltas.clear();
}

// ---------- Texto ----------
// Por grafemas, para que una vocal con tilde combinada no se separe de su tilde.
const grafemas = new Intl.Segmenter("es", { granularity: "grapheme" });
export function partir(nodo) {
  const texto = nodo.textContent.normalize("NFC");
  nodo.setAttribute("aria-label", texto);
  nodo.innerHTML = texto.split(" ").map(p =>
    `<span class="palabra" aria-hidden="true">${[...grafemas.segment(p)].map(({ segment: c }) => `<span class="letra">${c}</span>`).join("")}</span>`).join(" ");
  return nodo.querySelectorAll(".letra");
}

// Cuenta desde cero hasta la cifra del texto, conservando decimales, prefijo y unidad.
export function contar(nodo, duracion = 1.1) {
  const texto = nodo.textContent;
  const m = texto.match(/-?\d+(?:,\d+)?/);
  if (!m) return null;
  const dec = m[0].includes(",") ? m[0].split(",")[1].length : 0;
  const valor = Number(m[0].replace(",", "."));
  const antes = texto.slice(0, m.index), despues = texto.slice(m.index + m[0].length);
  const obj = { v: 0 };
  return gsap.to(obj, {
    v: valor, duration: duracion, ease: "power2.out",
    onUpdate: () => { nodo.textContent = antes + fmt(obj.v, dec) + despues; },
    onComplete: () => { nodo.textContent = texto; },
  });
}

export function entradaRelato(r) {
  const tl = gsap.timeline();
  gsap.set(r, { opacity: 1, y: 0 });
  const proceso = r.querySelector(".proceso");
  const titulo = r.querySelector(".relato-titulo");
  const texto = r.querySelector(".relato-texto");
  const ecuaciones = r.querySelectorAll(".ecuacion > div");
  const lectura = r.querySelectorAll(".lectura > div");
  const letras = partir(titulo);
  tl.fromTo(proceso, { opacity: 0, "--l": 0, x: -10 }, { opacity: 1, "--l": 1, x: 0, duration: 0.9, ease: "power3.out" }, 0);
  tl.fromTo(letras, { opacity: 0, yPercent: 55, rotateX: -80, filter: "blur(8px)" },
    { opacity: 1, yPercent: 0, rotateX: 0, filter: "blur(0px)", duration: 1, ease: "expo.out", stagger: 0.024 }, 0.08);
  tl.fromTo(texto, { opacity: 0, y: 14, filter: "blur(4px)" }, { opacity: 1, y: 0, filter: "blur(0px)", duration: 0.8, ease: "power2.out" }, 0.4);
  if (ecuaciones.length) {
    tl.fromTo(ecuaciones, { clipPath: "inset(-30% 100% -30% 0)" },
      { clipPath: "inset(-30% 0% -30% 0)", duration: 0.8, ease: "power2.inOut", stagger: 0.25, overwrite: true }, 0.45);
    tl.fromTo(r.querySelector(".ecuacion"), { "--pluma": 0 }, { "--pluma": 1, duration: 0.8 + 0.25 * (ecuaciones.length - 1), ease: "power2.inOut" }, 0.45);
  }
  if (lectura.length) {
    tl.fromTo(lectura, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.09, ease: "power2.out" }, 0.95);
    lectura.forEach((d, i) => { const c = contar(d.querySelector("dd"), 1.2); if (c) tl.add(c, 0.95 + i * 0.09); });
  }
  return tl;
}

export function mostrarRelato(r) {
  gsap.set(r, { opacity: 1, y: 0 });
  gsap.set(r.querySelectorAll(".proceso, .relato-texto, .lectura > div"), { opacity: 1, y: 0, x: 0, filter: "none", "--l": 1 });
  gsap.set(r.querySelectorAll(".ecuacion > div"), { clipPath: "none" });
}

// ---------- Indicador de fase ----------
export function moverIndicador(lista, i, duracion) {
  const ind = lista?.querySelector(".indicador-fase");
  if (!ind) return;
  const li = lista.querySelectorAll("li")[i];
  if (!li) { gsap.to(ind, { opacity: 0, duration: duracion }); return; }
  gsap.to(ind, { x: li.offsetLeft, width: li.offsetWidth, opacity: 1, duration: duracion, ease: "power3.inOut" });
}

// ---------- Ornamentos y progreso ----------
export class Hud {
  constructor(svg, secciones) {
    this.svg = svg;
    // Esquinas: filigrana dorada dibujada con trazos.
    const esquina = el("g", { class: "esquinas" }, svg);
    const forma = g => {
      const t = (d, clase = "") => el("path", { d, class: "hud-t " + clase, pathLength: 1 }, g);
      t("M34 190 L34 34 L190 34");
      t("M50 120 L50 50 L120 50", "fino");
      t("M34 112 A78 78 0 0 0 112 34", "fino");
      t("M34 230 L34 250 M230 34 L250 34", "fino");
      el("rect", { x: 27, y: 27, width: 14, height: 14, class: "hud-rombo", transform: "rotate(45 34 34)" }, g);
      el("circle", { cx: 190, cy: 34, r: 3.5, class: "hud-punto" }, g);
      el("circle", { cx: 34, cy: 190, r: 3.5, class: "hud-punto" }, g);
    };
    [["", 0, 0, 1, 1], ["", 1920, 0, -1, 1], ["", 0, 1080, 1, -1], ["", 1920, 1080, -1, -1]].forEach(([, x, y, sx, sy]) =>
      forma(el("g", { transform: `translate(${x} ${y}) scale(${sx} ${sy})` }, esquina)));
    this.esquinas = esquina;

    // Progreso: una línea con un rombo por sección colocado según su minuto.
    const total = 30;
    const x0 = 110, x1 = 1810, y = 22;
    this.px = min => x0 + (min / total) * (x1 - x0);
    const g = el("g", { class: "progreso" }, svg);
    el("line", { x1: x0, x2: x1, y1: y, y2: y, class: "prog-base" }, g);
    this.lleno = el("line", { x1: x0, x2: x0, y1: y, y2: y, class: "prog-lleno" }, g);
    this.marcas = secciones.map(s => {
      const [mm, ss] = s.tiempo.split(":").map(Number);
      const m = mm + ss / 60;
      return el("rect", { x: this.px(m) - 5, y: y - 5, width: 10, height: 10, class: "prog-marca", transform: `rotate(45 ${this.px(m)} ${y})` }, g);
    });
    this.cuenta = el("circle", { cx: x0, cy: y, r: 6, class: "prog-cuenta" }, g);
    this.hora = el("text", { x: x0, y: y + 30, class: "prog-hora" }, g);
    this.y = y;
  }

  // Redibuja las esquinas: se llama en cada cambio de sección.
  dibujar(duracion) {
    const tl = gsap.timeline();
    tl.fromTo(this.esquinas.querySelectorAll(".hud-t"), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: duracion, ease: "power2.inOut", stagger: duracion * 0.04 }, 0);
    tl.fromTo(this.esquinas.querySelectorAll(".hud-rombo, .hud-punto"), { opacity: 0, scale: 0, transformOrigin: "50% 50%" },
      { opacity: 1, scale: 1, duration: duracion * 0.5, ease: "back.out(3)", stagger: duracion * 0.03 }, duracion * 0.5);
    return tl;
  }

  progreso(minuto, seccion, duracion) {
    const x = this.px(minuto);
    gsap.to(this.lleno, { attr: { x2: x }, duration: duracion, ease: "power2.inOut" });
    gsap.to(this.cuenta, { attr: { cx: x }, duration: duracion, ease: "power2.inOut" });
    gsap.to(this.hora, { attr: { x }, duration: duracion, ease: "power2.inOut" });
    const mm = Math.floor(minuto), ss = Math.round((minuto - mm) * 60);
    this.hora.textContent = `${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}`;
    this.marcas.forEach((m, i) => m.classList.toggle("pasada", i <= seccion));
  }
}
