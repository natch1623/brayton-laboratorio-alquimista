import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { resolver, tramos, fmt, REF } from "./termo.js";
import { Diagrama } from "./diagramas.js";
import { Turbina, CENTRO_PIEZA, EXPLOSION } from "./modelo.js";
import { Flujo, LIMITES } from "./particulas.js";
import { Fondo } from "./fondo.js";
import * as gestos from "./gestos.js";
import * as laminas from "./laminas.js";
import * as transiciones from "./transiciones.js";
import * as detalles from "./detalles.js";
import * as remoto from "./remoto.js";

// Muchas coreografías se aplican a selecciones que a veces están vacías (diapositivas sin etiquetas,
// láminas sin trazos): es esperado, así que GSAP no debe avisar por ello.
gsap.config({ nullTargetWarn: false });

// Ruta del modelo definitivo (.glb). Con null se usa el modelo provisional hecho con código.
const MODELO_URL = null;

// ---------- Valores del motor ----------
const sol = resolver();
const real = resolver(REF.rp, 0.85, 0.9);
const [e1, e2, e3, e4] = sol.estados;
const EPS = 0.8; // efectividad ilustrativa del regenerador
const tRegen = e2.T + EPS * (e4.T - e2.T);
const qinRegen = REF.cp * (REF.t3 - tRegen);
const rpMax = (REF.t3 / REF.t1) ** (REF.gamma / (2 * (REF.gamma - 1)));
const etaCarnot = 1 - REF.t1 / REF.t3;
const n = (x, d = 2) => fmt(x, d).replace(",", "{,}"); // número con coma decimal para KaTeX

// ---------- Atmósferas ----------
const ATMOSFERAS = {
  portada:    { bg1: "#0b0912", bg2: "#1d1631", ink: "#f3ede0", muted: "#bfb3a0", accent: "#d8b25c", accent2: "#f3dfa2", polvo: "#fff4d6" },
  pacto:      { bg1: "#0e1430", bg2: "#28325e", ink: "#eef1f8", muted: "#b9c2d6", accent: "#d8b25c", accent2: "#c9d3e6", polvo: "#c9d3e6" },
  anatomia:   { bg1: "#121014", bg2: "#33251a", ink: "#f2e9dc", muted: "#c4b39c", accent: "#d39a55", accent2: "#e7c48f", polvo: "#e0b47a" },
  intro:      { bg1: "#0c0a17", bg2: "#231a38", ink: "#f3ede0", muted: "#bcb2c4", accent: "#d8b25c", accent2: "#f3dfa2", polvo: "#f3dfa2" },
  admision:   { bg1: "#08131f", bg2: "#1f4467", ink: "#eef4fb", muted: "#a9bdd3", accent: "#8fc1ea", accent2: "#cfe3f5", polvo: "#bfd6ea", resalte: "#3f7fc0" },
  compresion: { bg1: "#120720", bg2: "#331650", ink: "#f1e8fb", muted: "#bba8d8", accent: "#c7a8f0", accent2: "#8a5cd0", polvo: "#c7a8f0", resalte: "#3f1f78" },
  combustion: { bg1: "#170505", bg2: "#5a1014", ink: "#fff1e0", muted: "#e6b9a0", accent: "#ffb347", accent2: "#b3122e", polvo: "#ffd27a" },
  expansion:  { bg1: "#1c1303", bg2: "#5a3f0a", ink: "#fff6da", muted: "#e2cf98", accent: "#f5c542", accent2: "#fff1b8", polvo: "#ffe7a0" },
  escape:     { bg1: "#101119", bg2: "#2b3570", ink: "#e9ebf3", muted: "#a7abbd", accent: "#a3a9c9", accent2: "#7c8bd9", polvo: "#9a9aa5", resalte: "#34418f" },
  cierre:     { bg1: "#0b0912", bg2: "#2e2244", ink: "#f3ede0", muted: "#bfb3a0", accent: "#d8b25c", accent2: "#f3dfa2", polvo: "#f3dfa2" },
  balanza:    { bg1: "#0f2828", bg2: "#1f4a47", ink: "#f1ead6", muted: "#b5c8bd", accent: "#e9d79a", accent2: "#efe6d0", polvo: "#e9d79a" },
  cristal:    { bg1: "#0b1a1e", bg2: "#123b3b", ink: "#e8f6f3", muted: "#a5c7c2", accent: "#5fd4b8", accent2: "#a8e6f0", polvo: "#a8e6f0" },
  cielo:      { bg1: "#0a1a33", bg2: "#1b3160", ink: "#eef3fb", muted: "#b4c2da", accent: "#e3c56f", accent2: "#dde6f5", polvo: "#dde6f5" },
  pizarra:    { bg1: "#14181f", bg2: "#262d39", ink: "#eef0f3", muted: "#aab3c0", accent: "#d8b25c", accent2: "#f1e9d6", polvo: "#c9b98f" },
  amanecer:   { bg1: "#160d14", bg2: "#5a3230", ink: "#fbefe0", muted: "#dcc3aa", accent: "#f0b860", accent2: "#ffd99a", polvo: "#ffe3b0" },
};
const COLORES_FASE = ["#bfd6ea", "#8a5cd0", "#c8162e", "#f5c542", "#3d4a96"];
// Brillo de la pieza activa: los acentos pálidos lavan el metal, así que hay un tono propio más saturado.
const resalte = p => ATMOSFERAS[p.atm].resalte ?? ATMOSFERAS[p.atm].accent;

// ---------- Cámaras: posición, objetivo y desplazamiento del encuadre (fracción de pantalla) ----------
const DIVIDIDA = { dx: -0.215, dy: 0.075 }; // modelo a la izquierda bajo la cabecera, lámina a la derecha
const CAMARAS = {
  portada:    { pos: [10.5, 8.5, 26], obj: [0.2, 0, 0], dx: 0.198, dy: 0 },
  caliente:   { pos: [5.0, 6.2, 21.5], obj: [0.6, 0, 0], dx: -0.215, dy: 0.13 },
  despiece:   { pos: [0.4, 5.2, 21], obj: [0.3, 0.2, 0], dx: 0, dy: 0.15 },
  abierto:    { pos: [1.2, 4.2, 19], obj: [0.3, 0, 0], dx: 0.07, dy: 0.13 },
  cerrado:    { pos: [0.6, 2.4, 22], obj: [0.2, -1.3, 0], dx: 0.19, dy: 0.06 },
  boca:       { pos: [-6.4, 0.05, 0.3], obj: [-4.2, 0, 0], dx: 0, dy: 0 },
  intro:      { pos: [5.4, 7.2, 25], obj: [0.2, 0, 0], dx: -0.21, dy: 0.2 },
  admision:   { pos: [-14.6, 3.2, 12.2], obj: [-3.0, -0.65, 0], ...DIVIDIDA },
  compresion: { pos: [-5.1, 4.95, 12.4], obj: [-1.5, -0.2, 0], ...DIVIDIDA },
  combustion: { pos: [3.3, 5.6, 11.8], obj: [0.35, 0.35, 0], ...DIVIDIDA },
  expansion:  { pos: [6.8, 4.8, 12.7], obj: [1.7, 0, 0], ...DIVIDIDA },
  escape:     { pos: [13.3, 4.7, 12.7], obj: [3.4, 0, 0], ...DIVIDIDA },
  cierre:     { pos: [2.6, 8.2, 24], obj: [0.2, 0, 0], dx: -0.21, dy: 0.2 },
  fondo:      { pos: [5.4, 7.2, 26], obj: [0.2, 0, 0], dx: -0.215, dy: 0.15 },
  cristal:    { pos: [1.2, 7.0, 27], obj: [0.2, 1.0, 0], dx: -0.215, dy: 0.15 },
  estrella:   { pos: [21.6, 15.6, 63], obj: [0, 0, 0], dx: 0.172, dy: 0.023 },
  rincon:     { pos: [7.5, 8.8, 42.5], obj: [0.2, 0, 0], dx: -0.3, dy: -0.27 },
  final:      { pos: [10.5, 8.5, 26], obj: [0.2, 0, 0], dx: 0.198, dy: 0 },
};

// ---------- Secciones ----------
const SECCIONES = [
  { diapo: "portada", nombre: "Portada", tiempo: "00:00" },
  { diapo: "s1", nombre: "Fundamentos y límites físicos", tiempo: "00:30", atm: "pacto" },
  { diapo: "s2", nombre: "Componentes", tiempo: "04:00", atm: "anatomia" },
  { diapo: "s3", nombre: "Diagramas", tiempo: "07:00" },
  { diapo: "s4", nombre: "Eficiencia térmica", tiempo: "11:00", atm: "balanza" },
  { diapo: "s5", nombre: "Mejoras", tiempo: "15:00", atm: "cristal" },
  { diapo: "s6", nombre: "Aplicaciones", tiempo: "19:00", atm: "cielo" },
  { diapo: "s7", nombre: "Ejemplo práctico", tiempo: "22:00", atm: "pizarra" },
  { diapo: "s8", nombre: "Preguntas", tiempo: "27:00", atm: "amanecer" },
];

// ---------- Utilidades de contenido ----------
function k(latex, display = false) {
  if (window.katex) return window.katex.renderToString(latex, { throwOnError: false, displayMode: display });
  return latex;
}
const dato = (nombre, valor) => ({ nombre, valor });
const lecturaEstado = e => [dato("p", fmt(e.p, 0) + " kPa"), dato("T", fmt(e.T) + " K"),
  dato("v", fmt(e.v, 3) + " m³/kg"), dato("s − s₁", fmt(Math.abs(e.s) < 5e-4 ? 0 : e.s, 3) + " kJ/kg·K")];
const lineas = (lista, clase = "", aparecer = true) => `<div class="pergamino ${clase}">${lista.map(l =>
  `<div class="linea${aparecer ? " a" : ""}">${l.nota ? `<span class="nota-linea">${l.nota}</span>` : ""}${k(l.tex ?? l)}</div>`).join("")}</div>`;

// Etiquetas sobre el modelo: anclas en coordenadas del mundo.
const sobre = (pieza, alto, nombre, funcion) => ({ ancla: () => turbina.ancla(pieza, alto), nombre, funcion, pieza });
const punto = (x, y, nombre, funcion, clase) => ({ ancla: () => new THREE.Vector3(x, y, 0), nombre, funcion, clase });

// ---------- Láminas (contenido de la mitad derecha) ----------
const LAMINAS = {
  energia: () => laminas.energia(),
  leyes: () => laminas.leyes(),
  hipotesis: () => `<ol class="hipotesis">
      <li class="a">El fluido es aire, un gas ideal de composición fija.</li>
      <li class="a">La combustión se sustituye por calor que entra a presión constante.</li>
      <li class="a">El escape se sustituye por calor que sale a presión constante: el ciclo cerrado equivalente.</li>
      <li class="a">Compresión y expansión son adiabáticas y reversibles.</li>
      <li class="a"><span>c<sub>p</sub> y γ se evalúan a 300 K y no cambian.</span></li>
    </ol>`,
  carnot: () => laminas.carnot(),
  balance: () => laminas.balance(),
  trabajos: () => lineas([
    { nota: "compresor", tex: String.raw`w_c = c_p\,(T_2 - T_1) = ${n(sol.wc)}\ \text{kJ/kg}` },
    { nota: "turbina", tex: String.raw`w_t = c_p\,(T_3 - T_4) = ${n(sol.wt)}\ \text{kJ/kg}` },
    { nota: "neto", tex: String.raw`w_{\text{net}} = w_t - w_c = ${n(sol.wnet)}\ \text{kJ/kg}` },
    { nota: "calor", tex: String.raw`q_{\text{in}} = c_p\,(T_3 - T_2) = ${n(sol.qin)}\ \text{kJ/kg}` },
  ]),
  deduccion: () => `<div class="deduccion">${lineas([
    String.raw`\eta = \dfrac{w_{\text{net}}}{q_{\text{in}}} = 1 - \dfrac{q_{\text{out}}}{q_{\text{in}}}`,
    String.raw`= 1 - \dfrac{c_p\,(T_4 - T_1)}{c_p\,(T_3 - T_2)}`,
    String.raw`= 1 - \dfrac{T_1}{T_2} \quad\text{porque}\quad \dfrac{T_2}{T_1} = \dfrac{T_3}{T_4} = r_p^{(\gamma-1)/\gamma}`,
    String.raw`= 1 - r_p^{-(\gamma-1)/\gamma} = 1 - 8^{-0{,}2857} = ${n(sol.eta * 100)}\,\%`,
  ], "", false)}<p class="margen a">Hipótesis: 1→2 y 3→4 isentrópicas, c<sub>p</sub> constante y sin pérdidas de presión.</p></div>`,
  real: () => `<svg class="diagrama diagrama-real"></svg>
    <p class="leyenda leyenda-real"><span class="muestra discontinua dorada"></span><span>Ideal</span> <span class="muestra continua roja"></span><span>Con η<sub>c</sub> = 0,85 y η<sub>t</sub> = 0,90</span></p>
    ${laminas.barrasTrabajo()}`,
  regeneracion: () => lineas([
    { nota: "condición", tex: String.raw`T_4 = ${n(e4.T)}\ \text{K} > T_2 = ${n(e2.T)}\ \text{K}` },
    { nota: "con ε = 0,80", tex: String.raw`T_x = T_2 + \varepsilon\,(T_4 - T_2) = ${n(tRegen)}\ \text{K}` },
    { nota: "calor", tex: String.raw`q_{\text{in}} = c_p\,(T_3 - T_x) = ${n(qinRegen)}\ \text{kJ/kg}` },
    { nota: "eficiencia", tex: String.raw`\eta = \dfrac{${n(sol.wnet)}}{${n(qinRegen)}} = ${n(sol.wnet / qinRegen * 100)}\,\%` },
  ]) + `<p class="margen a">ε = 0,80 es un valor ilustrativo. El trabajo neto no cambia: solo baja el calor que hay que añadir.</p>`,
  mejoras: () => laminas.tablaMejoras(),
  curva: () => laminas.curvaRp() + `<p class="leyenda"><span class="muestra continua dorada"></span><span>w<sub>net</sub> (eje izquierdo)</span> <span class="muestra continua azul"></span><span>η (eje derecho)</span></p>`,
  combinado: () => laminas.combinado(),
  cielo: () => laminas.cielo(),
  datos: () => `<div class="pergamino ficha">
      <h3 class="a">Datos</h3>
      <dl class="a">
        <div><dt>T<sub>1</sub></dt><dd>300 K</dd></div><div><dt>p<sub>1</sub></dt><dd>100 kPa</dd></div>
        <div><dt>r<sub>p</sub></dt><dd>8</dd></div><div><dt>T<sub>3</sub></dt><dd>1400 K</dd></div>
        <div><dt>ṁ</dt><dd>10 kg/s</dd></div><div><dt>c<sub>p</sub></dt><dd>1,005 kJ/(kg·K)</dd></div>
        <div><dt>γ</dt><dd>1,4</dd></div><div><dt>η<sub>c</sub>, η<sub>t</sub></dt><dd>0,85 y 0,90</dd></div>
      </dl>
      <p class="pregunta a">¿Cuánta potencia queda en el eje?</p>
    </div>`,
  tabla: () => {
    const fila = (i, e, r) => `<tr><th>${i + 1}</th><td class="ci">${fmt(e.p, 0)}</td><td class="ci">${fmt(e.T)}</td>
      <td class="ci">${fmt(e.v, 3)}</td><td class="ci">${fmt(Math.abs(e.s) < 5e-4 ? 0 : e.s, 3)}</td><td class="cr">${fmt(r.T)}</td></tr>`;
    return `<table class="tabla-estados">
      <thead><tr><th>Estado</th><th>p (kPa)</th><th>T (K)</th><th>v (m³/kg)</th><th>s − s₁ (kJ/kg·K)</th><th class="cr">T real (K)</th></tr></thead>
      <tbody>${sol.estados.map((e, i) => fila(i, e, real.estados[i])).join("")}</tbody>
      <tfoot>
        <tr class="ci"><th>Ideal</th><td colspan="5">w<sub>net</sub> = ${fmt(sol.wnet)} kJ/kg; η = ${fmt(sol.eta * 100)} %; w<sub>c</sub>/w<sub>t</sub> = ${fmt(sol.wc / sol.wt * 100)} %</td></tr>
        <tr class="cr"><th>Real</th><td colspan="5">w<sub>net</sub> = ${fmt(real.wnet)} kJ/kg; η = ${fmt(real.eta * 100)} %; w<sub>c</sub>/w<sub>t</sub> = ${fmt(real.wc / real.wt * 100)} %</td></tr>
      </tfoot>
    </table>`;
  },
  simulador: () => `<div class="simulador">
      <label class="control-rp">
        <span>Relación de compresión r<sub>p</sub> = <output class="valor-rp">8</output></span>
        <input type="range" min="2" max="20" step="0.5" value="8" aria-label="Relación de compresión">
      </label>
      <svg class="diagrama diagrama-sim"></svg>
      <dl class="metricas">
        <div><dt>η ideal</dt><dd data-m="eta"></dd></div>
        <div><dt>η real</dt><dd data-m="etaR"></dd></div>
        <div><dt>Potencia ideal</dt><dd data-m="pot"></dd></div>
        <div><dt>Potencia real</dt><dd data-m="potR"></dd></div>
        <div><dt>w<sub>c</sub>/w<sub>t</sub> real</dt><dd data-m="bwr"></dd></div>
        <div><dt>T<sub>2</sub> y T<sub>4</sub> real</dt><dd data-m="temps"></dd></div>
      </dl>
      <p class="aviso" role="status"></p>
    </div>`,
  respuesta: () => `<div class="respuesta">
      <p class="a cifra">${fmt(sol.potencia, 2)} <span>MW</span></p>
      <p class="a pie">en el ciclo ideal</p>
      <p class="a cifra roja">${fmt(real.potencia, 2)} <span>MW</span></p>
      <p class="a pie">con η<sub>c</sub> = 0,85 y η<sub>t</sub> = 0,90: el compresor se lleva la mitad del trabajo de la turbina</p>
    </div>`,
  final: () => laminas.selloFinal() + `<nav class="regreso" aria-label="Volver a una sección">
      <p>Volver a</p>
      <ol>${SECCIONES.slice(1, 8).map((s, i) => `<li><button type="button" data-seccion="${i + 1}">${s.nombre}</button></li>`).join("")}</ol>
    </nav>`,
};

// ---------- Guion: pasos de todas las secciones ----------
const X_LLENO = LIMITES.X1 + 1;
const PASOS = [
  { sec: 0, id: "portada", diapo: "portada", atm: "portada", camara: "portada", luces: "silueta", constelacion: 1, polvo: 1, frente: LIMITES.X0 },

  // 1 · El pacto de la energía
  {
    sec: 1, id: "origen", corto: "Origen", atm: "pacto", camara: "caliente", piezas: ["camara", "turbina"], luz: 5, lamina: "energia",
    proceso: "De dónde sale el trabajo", titulo: "El pacto de la energía",
    texto: "Una turbina de gas trabaja en flujo continuo: el aire entra, recibe la energía química del combustible y sale caliente. Una parte queda como trabajo de eje; el resto se va con los gases. El ciclo lleva el nombre del ingeniero George Brayton.",
  },
  {
    sec: 1, id: "leyes", corto: "Leyes", atm: "pacto", camara: "caliente", piezas: ["camara", "turbina"], luz: 3, lamina: "leyes",
    proceso: "Primera y segunda ley", titulo: "Lo que entra, lo que se pierde",
    texto: "La primera ley dice que la energía se conserva. La segunda dice que ninguna máquina convierte en trabajo todo el calor que recibe: siempre rechaza una parte.",
    ecuacion: String.raw`q_{\text{in}} = w_{\text{net}} + q_{\text{out}} \qquad \eta = \dfrac{w_{\text{net}}}{q_{\text{in}}} < 1`,
  },
  {
    sec: 1, id: "aire", corto: "Aire estándar", atm: "pacto", camara: "caliente", piezas: null, luz: 2, lamina: "hipotesis",
    proceso: "El modelo", titulo: "Aire estándar frío",
    texto: "Para estudiar el ciclo sin química de combustión, lo idealizamos con cinco hipótesis.",
    ecuacion: String.raw`c_p = 1{,}005\ \tfrac{\text{kJ}}{\text{kg}\cdot\text{K}} \qquad \gamma = 1{,}4 \qquad R = 0{,}2871\ \tfrac{\text{kJ}}{\text{kg}\cdot\text{K}}`,
  },
  {
    sec: 1, id: "carnot", corto: "Límites", atm: "pacto", camara: "caliente", piezas: ["turbina"], luz: 6, lamina: "carnot",
    alEntrar: raiz => laminas.animarBarras(raiz, dur(1.4)),
    proceso: "Límites físicos", titulo: "El techo de Carnot",
    texto: "Entre 300 K y 1400 K ninguna máquina puede superar la eficiencia de Carnot. Y T₃ no puede subir sin límite: los álabes de la turbina la soportan gracias a la refrigeración y a recubrimientos térmicos.",
    ecuacion: String.raw`\eta_{\text{Carnot}} = 1 - \dfrac{T_L}{T_H} = 1 - \dfrac{300}{1400} = ${n(etaCarnot * 100)}\,\%`,
  },

  // 2 · Anatomía del artefacto
  {
    sec: 2, id: "despiece", corto: "Despiece", atm: "anatomia", camara: "despiece", explosion: 1,
    etiquetas: [
      sobre("admision", 1.9, "Admisión", "guía el aire"), sobre("compresor", 2.9, "Compresor", "eleva la presión"),
      sobre("camara", 1.9, "Cámara", "quema el combustible"), sobre("turbina", 2.9, "Turbina", "extrae trabajo"),
      sobre("escape", 1.9, "Escape", "descarga los gases"), sobre("eje", -1.2, "Eje", "une las piezas"),
    ],
    proceso: "Las piezas", titulo: "Anatomía del artefacto",
    texto: "Seis piezas sobre un mismo eje. El aire las recorre en orden: admisión, compresor, cámara de combustión, turbina y escape.",
  },
  {
    sec: 2, id: "eje", corto: "El eje", atm: "anatomia", camara: "despiece", explosion: 1, piezas: ["compresor", "turbina", "eje"],
    etiquetas: [
      sobre("compresor", 2.9, "Compresor", "consume w꜀"), sobre("turbina", 2.9, "Turbina", "entrega wₜ"),
      sobre("eje", -1.2, "Eje", "lleva wₜ al compresor y el resto a la carga"),
    ],
    proceso: "Quién mueve a quién", titulo: "Un solo eje",
    texto: "La turbina mueve al compresor a través del eje. Lo que sobra después de pagar ese trabajo es la potencia útil.",
    ecuacion: String.raw`w_{\text{net}} = w_t - w_c`,
  },
  {
    sec: 2, id: "abierto", corto: "Ciclo abierto", atm: "anatomia", camara: "abierto",
    etiquetas: [punto(-6.3, 0.4, "Aire del ambiente", "entra a 300 K"), punto(6.5, 0.4, "Gases al ambiente", "salen calientes")],
    proceso: "Ciclo abierto", titulo: "El aire no regresa",
    texto: "En la máquina real el aire entra del ambiente y los gases calientes salen a él. Nunca vuelve el mismo aire.",
  },
  {
    sec: 2, id: "cerrado", corto: "Ciclo cerrado", atm: "anatomia", camara: "cerrado", lazo: true,
    etiquetas: [
      punto(-2.75, 1.5, "1", "", "sello-estado"), punto(-0.45, 1.5, "2", "", "sello-estado"),
      punto(1.15, 1.5, "3", "", "sello-estado"), punto(2.4, 1.6, "4", "", "sello-estado"),
      punto(0, -3.75, "Rechazo de calor", "a presión constante", "abajo"),
    ],
    proceso: "Modelo cerrado equivalente", titulo: "El círculo se cierra",
    texto: "Para analizarlo, imaginamos que un intercambiador enfría los gases y los devuelve al estado 1. Es el modelo que seguiremos en los diagramas.",
  },

  // 3 · La transmutación
  {
    sec: 3, id: "intro", diapo: "s3", atm: "intro", camara: "intro", piezas: null, frente: LIMITES.X0, polvo: 0.8,
    proceso: "Antes de empezar", titulo: "La transmutación",
    texto: "Seguiremos al aire dentro de la máquina y, a la vez, en dos mapas del ciclo. En P–v, v es el volumen específico; en T–s, la entropía se mide desde el estado 1.",
    ecuacion: String.raw`c_p = 1{,}005\ \tfrac{\text{kJ}}{\text{kg}\cdot\text{K}} \qquad \gamma = 1{,}4 \qquad r_p = 8`,
    diagramas: { tramos: 0, estados: [] },
  },
  {
    sec: 3, id: "admision", diapo: "s3", atm: "admision", camara: "admision", fase: 0, piezas: ["admision"], frente: -2.5,
    proceso: "Estado 1", titulo: "Admisión", gesto: "aire",
    texto: "El aire ambiente entra a la máquina. Desde aquí empieza el recorrido.",
    ecuacion: String.raw`v_1 = \dfrac{R\,T_1}{p_1} = \dfrac{0{,}2871 \cdot 300}{100} = ${n(e1.v, 3)}\ \text{m}^3/\text{kg}`,
    lectura: lecturaEstado(e1), diagramas: { tramos: 0, estados: [0] },
  },
  {
    sec: 3, id: "compresion", diapo: "s3", atm: "compresion", camara: "compresion", fase: 1, piezas: ["compresor"], frente: -0.4,
    proceso: "Proceso 1 → 2", titulo: "Compresión", gesto: "circulos", tramo: 0,
    texto: "El compresor consume trabajo de eje y eleva la presión y la temperatura. En el modelo ideal la entropía no cambia.",
    ecuacion: String.raw`T_2 = T_1\, r_p^{(\gamma-1)/\gamma} = 300 \cdot 8^{0{,}2857} = ${n(e2.T)}\ \text{K}`,
    lectura: lecturaEstado(e2), diagramas: { tramos: 1, estados: [0, 1] },
  },
  {
    sec: 3, id: "combustion", diapo: "s3", atm: "combustion", camara: "combustion", fase: 2, piezas: ["camara"], frente: 1.05, luz: 6,
    proceso: "Proceso 2 → 3", titulo: "Combustión", gesto: "fusion", tramo: 1,
    texto: "El combustible libera energía a presión constante. El modelo de aire la representa como calor añadido.",
    ecuacion: String.raw`q_{\text{in}} = c_p\,(T_3 - T_2) = ${n(sol.qin)}\ \text{kJ/kg}`,
    lectura: lecturaEstado(e3), diagramas: { tramos: 2, estados: [0, 1, 2] },
  },
  {
    sec: 3, id: "expansion", diapo: "s3", atm: "expansion", camara: "expansion", fase: 3, piezas: ["turbina", "eje"], frente: 2.25, luz: 2,
    proceso: "Proceso 3 → 4", titulo: "Expansión", gesto: "geometria", tramo: 2,
    texto: "El gas se expande en la turbina y entrega trabajo. Parte de ese trabajo vuelve por el eje para mover el compresor.",
    ecuacion: String.raw`w_t = c_p\,(T_3 - T_4) = ${n(sol.wt)}\ \tfrac{\text{kJ}}{\text{kg}} \qquad w_c = ${n(sol.wc)}\ \tfrac{\text{kJ}}{\text{kg}}`,
    lectura: lecturaEstado(e4), diagramas: { tramos: 3, estados: [0, 1, 2, 3] },
  },
  {
    sec: 3, id: "escape", diapo: "s3", atm: "escape", camara: "escape", fase: 4, piezas: ["escape"],
    proceso: "Proceso 4 → 1", titulo: "Escape", gesto: "polvo", tramo: 3,
    texto: "Los gases salen al ambiente. En el modelo cerrado equivalente, el ciclo rechaza calor a presión constante y vuelve al estado 1.",
    ecuacion: String.raw`q_{\text{out}} = c_p\,(T_4 - T_1) = ${n(sol.qout)}\ \text{kJ/kg}`,
    lectura: lecturaEstado(e1), diagramas: { tramos: 4, estados: [0, 1, 2, 3] },
  },
  {
    sec: 3, id: "cierre", diapo: "s3", atm: "cierre", camara: "cierre", fase: 5, piezas: null, polvo: 0.8,
    proceso: "El ciclo completo", titulo: "Del aire al trabajo", gesto: "anillo",
    texto: "En los dos diagramas, el área encerrada equivale al trabajo neto del ciclo ideal: lo que entrega la turbina menos lo que consume el compresor.",
    ecuacion: String.raw`w_{\text{net}} = q_{\text{in}} - q_{\text{out}} = ${n(sol.wnet)}\ \text{kJ/kg} \qquad \eta = ${n(sol.eta * 100)}\,\%`,
    diagramas: { tramos: 4, estados: [0, 1, 2, 3], area: true },
  },

  // 4 · La balanza del oro
  {
    sec: 4, id: "balance", corto: "Balances", atm: "balanza", camara: "fondo", piezas: null, flujo: 0.35, lamina: "balance",
    proceso: "Volumen de control", titulo: "La balanza del oro",
    texto: "Cada equipo es un volumen de control en flujo estacionario, sin cambios de energía cinética ni potencial. Cada término se escribe positivo y la flecha indica su sentido.",
    ecuacion: String.raw`q - w = c_p\,(T_{\text{sal}} - T_{\text{ent}})`,
  },
  {
    sec: 4, id: "trabajos", corto: "Trabajos y calor", atm: "balanza", camara: "fondo", piezas: ["compresor", "turbina"], flujo: 0.35, lamina: "trabajos",
    proceso: "Con números", titulo: "Trabajos y calor",
    texto: "El compresor consume casi el 39 % de lo que entrega la turbina. El resto es trabajo neto.",
  },
  {
    sec: 4, id: "deduccion", corto: "Deducción de η", atm: "balanza", camara: "fondo", piezas: null, flujo: 0.35, lamina: "deduccion",
    alEntrar: raiz => gsap.fromTo(raiz.querySelectorAll(".linea"), { opacity: 0, x: -14 }, { opacity: 1, x: 0, duration: dur(0.6), stagger: dur(0.9), ease: "power2.out" }),
    proceso: "Eficiencia térmica", titulo: "De la definición a la fórmula",
    texto: "En el ciclo ideal, la eficiencia depende solo de la relación de compresión.",
  },
  {
    sec: 4, id: "real", corto: "Ideal y real", atm: "balanza", camara: "fondo", piezas: ["compresor", "turbina"], flujo: 0.35, lamina: "real",
    alCrear: raiz => {
      const d = new Diagrama(raiz.querySelector(".diagrama-real"), "ts", sol, tramos(sol));
      d.fijar(4, [0, 1, 2, 3]);
      d.agregarReal(real);
    },
    alEntrar: raiz => gsap.timeline()
      .fromTo(raiz.querySelector(".real"), { opacity: 0 }, { opacity: 1, duration: dur(1) }, 0.3)
      .add(laminas.animarBarras(raiz, dur(1.4)), 0.8),
    proceso: "Con irreversibilidades", titulo: "Ideal frente a real",
    texto: "Con η꜀ = 0,85 y ηₜ = 0,90 los estados 2 y 4 se desplazan a la derecha en T–s: más entropía, más trabajo de compresión y menos trabajo de turbina.",
    ecuacion: String.raw`\eta = ${n(sol.eta * 100)}\,\% \;\rightarrow\; ${n(real.eta * 100)}\,\%`,
  },

  // 5 · El refinamiento del cristal
  {
    sec: 5, id: "regeneracion", corto: "Regeneración", atm: "cristal", camara: "cristal", cristales: ["regenerador"], lamina: "regeneracion",
    proceso: "Primera variante", titulo: "Regeneración",
    texto: "Un intercambiador devuelve calor del escape al aire comprimido. Solo sirve si los gases que salen de la turbina están más calientes que el aire que sale del compresor.",
  },
  {
    sec: 5, id: "inter", corto: "Interenfriar y recalentar", atm: "cristal", camara: "cristal", cristales: ["interenfriador", "recalentador"], lamina: "mejoras",
    alEntrar: raiz => gsap.timeline().to(raiz.querySelectorAll("tbody tr"), { opacity: i => (i === 1 || i === 2 ? 1 : 0.35), duration: dur(0.6) }, dur(1.9)),
    proceso: "Segunda y tercera variante", titulo: "Interenfriar y recalentar",
    texto: "Enfriar el aire entre dos etapas de compresión reduce w꜀; recalentar entre dos etapas de turbina aumenta wₜ. Los dos suben el trabajo neto, pero sin regeneración pueden bajar la eficiencia.",
  },
  {
    sec: 5, id: "rp", corto: "T₃ y rₚ", atm: "cristal", camara: "cristal", lamina: "curva",
    proceso: "Trabajo o eficiencia", titulo: "No es la misma meta",
    texto: "Con T₁ y T₃ fijas, el trabajo neto tiene un máximo mientras la eficiencia ideal sigue subiendo. Subir T₃ da más trabajo, pero la limitan los materiales.",
    ecuacion: String.raw`r_{p,\,\text{máx}\,w} = \left(\dfrac{T_3}{T_1}\right)^{\gamma/[2(\gamma-1)]} = ${n(rpMax)}`,
  },
  {
    sec: 5, id: "combinado", corto: "Ciclo combinado", atm: "cristal", camara: "cristal", lamina: "combinado",
    proceso: "Aprovechar el escape", titulo: "Ciclo combinado",
    texto: "Los gases salen de la turbina todavía calientes. En un ciclo combinado ese escape produce vapor para un segundo ciclo, que entrega más trabajo con el mismo combustible.",
  },

  // 6 · Constelaciones del mundo
  ...[
    ["generacion", "Generación eléctrica", "La turbina mueve un generador. Toda la energía útil sale como potencia de eje."],
    ["aviacion", "Aviación", "En un turborreactor la turbina mueve solo al compresor; en un turbofán también al ventilador. La propulsión sale como empuje."],
    ["naval", "Propulsión naval", "Turbinas derivadas de motores de avión mueven hélices a través de una caja reductora."],
    ["industria", "Industria", "Accionan compresores de gasoductos y bombas, o generan electricidad en la propia planta."],
  ].map(([fig, titulo, texto]) => ({
    sec: 6, id: fig, corto: titulo, atm: "cielo", camara: "estrella", luces: "silueta", flujo: 0, constelacion: 1, polvo: 0.6, lamina: "cielo",
    alEntrar: raiz => constelacion(raiz, fig), proceso: "Aplicaciones", titulo, texto,
  })),
  {
    sec: 6, id: "eje-empuje", corto: "Eje o empuje", atm: "cielo", camara: "estrella", luces: "silueta", flujo: 0, constelacion: 1, polvo: 0.6, lamina: "cielo",
    alEntrar: raiz => constelacion(raiz, null),
    proceso: "Dos formas de entregar la energía", titulo: "Potencia de eje o empuje",
    texto: "La potencia de eje se entrega a una carga: generador, hélice o bomba. El empuje viene del cambio de cantidad de movimiento del gas que sale.",
    ecuacion: String.raw`\dot W = \dot m\, w_{\text{net}} \qquad F \approx \dot m\,(V_{\text{sal}} - V_{\text{ent}})`,
  },

  // 7 · El experimento
  {
    sec: 7, id: "datos", corto: "Datos", atm: "pizarra", camara: "rincon", flujo: 0.6, lamina: "datos",
    proceso: "El problema", titulo: "El experimento",
    texto: "Una turbina de gas simple trabaja con aire estándar frío. Primero la resolvemos ideal y después con las eficiencias del compresor y de la turbina.",
  },
  {
    sec: 7, id: "tabla", corto: "Cálculo ideal", atm: "pizarra", camara: "rincon", flujo: 0.6, lamina: "tabla",
    alEntrar: raiz => gsap.timeline()
      .set(raiz.querySelectorAll(".cr"), { opacity: 0 })
      .fromTo(raiz.querySelectorAll("td.ci, tr.ci"), { opacity: 0 }, { opacity: 1, duration: dur(0.35), stagger: dur(0.12) }),
    proceso: "Paso a paso", titulo: "Cálculo ideal",
    texto: "Las isentrópicas dan T₂ y T₄; los volúmenes salen de v = RT/p.",
    ecuacion: [String.raw`T_2 = 300 \cdot 8^{0{,}2857} = ${n(e2.T)}\ \text{K}`, String.raw`T_4 = 1400 / 8^{0{,}2857} = ${n(e4.T)}\ \text{K}`],
  },
  {
    sec: 7, id: "comparacion", corto: "Real", atm: "pizarra", camara: "rincon", flujo: 0.6, lamina: "tabla",
    alEntrar: raiz => gsap.timeline()
      .set(raiz.querySelectorAll(".ci"), { opacity: 1 })
      .fromTo(raiz.querySelectorAll(".cr"), { opacity: 0 }, { opacity: 1, duration: dur(0.4), stagger: dur(0.15) }),
    proceso: "Con pérdidas", titulo: "Comparación",
    texto: "Con η꜀ = 0,85 el compresor calienta más el aire; con ηₜ = 0,90 la turbina enfría menos el gas.",
    ecuacion: [String.raw`T_2 = T_1 + \dfrac{T_{2s} - T_1}{\eta_c} = ${n(real.estados[1].T)}\ \text{K}`, String.raw`T_4 = T_3 - \eta_t\,(T_3 - T_{4s}) = ${n(real.estados[3].T)}\ \text{K}`],
  },
  {
    sec: 7, id: "simulador", corto: "Simulador", atm: "pizarra", camara: "rincon", flujo: 0.8, lamina: "simulador",
    alCrear: raiz => simulador(raiz),
    proceso: "Modifica el ciclo", titulo: "Simulador",
    texto: "Mueve rₚ entre 2 y 20. Los estados, el diagrama y la potencia se recalculan con el mismo motor.",
  },
  {
    sec: 7, id: "respuesta", corto: "Respuesta", atm: "pizarra", camara: "rincon", flujo: 0.6, lamina: "respuesta",
    proceso: "La respuesta", titulo: "Potencia en el eje",
    texto: "La potencia neta es el flujo másico por el trabajo neto específico.",
    ecuacion: String.raw`\dot W = \dot m\,w_{\text{net}} = 10 \cdot ${n(sol.wnet)} = ${n(sol.wnet * REF.flujo, 0)}\ \text{kW}`,
  },

  // 8 · El círculo se cierra
  {
    sec: 8, id: "preguntas", atm: "amanecer", camara: "final", luces: "silueta", flujo: 0.5, constelacion: 0.6, polvo: 1, lamina: "final",
    proceso: "Para cerrar", titulo: "El círculo se cierra",
    texto: "El aire se comprime, recibe calor a presión constante, se expande y rechaza calor. La eficiencia ideal depende solo de rₚ; el trabajo neto también depende de T₃.",
  },
];

// Completar campos por defecto.
PASOS.forEach(p => {
  p.diapo ??= SECCIONES[p.sec].diapo;
});
for (let s = 1; s < SECCIONES.length; s++) {
  if (s === 3) continue;
  PASOS.filter(p => p.sec === s).forEach((p, i) => { p.fase ??= i; });
}
const primerPaso = s => PASOS.findIndex(p => p.sec === s);

// ---------- Estructura de las secciones generadas ----------
const escenario = document.getElementById("escenario");
const ancla = document.getElementById("cortina");
for (let s = 1; s < SECCIONES.length; s++) {
  if (s === 3) continue;
  const sec = SECCIONES[s];
  const pasos = PASOS.filter(p => p.sec === s);
  const nodo = document.createElement("section");
  nodo.className = `diapo sec ${sec.diapo}`;
  nodo.dataset.diapo = sec.diapo;
  nodo.setAttribute("aria-label", sec.nombre);
  nodo.innerHTML = `
    <header class="cabecera">
      <p class="capitulo">${sec.nombre}</p>
      ${pasos.length > 1 ? `<ol class="fases">${pasos.map(p => `<li>${p.corto}</li>`).join("")}</ol>` : ""}
    </header>
    <div class="lamina"></div>
    <div class="relato" aria-live="polite">
      <p class="proceso"></p>
      <h2 class="relato-titulo"></h2>
      <p class="relato-texto"></p>
      <div class="ecuacion"></div>
      <dl class="lectura"></dl>
    </div>`;
  escenario.insertBefore(nodo, ancla);
}
const capaEtiquetas = document.createElement("div");
capaEtiquetas.id = "etiquetas";
capaEtiquetas.setAttribute("aria-hidden", "true");
document.getElementById("gestos").after(capaEtiquetas);

// ---------- Escena 3D ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
document.getElementById("tres").appendChild(renderer.domElement);

const escena = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
escena.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
escena.environmentIntensity = 0.55;

const camara = new THREE.PerspectiveCamera(32, 16 / 9, 0.1, 400);
const hemi = new THREE.HemisphereLight("#f3e6c8", "#1a1424", 0.7);
const clave = new THREE.DirectionalLight("#ffe2b0", 2.2);
clave.position.set(4, 6, 5);
const contra = new THREE.DirectionalLight("#9fbcff", 1.0);
contra.position.set(-6, 2, -5);
escena.add(hemi, clave, contra);

const LUCES = {
  silueta: { hemi: 0.12, clave: 0.35, contra: 3.2, ambiente: 0.15 },
  normal: { hemi: 0.7, clave: 2.2, contra: 1.0, ambiente: 0.55 },
};
let modoLuces = null;
function luces(modo, duracion) {
  modoLuces = modo;
  const l = LUCES[modo];
  return gsap.timeline()
    .to(hemi, { intensity: l.hemi, duration: duracion }, 0)
    .to(clave, { intensity: l.clave, duration: duracion }, 0)
    .to(contra, { intensity: l.contra, duration: duracion }, 0)
    .to(escena, { environmentIntensity: l.ambiente, duration: duracion }, 0);
}

const turbina = await Turbina.crear(escena, MODELO_URL);
const flujo = new Flujo(escena);
const fondo = new Fondo(document.getElementById("fondo"));
const capaGestos = document.getElementById("gestos");
let velocidadRotor = 2.4;
const llama = { v: 0 }; // intensidad base de la luz de la cámara de combustión
const giro = { v: 2.4 }; // velocidad base de los rotores
let seccionActual = null;

const controles = new OrbitControls(camara, renderer.domElement);
controles.enabled = false;
controles.enableDamping = true;
controles.minDistance = 3;
controles.maxDistance = 40;

// Estado continuo de la cámara, interpolado por GSAP y aplicado en cada cuadro.
const vista = { px: 0, py: 0, pz: 0, ox: 0, oy: 0, oz: 0, dx: 0, dy: 0 };
function ponerVista(c) {
  Object.assign(vista, { px: c.pos[0], py: c.pos[1], pz: c.pos[2], ox: c.obj[0], oy: c.obj[1], oz: c.obj[2], dx: c.dx, dy: c.dy });
}
function volar(nombre, duracion, ease = "power3.inOut") {
  const c = CAMARAS[nombre];
  return gsap.to(vista, {
    px: c.pos[0], py: c.pos[1], pz: c.pos[2], ox: c.obj[0], oy: c.obj[1], oz: c.obj[2], dx: c.dx, dy: c.dy,
    duration: dur(duracion), ease,
  });
}
let tiempoVista = 0;
function aplicarVista() {
  camara.setViewOffset(1920, 1080, -vista.dx * 1920, vista.dy * 1080, 1920, 1080);
  if (libre) return;
  // Respiración: un vaivén lento y proporcional a la distancia, para que la escena nunca quede inmóvil.
  const dist = Math.hypot(vista.px - vista.ox, vista.py - vista.oy, vista.pz - vista.oz);
  const amp = reducido ? 0 : dist * 0.012;
  camara.position.set(vista.px + Math.sin(tiempoVista * 0.23) * amp, vista.py + Math.sin(tiempoVista * 0.31 + 1) * amp * 0.6, vista.pz + Math.cos(tiempoVista * 0.19) * amp);
  camara.lookAt(vista.ox, vista.oy, vista.oz);
}
// Posición en pantalla de un punto, vista desde el encuadre final de una cámara.
const camaraAux = new THREE.PerspectiveCamera(32, 16 / 9, 0.1, 400);
function enPantalla(x, nombre, y = 0) {
  const c = CAMARAS[nombre];
  camaraAux.position.set(...c.pos);
  camaraAux.lookAt(...c.obj);
  camaraAux.setViewOffset(1920, 1080, -c.dx * 1920, c.dy * 1080, 1920, 1080);
  camaraAux.updateMatrixWorld();
  const v = new THREE.Vector3(x, y, 0).project(camaraAux);
  return { x: (v.x + 1) / 2 * 1920, y: (1 - v.y) / 2 * 1080 };
}

// ---------- Diagramas de la sección 3 ----------
const curvas = tramos(sol);
const pv = new Diagrama(document.getElementById("diagrama-pv"), "pv", sol, curvas);
const ts = new Diagrama(document.getElementById("diagrama-ts"), "ts", sol, curvas);
const diagramas = [pv, ts];

// ---------- Preferencias ----------
let reducido = matchMedia("(prefers-reduced-motion: reduce)").matches;
let libre = false;
let calidad = 1;
function dur(d) { return reducido ? 0 : d; }

function ajustar() {
  const s = Math.min(innerWidth / 1920, innerHeight / 1080);
  escenario.style.transform = `translate(${(innerWidth - 1920 * s) / 2}px, ${(innerHeight - 1080 * s) / 2}px) scale(${s})`;
  const densidad = Math.min(devicePixelRatio || 1, 2) * s * calidad;
  renderer.setPixelRatio(densidad);
  renderer.setSize(1920, 1080, false);
  renderer.domElement.style.width = "1920px";
  renderer.domElement.style.height = "1080px";
  fondo.dimensionar(Math.min(densidad, 1.5));
  flujo.material.uniforms.uEscala.value = 1080 * densidad / (2 * Math.tan(THREE.MathUtils.degToRad(camara.fov / 2)));
}
addEventListener("resize", ajustar);
ajustar();

// ---------- Utilidades de interfaz ----------
const $ = (sel, raiz = document) => raiz.querySelector(sel);
const diapos = Object.fromEntries([...document.querySelectorAll(".diapo")].map(d => [d.dataset.diapo, d]));
const hud = new detalles.Hud(document.getElementById("hud"), SECCIONES);
const NUMERALES = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII"];
SECCIONES.forEach((s, i) => {
  const cab = diapos[s.diapo]?.querySelector(".cabecera, .s3-cabecera");
  if (!cab) return;
  cab.insertAdjacentHTML("afterbegin", `<span class="numeral" aria-hidden="true">${NUMERALES[i]}</span>`);
  cab.querySelector(".fases")?.insertAdjacentHTML("beforeend", `<span class="indicador-fase" aria-hidden="true"></span>`);
});

function mostrarDiapo(nombre, opacidad = 1) {
  for (const [nom, d] of Object.entries(diapos)) {
    d.classList.toggle("activa", nom === nombre);
    gsap.set(d, { opacity: nom === nombre ? opacidad : 0 });
  }
}

function atmosfera(nombre, duracion) {
  const a = ATMOSFERAS[nombre];
  escenario.dataset.atmosfera = nombre;
  return gsap.timeline()
    .to(escenario, { "--bg1": a.bg1, "--bg2": a.bg2, "--ink": a.ink, "--muted": a.muted, "--accent": a.accent, "--accent2": a.accent2, duration: dur(duracion), ease: "sine.inOut" }, 0)
    .to(fondo, { color: a.polvo, duration: dur(duracion) }, 0);
}

function llenarRelato(p) {
  const d = diapos[p.diapo];
  const r = $(".relato", d);
  if (!r) return;
  $(".proceso", r).textContent = p.proceso || "";
  $(".relato-titulo", r).textContent = p.titulo || "";
  $(".relato-texto", r).textContent = p.texto || "";
  $(".ecuacion", r).innerHTML = [].concat(p.ecuacion ?? []).map(e => `<div>${k(e)}</div>`).join("");
  $(".lectura", r).innerHTML = (p.lectura || []).map(x => `<div><dt>${x.nombre}</dt><dd>${x.valor}</dd></div>`).join("");
  d.querySelectorAll(".fases li").forEach((li, i) => {
    li.classList.toggle("actual", i === p.fase);
    li.classList.toggle("hecha", p.fase !== undefined && i < p.fase);
  });
  detalles.moverIndicador($(".fases", d), p.fase, dur(0.7));
}

function fijarDiagramas(p) {
  const d = p.diagramas;
  for (const g of diagramas) {
    g.fijar(d.tramos, d.estados);
    g.resaltar(p.tramo ?? null);
    g.mostrarArea(!!d.area, 0);
  }
}

// Láminas: se crea el contenido nuevo (oculto) al construir la transición y se intercambia después.
function crearLamina(p) {
  const cont = $(".lamina", diapos[p.diapo]);
  if (!cont || !p.lamina) return { cont, nueva: null, actual: cont?.firstElementChild ?? null };
  const actualEl = cont.querySelector(".lamina-contenido:not(.saliendo)");
  if (actualEl && actualEl.dataset.clave === p.lamina) return { cont, nueva: null, actual: actualEl };
  const el = document.createElement("div");
  el.className = `lamina-contenido lamina-${p.lamina}`;
  el.dataset.clave = p.lamina;
  el.innerHTML = LAMINAS[p.lamina]();
  gsap.set(el, { opacity: 0 });
  cont.appendChild(el);
  p.alCrear?.(el);
  const trazos = el.querySelectorAll(".t"), apariciones = el.querySelectorAll(".a");
  if (trazos.length) gsap.set(trazos, { strokeDashoffset: 1 });
  if (apariciones.length) gsap.set(apariciones, { opacity: 0 });
  if (actualEl) actualEl.classList.add("saliendo");
  return { cont, nueva: el, actual: actualEl };
}
function cambiarLamina(l) {
  if (!l.cont) return;
  for (const viejo of [...l.cont.children]) if (viejo !== l.nueva && viejo !== l.actual) viejo.remove();
  if (l.nueva) { l.actual?.remove(); gsap.set(l.nueva, { opacity: 1 }); }
  if (!l.nueva && !PASOS[actual].lamina) l.cont.innerHTML = "";
}

// Etiquetas sobre el modelo
let etiquetasVivas = [];
function ponerEtiquetas(lista = []) {
  capaEtiquetas.innerHTML = "";
  etiquetasVivas = lista.map(e => {
    const div = document.createElement("div");
    div.className = "etiqueta-3d " + (e.clase || "");
    if (e.pieza && PASOS[actual]?.explosion) { div.dataset.pieza = e.pieza; div.title = "Ver de cerca"; }
    div.innerHTML = `<span class="nombre">${e.nombre}</span>${e.funcion ? `<span class="funcion">${e.funcion}</span>` : ""}`;
    capaEtiquetas.appendChild(div);
    return { div, ancla: e.ancla };
  });
  if (etiquetasVivas.length) gsap.fromTo(capaEtiquetas.children, { opacity: 0 }, { opacity: 1, duration: dur(0.8), stagger: dur(0.12), delay: dur(0.6) });
}
const proyeccion = new THREE.Vector3();
function moverEtiquetas() {
  for (const e of etiquetasVivas) {
    proyeccion.copy(e.ancla()).project(camara);
    const x = (proyeccion.x + 1) / 2 * 1920, y = (1 - proyeccion.y) / 2 * 1080;
    e.div.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
  }
}

// ---------- Sección 6: resaltar una constelación ----------
function constelacion(raiz, activa) {
  const tl = gsap.timeline();
  raiz.querySelectorAll(".figura").forEach(f => {
    const on = activa === null || f.dataset.figura === activa;
    const encender = on && activa !== null;
    f.classList.toggle("encendida", encender);
    tl.to(f, { opacity: on ? 1 : 0.22, duration: dur(0.8) }, 0);
    if (encender) {
      // Primero aparecen las estrellas, luego el trazo las une en orden y al final destellan las brillantes.
      const estrellas = f.querySelectorAll(".estrella:not(.m1), .brillante");
      tl.fromTo(estrellas, { opacity: 0 }, { opacity: 1, duration: dur(0.4), stagger: dur(0.03), ease: "power2.out", clearProps: "opacity" }, 0.1);
      tl.fromTo(f.querySelectorAll(".enlace:not(.guia)"), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: dur(0.5), stagger: dur(0.09), ease: "power1.inOut" }, 0.35);
      tl.fromTo(f.querySelectorAll(".enlace.guia"), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: dur(0.8), stagger: dur(0.06), ease: "power1.out" }, 1.2);
      f.querySelectorAll(".halo").forEach(h => { h.dataset.r ??= h.getAttribute("r"); });
      tl.fromTo(f.querySelectorAll(".halo"), { attr: { r: (i, n) => n.dataset.r } }, { attr: { r: (i, n) => n.dataset.r * 2.2 }, duration: dur(0.35), ease: "power2.out", yoyo: true, repeat: 1, stagger: dur(0.08) }, 1.3);
      tl.fromTo(f.querySelector(".rotulo-figura"), { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: dur(0.6), ease: "power2.out" }, 0.6);
    } else tl.set(f.querySelectorAll(".enlace"), { strokeDashoffset: 0 }, 0);
  });
  return tl;
}

// ---------- Sección 7: simulador ----------
function simulador(raiz) {
  const entrada = $("input", raiz);
  const salida = $(".valor-rp", raiz);
  const svg = $(".diagrama-sim", raiz);
  const aviso = $(".aviso", raiz);
  const opciones = { xDom: [-0.1, 1.6], xTicks: [0, 0.4, 0.8, 1.2, 1.6], yDom: [200, 1520] };
  const pintar = () => {
    const rp = Number(entrada.value);
    const s = resolver(rp);
    const r = resolver(rp, 0.85, 0.9);
    salida.textContent = fmt(rp, rp % 1 ? 1 : 0);
    const d = new Diagrama(svg, "ts", s, tramos(s), opciones);
    d.fijar(4, [0, 1, 2, 3]);
    if (r.wnet > 0) d.agregarReal(r).setAttribute("opacity", 1);
    const m = {
      eta: fmt(s.eta * 100) + " %", etaR: r.wnet > 0 ? fmt(r.eta * 100) + " %" : "—",
      pot: fmt(s.potencia, 2) + " MW", potR: r.wnet > 0 ? fmt(r.potencia, 2) + " MW" : "—",
      bwr: fmt(r.wc / r.wt * 100, 1) + " %", temps: `${fmt(r.estados[1].T, 0)} y ${fmt(r.estados[3].T, 0)} K`,
    };
    for (const [clave, v] of Object.entries(m)) $(`[data-m=${clave}]`, raiz).textContent = v;
    const avisos = [];
    if (r.wnet <= 0) avisos.push("Con estas pérdidas el ciclo real ya no entrega trabajo neto.");
    if (s.estados[3].T <= s.estados[1].T) avisos.push(`T₄ ≤ T₂: la regeneración ya no serviría.`);
    if (Math.abs(rp - rpMax) < 0.75) avisos.push(`Cerca de rₚ ≈ ${fmt(rpMax, 1)}: máximo trabajo neto del ciclo ideal.`);
    aviso.textContent = avisos.join(" ");
    velocidadRotor = Math.sqrt(rp / 8);
  };
  entrada.addEventListener("input", pintar);
  pintar();
}

// ---------- Construcción de cada transición ----------
let actual = -1;
let linea = null;

function construir(desde, hacia) {
  const p = PASOS[hacia];
  const prev = PASOS[desde];
  const tl = gsap.timeline();
  if (p.id !== "simulador") velocidadRotor = 1;

  if (p.id === "portada") {
    if (prev) tl.to(diapos[prev.diapo], { opacity: 0, duration: dur(0.6) });
    tl.call(() => { mostrarDiapo("portada"); prepararPaso(p, null); });
    tl.add(atmosfera("portada", prev ? 1.2 : 0), 0);
    tl.add(luces("silueta", dur(prev ? 1.2 : 0)), 0);
    tl.add(prev ? volar("portada", 1.8) : (ponerVista(CAMARAS.portada), gsap.to({}, { duration: 0 })), 0);
    tl.add(entradaPortada(), prev ? 0.6 : 0.2);
    return tl;
  }

  const lamina = crearLamina(p);

  // Cambio de sección.
  if (!prev || prev.diapo !== p.diapo) {
    const adelante = prev && p.sec === prev.sec + 1 && !reducido;
    const viejo = prev ? diapos[prev.diapo] : null;

    // Hacia la sección 3: la cámara entra por la boca de admisión y el aire inunda la escena.
    if (adelante && p.id === "intro") {
      const boca = enPantalla(LIMITES.X0 + 0.3, prev.camara);
      tl.to(viejo, { opacity: 0, duration: dur(0.7), ease: "power2.in" }, 0);
      tl.call(() => { ponerEtiquetas([]); turbina.mostrarLazo(false, 0.8); turbina.lazoVisible = false; }, null, 0);
      tl.call(() => { fondo.atractor = { ...boca, fuerza: 900 }; }, null, 0.1);
      tl.add(volar("boca", 1.7, "power2.in"), 0.15);
      tl.fromTo("#cortina", { opacity: 1, clipPath: `circle(0% at ${boca.x}px ${boca.y}px)` },
        { clipPath: `circle(140% at ${boca.x}px ${boca.y}px)`, duration: 0.7, ease: "power2.in" }, 1.35);
      tl.call(() => {
        fondo.soltar();
        mostrarDiapo("s3");
        ponerVista(CAMARAS[p.camara]);
        atmosfera(p.atm, 0).progress(1);
        luces("normal", 0).progress(1);
        prepararPaso(p, null, lamina);
      });
      tl.to("#cortina", { opacity: 0, duration: 1.1, ease: "sine.out" });
      tl.add(entradaPaso(p, null, lamina), "-=0.5");
      tl.add(entradaCabecera(p), "<");
      return tl;
    }

    // Efecto de entrada propio de cada sección.
    let cambio = 0.6;
    if (adelante) {
      const a = ATMOSFERAS[p.atm];
      let efecto = null;
      if (p.sec === 1) efecto = transiciones.tinta(capaGestos, { x: 1340, y: 540 }, a.bg2, a.accent);
      if (p.sec === 2) efecto = transiciones.anillosQueSeSeparan(capaGestos, enPantalla(0.2, prev.camara), a.accent);
      if (p.sec === 4) efecto = transiciones.balanza(capaGestos, a.accent, a.ink);
      if (p.sec === 5) efecto = transiciones.prisma(capaGestos, ["#2fb59a", "#a8e6f0", "#ff8a3c", "#f5c542", "#7c8bd9"]);
      if (p.sec === 6) efecto = transiciones.alejamiento(capaGestos, enPantalla(0, "estrella"), a.accent);
      if (p.sec === 7) efecto = transiciones.cuadricula(capaGestos, a.accent);
      if (p.sec === 8) efecto = transiciones.espiral(capaGestos, a.accent, COLORES_FASE);
      if (efecto) { tl.add(efecto.tl, 0.1); cambio = efecto.cambio + 0.1; }
    } else if (prev && !reducido) {
      const efecto = transiciones.barrido(capaGestos, ATMOSFERAS[p.atm].accent);
      tl.add(efecto.tl, 0);
      cambio = efecto.cambio;
    }
    if (viejo) tl.to(viejo, { opacity: 0, duration: dur(0.6), ease: "power1.in" }, 0);
    tl.add(atmosfera(p.atm, 1.6), 0.2);
    tl.add(luces(p.luces ?? "normal", dur(1.4)), 0.2);
    tl.add(volar(p.camara, p.sec === 6 ? 3.2 : 2.2), 0);
    tl.call(() => { mostrarDiapo(p.diapo, 0); prepararPaso(p, null, lamina); }, null, dur(cambio));
    tl.to(diapos[p.diapo], { opacity: 1, duration: dur(0.8), ease: "sine.out" }, dur(cambio) + 0.05);
    if (!reducido) tl.add(entradaCabecera(p), dur(cambio) + 0.1);
    tl.add(entradaPaso(p, null, lamina), dur(cambio) + 0.2);
    return tl;
  }

  // Dentro de una misma sección.
  const adelante = hacia === desde + 1;
  const d = diapos[p.diapo];
  tl.to($(".relato", d), { opacity: 0, y: 14, duration: dur(0.35), ease: "power1.in" }, 0);
  if (lamina.nueva && lamina.actual) tl.to(lamina.actual, { opacity: 0, duration: dur(0.35) }, 0);
  tl.call(() => prepararPaso(p, adelante ? prev : null, lamina));
  tl.add(atmosfera(p.atm, 1.4), 0);
  if (modoLuces !== (p.luces ?? "normal")) tl.add(luces(p.luces ?? "normal", dur(1)), 0);
  tl.add(volar(p.camara, 1.7), 0);
  tl.add(entradaPaso(p, adelante ? prev : null, lamina), p.diapo === "s3" ? 1.1 : 0.55);
  return tl;
}

function prepararPaso(p, prev, lamina) {
  if (lamina) cambiarLamina(lamina);
  if (p.id !== "portada") llenarRelato(p);
  if (!libre) {
    turbina.aislar(p.piezas ?? null, dur(0.9));
    turbina.resaltar(p.piezas?.length ? p.piezas : null, resalte(p), 0.28, dur(0.9));
    const explosion = p.explosion ?? 0;
    if ((turbina.explosion ?? 0) !== explosion) turbina.explotar(explosion, dur(1.6));
  }
  gsap.to(llama, { v: p.luz ?? 0, duration: dur(1.2) });
  gsap.to(giro, { v: p.rotor ?? (p.sec === 0 ? 0.9 : p.sec === 6 ? 0.6 : 2.4), duration: dur(2), ease: "sine.inOut" });
  if (p.sec !== seccionActual) {
    if (seccionActual !== null && !reducido && p.sec !== 0) hud.dibujar(1.4);
    seccionActual = p.sec;
  }
  gsap.to("#hud .esquinas", { opacity: p.sec === 0 ? 0 : 1, duration: dur(0.8) });
  const sec = SECCIONES[p.sec];
  const [mm, ss] = sec.tiempo.split(":").map(Number);
  const fin = p.sec < SECCIONES.length - 1 ? SECCIONES[p.sec + 1].tiempo.split(":").map(Number) : [30, 0];
  const pasosSec = PASOS.filter(q => q.sec === p.sec);
  const inicio = mm + ss / 60, largo = fin[0] + fin[1] / 60 - inicio;
  hud.progreso(inicio + largo * pasosSec.indexOf(p) / pasosSec.length, p.sec, dur(1.2));
  const cristales = p.cristales ?? [];
  if (turbina.cristalesVisibles !== cristales.join()) { turbina.mostrarCristales(cristales, dur(1.2)); turbina.cristalesVisibles = cristales.join(); }
  if (!!turbina.lazoVisible !== !!p.lazo) { turbina.mostrarLazo(!!p.lazo, dur(1.6)); turbina.lazoVisible = !!p.lazo; }
  const frente = p.frente ?? X_LLENO;
  gsap.to(flujo, { frente, duration: dur(frente > (prev?.frente ?? flujo.frente) ? 2.6 : 0.6), ease: "none" });
  gsap.to(flujo, { intensidad: p.flujo ?? 1, duration: dur(1) });
  if (p.diagramas) {
    if (prev?.diagramas) {
      // Avance de un paso: se parte del estado anterior y se traza el tramo nuevo.
      for (const g of diagramas) {
        g.fijar(prev.diagramas.tramos, prev.diagramas.estados);
        g.resaltar(p.tramo ?? null);
        g.mostrarArea(!!p.diagramas.area, dur(1.2));
      }
    } else fijarDiagramas(p);
  }
  ponerEtiquetas(p.etiquetas);
  gsap.to(fondo, { polvo: p.polvo ?? 0.4, constelacion: p.constelacion ?? 0, duration: dur(1) });
}

function entradaPaso(p, prev, lamina) {
  const tl = gsap.timeline();
  const d = diapos[p.diapo];
  const relato = $(".relato", d);
  if (relato) tl.call(() => {
    if (reducido) detalles.mostrarRelato(relato);
    else detalles.registrar(detalles.entradaRelato(relato));
  }, null, 0);
  const el = lamina?.nueva ?? lamina?.actual;
  if (lamina?.nueva) {
    if (reducido) tl.call(() => laminas.mostrarYa(lamina.nueva), null, 0);
    else tl.add(laminas.revelar(lamina.nueva, 1.6), 0.15);
  }
  if (el && p.alEntrar) tl.add(p.alEntrar(el), lamina?.nueva ? 0.5 : 0.1);
  if (reducido) return tl;
  if (p.gesto) {
    tl.call(() => {
      const centro = p.piezas ? CENTRO_PIEZA[p.piezas[0]] : 0.2;
      const pt = enPantalla(centro, p.camara);
      const a = ATMOSFERAS[p.atm];
      ({
        aire: () => gestos.aireQueEntra(capaGestos, pt, a.accent),
        circulos: () => gestos.circulosQueSeCierran(capaGestos, pt, a.accent),
        fusion: () => gestos.oroQueSeFunde(capaGestos, pt, a.accent, a.accent2),
        geometria: () => gestos.geometriaQueSeDespliega(capaGestos, pt, a.accent),
        polvo: () => gestos.polvoQueSeDisipa(capaGestos, pt, a.accent),
        anillo: () => gestos.anilloDeFases(capaGestos, pt, COLORES_FASE),
      })[p.gesto]();
    }, null, 0);
  }
  if (prev?.diagramas && p.tramo !== undefined) {
    tl.add(gsap.timeline().add(pv.trazar(p.tramo, 2.2), 0).add(ts.trazar(p.tramo, 2.2), 0), 0.3);
    const llegada = (p.tramo + 1) % 4;
    tl.call(() => { pv.mostrarEstado(llegada); ts.mostrarEstado(llegada); });
  } else if (p.id === "admision" && prev) {
    tl.call(() => { pv.mostrarEstado(0); ts.mostrarEstado(0); }, null, 0.6);
  }
  return tl;
}

// Cabecera de sección: el numeral se desliza, el nombre se asienta y las fases aparecen en orden.
function entradaCabecera(p) {
  const cab = diapos[p.diapo].querySelector(".cabecera, .s3-cabecera");
  const tl = gsap.timeline();
  if (!cab) return tl;
  tl.fromTo(cab.querySelector(".numeral"), { opacity: 0, x: 90, filter: "blur(10px)" }, { opacity: 1, x: 0, filter: "blur(0px)", duration: 1.6, ease: "expo.out", clearProps: "filter" }, 0);
  tl.fromTo(cab.querySelector(".capitulo"), { opacity: 0, letterSpacing: "0.32em" }, { opacity: 1, letterSpacing: "0em", duration: 1.3, ease: "expo.out", clearProps: "letterSpacing" }, 0.05);
  tl.fromTo(cab.querySelectorAll(".fases li"), { opacity: 0, y: -10 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.07, ease: "power2.out", clearProps: "opacity,transform" }, 0.3);
  return tl;
}

function entradaPortada() {
  const tl = gsap.timeline();
  const trazos = document.querySelectorAll("#sello .trazo");
  tl.fromTo(trazos, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: dur(2.6), ease: "power2.inOut", stagger: dur(0.18) }, 0);
  tl.fromTo("#sello .runas", { opacity: 0 }, { opacity: 0.7, duration: dur(1.6) }, dur(1.2));
  tl.fromTo("#sello .estado-sello", { opacity: 0, scale: 0.6, transformOrigin: "50% 50%" },
    { opacity: 1, scale: 1, duration: dur(0.8), ease: "back.out(2)", stagger: dur(0.15) }, dur(1.8));
  tl.fromTo(".portada .titulo", { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: dur(1.4), ease: "power3.out" }, dur(0.6));
  tl.fromTo([".portada .subtitulo", ".portada .datos", ".portada .logos"], { opacity: 0 }, { opacity: 1, duration: dur(1.2), stagger: dur(0.2) }, dur(1.4));
  return tl;
}

function ir(m) {
  m = Math.max(0, Math.min(PASOS.length - 1, m));
  if (m === actual) return;
  if (linea) linea.progress(1).kill();
  if (foco) salirFoco(false);
  detalles.completar();
  capaGestos.innerHTML = "";
  const desde = actual;
  actual = m;
  linea = construir(desde, m);
  remoto.notificar();
}

// ---------- Foco de pieza: la cámara se acerca a una pieza y una ficha explica qué pasa en ella ----------
const [x1, x2, x3, x4] = sol.estados;
const kj = x => fmt(x, 0) + " kJ/kg";
const FICHAS = {
  admision: {
    nombre: "Admisión", papel: "Guía el aire", estado: "Estado 1",
    texto: "Toma aire del ambiente y lo entrega ordenado, sin remolinos, a la cara del compresor. No le cambia el estado: aquí el aire está a la presión y temperatura del ambiente.",
    datos: [["p₁", fmt(x1.p, 0) + " kPa"], ["T₁", fmt(x1.T, 0) + " K"], ["Proceso", "entrada al ciclo"]],
  },
  compresor: {
    nombre: "Compresor", papel: "Eleva la presión", estado: "1 → 2 · isentrópico",
    texto: `Filas de álabes que giran (rotor) y álabes fijos (estator) empujan el aire hacia un espacio cada vez menor. La presión se multiplica por ${REF.rp} y la temperatura sube sin añadir calor. Este trabajo lo paga la turbina.`,
    datos: [["p₂", fmt(x2.p, 0) + " kPa"], ["T₂", fmt(x2.T, 0) + " K"], ["w꜀ consumido", kj(sol.wc)]],
  },
  camara: {
    nombre: "Cámara de combustión", papel: "Añade el calor", estado: "2 → 3 · presión constante",
    texto: "El combustible se inyecta y arde con el aire comprimido. La presión casi no cambia; la temperatura salta al máximo del ciclo. Ese máximo lo limita lo que resisten los álabes de la turbina.",
    datos: [["T₃", fmt(x3.T, 0) + " K"], ["p₃ = p₂", fmt(x3.p, 0) + " kPa"], ["q entrada", kj(sol.qin)]],
  },
  turbina: {
    nombre: "Turbina", papel: "Extrae trabajo", estado: "3 → 4 · isentrópico",
    texto: "Los gases calientes se expanden sobre sus álabes y la hacen girar. Entrega más trabajo del que consume el compresor; la diferencia es el trabajo neto del ciclo.",
    datos: [["T₄", fmt(x4.T, 0) + " K"], ["wₜ entregado", kj(sol.wt)], ["w neto", kj(sol.wnet)]],
  },
  escape: {
    nombre: "Escape", papel: "Descarga los gases", estado: "4 → 1 · presión constante",
    texto: "Los gases salen al ambiente todavía calientes. En el modelo cerrado esto equivale a ceder calor a presión constante. Ese calor perdido es el que aprovechan el regenerador y el ciclo combinado.",
    datos: [["T₄", fmt(x4.T, 0) + " K"], ["p₄", fmt(x4.p, 0) + " kPa"], ["q rechazado", kj(sol.qout)]],
  },
  eje: {
    nombre: "Eje", papel: "Une las piezas", estado: "Transmite el trabajo",
    texto: `La turbina mueve al compresor a través del eje: se queda con ${fmt(sol.wc / sol.wt * 100, 0)} % de lo que entrega. El resto sale por el eje como potencia útil hacia un generador o una hélice.`,
    datos: [["w꜀ / wₜ", fmt(sol.wc / sol.wt * 100, 1) + " %"], ["w neto", kj(sol.wnet)], ["Potencia (10 kg/s)", fmt(sol.potencia, 2) + " MW"]],
  },
};
const ORDEN_FOCO = ["admision", "compresor", "camara", "turbina", "escape", "eje"];
// Distancia de la cámara a cada pieza (las campanas y el eje son más grandes).
const ESCALA_FOCO = { admision: 1.25, compresor: 1, camara: 1, turbina: 1, escape: 1.25, eje: 1.45 };
let foco = null;
const ficha = $("#foco");
const focoPermitido = () => !libre && actual > 0;

function pintarFicha(n) {
  const f = FICHAS[n];
  ficha.innerHTML = `
    <p class="foco-estado">${f.estado}</p>
    <h2 class="foco-nombre">${f.nombre}</h2>
    <p class="foco-papel">${f.papel}</p>
    <p class="foco-texto">${f.texto}</p>
    <dl class="foco-datos">${f.datos.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join("")}</dl>
    <ol class="foco-orden">${ORDEN_FOCO.map(m => `<li class="${m === n ? "aqui" : ""}">${FICHAS[m].nombre.split(" ")[0]}</li>`).join("")}</ol>`;
}

function enfocar(n) {
  if (!FICHAS[n] || !focoPermitido()) return;
  const primera = !foco;
  foco = n;
  if ((turbina.explosion ?? 0) !== 1) turbina.explotar(1, dur(1.2));
  turbina.aislar([n], dur(0.7));
  turbina.resaltar([n], resalte(PASOS[actual]), 0.22, dur(0.7));
  // Posición final de la pieza ya separada.
  const [ex, ey, ez] = EXPLOSION[n];
  const a = { x: CENTRO_PIEZA[n] + ex, y: ey, z: ez };
  const e = ESCALA_FOCO[n];
  gsap.to(vista, { px: a.x + 3.4 * e, py: a.y + 2.8 * e, pz: a.z + 12 * e, ox: a.x, oy: a.y, oz: a.z, dx: -0.2, dy: 0.02, duration: dur(1.4), ease: "power3.inOut", overwrite: true });
  escenario.classList.add("en-foco");
  gsap.to(ficha, { opacity: 0, x: 24, duration: primera ? 0 : dur(0.25), overwrite: true, onComplete: () => {
    pintarFicha(n);
    ficha.hidden = false;
    gsap.fromTo(ficha, { opacity: 0, x: 24 }, { opacity: 1, x: 0, duration: dur(0.7), delay: primera ? dur(0.5) : 0, ease: "power3.out" });
  } });
  remoto.notificar();
}

function salirFoco(animar = true) {
  if (!foco) return;
  foco = null;
  gsap.killTweensOf(ficha);
  gsap.to(ficha, { opacity: 0, duration: animar ? dur(0.35) : 0, onComplete: () => { ficha.hidden = true; } });
  escenario.classList.remove("en-foco");
  if (!animar) { remoto.notificar(); return; }
  const p = PASOS[actual];
  turbina.aislar(p.piezas ?? null, dur(0.8));
  turbina.resaltar(p.piezas?.length ? p.piezas : null, resalte(p), 0.28, dur(0.8));
  if ((turbina.explosion ?? 0) !== (p.explosion ?? 0)) turbina.explotar(p.explosion ?? 0, dur(1.2));
  volar(p.camara, 1.3);
  remoto.notificar();
}

// En foco, siguiente y anterior recorren las piezas en el orden del aire; al salir del extremo vuelve a la vista general.
function pasoFoco(delta) {
  const i = ORDEN_FOCO.indexOf(foco) + delta;
  if (i < 0 || i >= ORDEN_FOCO.length) salirFoco(); else enfocar(ORDEN_FOCO[i]);
}

// ---------- Modo libre ----------
function alternarLibre() {
  libre = !libre;
  $("#libre").hidden = !libre;
  if (libre) {
    gsap.killTweensOf(vista);
    controles.target.set(vista.ox, vista.oy, vista.oz);
    vista.dx = 0; vista.dy = 0;
    controles.enabled = true;
    turbina.aislar(null);
    gsap.to([".diapo.activa", "#etiquetas"], { opacity: 0, duration: dur(0.5) });
  } else {
    controles.enabled = false;
    gsap.to([".diapo.activa", "#etiquetas"], { opacity: 1, duration: dur(0.5) });
    Object.assign(vista, { px: camara.position.x, py: camara.position.y, pz: camara.position.z,
      ox: controles.target.x, oy: controles.target.y, oz: controles.target.z });
    const p = PASOS[actual];
    if ((turbina.explosion ?? 0) !== (p.explosion ?? 0)) alternarExplosion();
    volar(p.camara, 1.4);
    turbina.aislar(p.piezas ?? null);
  }
}
function alternarExplosion() {
  turbina.explotar(turbina.explosion ? 0 : 1, dur(1.6));
  $("#libre [data-accion=armar]").textContent = turbina.explosion ? "Armar" : "Desarmar";
}

// ---------- Índice ----------
const indice = $("#indice");
$("ol", indice).innerHTML = SECCIONES.map((s, i) =>
  `<li><button type="button" data-seccion="${i}"><span class="num">${i}</span>${s.nombre}<span class="tiempo">${s.tiempo}</span></button></li>`).join("");
function alternarIndice(abrir = indice.hidden) {
  indice.hidden = !abrir;
  if (abrir) {
    const sec = PASOS[actual]?.sec ?? 0;
    indice.querySelectorAll("button").forEach((b, i) => b.classList.toggle("aqui", i === sec));
    $(`button[data-seccion="${sec}"]`, indice)?.focus();
  }
}

// ---------- Entrada ----------
function alternarMovimiento() {
  reducido = !reducido;
  document.body.classList.toggle("reducido", reducido);
  $("[data-accion=movimiento]").setAttribute("aria-pressed", String(reducido));
}
document.body.classList.toggle("reducido", reducido);
$("[data-accion=movimiento]").setAttribute("aria-pressed", String(reducido));

const ACCIONES = {
  anterior: () => foco ? pasoFoco(-1) : ir(actual - 1),
  siguiente: () => foco ? pasoFoco(1) : ir(actual + 1),
  indice: () => alternarIndice(),
  libre: alternarLibre,
  armar: alternarExplosion,
  movimiento: alternarMovimiento,
  remoto: () => alternarRemoto(),
  pantalla: () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(),
};

escenario.addEventListener("click", e => {
  const boton = e.target.closest("button[data-accion]");
  if (boton) { ACCIONES[boton.dataset.accion](); return; }
  const seccion = e.target.closest("button[data-seccion]");
  if (seccion) { alternarIndice(false); ir(primerPaso(Number(seccion.dataset.seccion))); return; }
  if (!panelRemoto.hidden) { if (!e.target.closest(".remoto-caja")) alternarRemoto(false); return; }
  const etiqueta = e.target.closest(".etiqueta-3d[data-pieza]");
  if (etiqueta && !libre) { enfocar(etiqueta.dataset.pieza); return; }
  if (foco && !e.target.closest("button")) { pasoFoco(1); return; }
  if (libre || !indice.hidden || e.target.closest("button, a, input, label, .indice, .simulador")) return;
  ir(actual + 1);
});

addEventListener("keydown", e => {
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  const k = e.key;
  if (!indice.hidden && k !== "Escape" && k.toLowerCase() !== "i") return;
  if (!panelRemoto.hidden && k !== "Escape" && k.toLowerCase() !== "r") return;
  const enControl = e.target instanceof HTMLInputElement;
  if (enControl && ["ArrowRight", "ArrowLeft", "ArrowUp", "ArrowDown", "Home", "End"].includes(k)) return;
  if (["ArrowRight", "PageDown", " ", "Enter"].includes(k)) { e.preventDefault(); if (!libre) ACCIONES.siguiente(); }
  else if (["ArrowLeft", "PageUp", "Backspace"].includes(k)) { e.preventDefault(); if (!libre) ACCIONES.anterior(); }
  else if (/^[1-6]$/.test(k) && focoPermitido()) enfocar(ORDEN_FOCO[Number(k) - 1]);
  else if (k === "0" && foco) salirFoco();
  else if (k === "Home") ir(0);
  else if (k === "End") ir(PASOS.length - 1);
  else if (k.toLowerCase() === "i") alternarIndice();
  else if (k.toLowerCase() === "f") ACCIONES.pantalla();
  else if (k.toLowerCase() === "m") alternarMovimiento();
  else if (k.toLowerCase() === "l") { if (foco) salirFoco(); alternarLibre(); }
  else if (k.toLowerCase() === "e" && libre) alternarExplosion();
  else if (k.toLowerCase() === "r") alternarRemoto();
  else if (k === "Escape") { if (!panelRemoto.hidden) alternarRemoto(false); else if (!indice.hidden) alternarIndice(false); else if (foco) salirFoco(); else if (libre) alternarLibre(); }
});

// ---------- Control remoto ----------
const panelRemoto = $("#remoto");
function pintarRemoto() {
  const n = remoto.conectados();
  $("#remoto-codigo").textContent = remoto.codigoSala() ?? "…";
  $("#remoto-enlace").textContent = remoto.listo() ? remoto.enlaceControl() : "Conectando…";
  $("#remoto-estado").textContent = !remoto.listo() ? "Preparando la sala…"
    : n ? `${n === 1 ? "Un teléfono conectado" : n + " teléfonos conectados"}` : "Esperando al teléfono";
  $("[data-accion=remoto]").classList.toggle("enlazado", n > 0);
}
async function alternarRemoto(abrir = panelRemoto.hidden) {
  panelRemoto.hidden = !abrir;
  if (abrir) {
    pintarRemoto();
    if (remoto.listo()) remoto.dibujarQR($("#remoto-qr")).catch(() => { $("#remoto-qr").textContent = "No se pudo dibujar el QR."; });
  }
}
remoto.iniciar({
  estado: () => {
    const p = PASOS[actual] ?? {};
    return {
      paso: actual, total: PASOS.length, sec: p.sec ?? 0,
      seccion: SECCIONES[p.sec ?? 0]?.nombre ?? "",
      titulo: p.titulo ?? p.corto ?? p.proceso ?? "",
      secciones: SECCIONES.map(s => ({ nombre: s.nombre, tiempo: s.tiempo })),
      libre, reducido, foco,
      piezas: focoPermitido() ? ORDEN_FOCO.map(id => ({ id, nombre: FICHAS[id].nombre })) : null,
      explosion: foco ? 1 : (libre ? turbina.explosion ?? 0 : p.explosion ?? 0),
      aislar: foco ? [foco] : (libre ? null : p.piezas ?? null),
    };
  },
  accion: m => {
    if (m.tipo === "seccion") { alternarIndice(false); ir(primerPaso(Number(m.seccion))); return; }
    if (m.tipo === "paso") { ir(Number(m.paso)); return; }
    if (m.tipo === "pieza") { alternarRemoto(false); if (m.pieza) enfocar(m.pieza); else salirFoco(); return; }
    if (m.tipo === "orbita") { orbitaRemota(m); return; }
    if (m.tipo === "puntero") { punteroRemoto(m.punto); return; }
    if (m.tipo === "marca") { marcaRemota(m.punto); return; }
    const a = m.accion;
    if (a === "siguiente" || a === "anterior") { if (libre) alternarLibre(); if (!indice.hidden) alternarIndice(false); alternarRemoto(false); }
    if (a === "libre" && foco) salirFoco(false);
    if (a === "centrar") { centrar(); return; }
    if (a === "inicio") ir(0);
    else if (a === "fin") ir(PASOS.length - 1);
    else if (a === "armar" && !libre) return;
    else if (a in ACCIONES && a !== "pantalla" && a !== "remoto") ACCIONES[a]();
    remoto.notificar();
  },
  cambio: () => {
    pintarRemoto();
    if (!panelRemoto.hidden && remoto.listo() && !$("#remoto-qr svg")) remoto.dibujarQR($("#remoto-qr")).catch(() => {});
    if (remoto.conectados() > 0 && !panelRemoto.hidden) setTimeout(() => alternarRemoto(false), 900);
  },
});

// ---------- Mando 3D: el teléfono gira la cámara, señala y toca piezas ----------
const capaMando = document.createElement("div");
capaMando.id = "mando";
capaMando.setAttribute("aria-hidden", "true");
capaMando.innerHTML = `<div class="mando-puntero" hidden></div><div class="mando-aviso"><span></span>Mando</div>`;
capaEtiquetas.after(capaMando);
const punteroEl = $(".mando-puntero", capaMando), avisoMando = $(".mando-aviso", capaMando);
let punteroMundo = null, avisoHasta = 0, ultimaOrbita = 0;
const aPantalla = v => { proyeccion.copy(v).project(camara); return { x: (proyeccion.x + 1) / 2 * 1920, y: (1 - proyeccion.y) / 2 * 1080 }; };

function avisar(texto) {
  avisoMando.lastChild.textContent = texto;
  avisoMando.classList.add("visible");
  avisoHasta = performance.now() + 1400;
}

// Cámara absoluta enviada por el teléfono (mismas coordenadas del mundo).
function orbitaRemota({ p: [px, py, pz], o: [ox, oy, oz] }) {
  ultimaOrbita = performance.now();
  avisar("Mando · girando");
  if (libre) {
    camara.position.set(px, py, pz);
    controles.target.set(ox, oy, oz);
    return;
  }
  if (linea && linea.isActive()) linea.progress(1);
  gsap.to(vista, { px, py, pz, ox, oy, oz, duration: 0.16, ease: "power1.out", overwrite: true });
}

function punteroRemoto(punto) {
  punteroMundo = punto ? new THREE.Vector3(...punto) : null;
  punteroEl.hidden = !punteroMundo;
  if (punteroMundo) avisar("Mando · señalando");
}

function marcaRemota(punto) {
  if (!punto) return;
  const { x, y } = aPantalla(new THREE.Vector3(...punto));
  const onda = document.createElement("div");
  onda.className = "mando-onda";
  onda.style.transform = `translate(${x}px, ${y}px)`;
  capaMando.appendChild(onda);
  gsap.fromTo(onda, { scale: 0.2, opacity: 1 }, { scale: 2.6, opacity: 0, duration: 0.9, ease: "power2.out", onComplete: () => onda.remove() });
}

// Vuelve al encuadre de la diapositiva.
function centrar() {
  if (foco) { salirFoco(); return; }
  if (libre) alternarLibre();
  volar(PASOS[actual].camara, 1.2);
}

// Envía la cámara al teléfono para que su modelo muestre lo mismo (unas 12 veces por segundo).
let ultimoEnvio = 0, firmaCamara = "";
function enviarCamara(ahora) {
  if (!remoto.conectados() || ahora - ultimoEnvio < 80 || ahora - ultimaOrbita < 700) return;
  ultimoEnvio = ahora;
  const o = libre ? controles.target : { x: vista.ox, y: vista.oy, z: vista.oz };
  const datos = [camara.position.x, camara.position.y, camara.position.z, o.x, o.y, o.z].map(v => Math.round(v * 100) / 100);
  const firma = datos.join();
  if (firma === firmaCamara) return;
  firmaCamara = firma;
  remoto.difundir({ tipo: "camara", p: datos.slice(0, 3), o: datos.slice(3) });
}

function cuadroMando(ahora) {
  if (punteroMundo) {
    const { x, y } = aPantalla(punteroMundo);
    punteroEl.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
  }
  if (avisoHasta && ahora > avisoHasta) { avisoMando.classList.remove("visible"); avisoHasta = 0; }
  enviarCamara(ahora);
}

// ---------- Bucle ----------
const reloj = new THREE.Clock();
let muestras = 0, acumulado = 0, medido = false;
renderer.setAnimationLoop(() => {
  const dt = Math.min(reloj.getDelta(), 0.05);
  const t = reloj.elapsedTime;
  if (!reducido) { turbina.girar(dt, giro.v * velocidadRotor); turbina.animarCristales(t); }
  // La llama parpadea alrededor de su intensidad base.
  turbina.luzCamara.intensity = llama.v * (reducido ? 1 : 1 + 0.16 * Math.sin(t * 13.1) * Math.sin(t * 7.7) + 0.08 * Math.sin(t * 23.3));
  tiempoVista = t;
  flujo.actualizar(reducido ? 0 : dt);
  fondo.cuadro(dt, t, reducido);
  aplicarVista();
  if (libre) controles.update();
  camara.updateMatrixWorld();
  moverEtiquetas();
  cuadroMando(performance.now());
  renderer.render(escena, camara);
  // Calidad adaptable: si la computadora no sostiene ~40 cuadros por segundo, baja la resolución y las partículas.
  if (!medido && t > 1.5) {
    muestras++; acumulado += dt;
    if (muestras === 180) {
      medido = true;
      if (muestras / acumulado < 40) { calidad = 0.75; flujo.limitar(1400); ajustar(); }
    }
  }
});

ir(0);
