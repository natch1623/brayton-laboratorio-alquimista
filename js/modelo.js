// Turbina de gas industrial de un eje. Modelo provisional hecho con código.
// Para usar un .glb: define MODELO_URL en main.js. El archivo debe tener nodos llamados
// admision, compresor, camara, turbina, eje y escape, con el eje de giro sobre X.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

export const PIEZAS = ["admision", "compresor", "camara", "turbina", "eje", "escape"];
export const CENTRO_PIEZA = { admision: -3.3, compresor: -1.5, camara: 0.35, turbina: 1.6, eje: 0.2, escape: 3.0 };
const EXPLOSION = {
  admision: [-1.8, 0, 0], compresor: [-0.9, 0, 0], camara: [0, 1.5, 0],
  turbina: [0.9, 0, 0], escape: [1.9, 0, 0], eje: [0, -1.5, 0],
};

const acero = () => new THREE.MeshStandardMaterial({ color: "#4a4650", metalness: 0.88, roughness: 0.34, transparent: true });
const oro = () => new THREE.MeshStandardMaterial({ color: "#d4a94e", metalness: 1, roughness: 0.28, transparent: true });
const cobre = () => new THREE.MeshStandardMaterial({ color: "#8c5233", metalness: 0.9, roughness: 0.4, transparent: true });
const doble = m => { m.side = THREE.DoubleSide; return m; };

function torno(perfil, segmentos = 72) {
  const g = new THREE.LatheGeometry(perfil.map(([r, y]) => new THREE.Vector2(r, y)), segmentos);
  g.rotateZ(-Math.PI / 2); // eje del torno (Y) → X
  return g;
}

function cilindroX(rInicio, rFin, largo, segmentos = 48, abierto = false) {
  const g = new THREE.CylinderGeometry(rFin, rInicio, largo, segmentos, 1, abierto);
  g.rotateZ(-Math.PI / 2);
  return g;
}

// Corona de álabes instanciada: etapas entre x0 y x1, radios de cubo y punta por posición.
function alabes({ etapas, porEtapa, x0, x1, cubo, punta, axial, grosor, calado, material, desfase = 0 }) {
  const geo = new THREE.BoxGeometry(axial, 1, grosor);
  const malla = new THREE.InstancedMesh(geo, material, etapas * porEtapa);
  const m = new THREE.Matrix4();
  const qAng = new THREE.Quaternion();
  const qCal = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), calado);
  const eX = new THREE.Vector3(1, 0, 0);
  let n = 0;
  for (let e = 0; e < etapas; e++) {
    const x = x0 + (e + 0.5 + desfase) * (x1 - x0) / etapas;
    const rc = cubo(x); const h = punta(x) - rc;
    for (let k = 0; k < porEtapa; k++) {
      const ang = (k / porEtapa) * Math.PI * 2 + e * 0.21;
      qAng.setFromAxisAngle(eX, ang).multiply(qCal);
      const rm = rc + h / 2;
      m.compose(new THREE.Vector3(x, rm * Math.cos(ang), rm * Math.sin(ang)), qAng, new THREE.Vector3(1, h, 1));
      malla.setMatrixAt(n++, m);
    }
  }
  return malla;
}

const lerp = (a, b, t) => a + (b - a) * t;

export class Turbina {
  constructor(escena) {
    this.grupo = new THREE.Group();
    escena.add(this.grupo);
    this.piezas = {};
    this.rotores = [];
    this.base = {};
    this.explosion = 0;
    this.luzCamara = new THREE.PointLight("#ff7a3a", 0, 5, 1.6);
    this.luzCamara.position.set(0.35, 0, 0);
    this.grupo.add(this.luzCamara);
  }

  static async crear(escena, url) {
    const t = new Turbina(escena);
    if (url) {
      try {
        const gltf = await new GLTFLoader().loadAsync(url);
        const faltan = PIEZAS.filter(n => !gltf.scene.getObjectByName(n));
        if (faltan.length) throw new Error("Faltan piezas en el .glb: " + faltan.join(", "));
        t.grupo.add(gltf.scene);
        for (const n of PIEZAS) t.registrar(n, gltf.scene.getObjectByName(n));
        gltf.scene.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; } });
        t.construirExtras();
        return t;
      } catch (error) {
        console.warn("Se usa el modelo provisional.", error);
      }
    }
    t.construir();
    t.construirExtras();
    return t;
  }

  registrar(nombre, objeto) {
    objeto.name = nombre;
    this.piezas[nombre] = objeto;
    this.base[nombre] = objeto.position.clone();
  }

  construir() {
    const nuevo = nombre => { const g = new THREE.Group(); this.grupo.add(g); this.registrar(nombre, g); return g; };

    // Admisión: boca acampanada, cono de nariz y soportes.
    const admision = nuevo("admision");
    const boca = new THREE.Mesh(torno([[1.78, 0], [1.52, 0.1], [1.3, 0.32], [1.16, 0.66], [1.1, 1.05]]), doble(acero()));
    boca.position.x = -4.05;
    const nariz = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.95, 40).rotateZ(Math.PI / 2), acero());
    nariz.position.x = -3.12;
    admision.add(boca, nariz);
    const bordeBoca = new THREE.Mesh(new THREE.TorusGeometry(1.78, 0.025, 8, 96).rotateY(Math.PI / 2), oro());
    bordeBoca.position.x = -4.05;
    admision.add(bordeBoca);
    for (let k = 0; k < 4; k++) {
      const soporte = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.7, 0.04), oro());
      const a = k * Math.PI / 2 + Math.PI / 4;
      soporte.position.set(-3.05, 0.78 * Math.cos(a), 0.78 * Math.sin(a));
      soporte.rotation.x = a;
      admision.add(soporte);
    }

    // Compresor axial: tambor, 8 etapas de rotor y estator, anillos de carcasa.
    const compresor = nuevo("compresor");
    const xc0 = -2.62, xc1 = -0.42;
    const cuboC = x => lerp(0.42, 0.6, (x - xc0) / (xc1 - xc0));
    const puntaC = x => lerp(1.06, 0.79, (x - xc0) / (xc1 - xc0));
    const rotorC = new THREE.Group();
    rotorC.add(new THREE.Mesh(cilindroX(0.42, 0.6, xc1 - xc0).translate((xc0 + xc1) / 2, 0, 0), acero()));
    rotorC.add(alabes({ etapas: 8, porEtapa: 22, x0: xc0, x1: xc1, cubo: cuboC, punta: puntaC, axial: 0.15, grosor: 0.03, calado: 0.55, material: acero() }));
    const estatorC = alabes({ etapas: 8, porEtapa: 26, x0: xc0, x1: xc1, cubo: cuboC, punta: puntaC, axial: 0.09, grosor: 0.02, calado: -0.5, material: oro(), desfase: 0.45 });
    compresor.add(rotorC, estatorC);
    for (let e = 0; e <= 8; e += 2) {
      const x = xc0 + e * (xc1 - xc0) / 8;
      const anillo = new THREE.Mesh(new THREE.TorusGeometry(puntaC(x) + 0.03, 0.012, 6, 96).rotateY(Math.PI / 2), oro());
      anillo.position.x = x;
      compresor.add(anillo);
    }
    this.rotores.push(rotorC);

    // Cámara de combustión: diez tubos de llama, colector de combustible e inyectores.
    const camara = nuevo("camara");
    for (let k = 0; k < 10; k++) {
      const a = k / 10 * Math.PI * 2;
      const tubo = new THREE.Mesh(cilindroX(0.14, 0.18, 1.15, 28), cobre());
      tubo.position.set(0.35, 0.86 * Math.cos(a), 0.86 * Math.sin(a));
      const inyector = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), oro());
      inyector.position.set(-0.26, 0.86 * Math.cos(a), 0.86 * Math.sin(a));
      camara.add(tubo, inyector);
    }
    const colector = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.03, 8, 96).rotateY(Math.PI / 2), oro());
    colector.position.x = -0.28;
    camara.add(colector);

    // Turbina: cuatro etapas de toberas y rotor.
    const turbina = nuevo("turbina");
    const xt0 = 1.05, xt1 = 2.15;
    const cuboT = x => lerp(0.62, 0.52, (x - xt0) / (xt1 - xt0));
    const puntaT = x => lerp(0.95, 1.24, (x - xt0) / (xt1 - xt0));
    const rotorT = new THREE.Group();
    rotorT.add(new THREE.Mesh(cilindroX(0.62, 0.52, xt1 - xt0).translate((xt0 + xt1) / 2, 0, 0), acero()));
    rotorT.add(alabes({ etapas: 4, porEtapa: 30, x0: xt0, x1: xt1, cubo: cuboT, punta: puntaT, axial: 0.17, grosor: 0.045, calado: -0.62, material: cobre(), desfase: 0.2 }));
    const toberas = alabes({ etapas: 4, porEtapa: 32, x0: xt0, x1: xt1, cubo: cuboT, punta: puntaT, axial: 0.1, grosor: 0.025, calado: 0.6, material: oro(), desfase: -0.25 });
    turbina.add(rotorT, toberas);
    for (let e = 0; e <= 4; e += 2) {
      const x = xt0 + e * (xt1 - xt0) / 4;
      const anillo = new THREE.Mesh(new THREE.TorusGeometry(puntaT(x) + 0.03, 0.014, 6, 96).rotateY(Math.PI / 2), oro());
      anillo.position.x = x;
      turbina.add(anillo);
    }
    this.rotores.push(rotorT);

    // Escape: difusor y cono de cola.
    const escape = nuevo("escape");
    const difusor = new THREE.Mesh(torno([[1.24, 0], [1.34, 0.5], [1.55, 1.1], [1.74, 1.6]]), doble(acero()));
    difusor.position.x = 2.2;
    const cola = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.45, 40).rotateZ(-Math.PI / 2), acero());
    cola.position.x = 2.92;
    const bordeEscape = new THREE.Mesh(new THREE.TorusGeometry(1.74, 0.025, 8, 96).rotateY(Math.PI / 2), oro());
    bordeEscape.position.x = 3.8;
    escape.add(difusor, cola, bordeEscape);

    // Eje: transmite el trabajo de la turbina al compresor y a la carga.
    const eje = nuevo("eje");
    const barra = new THREE.Mesh(cilindroX(0.13, 0.13, 8.6, 32), oro());
    barra.position.x = 0.3;
    const acople = new THREE.Mesh(cilindroX(0.3, 0.3, 0.12, 40), oro());
    acople.position.x = 4.55;
    eje.add(barra, acople);
    this.rotores.push(eje);

    // Carcasa en líneas doradas: un trazo de plano, no una pieza física.
    const perfil = [[1.78, 0], [1.12, 1.1], [1.09, 1.45], [0.83, 3.62], [1.16, 3.85], [1.16, 4.95], [0.98, 5.1], [1.28, 6.2], [1.76, 7.85]];
    const carcasa = new THREE.LineSegments(
      new THREE.EdgesGeometry(torno(perfil, 28), 1),
      new THREE.LineBasicMaterial({ color: "#e8c878", transparent: true, opacity: 0.2 }));
    carcasa.position.x = -4.05;
    carcasa.name = "carcasa";
    this.carcasa = carcasa;
    this.grupo.add(carcasa);
  }

  materiales(nombre) {
    const lista = [];
    this.piezas[nombre].traverse(o => { if (o.material) lista.push(o.material); });
    return lista;
  }

  // Aislar piezas: las demás quedan translúcidas.
  aislar(nombres, duracion = 0.8) {
    for (const n of PIEZAS) {
      const visible = !nombres || nombres.includes(n);
      for (const m of this.materiales(n)) {
        m.depthWrite = visible;
        gsap.to(m, { opacity: visible ? 1 : 0.1, duration: duracion, overwrite: "auto" });
      }
    }
    if (this.carcasa) gsap.to(this.carcasa.material, { opacity: nombres ? 0.08 : 0.2, duration: duracion });
  }

  // Brillo propio de una pieza con el color de la fase.
  resaltar(nombres, color, intensidad = 0.35, duracion = 0.8) {
    const c = new THREE.Color(color);
    for (const n of PIEZAS) {
      const activa = nombres && nombres.includes(n);
      for (const m of this.materiales(n)) {
        if (!m.emissive) continue;
        if (activa) m.emissive.copy(c);
        gsap.to(m, { emissiveIntensity: activa ? intensidad : 0, duration: duracion, overwrite: "auto" });
      }
    }
  }

  explotar(f, duracion = 1.6) {
    this.explosion = f;
    for (const n of PIEZAS) {
      const [dx, dy, dz] = EXPLOSION[n];
      const b = this.base[n];
      gsap.to(this.piezas[n].position, { x: b.x + dx * f, y: b.y + dy * f, z: b.z + dz * f, duration: duracion, ease: "power3.inOut" });
    }
    if (this.carcasa) gsap.to(this.carcasa.material, { opacity: f ? 0 : 0.2, duration: duracion / 2 });
  }


  // Piezas añadidas de las mejoras (cristales) y lazo del modelo cerrado equivalente.
  construirExtras() {
    const tubo = (puntos, color, radio = 0.045) => new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(puntos.map(p => new THREE.Vector3(...p))), 64, radio, 10),
      new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.5, metalness: 0.3, roughness: 0.4, transparent: true, opacity: 0.9 }));
    const cristal = (color, radio) => {
      const g = new THREE.Group();
      const geo = new THREE.OctahedronGeometry(radio, 0).scale(0.8, 1.35, 0.8);
      g.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
        color, emissive: color, emissiveIntensity: 0.55, metalness: 0.1, roughness: 0.15,
        transparent: true, opacity: 0.78, flatShading: true })));
      g.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: "#f3dfa2" })));
      return g;
    };
    const nuevo = (nombre, color, pos, radio, tubos) => {
      const g = new THREE.Group();
      const c = cristal(color, radio);
      c.position.set(...pos);
      g.add(c);
      for (const t of tubos) g.add(tubo(t, color));
      g.scale.setScalar(0.001);
      g.visible = false;
      this.grupo.add(g);
      this.cristales[nombre] = { grupo: g, gema: c };
    };
    this.cristales = {};
    nuevo("regenerador", "#2fb59a", [1.0, 2.9, 0], 0.55, [
      [[-0.45, 0.95, 0], [-0.3, 2.2, 0], [0.6, 2.9, 0]],
      [[1.4, 2.9, 0], [0.4, 1.9, 0], [-0.2, 0.95, 0]],
      [[3.4, 1.5, 0], [2.4, 2.9, 0], [1.45, 2.95, 0]],
      [[0.6, 3.1, 0], [1.6, 3.9, 0], [3.2, 4.0, 0]],
    ]);
    nuevo("interenfriador", "#a8e6f0", [-1.5, 2.6, 0], 0.4, [
      [[-1.85, 0.95, 0], [-1.9, 2.0, 0], [-1.6, 2.6, 0]],
      [[-1.4, 2.6, 0], [-1.1, 2.0, 0], [-1.15, 0.9, 0]],
    ]);
    nuevo("recalentador", "#ff8a3c", [1.6, 2.6, 0], 0.4, [
      [[1.35, 1.0, 0], [1.3, 2.0, 0], [1.5, 2.6, 0]],
      [[1.7, 2.6, 0], [1.9, 2.0, 0], [1.85, 1.15, 0]],
    ]);
    // Lazo 4 → 1 bajo la máquina, con el intercambiador de rechazo de calor.
    const lazo = tubo([[3.9, 0, 0], [4.9, -0.9, 0], [4.4, -2.7, 0], [0, -3.1, 0], [-4.4, -2.7, 0], [-5.0, -0.9, 0], [-4.15, 0, 0]], "#7c8bd9", 0.07);
    this.lazo = new THREE.Group();
    this.lazo.add(lazo);
    const rechazo = cristal("#7c8bd9", 0.5);
    rechazo.position.set(0, -3.1, 0);
    rechazo.rotation.z = Math.PI / 2;
    this.lazo.add(rechazo);
    this.lazoTubo = lazo;
    this.lazoIndices = lazo.geometry.index.count;
    lazo.geometry.setDrawRange(0, 0);
    rechazo.scale.setScalar(0.001);
    this.lazoGema = rechazo;
    this.grupo.add(this.lazo);
  }

  mostrarCristales(nombres, duracion = 1.2) {
    for (const [n, c] of Object.entries(this.cristales)) {
      const on = nombres.includes(n);
      if (on) c.grupo.visible = true;
      gsap.to(c.grupo.scale, { x: on ? 1 : 0.001, y: on ? 1 : 0.001, z: on ? 1 : 0.001,
        duration: duracion, ease: on ? "back.out(1.6)" : "power2.in",
        onComplete: () => { if (!on) c.grupo.visible = false; } });
    }
  }

  mostrarLazo(visible, duracion = 1.6) {
    const estado = { f: this.lazoTubo.geometry.drawRange.count / this.lazoIndices };
    const tl = gsap.timeline();
    tl.to(estado, { f: visible ? 1 : 0, duration: duracion, ease: "power2.inOut",
      onUpdate: () => this.lazoTubo.geometry.setDrawRange(0, Math.floor(estado.f * this.lazoIndices / 6) * 6) }, 0);
    tl.to(this.lazoGema.scale, { x: visible ? 1 : 0.001, y: visible ? 1 : 0.001, z: visible ? 1 : 0.001, duration: duracion * 0.6, ease: "back.out(1.5)" }, visible ? duracion * 0.5 : 0);
    return tl;
  }

  // Punto del mundo para anclar etiquetas a una pieza (sigue la vista explosionada).
  ancla(nombre, alto = 0) {
    const p = this.piezas[nombre].position;
    const b = this.base[nombre];
    return new THREE.Vector3(CENTRO_PIEZA[nombre] + p.x - b.x, p.y - b.y + alto, p.z - b.z);
  }

  animarCristales(t) {
    for (const c of Object.values(this.cristales)) if (c.grupo.visible) c.gema.rotation.y = t * 0.6;
    if (this.lazoGema) this.lazoGema.rotation.x = t * 0.6;
  }

  girar(dt, velocidad) {
    for (const r of this.rotores) r.rotation.x += dt * velocidad;
  }
}
