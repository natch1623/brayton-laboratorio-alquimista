// Láminas ilustrativas de cada sección (SVG y HTML). Los valores salen del motor.
// Convención de animación: los elementos con clase "t" se trazan (pathLength = 1)
// y los que tienen clase "a" aparecen con un fundido.
import { resolver, fmt, REF } from "./termo.js";

const ideal = resolver();
const real = resolver(REF.rp, 0.85, 0.9);
const coma = (x, d = 2) => fmt(x, d);

export function revelar(raiz, duracion = 1.6, retraso = 0) {
  const tl = gsap.timeline({ delay: retraso, onComplete: () => raiz.classList.add("vivo") });
  raiz.classList.remove("vivo");
  const trazos = raiz.querySelectorAll(".t");
  const apariciones = [...raiz.querySelectorAll(".a")].filter(n => !n.classList.contains("linea"));
  const lineas = raiz.querySelectorAll(".linea.a");
  const pergamino = raiz.querySelector(".pergamino");
  if (pergamino) tl.fromTo(pergamino, { clipPath: "inset(0 0 100% 0)" }, { clipPath: "inset(0 0 0% 0)", duration: 0.7, ease: "power3.inOut" }, 0);
  if (trazos.length) tl.fromTo(trazos, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: duracion, ease: "power2.inOut", stagger: 0.1 }, 0);
  if (apariciones.length) tl.fromTo(apariciones, { opacity: 0, y: 10, filter: "blur(4px)" }, { opacity: 1, y: 0, filter: "blur(0px)", duration: 0.7, ease: "power2.out", stagger: 0.09 }, duracion * 0.3);
  // Las fórmulas se escriben de izquierda a derecha, como tinta.
  if (lineas.length) tl.fromTo(lineas, { opacity: 1, clipPath: "inset(-20% 100% -20% 0)" }, { clipPath: "inset(-20% 0% -20% 0)", duration: 0.9, ease: "power2.inOut", stagger: 0.35 }, 0.45);
  return tl;
}

export function mostrarYa(raiz) {
  gsap.set(raiz.querySelectorAll(".t"), { strokeDashoffset: 0 });
  gsap.set(raiz.querySelectorAll(".a"), { opacity: 1, y: 0, filter: "none", clipPath: "none" });
  gsap.set(raiz.querySelectorAll(".pergamino"), { clipPath: "none" });
  raiz.classList.add("vivo");
}

const flecha = (x1, y1, x2, y2, clase = "") => {
  const ang = Math.atan2(y2 - y1, x2 - x1);
  const p = (d, g) => `${(x2 - d * Math.cos(ang + g)).toFixed(1)},${(y2 - d * Math.sin(ang + g)).toFixed(1)}`;
  return `<path class="t flujo ${clase}" pathLength="1" d="M${x1} ${y1} L${x2} ${y2}"/>` +
    `<polygon class="a punta ${clase}" points="${x2},${y2} ${p(18, 0.4)} ${p(18, -0.4)}"/>`;
};

// ---------- Sección 1 ----------
export function energia() {
  const nodo = (x, y, r, linea1, linea2, clase) =>
    `<circle class="t ${clase}" pathLength="1" cx="${x}" cy="${y}" r="${r}"/>` +
    `<circle class="t fino" pathLength="1" cx="${x}" cy="${y}" r="${r - 12}"/>` +
    `<text class="a rotulo" x="${x}" y="${y - 6}">${linea1}</text><text class="a rotulo" x="${x}" y="${y + 30}">${linea2}</text>`;
  return `<svg class="lamina-svg" viewBox="0 0 800 780" role="img" aria-label="La energía química del combustible pasa al gas caliente y de ahí a trabajo de eje y calor al ambiente">
    ${nodo(400, 120, 104, "Energía química", "del combustible", "oro")}
    ${nodo(400, 370, 104, "Energía del", "gas caliente", "ambar")}
    ${nodo(190, 610, 96, "Trabajo", "de eje", "oro")}
    ${nodo(610, 610, 96, "Calor al", "ambiente", "frio")}
    ${flecha(400, 226, 400, 262, "oro")}
    ${flecha(330, 448, 248, 520, "oro")}
    ${flecha(470, 448, 552, 520, "frio")}
    <text class="a nota" x="400" y="770">La energía no se crea ni se destruye: cambia de forma.</text>
  </svg>`;
}

export function carnot() {
  const etaC = 1 - REF.t1 / REF.t3;
  const barras = [["Carnot entre 300 K y 1400 K", etaC, "oro"], ["Brayton ideal", ideal.eta, "ambar"], ["Brayton real", real.eta, "carmesi"]];
  const rayos = Array.from({ length: 12 }, (_, k) => {
    const a = k * Math.PI / 6;
    return `<path class="t ambar" pathLength="1" d="M${170 + 100 * Math.cos(a)} ${210 + 100 * Math.sin(a)} L${170 + 130 * Math.cos(a)} ${210 + 130 * Math.sin(a)}"/>`;
  }).join("");
  // Foco frío: cristal de hielo de seis brazos con horquillas, en espejo del sol.
  const cristales = Array.from({ length: 6 }, (_, k) => {
    const a = k * Math.PI / 3 - Math.PI / 2, c = Math.cos(a), s = Math.sin(a);
    const P = r => [630 + r * c, 210 + r * s];
    const [x0, y0] = P(96), [x1, y1] = P(134), [xm, ym] = P(116);
    const h = (g) => `M${xm.toFixed(1)} ${ym.toFixed(1)} L${(xm + 14 * Math.cos(a + g)).toFixed(1)} ${(ym + 14 * Math.sin(a + g)).toFixed(1)}`;
    return `<path class="t frio" pathLength="1" d="M${x0.toFixed(1)} ${y0.toFixed(1)} L${x1.toFixed(1)} ${y1.toFixed(1)} ${h(0.7)} ${h(-0.7)}"/>`;
  }).join("");
  return `<svg class="lamina-svg" viewBox="0 0 800 720" role="img" aria-label="Límite de Carnot entre los depósitos de 1400 K y 300 K comparado con el ciclo Brayton">
    <circle class="t ambar" pathLength="1" cx="170" cy="210" r="82"/>${rayos}
    <text class="a rotulo" x="170" y="218">T<tspan baseline-shift="sub" font-size="70%">H</tspan> = 1400 K</text>
    <circle class="t frio" pathLength="1" cx="630" cy="210" r="82"/>${cristales}
    <text class="a rotulo" x="630" y="218">T<tspan baseline-shift="sub" font-size="70%">L</tspan> = 300 K</text>
    ${flecha(262, 210, 538, 210, "oro")}
    <text class="a etiqueta-c" x="170" y="388">foco caliente</text><text class="a etiqueta-c" x="630" y="388">foco frío</text>
    <text class="a rotulo" x="405" y="190">máquina térmica</text>
    ${barras.map(([nombre, v, clase], i) => `
      <text class="a etiqueta" x="40" y="${470 + i * 86}">${nombre}</text>
      <rect class="barra-fondo" x="40" y="${484 + i * 86}" width="600" height="22"/>
      <rect class="barra ${clase}" data-ancho="${(600 * v).toFixed(1)}" x="40" y="${484 + i * 86}" width="0" height="22"/>
      <text class="a valor" x="${660}" y="${503 + i * 86}">${coma(v * 100)} %</text>`).join("")}
  </svg>`;
}

// ---------- Sección 4 ----------
export function barrasTrabajo() {
  const fila = (nombre, s) => `
    <div class="fila-barra">
      <p class="a">${nombre}</p>
      <div class="pista"><div class="segmento compresor" data-ancho="${s.wc / s.wt * 100}"></div><div class="segmento neto" data-ancho="${s.wnet / s.wt * 100}"></div></div>
      <p class="a cifras">El compresor toma <b>${coma(s.wc / s.wt * 100)} %</b> del trabajo de la turbina; η = <b>${coma(s.eta * 100)} %</b></p>
    </div>`;
  return `<div class="barras-trabajo">
    ${fila("Ideal", ideal)}${fila("Con η<sub>c</sub> = 0,85 y η<sub>t</sub> = 0,90", real)}
    <p class="a leyenda-barras"><span class="muestra-c"></span><span>Consumo del compresor</span> <span class="muestra-n"></span><span>Trabajo neto en el eje</span></p>
  </div>`;
}

export function animarBarras(raiz, duracion = 1.4) {
  const tl = gsap.timeline();
  raiz.querySelectorAll("[data-ancho]").forEach((b, i) => {
    const prop = b.tagName === "rect" ? { attr: { width: b.dataset.ancho } } : { width: b.dataset.ancho + "%" };
    tl.to(b, { ...prop, duration: duracion, ease: "power3.out" }, 0.2 + i * 0.15);
  });
  return tl;
}

// ---------- Sección 5 ----------
export function curvaRp() {
  const W = 760, H = 470, m = { l: 92, r: 80, t: 40, b: 70 };
  const px = x => m.l + x / 24 * (W - m.l - m.r);
  const py = y => H - m.b - y / 450 * (H - m.t - m.b);
  const pe = y => H - m.b - y / 75 * (H - m.t - m.b);
  const rps = Array.from({ length: 116 }, (_, i) => 1 + i * 0.2);
  const w = rps.map(r => `${px(r).toFixed(1)},${py(resolver(r).wnet).toFixed(1)}`).join(" ");
  const e = rps.map(r => `${px(r).toFixed(1)},${pe(resolver(r).eta * 100).toFixed(1)}`).join(" ");
  const rpMax = (REF.t3 / REF.t1) ** (REF.gamma / (2 * (REF.gamma - 1)));
  const rejilla = [0, 150, 300, 450].map(y => `<line class="rej" x1="${m.l}" x2="${W - m.r}" y1="${py(y)}" y2="${py(y)}"/><text class="tick" x="${m.l - 12}" y="${py(y) + 7}" text-anchor="end">${y}</text><text class="tick" x="${W - m.r + 12}" y="${py(y) + 7}">${y / 6}</text>`).join("") +
    [0, 4, 8, 12, 16, 20, 24].map(x => `<line class="rej" x1="${px(x)}" x2="${px(x)}" y1="${m.t}" y2="${H - m.b}"/><text class="tick" x="${px(x)}" y="${H - m.b + 30}" text-anchor="middle">${x}</text>`).join("");
  const marca = (x, txt, dy) => `<line class="t marca" pathLength="1" x1="${px(x)}" x2="${px(x)}" y1="${H - m.b}" y2="${m.t}"/><text class="a rotulo-izq" x="${px(x) + 8}" y="${m.t + dy}">${txt}</text>`;
  return `<svg class="lamina-svg grafica" viewBox="0 0 ${W} ${H}" role="img" aria-label="Trabajo neto y eficiencia del ciclo ideal frente a la relación de compresión">
    ${rejilla}
    <text class="eje-n" x="4" y="26" text-anchor="start">w<tspan baseline-shift="sub" font-size="70%">net</tspan> (kJ/kg)</text>
    <text class="eje-n" x="${W - m.r + 12}" y="26">η (%)</text>
    <text class="eje-n" x="${W - m.r}" y="${H - 8}" text-anchor="end">r<tspan baseline-shift="sub" font-size="70%">p</tspan></text>
    <polyline class="t curva-w" pathLength="1" points="${w}"/>
    <polyline class="t curva-e" pathLength="1" points="${e}"/>
    ${marca(REF.rp, "r<tspan baseline-shift='sub' font-size='70%'>p</tspan> = 8", 26)}
    ${marca(rpMax, "máx. w<tspan baseline-shift='sub' font-size='70%'>net</tspan> en r<tspan baseline-shift='sub' font-size='70%'>p</tspan> = " + coma(rpMax, 1), H - m.t - m.b - 14)}
    <circle class="a punto-max" cx="${px(rpMax)}" cy="${py(resolver(rpMax).wnet)}" r="8"/>
    <text class="a rotulo-izq w" x="${px(21)}" y="${py(resolver(21).wnet) - 16}">w<tspan baseline-shift="sub" font-size="70%">net</tspan></text>
    <text class="a rotulo-izq e" x="${px(20.5)}" y="${pe(resolver(20.5).eta * 100) + 34}">η</text>
  </svg>`;
}

export function combinado() {
  return `<svg class="lamina-svg" viewBox="0 0 800 560" role="img" aria-label="Ciclo combinado: el escape del ciclo Brayton alimenta un ciclo de vapor">
    <circle class="t oro" pathLength="1" cx="210" cy="250" r="160"/>
    <circle class="t fino" pathLength="1" cx="210" cy="250" r="146"/>
    <text class="a rotulo" x="210" y="240">Ciclo Brayton</text><text class="a rotulo suave" x="210" y="276">gas</text>
    <circle class="t frio" pathLength="1" cx="600" cy="250" r="160"/>
    <circle class="t fino" pathLength="1" cx="600" cy="250" r="146"/>
    <text class="a rotulo" x="600" y="240">Ciclo de vapor</text><text class="a rotulo suave" x="600" y="276">Rankine</text>
    ${flecha(370, 250, 440, 250, "ambar")}
    <text class="a etiqueta-c" x="405" y="218">escape</text>
    ${flecha(210, 410, 210, 480, "oro")}<text class="a etiqueta-c" x="210" y="520">trabajo del gas</text>
    ${flecha(600, 410, 600, 480, "oro")}<text class="a etiqueta-c" x="600" y="520">trabajo del vapor</text>
  </svg>`;
}

// ---------- Sección 6: constelaciones ----------
// Cada figura: estrellas [x, y, magnitud] (1 brillante, 2 media, 3 tenue) relativas a su centro,
// trazos principales en el orden en que se dibujan y trazos guía (más finos y punteados).
const FIGURAS = {
  // Generador: estator, rotor con radios, eje que llega desde la turbina y un rayo de salida.
  generacion: { centro: [1010, 300],
    estrellas: [[0, -105, 1], [74, -74, 2], [105, 0, 2], [74, 74, 2], [0, 105, 1], [-74, 74, 2], [-105, 0, 2], [-74, -74, 2],
      [0, 0, 1], [0, -48, 3], [42, 24, 3], [-42, 24, 3],
      [-270, -60, 2], [-270, 60, 2], [-190, 28, 3], [-190, -28, 3], [-190, 0, 3],
      [140, -95, 2], [200, -15, 3], [165, -5, 3], [245, 95, 1]],
    lineas: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 0], [8, 9], [8, 10], [8, 11],
      [12, 13], [13, 14], [14, 15], [15, 12], [16, 6], [17, 18], [18, 19], [19, 20]],
    guias: [[9, 0], [10, 3], [11, 5]] },
  // Avión visto desde arriba: fuselaje, alas en flecha, motores bajo las alas y cola.
  aviacion: { centro: [1580, 290],
    estrellas: [[250, 0, 1], [180, 0, 3], [70, 0, 2], [-40, 0, 3], [-150, 0, 3], [-210, 0, 2],
      [-70, -170, 1], [-100, -160, 3], [-70, 170, 1], [-100, 160, 3],
      [-225, -70, 2], [-240, -62, 3], [-225, 70, 2], [-240, 62, 3],
      [10, -80, 2], [10, 80, 2]],
    lineas: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [2, 6], [6, 7], [7, 3], [2, 8], [8, 9], [9, 3],
      [4, 10], [10, 11], [11, 5], [4, 12], [12, 13], [13, 5]],
    guias: [[14, 2], [14, 3], [15, 2], [15, 3]] },
  // Barco de lado: casco con proa, puente, chimenea, hélice y oleaje.
  naval: { centro: [1010, 740],
    estrellas: [[-230, -20, 2], [200, -20, 2], [270, -55, 1], [180, 55, 2], [-190, 55, 2],
      [-90, -20, 3], [-90, -80, 2], [30, -80, 2], [50, -20, 3], [-50, -80, 3], [-45, -135, 1], [-5, -135, 3], [-5, -80, 3],
      [-230, 70, 3], [-260, 50, 2], [-260, 90, 2],
      [-280, 105, 3], [-140, 95, 3], [0, 108, 3], [140, 95, 3], [280, 105, 3]],
    lineas: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [5, 6], [6, 7], [7, 8], [9, 10], [10, 11], [11, 12], [4, 13], [13, 14], [13, 15]],
    guias: [[16, 17], [17, 18], [18, 19], [19, 20]] },
  // Planta: chimenea con humo, nave con techo en sierra y base.
  industria: { centro: [1580, 760],
    estrellas: [[-220, 90, 2], [220, 90, 2], [220, -30, 2], [150, -70, 1], [150, -30, 3], [80, -70, 2], [80, -30, 3], [10, -70, 2], [10, 90, 3],
      [-90, 90, 3], [-110, -150, 2], [-150, -150, 2], [-170, 90, 3],
      [-115, -195, 3], [-85, -230, 3], [-40, -250, 2], [15, -255, 3],
      [40, 20, 3], [110, 20, 3], [180, 20, 3]],
    lineas: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [12, 11], [11, 10], [10, 9]],
    guias: [[11, 13], [13, 14], [14, 15], [15, 16], [17, 18], [18, 19]] },
};
export const NOMBRES_FIGURA = { generacion: "Generación eléctrica", aviacion: "Aviación", naval: "Propulsión naval", industria: "Industria" };

// Azar con semilla, para que el cielo sea el mismo en cada ensayo.
function semilla(texto) {
  let h = [...texto].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  return () => ((h = (h * 1664525 + 1013904223) >>> 0) / 4294967296);
}

export function cielo() {
  const R = { 1: 6.5, 2: 4.2, 3: 2.6 };
  const figura = (clave, f) => {
    const [cx, cy] = f.centro;
    const azar = semilla(clave);
    const pt = i => [cx + f.estrellas[i][0], cy + f.estrellas[i][1]];
    const trazo = ([a, b], clase) => { const [x1, y1] = pt(a), [x2, y2] = pt(b); return `<path class="t ${clase}" pathLength="1" d="M${x1} ${y1} L${x2} ${y2}"/>`; };
    // Nebulosa tenue y estrellas de campo alrededor de la figura.
    const nebulosa = `<ellipse class="nebulosa" cx="${cx}" cy="${cy}" rx="${250 + azar() * 40}" ry="${170 + azar() * 30}" transform="rotate(${-20 + azar() * 40} ${cx} ${cy})"/>`;
    const campo = Array.from({ length: 26 }, () => {
      const a = azar() * Math.PI * 2, d = 60 + azar() * 260;
      return `<circle class="campo" cx="${(cx + Math.cos(a) * d * 1.2).toFixed(1)}" cy="${(cy + Math.sin(a) * d * 0.75).toFixed(1)}" r="${(0.8 + azar() * 1.4).toFixed(1)}" style="animation-delay:${(-azar() * 4).toFixed(2)}s"/>`;
    }).join("");
    const guias = (f.guias || []).map(par => trazo(par, "enlace guia")).join("");
    const lineas = f.lineas.map(par => trazo(par, "enlace")).join("");
    const estrellas = f.estrellas.map(([x, y, m], i) => {
      const ex = cx + x, ey = cy + y, r = R[m];
      const retraso = `style="animation-delay:${(-(i * 0.37) % 3).toFixed(2)}s"`;
      if (m !== 1) return `<circle class="estrella m${m}" cx="${ex}" cy="${ey}" r="${r}" ${retraso}/>`;
      // Las brillantes llevan halo y destello en cruz.
      return `<g class="brillante" ${retraso}><circle class="halo" cx="${ex}" cy="${ey}" r="${r * 3.2}"/>
        <path class="destello" d="M${ex - 26} ${ey} L${ex + 26} ${ey} M${ex} ${ey - 26} L${ex} ${ey + 26} M${ex - 9} ${ey - 9} L${ex + 9} ${ey + 9} M${ex - 9} ${ey + 9} L${ex + 9} ${ey - 9}"/>
        <circle class="estrella m1" cx="${ex}" cy="${ey}" r="${r}"/></g>`;
    }).join("");
    const ny = cy + 205, ancho = NOMBRES_FIGURA[clave].length * 6.6 + 22;
    const nombre = `<g class="rotulo-figura">
      <path class="filete" d="M${cx - ancho - 60} ${ny - 10} L${cx - ancho} ${ny - 10} M${cx + ancho} ${ny - 10} L${cx + ancho + 60} ${ny - 10}"/>
      <rect class="rombo" x="${cx - ancho - 4}" y="${ny - 14}" width="8" height="8" transform="rotate(45 ${cx - ancho} ${ny - 10})"/>
      <rect class="rombo" x="${cx + ancho - 4}" y="${ny - 14}" width="8" height="8" transform="rotate(45 ${cx + ancho} ${ny - 10})"/>
      <text class="nombre-figura" x="${cx}" y="${ny}">${NOMBRES_FIGURA[clave]}</text></g>`;
    return `<g class="figura" data-figura="${clave}">${nebulosa}${campo}${guias}${lineas}${estrellas}${nombre}</g>`;
  };
  // Retícula celeste muy tenue: paralelos y meridianos que convergen hacia la máquina.
  const reticula = [
    ...[260, 420, 600].map(r => `<ellipse class="paralelo" cx="1290" cy="515" rx="${r * 1.25}" ry="${r * 0.72}"/>`),
    ...Array.from({ length: 12 }, (_, k) => { const a = k * Math.PI / 6; return `<path class="meridiano" d="M${1290 + Math.cos(a) * 190} ${515 + Math.sin(a) * 110} L${1290 + Math.cos(a) * 900} ${515 + Math.sin(a) * 520}"/>`; }),
  ].join("");
  return `<svg class="cielo-svg" viewBox="0 0 1920 1080" role="img" aria-label="Constelaciones de las aplicaciones: generación eléctrica, aviación, propulsión naval e industria">
    <defs>
      <radialGradient id="nebulosa-grad"><stop offset="0" stop-color="#7c8bd9" stop-opacity=".22"/><stop offset=".55" stop-color="#3a4f8f" stop-opacity=".08"/><stop offset="1" stop-color="#0a1a33" stop-opacity="0"/></radialGradient>
      <radialGradient id="halo-grad"><stop offset="0" stop-color="#fff1c4" stop-opacity=".75"/><stop offset=".4" stop-color="#e3c56f" stop-opacity=".22"/><stop offset="1" stop-color="#e3c56f" stop-opacity="0"/></radialGradient>
    </defs>
    <g class="reticula">${reticula}</g>
    <circle class="t orbita" pathLength="1" cx="1290" cy="515" r="150"/>
    <circle class="t orbita fina" pathLength="1" cx="1290" cy="515" r="330"/>
    ${Object.entries(FIGURAS).map(([k, f]) => figura(k, f)).join("")}
  </svg>`;
}

// ---------- Sección 8: círculo final ----------
export function selloFinal() {
  const sellos = [[-263, 263], [-263, -263], [263, -263], [263, 263]].map(([x, y], i) =>
    `<g transform="translate(${x} ${y})"><g class="estado-sello a"><circle r="44"/><text>${i + 1}</text></g></g>`).join("");
  return `<svg class="sello-final" viewBox="-470 -470 940 940" aria-hidden="true">
    <g class="gira">
      <circle class="t grueso" pathLength="1" r="452"/>
      <circle class="t" pathLength="1" r="436"/>
      <g class="a marcas-sello">${Array.from({ length: 72 }, (_, k) => { const a = k * Math.PI / 36, l = k % 6 ? 8 : 18; return `<line x1="${(420 * Math.cos(a)).toFixed(1)}" y1="${(420 * Math.sin(a)).toFixed(1)}" x2="${((420 - l) * Math.cos(a)).toFixed(1)}" y2="${((420 - l) * Math.sin(a)).toFixed(1)}"/>`; }).join("")}</g>
      <polygon class="t fino" pathLength="1" points="0,-372 372,0 0,372 -372,0"/>
    </g>
    <g class="gira-inversa"><circle class="t" pathLength="1" r="372"/><circle class="t fino" pathLength="1" r="262" stroke-dasharray="0.01 0.02"/></g>
    <polygon class="t" pathLength="1" points="-263,263 -263,-263 263,-263 263,263"/>
    ${sellos}
  </svg>`;
}


// ---------- Sección 1: leyes ----------
export function leyes() {
  const motas = Array.from({ length: 48 }, (_, i) => {
    const f = i / 33;
    const x = 470 + f * 300, y = 300 + (Math.sin(i * 12.9898) * 43758.5 % 1) * (14 + f * 190);
    return `<circle class="a mota" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(6 - f * 3).toFixed(1)}"/>`;
  }).join("");
  return `<svg class="lamina-svg" viewBox="0 0 800 620" role="img" aria-label="Primera ley: la energía que entra es igual a la que sale. Segunda ley: la entropía generada nunca es negativa">
    <circle class="t oro" pathLength="1" cx="200" cy="300" r="170"/>
    <circle class="t fino" pathLength="1" cx="200" cy="300" r="154"/>
    <path class="t oro" pathLength="1" d="M48 300 L352 300"/>
    <text class="a rotulo" x="200" y="250">q<tspan baseline-shift="sub" font-size="70%">in</tspan></text>
    <text class="a rotulo" x="200" y="372">w<tspan baseline-shift="sub" font-size="70%">net</tspan> + q<tspan baseline-shift="sub" font-size="70%">out</tspan></text>
    <text class="a etiqueta-c" x="200" y="600">Primera ley: entra = sale</text>
    ${motas}
    ${flecha(450, 540, 770, 540, "frio")}
    <text class="a etiqueta-c" x="615" y="600">Segunda ley: s<tspan baseline-shift="sub" font-size="70%">gen</tspan> ≥ 0</text>
  </svg>`;
}

// ---------- Sección 4: volumen de control ----------
export function balance() {
  const { qin, qout, wc, wt, wnet } = ideal;
  const sub = t => `<tspan baseline-shift="sub" font-size="70%">${t}</tspan>`;
  return `<svg class="lamina-svg" viewBox="0 0 800 640" role="img" aria-label="Balance de energía de la turbina de gas con calor que entra, trabajos y calor rechazado">
    <rect class="t vc" pathLength="1" x="70" y="150" width="660" height="410" rx="8"/>
    <text class="a nota-izq" x="84" y="140">volumen de control</text>
    <polygon class="t frio" pathLength="1" points="120,250 290,290 290,390 120,430"/>
    <rect class="t ambar" pathLength="1" x="320" y="290" width="160" height="100"/>
    <polygon class="t oro" pathLength="1" points="510,290 680,250 680,430 510,390"/>
    <text class="a pieza" x="205" y="345">Compresor</text><text class="a pieza" x="400" y="345">Cámara</text><text class="a pieza" x="595" y="345">Turbina</text>
    <path class="t oro" pathLength="1" d="M180 500 L700 500"/>
    ${flecha(400, 60, 400, 280, "ambar")}<text class="a valor-c" x="420" y="110" text-anchor="start">q${sub("in")} = ${coma(qin)}</text>
    ${flecha(200, 500, 200, 440, "frio")}<text class="a valor-c" x="190" y="540" text-anchor="end">w${sub("c")} = ${coma(wc)}</text>
    ${flecha(600, 440, 600, 494, "oro")}<text class="a valor-c" x="618" y="478" text-anchor="start">w${sub("t")} = ${coma(wt)}</text>
    ${flecha(700, 500, 780, 500, "oro")}<text class="a valor-c" x="728" y="610" text-anchor="middle">w${sub("net")} = ${coma(wnet)}</text>
    ${flecha(690, 270, 760, 200, "frio")}<text class="a valor-c" x="728" y="110" text-anchor="middle">q${sub("out")} = ${coma(qout)}</text>
    ${flecha(0, 340, 112, 340, "frio")}
    <text class="a nota" x="400" y="620">Valores en kJ/kg</text>
  </svg>`;
}

// ---------- Sección 5: tabla de mejoras ----------
export function tablaMejoras() {
  const rpMax = (REF.t3 / REF.t1) ** (REF.gamma / (2 * (REF.gamma - 1)));
  const filas = [
    ["Regeneración", "igual", "sube <small>si T<sub>4</sub> &gt; T<sub>2</sub></small>"],
    ["Interenfriamiento", "sube", "puede bajar <small>sin regeneración</small>"],
    ["Recalentamiento", "sube", "puede bajar <small>sin regeneración</small>"],
    ["Mayor T<sub>3</sub>", "sube", "igual en el ideal <small>sube en el real</small>"],
    ["Mayor r<sub>p</sub>", `sube <small>hasta r<sub>p</sub> ≈ ${coma(rpMax, 1)}</small>`, "sube"],
  ];
  return `<table class="tabla-mejoras">
    <thead><tr><th>Mejora</th><th>Trabajo neto</th><th>Eficiencia</th></tr></thead>
    <tbody>${filas.map(f => `<tr class="a">${f.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody>
  </table>`;
}

export const VALORES = { ideal, real };
