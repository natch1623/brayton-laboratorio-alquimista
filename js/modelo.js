// Turbina de gas industrial de un eje. Modelo provisional hecho con código.
// Para usar un .glb: define MODELO_URL en main.js. El archivo debe tener nodos llamados
// admision, compresor, camara, turbina, eje y escape, con el eje de giro sobre X.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { construirDetalle } from "./modelo-detalle.js";

export const PIEZAS = ["admision", "compresor", "camara", "turbina", "eje", "escape"];
export const CENTRO_PIEZA = { admision: -3.3, compresor: -1.5, camara: 0.35, turbina: 1.6, eje: 0.2, escape: 3.0 };
export const EXPLOSION = {
  admision: [-1.8, 0, 0], compresor: [-0.9, 0, 0], camara: [0, 1.5, 0],
  turbina: [0.9, 0, 0], escape: [1.9, 0, 0], eje: [0, -1.5, 0],
};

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

  // Modelo provisional detallado (js/modelo-detalle.js).
  construir() {
    construirDetalle(this);
  }

  materiales(nombre) {
    const lista = new Set();
    this.piezas[nombre].traverse(o => { if (o.material) lista.add(o.material); });
    return [...lista];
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
    this.lazo.visible = false;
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
    // Una orden nueva anula la anterior: si se avanza rápido, mostrar y ocultar no deben pelearse.
    this.lineaLazo?.kill();
    gsap.killTweensOf(this.lazoGema.scale);
    if (visible) this.lazo.visible = true;
    const estado = { f: this.lazoTubo.geometry.drawRange.count / this.lazoIndices };
    const tl = gsap.timeline({ onComplete: () => { if (!visible) this.lazo.visible = false; } });
    this.lineaLazo = tl;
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
