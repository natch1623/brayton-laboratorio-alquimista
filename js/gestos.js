// Gestos visuales de cada proceso, dibujados en la capa SVG sobre la pieza.
// Cada uno tiene trazo, brillo y partículas, y termina antes de que el texto y las fórmulas pidan atención.
const NS = "http://www.w3.org/2000/svg";
const el = (tag, attrs, parent) => {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  parent.appendChild(n);
  return n;
};
const rnd = (a, b) => a + Math.random() * (b - a);

function capa(svg) {
  const g = el("g", { filter: "url(#brillo)" }, svg);
  return { g, fin: () => g.remove() };
}

// Un punto que recorre un trazo ya dibujado.
function viajar(tl, trazo, punto, duracion, t, ease = "power2.in") {
  const largo = trazo.getTotalLength();
  const obj = { f: 0 };
  tl.to(obj, {
    f: 1, duration: duracion, ease,
    onUpdate: () => { const p = trazo.getPointAtLength(obj.f * largo); punto.setAttribute("cx", p.x); punto.setAttribute("cy", p.y); },
  }, t);
}

// Admisión: hilos de aire que convergen hacia la boca, con motas que viajan por ellos.
export function aireQueEntra(svg, { x, y }, color) {
  const { g, fin } = capa(svg);
  const tl = gsap.timeline({ onComplete: fin });
  for (let i = 0; i < 18; i++) {
    const dy = (i - 8.5) * 32;
    const d = `M${x - 820} ${y + dy * 2.3} C ${x - 520} ${y + dy * 2.1} ${x - 260} ${y + dy * 0.9} ${x} ${y + dy * 0.16}`;
    const linea = el("path", { d, fill: "none", stroke: color, "stroke-width": i % 3 ? 1.3 : 2.2, "stroke-linecap": "round", pathLength: 1,
      "stroke-dasharray": "0.24 1", "stroke-dashoffset": 1.24, opacity: 0.85 }, g);
    tl.to(linea, { attr: { "stroke-dashoffset": 0 }, duration: 1.7, ease: "power2.in" }, i * 0.045);
    if (i % 2 === 0) {
      const mota = el("circle", { r: rnd(2.5, 4.5), fill: "#ffffff", opacity: 0.95 }, g);
      viajar(tl, linea, mota, 1.5, 0.1 + i * 0.04);
      tl.to(mota, { opacity: 0, duration: 0.2 }, 1.55 + i * 0.04);
    }
  }
  // La boca "inhala": un anillo que se contrae.
  const boca = el("circle", { cx: x, cy: y, r: 220, fill: "none", stroke: color, "stroke-width": 2, opacity: 0 }, g);
  tl.to(boca, { attr: { r: 60 }, opacity: 0.9, duration: 1.2, ease: "power2.in" }, 0.6).to(boca, { opacity: 0, duration: 0.3 });
  return tl;
}

// Compresión: círculos con marcas que se cierran sobre el compresor y un pulso al llegar.
export function circulosQueSeCierran(svg, { x, y }, color) {
  const { g, fin } = capa(svg);
  const tl = gsap.timeline({ onComplete: fin });
  for (let i = 0; i < 5; i++) {
    const anillo = el("g", { transform: `translate(${x} ${y})` }, g);
    const r = 560 - i * 70;
    el("circle", { r, fill: "none", stroke: color, "stroke-width": i === 0 ? 2.4 : 1.3, opacity: 0.9 }, anillo);
    el("circle", { r: r - 14, fill: "none", stroke: color, "stroke-width": 0.8, "stroke-dasharray": "2 12", opacity: 0.7 }, anillo);
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI / 2 + i * 0.3;
      el("rect", { x: r * Math.cos(a) - 6, y: r * Math.sin(a) - 6, width: 12, height: 12, fill: color, transform: `rotate(45 ${r * Math.cos(a)} ${r * Math.sin(a)})` }, anillo);
    }
    tl.fromTo(anillo, { scale: 1, opacity: 0, rotation: i % 2 ? 50 : -50, svgOrigin: `${x} ${y}` },
      { scale: 0.16, opacity: 0.95, rotation: 0, duration: 1.4, ease: "power3.in" }, i * 0.12)
      .to(anillo, { opacity: 0, duration: 0.25 }, ">-0.12");
  }
  // Motas que se aprietan hacia el centro: la densidad sube.
  for (let i = 0; i < 40; i++) {
    const a = Math.random() * Math.PI * 2, d = rnd(300, 600);
    const m = el("circle", { cx: x + Math.cos(a) * d, cy: y + Math.sin(a) * d, r: rnd(1.5, 3), fill: color, opacity: 0 }, g);
    tl.to(m, { attr: { cx: x + Math.cos(a) * 30, cy: y + Math.sin(a) * 30 }, opacity: 1, duration: 1.4, ease: "power3.in" }, Math.random() * 0.3)
      .to(m, { opacity: 0, duration: 0.2 });
  }
  const pulso = el("circle", { cx: x, cy: y, r: 20, fill: "none", stroke: "#ffffff", "stroke-width": 4, opacity: 0 }, g);
  tl.fromTo(pulso, { attr: { r: 20 }, opacity: 1 }, { attr: { r: 260 }, opacity: 0, duration: 0.8, ease: "expo.out" }, 1.55);
  return tl;
}

// Combustión: oro que se funde, chispas que suben y aire que tiembla de calor.
export function oroQueSeFunde(svg, { x, y }, color, color2) {
  const { g, fin } = capa(svg);
  const id = "fusion" + Math.random().toString(36).slice(2, 7);
  const grad = el("radialGradient", { id }, el("defs", {}, g));
  el("stop", { offset: "0", "stop-color": "#fff3d0", "stop-opacity": 0.95 }, grad);
  el("stop", { offset: "0.35", "stop-color": color, "stop-opacity": 0.6 }, grad);
  el("stop", { offset: "1", "stop-color": color2, "stop-opacity": 0 }, grad);
  const halo = el("circle", { cx: x, cy: y, r: 40, fill: `url(#${id})` }, g);
  const tl = gsap.timeline({ onComplete: fin });
  tl.to(halo, { attr: { r: 380 }, duration: 1.1, ease: "power2.out" })
    .to(halo, { opacity: 0, duration: 1 }, 0.9);
  for (let i = 0; i < 11; i++) {
    const gx = x - 230 + i * 46 + rnd(-10, 10);
    const gota = el("path", { d: `M${gx} ${y - 60} C ${gx - 6} ${y + 40} ${gx + 6} ${y + 120} ${gx} ${y + 200 + Math.random() * 140}`,
      fill: "none", stroke: color, "stroke-width": rnd(2.5, 6), "stroke-linecap": "round", pathLength: 1,
      "stroke-dasharray": "1 1", "stroke-dashoffset": 1, opacity: 0.85 }, g);
    tl.to(gota, { attr: { "stroke-dashoffset": 0 }, duration: 1.2, ease: "power2.in" }, 0.3 + i * 0.05)
      .to(gota, { opacity: 0, duration: 0.6 }, 1.4 + i * 0.04);
  }
  for (let i = 0; i < 36; i++) {
    const sx = x + rnd(-200, 200);
    const chispa = el("circle", { cx: sx, cy: y + rnd(-20, 60), r: rnd(1.5, 3.5), fill: i % 3 ? "#ffd27a" : "#ffffff", opacity: 0 }, g);
    tl.to(chispa, { attr: { cx: sx + rnd(-80, 80), cy: y - rnd(200, 460) }, opacity: 1, duration: rnd(1, 1.8), ease: "power1.out" }, 0.2 + Math.random() * 0.6)
      .to(chispa, { opacity: 0, duration: 0.4 }, ">-0.4");
  }
  for (let i = 0; i < 5; i++) {
    const ox = x - 160 + i * 80;
    let d = `M${ox} ${y + 40}`;
    for (let k = 1; k <= 8; k++) d += ` Q ${ox + (k % 2 ? 18 : -18)} ${y + 40 - k * 40 + 20} ${ox} ${y + 40 - k * 40}`;
    const onda = el("path", { d, fill: "none", stroke: color, "stroke-width": 1.2, opacity: 0 }, g);
    tl.fromTo(onda, { opacity: 0, y: 0 }, { opacity: 0.55, y: -80, duration: 1.2, ease: "sine.out" }, 0.4 + i * 0.08)
      .to(onda, { opacity: 0, duration: 0.6 }, ">-0.3");
  }
  return tl;
}

// Expansión: geometría dorada que se despliega desde la turbina, con rayos.
export function geometriaQueSeDespliega(svg, { x, y }, color) {
  const { g, fin } = capa(svg);
  const tl = gsap.timeline({ onComplete: fin });
  const poligono = (lados, r, giro) => Array.from({ length: lados }, (_, k) => {
    const a = giro + k * Math.PI * 2 / lados;
    return `${(r * Math.cos(a)).toFixed(1)},${(r * Math.sin(a)).toFixed(1)}`;
  }).join(" ");
  for (let k = 0; k < 24; k++) {
    const a = k * Math.PI / 12;
    const rayo = el("line", { x1: x, y1: y, x2: x, y2: y, stroke: color, "stroke-width": k % 2 ? 1 : 2, opacity: 0.8 }, g);
    tl.to(rayo, { attr: { x1: x + Math.cos(a) * 90, y1: y + Math.sin(a) * 90, x2: x + Math.cos(a) * (k % 2 ? 380 : 560), y2: y + Math.sin(a) * (k % 2 ? 380 : 560) },
      duration: 1, ease: "expo.out" }, 0.05)
      .to(rayo, { opacity: 0, duration: 0.6 }, 0.9);
  }
  [[6, 120, 0], [6, 120, Math.PI / 6], [12, 210, 0], [3, 300, -Math.PI / 2], [3, 300, Math.PI / 2], [24, 360, 0]].forEach(([l, r, giro], i) => {
    const grupo = el("g", { transform: `translate(${x} ${y})` }, g);
    el("polygon", { points: poligono(l, r, giro), fill: "none", stroke: color, "stroke-width": i === 5 ? 0.8 : 1.6, opacity: 0.9 }, grupo);
    tl.fromTo(grupo, { scale: 0.15, rotation: -60, opacity: 0, svgOrigin: `${x} ${y}` },
      { scale: 1.6, rotation: 0, opacity: 1, duration: 1.5, ease: "expo.out" }, i * 0.07)
      .to(grupo, { opacity: 0, duration: 0.7 }, 1.2 + i * 0.05);
  });
  const nucleo = el("circle", { cx: x, cy: y, r: 10, fill: "#fff6dc", opacity: 0 }, g);
  tl.to(nucleo, { opacity: 1, attr: { r: 40 }, duration: 0.3 }, 0).to(nucleo, { opacity: 0, attr: { r: 120 }, duration: 0.8 }, 0.3);
  return tl;
}

// Escape: polvo que se dispersa, volutas de humo y un último resplandor que se apaga.
export function polvoQueSeDisipa(svg, { x, y }, color) {
  const { g, fin } = capa(svg);
  const tl = gsap.timeline({ onComplete: fin });
  for (let i = 0; i < 80; i++) {
    const a = rnd(-0.8, 0.8);
    const d = rnd(200, 760);
    const mota = el("circle", { cx: x, cy: y + rnd(-40, 40), r: rnd(1.5, 5), fill: i % 4 ? color : "#ffffff", opacity: 0.9 }, g);
    tl.to(mota, { attr: { cx: x + Math.cos(a) * d, cy: y + Math.sin(a) * d - 80 * Math.random(), r: 0.5 }, opacity: 0,
      duration: rnd(1.6, 2.6), ease: "power2.out" }, Math.random() * 0.35);
  }
  for (let i = 0; i < 7; i++) {
    const oy = y + rnd(-60, 60);
    const d = `M${x} ${oy} C ${x + 180} ${oy - 90} ${x + 320} ${oy + 70} ${x + 520} ${oy - rnd(40, 140)}`;
    const voluta = el("path", { d, fill: "none", stroke: color, "stroke-width": rnd(6, 16), "stroke-linecap": "round", pathLength: 1,
      "stroke-dasharray": "1 1", "stroke-dashoffset": 1, opacity: 0.25, filter: "url(#brillo-suave)" }, g);
    tl.to(voluta, { attr: { "stroke-dashoffset": 0 }, duration: 1.8, ease: "power1.out" }, i * 0.08)
      .to(voluta, { opacity: 0, x: 60, duration: 1 }, 1.2 + i * 0.05);
  }
  return tl;
}

// Cierre: anillo con las cinco atmósferas del ciclo, marcas que giran y los cuatro sellos.
export function anilloDeFases(svg, { x, y }, colores) {
  const { g, fin } = capa(svg);
  const tl = gsap.timeline({ onComplete: fin });
  const r = 400;
  colores.forEach((color, i) => {
    const a0 = -Math.PI / 2 + i * Math.PI * 2 / 5 + 0.04;
    const a1 = a0 + Math.PI * 2 / 5 - 0.08;
    const arco = el("path", {
      d: `M${x + r * Math.cos(a0)} ${y + r * Math.sin(a0)} A ${r} ${r} 0 0 1 ${x + r * Math.cos(a1)} ${y + r * Math.sin(a1)}`,
      fill: "none", stroke: color, "stroke-width": 6, "stroke-linecap": "round", pathLength: 1,
      "stroke-dasharray": "1 1", "stroke-dashoffset": 1 }, g);
    tl.to(arco, { attr: { "stroke-dashoffset": 0 }, duration: 0.7, ease: "power2.inOut" }, i * 0.22);
    const am = (a0 + a1) / 2;
    const mota = el("circle", { cx: x + r * Math.cos(am), cy: y + r * Math.sin(am), r: 0, fill: color }, g);
    tl.to(mota, { attr: { r: 9 }, duration: 0.3, ease: "back.out(3)" }, i * 0.22 + 0.5);
  });
  const marcas = el("g", {}, g);
  for (let k = 0; k < 72; k++) {
    const a = k * Math.PI / 36, l = k % 6 ? 10 : 22;
    el("line", { x1: x + (r + 30) * Math.cos(a), y1: y + (r + 30) * Math.sin(a), x2: x + (r + 30 + l) * Math.cos(a), y2: y + (r + 30 + l) * Math.sin(a), stroke: "#f3dfa2", "stroke-width": 1.2 }, marcas);
  }
  tl.fromTo(marcas, { opacity: 0, rotation: -30, svgOrigin: `${x} ${y}` }, { opacity: 0.7, rotation: 0, duration: 1.6, ease: "power2.out" }, 0.3);
  tl.to(g, { opacity: 0, duration: 1.2 }, "+=1.2");
  return tl;
}
