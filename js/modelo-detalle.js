// Turbina de gas de un eje con detalle de taller: perfiles aerodinámicos reales, bridas con pernos,
// álabes guía variables, tubos de llama con orificios de dilución, cojinetes, sellos y acople.
// Conserva la envolvente del modelo anterior (x de −4,05 a 4,65) para que cámaras, flujo y etiquetas sigan valiendo.
import * as THREE from "three";

// ---------- Materiales: un juego por pieza, porque aislar() cambia la opacidad pieza por pieza ----------
function juego() {
  const std = (color, metalness, roughness, extra = {}) =>
    new THREE.MeshStandardMaterial({ color, metalness, roughness, transparent: true, ...extra });
  return {
    acero: std("#4a4650", 0.88, 0.34),
    oscuro: std("#2b2830", 0.85, 0.45),
    pulido: std("#c9c6cf", 1, 0.12),
    titanio: std("#8f96a3", 0.92, 0.26),
    oro: std("#d4a94e", 1, 0.28),
    laton: std("#b8893f", 1, 0.36),
    cobre: std("#8c5233", 0.9, 0.4),
    inconel: std("#6e5a4c", 0.9, 0.32),
    ceramica: std("#d9cfbf", 0.05, 0.62),
    doble: std("#4a4650", 0.88, 0.34, { side: THREE.DoubleSide }),
    // Orificios de dilución: brillan con la llama interior. Sin "emissive" para que resaltar() no los apague.
    brasa: new THREE.MeshBasicMaterial({ color: "#ff8a3c", transparent: true }),
    hueco: new THREE.MeshBasicMaterial({ color: "#0b0a0e", transparent: true }),
    linea: new THREE.LineBasicMaterial({ color: "#e8c878", transparent: true, opacity: 0.55 }),
  };
}

// ---------- Geometría básica (eje de la máquina = X) ----------
const ejeX = g => g.rotateZ(-Math.PI / 2);
function torno(perfil, segmentos = 96) {
  return ejeX(new THREE.LatheGeometry(perfil.map(([r, y]) => new THREE.Vector2(r, y)), segmentos));
}
function cilindro(r0, r1, largo, x, seg = 64, abierto = false) {
  return ejeX(new THREE.CylinderGeometry(r1, r0, largo, seg, 1, abierto)).translate(x, 0, 0);
}
// Anillo macizo (brida o disco): radio interior, exterior, posición y espesor.
function disco(rIn, rOut, x, e, seg = 96) {
  return torno([[rIn, 0], [rOut, 0], [rOut, e], [rIn, e], [rIn, 0]], seg).translate(x - e / 2, 0, 0);
}
function aro(r, x, tubo, seg = 96) {
  const g = new THREE.TorusGeometry(r, tubo, 6, seg).rotateY(Math.PI / 2);
  return g.translate(x, 0, 0);
}
const malla = (geo, mat) => new THREE.Mesh(geo, mat);

// Copias instanciadas de una geometría con una lista de matrices.
function instancias(geo, mat, matrices) {
  const m = new THREE.InstancedMesh(geo, mat, matrices.length);
  matrices.forEach((x, i) => m.setMatrixAt(i, x));
  m.instanceMatrix.needsUpdate = true;
  return m;
}
const eX = new THREE.Vector3(1, 0, 0);
// Matriz en coordenadas cilíndricas: x, radio y ángulo; el "arriba" local (Y) apunta hacia fuera.
function polar(x, r, ang, escala = [1, 1, 1], giroLocal = null) {
  const q = new THREE.Quaternion().setFromAxisAngle(eX, ang);
  if (giroLocal) q.multiply(giroLocal);
  return new THREE.Matrix4().compose(new THREE.Vector3(x, r * Math.cos(ang), r * Math.sin(ang)), q, new THREE.Vector3(...escala));
}
const corona = (n, fn, fase = 0) => Array.from({ length: n }, (_, k) => fn((k + fase) / n * Math.PI * 2, k));

// Pernos de cabeza hexagonal en círculo, mirando hacia +X o −X.
const geoPerno = ejeX(new THREE.CylinderGeometry(1, 1, 1, 6));
function pernos(mat, x, r, n, tam = 0.028, haciaAtras = false) {
  const alto = tam * 0.7;
  return instancias(geoPerno, mat, corona(n, a => polar(x + (haciaAtras ? -alto / 2 : alto / 2), r, a, [alto, tam, tam])));
}

// ---------- Álabes con perfil NACA, curvatura y torsión ----------
const cacheAlabes = new Map();
function geoAlabe(curvatura, espesor, torsion, puntos = 11, pasos = 4) {
  const clave = [curvatura, espesor, torsion, puntos, pasos].join();
  if (cacheAlabes.has(clave)) return cacheAlabes.get(clave);
  const p = 0.4;
  const yt = x => 5 * espesor * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1036 * x ** 4);
  const yc = x => x < p ? curvatura / (p * p) * (2 * p * x - x * x) : curvatura / ((1 - p) ** 2) * (1 - 2 * p + 2 * p * x - x * x);
  const xs = Array.from({ length: puntos }, (_, i) => (1 - Math.cos(Math.PI * i / (puntos - 1))) / 2);
  const forma = new THREE.Shape();
  xs.forEach((x, i) => (i ? forma.lineTo : forma.moveTo).call(forma, x - 0.5, yc(x) + yt(x)));
  for (let i = puntos - 2; i > 0; i--) forma.lineTo(xs[i] - 0.5, yc(xs[i]) - yt(xs[i]));
  forma.closePath();
  const g = new THREE.ExtrudeGeometry(forma, { depth: 1, steps: pasos, bevelEnabled: false });
  g.rotateX(-Math.PI / 2).translate(0, -0.5, 0); // cuerda → X, espesor → Z, envergadura → Y (−0,5…0,5)
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const t = pos.getY(i) + 0.5, a = torsion * (t - 0.5);
    const x = pos.getX(i), z = pos.getZ(i);
    pos.setXYZ(i, x * Math.cos(a) - z * Math.sin(a), pos.getY(i), x * Math.sin(a) + z * Math.cos(a));
  }
  g.computeVertexNormals();
  cacheAlabes.set(clave, g);
  return g;
}

// Una corona de álabes entre dos radios. calado: ángulo de la cuerda respecto al eje.
function fila({ x, rCubo, rPunta, n, cuerda, calado, mat, curvatura = 0.05, espesor = 0.08, torsion = 0.4, fase = 0 }) {
  const geo = geoAlabe(curvatura, espesor, torsion);
  const h = rPunta - rCubo, rm = rCubo + h / 2;
  const qCal = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), calado);
  return instancias(geo, mat, corona(n, a => polar(x, rm, a, [cuerda, h, cuerda], qCal), fase));
}

const lerp = (a, b, t) => a + (b - a) * t;
const tubo = (puntos, radio, mat, seg = 24) =>
  malla(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(puntos.map(p => new THREE.Vector3(...p))), seg, radio, 10), mat);

// =====================================================================================
export function construirDetalle(t) {
  const nueva = nombre => { const g = new THREE.Group(); t.grupo.add(g); t.registrar(nombre, g); return g; };

  // ---------------- ADMISIÓN ----------------
  {
    const g = nueva("admision"), m = juego();
    const x0 = -4.05;
    // Boca acampanada con labio grueso (perfil de bocina) y su cara interior.
    g.add(malla(torno([[1.8, -0.02], [1.74, 0.03], [1.55, 0.11], [1.33, 0.32], [1.18, 0.66], [1.12, 1.05], [1.12, 1.33]]).translate(x0, 0, 0), m.doble));
    g.add(malla(aro(1.79, x0 - 0.01, 0.045), m.oro));
    // Rejilla de protección contra objetos extraños: anillos y radios de alambre.
    const lineas = [];
    const xr = x0 - 0.04;
    for (let i = 1; i <= 7; i++) {
      const r = 1.72 * i / 7;
      for (let k = 0; k < 96; k++) {
        const a0 = k / 96 * Math.PI * 2, a1 = (k + 1) / 96 * Math.PI * 2;
        const bomb = 0.12 * (1 - (r / 1.72) ** 2);
        lineas.push(xr - bomb, r * Math.cos(a0), r * Math.sin(a0), xr - bomb, r * Math.cos(a1), r * Math.sin(a1));
      }
    }
    for (let k = 0; k < 32; k++) {
      const a = k / 32 * Math.PI * 2;
      for (let i = 0; i < 12; i++) {
        const r0 = 1.72 * i / 12, r1 = 1.72 * (i + 1) / 12;
        lineas.push(xr - 0.12 * (1 - (r0 / 1.72) ** 2), r0 * Math.cos(a), r0 * Math.sin(a), xr - 0.12 * (1 - (r1 / 1.72) ** 2), r1 * Math.cos(a), r1 * Math.sin(a));
      }
    }
    const geoRejilla = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(lineas, 3));
    g.add(new THREE.LineSegments(geoRejilla, m.linea));
    // Cono de nariz ojival con punta pulida y anillo de remaches.
    g.add(malla(torno([[0.001, 0], [0.12, 0.08], [0.26, 0.3], [0.37, 0.6], [0.43, 0.92], [0.45, 1.25]]).translate(-3.72, 0, 0), m.acero));
    g.add(malla(new THREE.SphereGeometry(0.035, 16, 12).translate(-3.72, 0, 0), m.pulido));
    g.add(pernos(m.oro, -3.25, 0.4, 24, 0.016));
    g.add(malla(aro(0.445, -2.86, 0.02), m.oro));
    // Ocho montantes con perfil simétrico entre el cono y la boca.
    g.add(fila({ x: -3.0, rCubo: 0.44, rPunta: 1.13, n: 8, cuerda: 0.42, calado: 0, mat: m.titanio, curvatura: 0, espesor: 0.16, torsion: 0, fase: 0.5 }));
    // Bridas de unión con el compresor: cubo y carcasa, con su pernería.
    g.add(malla(disco(0.3, 0.47, -2.76, 0.05), m.oscuro));
    g.add(pernos(m.laton, -2.73, 0.39, 16, 0.02));
    g.add(malla(disco(1.11, 1.24, -2.76, 0.05), m.acero));
    g.add(pernos(m.laton, -2.73, 1.18, 36, 0.022));
  }

  // ---------------- COMPRESOR AXIAL ----------------
  {
    const g = nueva("compresor"), m = juego();
    const xc0 = -2.62, xc1 = -0.42, etapas = 8, paso = (xc1 - xc0) / etapas;
    const cubo = x => lerp(0.42, 0.6, (x - xc0) / (xc1 - xc0));
    const punta = x => lerp(1.06, 0.79, (x - xc0) / (xc1 - xc0));

    // Álabes guía de entrada variables, con anillo de mando, palancas y actuador.
    const xIgv = xc0 - 0.02;
    g.add(fila({ x: xIgv, rCubo: cubo(xc0) - 0.01, rPunta: punta(xc0) + 0.02, n: 30, cuerda: 0.12, calado: -0.3, mat: m.oro, curvatura: 0.03, espesor: 0.09, torsion: 0.15 }));
    g.add(malla(aro(1.25, xIgv, 0.022), m.laton));
    g.add(instancias(new THREE.BoxGeometry(1, 1, 1), m.laton, corona(30, a => polar(xIgv + 0.035, 1.15, a, [0.05, 0.2, 0.018]))));
    g.add(instancias(ejeX(new THREE.CylinderGeometry(1, 1, 1, 10)), m.pulido, corona(30, a => polar(xIgv, 1.09, a, [0.05, 0.022, 0.022]))));
    const actuador = new THREE.Group();
    actuador.add(malla(new THREE.CylinderGeometry(0.045, 0.045, 0.42, 20).rotateX(Math.PI / 2), m.pulido));
    actuador.add(malla(new THREE.CylinderGeometry(0.06, 0.06, 0.2, 20).rotateX(Math.PI / 2).translate(0, 0, -0.26), m.oscuro));
    actuador.position.set(xIgv + 0.1, 1.38, 0.18);
    g.add(actuador);
    // Biela del actuador al anillo de mando y su soporte sobre la brida.
    g.add(tubo([[xIgv + 0.1, 1.38, -0.03], [xIgv + 0.05, 1.3, -0.04], [xIgv, 1.255, -0.03]], 0.012, m.pulido, 8));
    g.add(malla(new THREE.BoxGeometry(0.08, 0.2, 0.06).translate(xIgv + 0.1, 1.3, 0.42), m.oscuro));

    // Rotor: tambor cónico, discos y 8 etapas de álabes de titanio con torsión.
    const rotor = new THREE.Group();
    rotor.add(malla(cilindro(0.42, 0.6, xc1 - xc0, (xc0 + xc1) / 2), m.acero));
    for (let e = 0; e < etapas; e++) {
      const x = xc0 + (e + 0.5) * paso;
      rotor.add(fila({ x, rCubo: cubo(x), rPunta: punta(x) - 0.012, n: 28 + e * 2, cuerda: 0.16 - e * 0.006, calado: 0.62 - e * 0.02, mat: m.titanio, curvatura: 0.045, espesor: 0.075, torsion: 0.55 }));
      rotor.add(malla(disco(cubo(x) - 0.03, cubo(x) + 0.012, x, 0.075), m.pulido));
      rotor.add(pernos(m.oro, x + 0.04, cubo(x) - 0.08, 12, 0.012));
    }
    rotor.add(malla(disco(0.13, 0.62, xc1 + 0.02, 0.05), m.acero));
    g.add(rotor);
    t.rotores.push(rotor);

    // Estatores: álabes fijos con bandas interior y exterior.
    for (let e = 0; e < etapas; e++) {
      const x = xc0 + (e + 0.95) * paso;
      g.add(fila({ x, rCubo: cubo(x) + 0.015, rPunta: punta(x), n: 34 + e * 2, cuerda: 0.1, calado: -0.48, mat: m.oro, curvatura: 0.06, espesor: 0.08, torsion: 0.25, fase: 0.5 }));
      g.add(malla(cilindro(cubo(x) + 0.012, cubo(x) + 0.012, 0.07, x, 96, true), m.laton));
      g.add(malla(aro(punta(x) + 0.014, x, 0.009), m.laton));
    }
    // Bridas de entrada y salida.
    g.add(malla(disco(1.06, 1.2, xc0 - 0.08, 0.04), m.acero));
    g.add(pernos(m.laton, xc0 - 0.055, 1.14, 32, 0.02));
    g.add(malla(disco(0.8, 0.95, xc1 + 0.06, 0.04), m.acero));
    g.add(pernos(m.laton, xc1 + 0.085, 0.89, 28, 0.018));
    // Orificios de sangrado en la etapa 5, con su colector.
    const xs = xc0 + 5 * paso;
    g.add(instancias(ejeX(new THREE.CylinderGeometry(1, 1, 1, 12)).rotateZ(Math.PI / 2), m.hueco, corona(16, a => polar(xs, punta(xs) + 0.02, a, [0.03, 0.012, 0.03]))));
    g.add(malla(aro(punta(xs) + 0.07, xs, 0.035), m.acero));
  }

  // ---------------- CÁMARA DE COMBUSTIÓN (diez tubos de llama) ----------------
  {
    const g = nueva("camara"), m = juego();
    const R = 0.86, N = 10, rc = 0.17;
    const centro = a => [R * Math.cos(a), R * Math.sin(a)];
    // Carcasa interior entre compresor y turbina, con bridas.
    g.add(malla(cilindro(0.46, 0.5, 1.42, 0.32), m.oscuro));
    g.add(malla(disco(0.44, 0.58, -0.36, 0.04), m.acero));
    g.add(pernos(m.laton, -0.38, 0.52, 20, 0.016, true));
    g.add(malla(disco(0.48, 0.62, 1.0, 0.04), m.acero));
    g.add(pernos(m.laton, 1.025, 0.56, 20, 0.016));
    // Colector de combustible.
    g.add(malla(aro(1.08, -0.4, 0.035), m.oro));
    g.add(tubo([[-0.4, 1.08, 0], [-0.4, 1.3, 0.05], [-0.55, 1.55, 0.1]], 0.03, m.oro));

    for (let k = 0; k < N; k++) {
      const a = k / N * Math.PI * 2;
      const [y, z] = centro(a);
      const lata = new THREE.Group();
      lata.position.set(0, y, z);
      // Cuerpo con recubrimiento térmico, domo, bandas de refrigeración y brida trasera.
      lata.add(malla(cilindro(rc, rc + 0.02, 0.92, 0.35, 40), m.cobre));
      lata.add(malla(new THREE.SphereGeometry(rc, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2).rotateZ(Math.PI / 2).translate(-0.11, 0, 0), m.cobre));
      for (const xb of [0.0, 0.22, 0.44, 0.66]) lata.add(malla(aro(rc + 0.01 + xb * 0.03, xb, 0.008, 48), m.oro));
      lata.add(malla(disco(rc + 0.01, rc + 0.06, 0.82, 0.03, 48), m.acero));
      lata.add(pernos(m.laton, 0.84, rc + 0.04, 10, 0.011));
      // Orificios de dilución: dos filas, con el brillo de la llama.
      for (const [xh, n, rh] of [[0.3, 8, 0.024], [0.55, 10, 0.017]]) {
        const r = rc + 0.02 * (xh / 0.92) + 0.001;
        lata.add(instancias(new THREE.CylinderGeometry(1, 1, 1, 14), m.brasa, corona(n, b => polar(xh, r, b, [rh, 0.008, rh]), k * 0.13)));
      }
      // Inyector con remolinador en el domo.
      lata.add(malla(cilindro(0.035, 0.05, 0.12, -0.3, 20), m.pulido));
      lata.add(malla(disco(0.02, 0.07, -0.25, 0.015, 32), m.laton));
      // Pieza de transición hacia la entrada de la turbina.
      lata.add(malla(torno([[rc + 0.02, 0], [rc + 0.005, 0.1], [rc - 0.03, 0.2]], 40).translate(0.81, 0, 0), m.inconel));
      g.add(lata);
      // Tubería de combustible del colector al inyector.
      const rT = 1.08;
      g.add(tubo([[-0.4, rT * Math.cos(a), rT * Math.sin(a)], [-0.42, 0.98 * Math.cos(a), 0.98 * Math.sin(a)], [-0.36, y, z]], 0.012, m.oro, 16));
      // Tubo de encendido cruzado hacia el tubo vecino.
      const b = (k + 1) / N * Math.PI * 2, [y2, z2] = centro(b);
      const d = new THREE.Vector3(0, y2 - y, z2 - z).normalize().multiplyScalar(rc);
      g.add(tubo([[0.08, y + d.y, z + d.z], [0.08, (y + y2) / 2 * 1.03, (z + z2) / 2 * 1.03], [0.08, y2 - d.y, z2 - d.z]], 0.022, m.acero, 12));
    }
    // Dos bujías de encendido.
    for (const k of [2, 7]) {
      const a = k / N * Math.PI * 2;
      const bujia = new THREE.Group();
      bujia.add(malla(new THREE.CylinderGeometry(0.025, 0.025, 0.28, 16).translate(0, 0.14, 0), m.ceramica));
      bujia.add(malla(new THREE.CylinderGeometry(0.04, 0.04, 0.05, 6).translate(0, 0.2, 0), m.pulido));
      bujia.position.set(0.12, (R + rc) * Math.cos(a), (R + rc) * Math.sin(a));
      bujia.rotation.x = a;
      g.add(bujia);
    }
  }

  // ---------------- TURBINA ----------------
  {
    const g = nueva("turbina"), m = juego();
    const xt0 = 1.05, xt1 = 2.15, etapas = 4, paso = (xt1 - xt0) / etapas;
    const cubo = x => lerp(0.62, 0.52, (x - xt0) / (xt1 - xt0));
    const punta = x => lerp(0.95, 1.24, (x - xt0) / (xt1 - xt0));
    const rotor = new THREE.Group();
    rotor.add(malla(cilindro(0.62, 0.52, xt1 - xt0, (xt0 + xt1) / 2), m.oscuro));
    for (let e = 0; e < etapas; e++) {
      // Toberas (fijas): curvatura fuerte, con plataformas interior y exterior.
      const xn = xt0 + (e + 0.15) * paso;
      g.add(fila({ x: xn, rCubo: cubo(xn) + 0.01, rPunta: punta(xn), n: 26 + e * 4, cuerda: 0.13, calado: 0.55, mat: m.oro, curvatura: 0.11, espesor: 0.15, torsion: 0.2 }));
      g.add(malla(cilindro(cubo(xn) + 0.01, cubo(xn) + 0.01, 0.1, xn, 96, true), m.laton));
      g.add(malla(aro(punta(xn) + 0.012, xn, 0.012), m.laton));
      // Rotor: disco con agujeros de equilibrado, álabes de superaleación y banda de punta.
      const xr = xt0 + (e + 0.65) * paso;
      rotor.add(fila({ x: xr, rCubo: cubo(xr), rPunta: punta(xr) - 0.015, n: 34 + e * 6, cuerda: 0.15, calado: -0.68, mat: m.inconel, curvatura: 0.12, espesor: 0.16, torsion: 0.45 }));
      rotor.add(malla(disco(0.14, cubo(xr) + 0.01, xr, 0.09), m.acero));
      rotor.add(instancias(ejeX(new THREE.CylinderGeometry(1, 1, 1, 14)), m.hueco, corona(10, a => polar(xr, 0.36, a, [0.095, 0.035, 0.035]))));
      rotor.add(malla(cilindro(punta(xr) - 0.012, punta(xr) - 0.01, 0.035, xr, 96, true), m.cobre));
      rotor.add(pernos(m.oro, xr + 0.05, 0.22, 12, 0.014));
    }
    g.add(rotor);
    t.rotores.push(rotor);
    // Anillos de carcasa y bridas.
    for (let e = 0; e <= etapas; e++) {
      const x = xt0 + e * paso;
      g.add(malla(aro(punta(x) + 0.035, x, 0.014), m.oro));
    }
    g.add(malla(disco(0.95, 1.08, xt0 - 0.04, 0.04), m.acero));
    g.add(pernos(m.laton, xt0 - 0.065, 1.02, 30, 0.018, true));
    g.add(malla(disco(1.24, 1.37, xt1 + 0.04, 0.04), m.acero));
    g.add(pernos(m.laton, xt1 + 0.065, 1.31, 36, 0.02));
  }

  // ---------------- ESCAPE ----------------
  {
    const g = nueva("escape"), m = juego();
    g.add(malla(torno([[1.25, 0], [1.34, 0.5], [1.55, 1.1], [1.76, 1.6], [1.8, 1.62]]).translate(2.2, 0, 0), m.doble));
    g.add(malla(aro(1.79, 3.82, 0.04), m.oro));
    g.add(malla(disco(1.24, 1.38, 2.22, 0.04), m.acero));
    g.add(pernos(m.laton, 2.245, 1.31, 36, 0.02));
    // Cono de cola con nervios y punta.
    g.add(malla(torno([[0.52, 0], [0.5, 0.4], [0.42, 0.85], [0.26, 1.25], [0.08, 1.5], [0.001, 1.56]]).translate(2.2, 0, 0), m.acero));
    for (const x of [2.45, 2.8, 3.15]) g.add(malla(aro(lerp(0.51, 0.3, (x - 2.2) / 1.1), x, 0.01, 64), m.oro));
    // Seis montantes de perfil simétrico que sujetan el cono.
    g.add(fila({ x: 2.6, rCubo: 0.46, rPunta: 1.3, n: 6, cuerda: 0.5, calado: 0, mat: m.acero, curvatura: 0, espesor: 0.18, torsion: 0, fase: 0.25 }));
    // Termopares de escape: varillas radiales con cabeza.
    const xT = 3.05, rP = lerp(1.55, 1.76, (xT - 3.3) / 0.5 + 0.0);
    g.add(instancias(new THREE.CylinderGeometry(0.012, 0.012, 1, 8), m.pulido, corona(12, a => polar(xT, rP - 0.05, a, [1, 0.35, 1]))));
    g.add(instancias(new THREE.CylinderGeometry(0.03, 0.03, 0.05, 6), m.laton, corona(12, a => polar(xT, rP + 0.14, a))));
  }

  // ---------------- EJE ----------------
  {
    const g = nueva("eje"), m = juego();
    const giro = new THREE.Group();
    // Árbol escalonado: cuerpo, muñones pulidos y collar de empuje.
    giro.add(malla(cilindro(0.13, 0.13, 8.2, 0.25, 40), m.oro));
    for (const xj of [-3.0, 2.75]) {
      giro.add(malla(cilindro(0.155, 0.155, 0.32, xj, 48), m.pulido));
      for (let i = 0; i < 6; i++) giro.add(malla(aro(0.16, xj + (xj < 0 ? 0.24 : -0.24) + (xj < 0 ? 1 : -1) * i * 0.03, 0.009, 48), m.laton));
    }
    giro.add(malla(disco(0.13, 0.33, -0.25, 0.07), m.pulido));
    giro.add(malla(cilindro(0.155, 0.155, 0.08, -0.25, 48), m.oro));
    // Chavetero y acople flexible de láminas hacia la carga.
    giro.add(malla(new THREE.BoxGeometry(0.3, 0.035, 0.05).translate(4.15, 0.13, 0), m.oscuro));
    giro.add(malla(cilindro(0.22, 0.22, 0.2, 4.32, 48), m.acero));
    for (let i = 0; i < 4; i++) giro.add(malla(disco(0.08, 0.32, 4.45 + i * 0.022, 0.012), i % 2 ? m.laton : m.pulido));
    giro.add(malla(disco(0.12, 0.33, 4.57, 0.05), m.acero));
    giro.add(pernos(m.pulido, 4.6, 0.26, 8, 0.024));
    giro.add(pernos(m.pulido, 4.42, 0.26, 8, 0.024, true));
    g.add(giro);
    t.rotores.push(giro);
    // Cajas de cojinetes (fijas): carcasa partida, pernos de cierre y tubería de aceite.
    for (const xj of [-3.0, 2.75]) {
      g.add(malla(disco(0.17, 0.32, xj, 0.3), m.oscuro));
      g.add(malla(new THREE.BoxGeometry(0.34, 0.05, 0.7).translate(xj, 0, 0), m.acero));
      for (const s of [-1, 1]) g.add(instancias(new THREE.CylinderGeometry(0.018, 0.018, 0.1, 6), m.laton,
        [-0.1, 0.1].map(dx => new THREE.Matrix4().makeTranslation(xj + dx, 0.05, s * 0.29))));
      g.add(tubo([[xj, 0.3, 0], [xj, 0.55, 0.02], [xj + 0.15, 0.72, 0.05]], 0.025, m.laton, 12));
    }
  }

  // Carcasa en líneas doradas: un trazo de plano, no una pieza física.
  const perfil = [[1.78, 0], [1.12, 1.1], [1.09, 1.45], [0.83, 3.62], [1.16, 3.85], [1.16, 4.95], [0.98, 5.1], [1.28, 6.2], [1.76, 7.85]];
  const carcasa = new THREE.LineSegments(
    new THREE.EdgesGeometry(torno(perfil, 28), 1),
    new THREE.LineBasicMaterial({ color: "#e8c878", transparent: true, opacity: 0.2 }));
  carcasa.position.x = -4.05;
  carcasa.name = "carcasa";
  t.carcasa = carcasa;
  t.grupo.add(carcasa);
}
