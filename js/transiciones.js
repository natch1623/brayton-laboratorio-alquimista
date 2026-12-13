// Transiciones de entrada a cada sección, ligadas a su fenómeno. Cada una tiene varias capas
// (trazo, brillo, partículas y velo) y devuelve { tl, cambio }: "cambio" es el segundo en
// que la pantalla está cubierta o distraída y conviene intercambiar la escena.
const NS = "http://www.w3.org/2000/svg";
const el = (tag, attrs, parent) => {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  parent.appendChild(n);
  return n;
};
const capa = (padre, brillo = true) => el("g", brillo ? { filter: "url(#brillo)" } : {}, padre);
const uid = p => p + Math.random().toString(36).slice(2, 8);
const rnd = (a, b) => a + Math.random() * (b - a);
const trazo = (g, d, attrs = {}) => el("path", { d, fill: "none", "stroke-linecap": "round", pathLength: 1, "stroke-dasharray": "1 1", "stroke-dashoffset": 1, ...attrs }, g);
const dibujar = (tl, n, dur, t, ease = "power2.inOut") => tl.to(n, { attr: { "stroke-dashoffset": 0 }, duration: dur, ease }, t);

// Destello radial con degradado propio.
function destello(g, x, y, color, r, tl, t, dur = 0.9) {
  const id = uid("d");
  const grad = el("radialGradient", { id }, el("defs", {}, g));
  el("stop", { offset: "0", "stop-color": "#fffaf0", "stop-opacity": 1 }, grad);
  el("stop", { offset: "0.25", "stop-color": color, "stop-opacity": 0.8 }, grad);
  el("stop", { offset: "1", "stop-color": color, "stop-opacity": 0 }, grad);
  const c = el("circle", { cx: x, cy: y, r: 1, fill: `url(#${id})`, opacity: 0 }, g);
  tl.to(c, { attr: { r }, opacity: 1, duration: dur * 0.35, ease: "power3.out" }, t)
    .to(c, { opacity: 0, duration: dur * 0.65, ease: "power1.in" }, t + dur * 0.35);
}

// Chispas que salen disparadas desde un punto.
function chispas(g, x, y, color, n, alcance, tl, t) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const d = alcance * rnd(0.4, 1);
    const largo = rnd(10, 34);
    const l = el("line", { x1: x, y1: y, x2: x, y2: y, stroke: i % 3 ? color : "#fff6dc", "stroke-width": rnd(1.2, 2.6), "stroke-linecap": "round" }, g);
    tl.to(l, {
      attr: { x1: x + Math.cos(a) * (d - largo), y1: y + Math.sin(a) * (d - largo), x2: x + Math.cos(a) * d, y2: y + Math.sin(a) * d },
      opacity: 0, duration: rnd(0.6, 1.1), ease: "expo.out",
    }, t + Math.random() * 0.08);
  }
}

// 1 · Tinta que se derrama desde el círculo de la portada, con borde de oro.
export function tinta(svg, { x, y }, color, acento) {
  const g = capa(svg, false);
  const tl = gsap.timeline({ onComplete: () => g.remove() });
  const f = uid("t");
  const filtro = el("filter", { id: f, x: "-30%", y: "-30%", width: "160%", height: "160%" }, el("defs", {}, g));
  const ruido = el("feTurbulence", { type: "fractalNoise", baseFrequency: "0.011", numOctaves: 3, seed: 7 }, filtro);
  el("feDisplacementMap", { in: "SourceGraphic", scale: 160 }, filtro);
  const oro = capa(svg);

  // El círculo se cierra y se agrieta.
  const anillo = el("circle", { cx: x, cy: y, r: 300, fill: "none", stroke: acento, "stroke-width": 3, pathLength: 1, "stroke-dasharray": "1 1", "stroke-dashoffset": 1 }, oro);
  dibujar(tl, anillo, 0.55, 0, "power2.in");
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * Math.PI * 2 + rnd(-0.2, 0.2);
    let d = `M${x + 300 * Math.cos(a)} ${y + 300 * Math.sin(a)}`;
    let r = 300;
    for (let k = 0; k < 4; k++) { r += rnd(50, 110); const b = a + rnd(-0.14, 0.14); d += ` L${x + r * Math.cos(b)} ${y + r * Math.sin(b)}`; }
    dibujar(tl, trazo(oro, d, { stroke: acento, "stroke-width": rnd(1, 2.4) }), 0.35, 0.5 + i * 0.025, "power3.out");
  }
  destello(oro, x, y, acento, 520, tl, 0.6, 1);
  chispas(oro, x, y, acento, 40, 620, tl, 0.62);

  // Manchas de tinta con un borde dorado que crece por detrás.
  const centros = Array.from({ length: 6 }, (_, i) => {
    const a = i / 6 * Math.PI * 2 + rnd(-0.4, 0.4);
    return [x + Math.cos(a) * rnd(60, 240), y + Math.sin(a) * rnd(60, 200)];
  });
  const borde = el("g", { filter: `url(#${f})` }, g);
  const tintaG = el("g", { filter: `url(#${f})` }, g);
  centros.forEach(([cx, cy], i) => {
    const b = el("circle", { cx, cy, r: 0, fill: "none", stroke: acento, "stroke-width": 7, opacity: 0.9 }, borde);
    const m = el("circle", { cx, cy, r: 0, fill: color }, tintaG);
    const final = rnd(1300, 1700);
    tl.to(b, { attr: { r: final + 30 }, duration: 1.25, ease: "power2.in" }, 0.7 + i * 0.07)
      .to(m, { attr: { r: final }, duration: 1.25, ease: "power2.in" }, 0.72 + i * 0.07);
  });
  tl.to(ruido, { attr: { baseFrequency: 0.0035 }, duration: 1.6 }, 0.7);
  // Gotas que salpican.
  for (let i = 0; i < 34; i++) {
    const a = Math.random() * Math.PI * 2, d = rnd(250, 900);
    const gota = el("circle", { cx: x, cy: y, r: rnd(3, 11), fill: i % 4 ? color : acento }, g);
    tl.to(gota, { attr: { cx: x + Math.cos(a) * d, cy: y + Math.sin(a) * d + rnd(0, 120) }, duration: rnd(0.7, 1.1), ease: "power3.out" }, 0.75 + Math.random() * 0.2)
      .to(gota, { attr: { r: 0 }, duration: 0.4 }, ">-0.2");
  }
  tl.to(oro, { opacity: 0, duration: 0.6 }, 1.5);
  tl.to(g, { opacity: 0, duration: 1, ease: "sine.out" }, 2.15);
  return { tl, cambio: 2.05 };
}

// 2 · Anillos rúnicos que se parten y se separan, como el despiece.
export function anillosQueSeSeparan(svg, { x, y }, color) {
  const g = capa(svg);
  const tl = gsap.timeline({ onComplete: () => g.remove() });
  destello(g, x, y, color, 380, tl, 0, 0.9);
  // El eje queda como hilo conductor.
  dibujar(tl, trazo(g, `M-20 ${y} L1940 ${y}`, { stroke: color, "stroke-width": 2 }), 0.7, 0.05, "power3.out");
  const defs = el("defs", {}, g);
  for (let i = 0; i < 6; i++) {
    const r = 80 + i * 62;
    const anillo = el("g", {}, g);
    const trozos = 8;
    for (let k = 0; k < trozos; k++) {
      const a0 = k * Math.PI * 2 / trozos + 0.05 + i * 0.4, a1 = a0 + Math.PI * 2 / trozos - 0.1;
      const trozo = el("g", {}, anillo);
      el("path", { d: `M${x + r * Math.cos(a0)} ${y + r * Math.sin(a0)} A${r} ${r} 0 0 1 ${x + r * Math.cos(a1)} ${y + r * Math.sin(a1)}`,
        fill: "none", stroke: color, "stroke-width": i % 2 ? 1.4 : 2.6 }, trozo);
      for (let t = 0; t < 5; t++) {
        const a = a0 + (a1 - a0) * (t + 0.5) / 5;
        el("line", { x1: x + (r - 8) * Math.cos(a), y1: y + (r - 8) * Math.sin(a), x2: x + (r + 8) * Math.cos(a), y2: y + (r + 8) * Math.sin(a), stroke: color, "stroke-width": 1, opacity: 0.7 }, trozo);
      }
      const am = (a0 + a1) / 2, vuelo = rnd(260, 760) + i * 60;
      tl.to(trozo, { x: Math.cos(am) * vuelo, y: Math.sin(am) * vuelo, rotation: rnd(-50, 50), svgOrigin: `${x + r * Math.cos(am)} ${y + r * Math.sin(am)}`, opacity: 0,
        duration: 1.1, ease: "power3.in" }, 0.75 + i * 0.05 + Math.random() * 0.1);
    }
    if (i === 3) {
      const id = uid("r");
      el("path", { id, d: `M${x} ${y - r - 26} A${r + 26} ${r + 26} 0 1 1 ${x - 0.1} ${y - r - 26}`, fill: "none" }, defs);
      const txt = el("text", { fill: color, "font-size": 22, "font-style": "italic", "letter-spacing": "5", "font-family": "Cormorant Garamond, serif" }, anillo);
      el("textPath", { href: `#${id}` }, txt).textContent = "admisión · compresor · cámara · turbina · eje · escape · ".repeat(2);
      tl.to(txt, { opacity: 0, duration: 0.4 }, 0.8);
    }
    tl.fromTo(anillo, { scale: 0.3, opacity: 0, rotation: i % 2 ? -90 : 90, svgOrigin: `${x} ${y}` },
      { scale: 1, opacity: 1, rotation: 0, duration: 0.75, ease: "expo.out" }, i * 0.05);
  }
  chispas(g, x, y, color, 50, 700, tl, 0.75);
  tl.to(g, { opacity: 0, duration: 0.5 }, 1.75);
  return { tl, cambio: 1.15 };
}

// 4 · Partículas que se condensan en una balanza; la balanza oscila y se equilibra.
export function balanza(svg, color, colorTexto) {
  const g = capa(svg);
  const tl = gsap.timeline({ onComplete: () => g.remove() });
  const cx = 1160, cy = 400, brazo = 330;
  const destinos = [];
  for (let i = 0; i <= 40; i++) destinos.push([cx - brazo + i * brazo * 2 / 40, cy]);
  for (const s of [-1, 1]) {
    for (let i = 0; i <= 26; i++) { const a = Math.PI * i / 26; destinos.push([cx + s * brazo + 120 * Math.cos(a), cy + 200 + 52 * Math.sin(a)]); }
    for (let i = 0; i <= 10; i++) { destinos.push([cx + s * brazo - 120 * (1 - i / 10), cy + 200 * i / 10]); destinos.push([cx + s * brazo + 120 * (1 - i / 10), cy + 200 * i / 10]); }
  }
  for (let i = 0; i <= 18; i++) destinos.push([cx - 70 + i * 140 / 18, cy + 330]);
  destinos.forEach(([dx, dy]) => {
    const m = el("circle", { cx: rnd(1300, 1980), cy: rnd(-40, 1120), r: rnd(1.8, 3.6), fill: color, opacity: 0 }, g);
    tl.to(m, { attr: { cx: dx, cy: dy }, opacity: 1, duration: rnd(1, 1.4), ease: "power3.inOut" }, Math.random() * 0.4)
      .to(m, { opacity: 0, duration: 0.5 }, 1.55 + Math.random() * 0.2);
  });
  // Estructura: fiel fijo y brazo que se inclina con los platillos.
  dibujar(tl, trazo(g, `M${cx} ${cy - 20} L${cx - 70} ${cy + 330} L${cx + 70} ${cy + 330} Z`, { stroke: color, "stroke-width": 2.4 }), 0.6, 1.3);
  const brazoG = el("g", {}, g);
  dibujar(tl, trazo(brazoG, `M${cx - brazo} ${cy} L${cx + brazo} ${cy}`, { stroke: color, "stroke-width": 3.2 }), 0.5, 1.3);
  for (const s of [-1, 1]) {
    const px = cx + s * brazo;
    dibujar(tl, trazo(brazoG, `M${px} ${cy} L${px - 120} ${cy + 200} M${px} ${cy} L${px + 120} ${cy + 200}`, { stroke: color, "stroke-width": 1.4 }), 0.5, 1.4);
    dibujar(tl, trazo(brazoG, `M${px - 120} ${cy + 200} A120 52 0 0 0 ${px + 120} ${cy + 200}`, { stroke: color, "stroke-width": 2.6 }), 0.5, 1.5);
    const t = el("text", { x: px, y: cy + 300, fill: colorTexto, "font-size": 34, "text-anchor": "middle", "font-family": "Cormorant Garamond, serif", "font-style": "italic", opacity: 0 }, brazoG);
    t.innerHTML = s < 0 ? "q<tspan baseline-shift='sub' font-size='70%'>in</tspan>" : "w<tspan baseline-shift='sub' font-size='70%'>net</tspan> + q<tspan baseline-shift='sub' font-size='70%'>out</tspan>";
    tl.to(t, { opacity: 1, duration: 0.5 }, 1.7);
  }
  const pivote = el("circle", { cx, cy, r: 9, fill: color, opacity: 0 }, g);
  tl.to(pivote, { opacity: 1, duration: 0.3 }, 1.3);
  tl.fromTo(brazoG, { rotation: 0, svgOrigin: `${cx} ${cy}` }, { rotation: -9, duration: 0.45, ease: "power2.out" }, 1.7)
    .to(brazoG, { rotation: 0, duration: 1.3, ease: "elastic.out(1.1, 0.35)" }, 2.15);
  destello(g, cx, cy, color, 260, tl, 2.3, 0.9);
  tl.to(g, { opacity: 0, y: -30, duration: 0.7, ease: "power2.in" }, 3.1);
  return { tl, cambio: 2.4 };
}

// 5 · Un haz entra a un prisma y se separa en las variantes; los rayos se vuelven cortina.
export function prisma(svg, colores) {
  const g = capa(svg, false);
  const tl = gsap.timeline({ onComplete: () => g.remove() });
  const velo = el("rect", { x: 0, y: 0, width: 1920, height: 1080, fill: "#02070a", opacity: 0 }, g);
  tl.to(velo, { opacity: 0.55, duration: 0.4 }, 0);
  const luz = capa(g);
  const A = [960, 330], B = [1110, 640], C = [810, 640];
  const caras = `M${A} L${B} L${C} Z`;
  const id = uid("p");
  const grad = el("linearGradient", { id, x1: 0, y1: 0, x2: 1, y2: 1 }, el("defs", {}, luz));
  el("stop", { offset: 0, "stop-color": "#eafff9", "stop-opacity": 0.25 }, grad);
  el("stop", { offset: 1, "stop-color": "#2fb59a", "stop-opacity": 0.05 }, grad);
  const relleno = el("path", { d: caras, fill: `url(#${id})`, opacity: 0 }, luz);
  dibujar(tl, trazo(luz, caras, { stroke: "#eafff9", "stroke-width": 2.6 }), 0.6, 0.1);
  dibujar(tl, trazo(luz, `M${A} L960 640 M885 485 L1035 485`, { stroke: "#eafff9", "stroke-width": 1, opacity: 0.5 }), 0.5, 0.4);
  tl.to(relleno, { opacity: 1, duration: 0.5 }, 0.4);
  const entrada = [885, 500];
  dibujar(tl, trazo(luz, `M-40 560 L${entrada}`, { stroke: "#ffffff", "stroke-width": 7 }), 0.5, 0.45, "power2.in");
  const punta = el("circle", { cx: -40, cy: 560, r: 9, fill: "#ffffff" }, luz);
  tl.to(punta, { attr: { cx: entrada[0], cy: entrada[1] }, duration: 0.5, ease: "power2.in" }, 0.45).to(punta, { opacity: 0, duration: 0.2 }, 0.95);
  destello(luz, ...entrada, "#eafff9", 160, tl, 0.92, 0.6);
  const salida = [1030, 500];
  dibujar(tl, trazo(luz, `M${entrada} L${salida}`, { stroke: "#ffffff", "stroke-width": 4 }), 0.15, 0.95);
  const rayos = colores.map((c, i) => {
    const yFin = -60 + i * (1200 / (colores.length - 1));
    const r = trazo(luz, `M${salida} L1990 ${yFin}`, { stroke: c, "stroke-width": 7 });
    dibujar(tl, r, 0.55, 1.08 + i * 0.05, "power2.out");
    const brillo = el("circle", { cx: salida[0], cy: salida[1], r: 6, fill: "#ffffff" }, luz);
    tl.to(brillo, { attr: { cx: 1990, cy: yFin }, duration: 0.8, ease: "power1.in" }, 1.15 + i * 0.05);
    return r;
  });
  chispas(luz, ...salida, "#eafff9", 26, 220, tl, 1.05);
  // Los rayos se ensanchan hasta cubrir la pantalla: el cambio ocurre detrás.
  rayos.forEach(r => r.setAttribute("stroke-linecap", "butt"));
  tl.to(rayos, { attr: { "stroke-width": 420 }, opacity: 0.96, duration: 0.6, ease: "power2.in", stagger: 0.04 }, 1.55);
  tl.to(velo, { opacity: 1, duration: 0.5, ease: "power2.in" }, 1.6);
  tl.to(g, { opacity: 0, duration: 0.8, ease: "sine.out" }, 2.25);
  return { tl, cambio: 2.15 };
}

// 6 · La cámara se aleja: estrellas que corren hacia el centro y un anillo que se cierra en la máquina.
export function alejamiento(svg, { x, y }, color) {
  const g = capa(svg);
  const tl = gsap.timeline({ onComplete: () => g.remove() });
  for (let i = 0; i < 130; i++) {
    const a = Math.random() * Math.PI * 2;
    const d0 = rnd(700, 1300), d1 = rnd(20, 160);
    const l = el("line", { x1: x + Math.cos(a) * d0, y1: y + Math.sin(a) * d0, x2: x + Math.cos(a) * (d0 + 60), y2: y + Math.sin(a) * (d0 + 60),
      stroke: i % 5 ? "#dde6f5" : color, "stroke-width": rnd(0.8, 2.2), "stroke-linecap": "round", opacity: 0 }, g);
    tl.to(l, { attr: { x1: x + Math.cos(a) * d1, y1: y + Math.sin(a) * d1, x2: x + Math.cos(a) * (d1 + 4), y2: y + Math.sin(a) * (d1 + 4) },
      opacity: 0.9, duration: rnd(1, 1.6), ease: "power2.inOut" }, Math.random() * 0.5)
      .to(l, { opacity: 0, duration: 0.3 }, ">-0.1");
  }
  const anillo = el("circle", { cx: x, cy: y, r: 900, fill: "none", stroke: color, "stroke-width": 2.4, opacity: 0 }, g);
  tl.to(anillo, { attr: { r: 26 }, opacity: 1, duration: 1.5, ease: "power3.inOut" }, 0.3)
    .to(anillo, { opacity: 0, duration: 0.4 }, 1.8);
  const flare = el("g", { opacity: 0 }, g);
  el("line", { x1: x - 120, y1: y, x2: x + 120, y2: y, stroke: "#fff8e6", "stroke-width": 2 }, flare);
  el("line", { x1: x, y1: y - 120, x2: x, y2: y + 120, stroke: "#fff8e6", "stroke-width": 2 }, flare);
  el("line", { x1: x - 50, y1: y - 50, x2: x + 50, y2: y + 50, stroke: "#fff8e6", "stroke-width": 1 }, flare);
  el("line", { x1: x - 50, y1: y + 50, x2: x + 50, y2: y - 50, stroke: "#fff8e6", "stroke-width": 1 }, flare);
  tl.fromTo(flare, { opacity: 0, scale: 0.2, rotation: -45, svgOrigin: `${x} ${y}` }, { opacity: 1, scale: 1, rotation: 0, duration: 0.5, ease: "back.out(2)" }, 1.75)
    .to(flare, { opacity: 0, scale: 0.4, duration: 0.8 }, 2.3);
  destello(g, x, y, color, 140, tl, 1.75, 0.9);
  return { tl, cambio: 1.6 };
}

// 7 · El círculo se asienta, una aguja lo recorre y se vuelve la cuadrícula del cálculo.
export function cuadricula(svg, color) {
  const g = capa(svg);
  const tl = gsap.timeline({ onComplete: () => g.remove() });
  const cx = 960, cy = 540, r = 300;
  const c = el("circle", { cx, cy, r, fill: "none", stroke: color, "stroke-width": 2.5, pathLength: 1, "stroke-dasharray": "1 1", "stroke-dashoffset": 1 }, g);
  dibujar(tl, c, 0.7, 0);
  const aguja = el("line", { x1: cx, y1: cy, x2: cx, y2: cy - r, stroke: color, "stroke-width": 2 }, g);
  tl.fromTo(aguja, { rotation: 0, opacity: 0, svgOrigin: `${cx} ${cy}` }, { rotation: 360, opacity: 1, duration: 0.8, ease: "power2.inOut" }, 0.2)
    .to(aguja, { opacity: 0, duration: 0.2 }, 1);
  for (let k = 0; k < 24; k++) {
    const a = k * Math.PI / 12;
    const tick = el("line", { x1: cx + (r - 14) * Math.cos(a), y1: cy + (r - 14) * Math.sin(a), x2: cx + r * Math.cos(a), y2: cy + r * Math.sin(a), stroke: color, "stroke-width": 1.4, opacity: 0 }, g);
    tl.to(tick, { opacity: 0.9, duration: 0.1 }, 0.25 + k * 0.03);
  }
  tl.to(c, { attr: { r: 0 }, opacity: 0, duration: 0.45, ease: "power2.in" }, 1.0);
  for (let i = -6; i <= 6; i++) {
    const h = el("line", { x1: cx, x2: cx, y1: cy + i * 80, y2: cy + i * 80, stroke: color, "stroke-width": i === 0 ? 2 : 1.1, opacity: 0.75 }, g);
    const v = el("line", { x1: cx + i * 140, x2: cx + i * 140, y1: cy, y2: cy, stroke: color, "stroke-width": i === 0 ? 2 : 1.1, opacity: 0.75 }, g);
    tl.to(h, { attr: { x1: 0, x2: 1920 }, duration: 0.8, ease: "power3.out" }, 1.1 + Math.abs(i) * 0.03)
      .to(v, { attr: { y1: 0, y2: 1080 }, duration: 0.8, ease: "power3.out" }, 1.1 + Math.abs(i) * 0.03);
  }
  // Cifras del ciclo que se barajan en las celdas y se asientan.
  const cifras = ["300", "543,43", "1400", "772,86", "244,65", "630,27", "385,62", "860,85", "44,80 %", "0,861", "0,195", "8"];
  cifras.forEach((v, i) => {
    const t = el("text", { x: cx + (((i * 5) % 11) - 5) * 140 + 70, y: cy + (((i * 7) % 9) - 4) * 80 + 50, fill: color, "font-size": 30,
      "text-anchor": "middle", "font-family": "Alegreya Sans, sans-serif", opacity: 0 }, g);
    const obj = { k: 0 };
    tl.to(t, { opacity: 0.9, duration: 0.2 }, 1.3 + i * 0.04)
      .to(obj, { k: 1, duration: 0.6, onUpdate: () => { t.textContent = obj.k < 1 ? String(Math.floor(Math.random() * 9000) / 10).replace(".", ",") : v; } }, 1.3 + i * 0.04)
      .to(t, { opacity: 0, duration: 0.4 }, 2.2);
  });
  destello(g, cx, cy, color, 420, tl, 1.0, 0.8);
  tl.to(g, { opacity: 0, duration: 0.7 }, 2.3);
  return { tl, cambio: 1.8 };
}

// 8 · Todo vuelve en espiral hacia el círculo inicial, que se cierra con sus cuatro sellos.
export function espiral(svg, color, colores) {
  const g = capa(svg);
  const tl = gsap.timeline({ onComplete: () => g.remove() });
  const cx = 1340, cy = 540, R = 452;
  const punto = (k, brazo) => {
    const f = k / 360;
    const a = f * Math.PI * 2 * 2.5 + brazo * Math.PI * 2 / 3;
    const r = R + 1100 * (1 - f) ** 1.3;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  };
  for (let brazo = 0; brazo < 3; brazo++) {
    const pts = Array.from({ length: 361 }, (_, k) => punto(k, brazo).map(v => v.toFixed(1)).join(",")).join(" ");
    const s = el("polyline", { points: pts, fill: "none", stroke: colores[brazo + 1] ?? color, "stroke-width": 2, pathLength: 1, "stroke-dasharray": "1 1", "stroke-dashoffset": 1, opacity: 0.8 }, g);
    dibujar(tl, s, 1.5, brazo * 0.08, "power2.in");
    tl.to(s, { opacity: 0, duration: 0.5 }, 1.6);
  }
  for (let i = 0; i < 70; i++) {
    const brazo = i % 3, desfase = Math.random() * 0.25;
    const m = el("circle", { r: rnd(2, 4.5), fill: colores[i % colores.length], opacity: 0 }, g);
    const obj = { k: 0 };
    const t0 = Math.random() * 0.4;
    tl.to(obj, { k: 360, duration: 1.5, ease: "power2.in", onUpdate: () => { const [px, py] = punto(obj.k, brazo + desfase); m.setAttribute("cx", px); m.setAttribute("cy", py); } }, t0)
      .to(m, { opacity: 1, duration: 0.3 }, t0)
      .to(m, { opacity: 0, duration: 0.3 }, t0 + 1.3);
  }
  const anillo = el("circle", { cx, cy, r: R, fill: "none", stroke: color, "stroke-width": 3, pathLength: 1, "stroke-dasharray": "1 1", "stroke-dashoffset": 1 }, g);
  dibujar(tl, anillo, 0.6, 1.45, "power2.out");
  [[-263, 263], [-263, -263], [263, -263], [263, 263]].forEach(([dx, dy], i) => {
    const s = el("circle", { cx: cx + dx, cy: cy + dy, r: 44, fill: "none", stroke: colores[i + 1] ?? color, "stroke-width": 3, opacity: 0 }, g);
    tl.fromTo(s, { opacity: 0, attr: { r: 90 } }, { opacity: 1, attr: { r: 44 }, duration: 0.35, ease: "back.out(2)" }, 1.7 + i * 0.12);
  });
  destello(g, cx, cy, color, 600, tl, 2.15, 1);
  tl.to(g, { opacity: 0, duration: 0.7 }, 2.5);
  return { tl, cambio: 2.0 };
}

// Saltos no consecutivos: una línea de luz barre la pantalla.
export function barrido(svg, color) {
  const g = capa(svg);
  const tl = gsap.timeline({ onComplete: () => g.remove() });
  const id = uid("b");
  const grad = el("linearGradient", { id }, el("defs", {}, g));
  el("stop", { offset: 0, "stop-color": color, "stop-opacity": 0 }, grad);
  el("stop", { offset: 1, "stop-color": color, "stop-opacity": 0.35 }, grad);
  const estela = el("rect", { x: -400, y: 0, width: 400, height: 1080, fill: `url(#${id})` }, g);
  const linea = el("line", { x1: 0, x2: 0, y1: 0, y2: 1080, stroke: "#fff6dc", "stroke-width": 3 }, g);
  tl.to(linea, { attr: { x1: 1940, x2: 1940 }, duration: 0.9, ease: "power2.inOut" }, 0)
    .to(estela, { attr: { x: 1540 }, duration: 0.9, ease: "power2.inOut" }, 0)
    .to(g, { opacity: 0, duration: 0.3 }, 0.85);
  return { tl, cambio: 0.45 };
}
