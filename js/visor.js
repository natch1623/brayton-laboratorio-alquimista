// Visor 3D táctil del mando: la misma turbina que la presentación, con su cámara sincronizada.
// Un dedo gira, dos dedos acercan, un toque elige una pieza, mantener pulsado señala.
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { Turbina, PIEZAS } from "./modelo.js";

const NOMBRES = { admision: "Admisión", compresor: "Compresor", camara: "Cámara", turbina: "Turbina", escape: "Escape", eje: "Eje" };
const ALTO = { admision: 1.9, compresor: 2.9, camara: 1.9, turbina: 2.9, escape: 1.9, eje: -1.2 };
const DIST_BASE = 21;
// El teléfono está en vertical: se mira en la misma dirección que el proyector, pero algo más cerca para que el modelo llene el visor.
const CERCA = 1.05;

export class Visor {
  // al: { orbita(p, o), pieza(id), marca(punto), puntero(punto|null), centrar(), modo(texto, clase) }
  static async crear(contenedor, al) {
    const v = new Visor(contenedor, al);
    v.turbina = await Turbina.crear(v.escena, null);
    v.crearEtiquetas();
    v.iniciarGestos();
    v.renderer.setAnimationLoop(() => v.cuadro());
    return v;
  }

  constructor(contenedor, al) {
    this.cont = contenedor;
    this.al = al;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    contenedor.prepend(this.renderer.domElement);

    this.escena = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.escena.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.escena.environmentIntensity = 0.6;
    const clave = new THREE.DirectionalLight("#ffe2b0", 2.2); clave.position.set(4, 6, 5);
    const contra = new THREE.DirectionalLight("#9fbcff", 1.1); contra.position.set(-6, 2, -5);
    this.escena.add(new THREE.HemisphereLight("#f3e6c8", "#1a1424", 0.75), clave, contra);

    // Rejilla polar bajo el modelo.
    const rejilla = new THREE.PolarGridHelper(7, 16, 6, 96, "#d8b25c", "#d8b25c");
    rejilla.position.y = -3.2;
    for (const m of [rejilla.material].flat()) { m.transparent = true; m.opacity = 0.16; m.depthWrite = false; }
    this.escena.add(rejilla);

    this.camara = new THREE.PerspectiveCamera(50, 1, 0.1, 400);
    this.pos = new THREE.Vector3(0.4, 5.2, 21);   // cámara mostrada
    this.obj = new THREE.Vector3(0.3, 0.2, 0);
    this.metaPos = this.pos.clone();              // cámara que llega de la presentación
    this.metaObj = this.obj.clone();
    this.esf = new THREE.Spherical();
    this.tocandoHasta = 0;
    this.reloj = new THREE.Clock();
    this.rayo = new THREE.Raycaster();
    this.estado = { explosion: 0, aislar: "null", foco: null };

    new ResizeObserver(() => this.ajustar()).observe(contenedor);
    this.ajustar();
  }

  ajustar() {
    const w = this.cont.clientWidth, h = this.cont.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camara.aspect = w / h;
    // Campo vertical que deja ver el modelo a lo ancho del teléfono.
    this.camara.fov = THREE.MathUtils.clamp(34 / Math.min(this.camara.aspect, 1), 40, 62);
    this.camara.updateProjectionMatrix();
  }

  // ---------- Sincronización ----------
  recibirCamara(p, o) {
    this.metaPos.set(...p);
    this.metaObj.set(...o);
  }

  recibirEstado(m) {
    if (!this.turbina) return;
    const t = this.turbina;
    const explosion = m.explosion ?? 0;
    if (explosion !== this.estado.explosion) { this.estado.explosion = explosion; t.explotar(explosion, 1.2); }
    const aislar = JSON.stringify(m.aislar ?? null);
    if (aislar !== this.estado.aislar) { this.estado.aislar = aislar; t.aislar(m.aislar ?? null, 0.6); }
    if ((m.foco ?? null) !== this.estado.foco) {
      this.estado.foco = m.foco ?? null;
      t.resaltar(this.estado.foco ? [this.estado.foco] : null, "#d8b25c", 0.3, 0.6);
    }
    this.aislados = m.aislar ?? null;
    for (const [n, e] of Object.entries(this.tags)) {
      e.classList.toggle("activa", n === this.estado.foco);
      e.classList.toggle("atenuada", !!this.aislados && !this.aislados.includes(n));
    }
  }

  // ---------- Etiquetas tocables ----------
  crearEtiquetas() {
    const capa = this.cont.querySelector("#etiquetas");
    this.tags = {};
    for (const n of PIEZAS) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "tag";
      b.textContent = NOMBRES[n];
      b.addEventListener("pointerdown", e => e.stopPropagation());
      b.addEventListener("click", e => {
        e.stopPropagation();
        const r = b.getBoundingClientRect(), c = this.cont.getBoundingClientRect();
        this.onda(r.left + r.width / 2 - c.left, r.bottom - c.top, "oro");
        this.al.pieza(n);
        this.al.marca(this.turbina.ancla(n, 0).toArray().map(x => +x.toFixed(2)));
        navigator.vibrate?.(20);
      });
      capa.appendChild(b);
      this.tags[n] = b;
    }
  }

  moverEtiquetas() {
    const w = this.cont.clientWidth, h = this.cont.clientHeight;
    const v = new THREE.Vector3();
    for (const [n, b] of Object.entries(this.tags)) {
      v.copy(this.turbina.ancla(n, ALTO[n])).project(this.camara);
      const fuera = v.z > 1 || Math.abs(v.x) > 1.1 || Math.abs(v.y) > 1.1 || (this.turbina.explosion ?? 0) < 0.5;
      b.style.visibility = fuera ? "hidden" : "visible";
      b.style.transform = `translate(${((v.x + 1) / 2 * w).toFixed(1)}px, ${((1 - v.y) / 2 * h).toFixed(1)}px)`;
    }
  }

  // ---------- Gestos ----------
  iniciarGestos() {
    const el = this.cont;
    const dedos = new Map();
    let inicio = null, modo = null, temporizador = null, ultimoToque = 0, ultimoEnvio = 0, pellizco = null, ultimoPuntero = 0;
    const local = e => { const r = el.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    const marcaDedo = (id, p, clase = "") => {
      let d = this.dedos?.get(id);
      if (!d) { d = document.createElement("div"); el.appendChild(d); (this.dedos ??= new Map()).set(id, d); }
      d.className = "dedo " + clase;
      d.style.transform = `translate(${p.x}px, ${p.y}px)`;
    };
    const quitarDedo = id => { this.dedos?.get(id)?.remove(); this.dedos?.delete(id); };
    const enviarOrbita = (forzar = false) => {
      const ahora = performance.now();
      this.tocandoHasta = ahora + 900;
      if (!forzar && ahora - ultimoEnvio < 40) return;
      ultimoEnvio = ahora;
      this.al.orbita(this.pos.toArray().map(x => +x.toFixed(3)), this.obj.toArray().map(x => +x.toFixed(3)));
    };
    const ponerModo = (m) => {
      modo = m;
      this.al.modo(m === "puntero" ? "PUNTERO" : m === "pellizco" ? "ZOOM" : "ÓRBITA", m === "puntero" ? "puntero" : "");
    };

    el.addEventListener("pointerdown", e => {
      try { el.setPointerCapture(e.pointerId); } catch { /* puntero sintético o ya liberado */ }
      const p = local(e);
      dedos.set(e.pointerId, p);
      this.ocultarAyuda();
      marcaDedo(e.pointerId, p);
      if (dedos.size === 1) {
        inicio = { ...p, t: performance.now() };
        ponerModo("espera");
        clearTimeout(temporizador);
        temporizador = setTimeout(() => {
          if (modo !== "espera") return;
          ponerModo("puntero");
          navigator.vibrate?.(30);
          marcaDedo(e.pointerId, p, "puntero");
          this.al.puntero(this.puntoEn(p));
        }, 380);
      } else if (dedos.size === 2) {
        clearTimeout(temporizador);
        if (modo === "puntero") this.al.puntero(null);
        const [a, b] = [...dedos.values()];
        pellizco = { d: Math.hypot(a.x - b.x, a.y - b.y), r: this.pos.distanceTo(this.obj) };
        ponerModo("pellizco");
      }
    });

    el.addEventListener("pointermove", e => {
      if (!dedos.has(e.pointerId)) return;
      const p = local(e), antes = dedos.get(e.pointerId);
      dedos.set(e.pointerId, p);
      marcaDedo(e.pointerId, p, modo === "puntero" ? "puntero" : "");
      if (modo === "espera" && inicio && Math.hypot(p.x - inicio.x, p.y - inicio.y) > 9) { clearTimeout(temporizador); ponerModo("orbita"); }
      if (modo === "orbita") {
        this.girar(p.x - antes.x, p.y - antes.y);
        enviarOrbita();
      } else if (modo === "pellizco" && dedos.size === 2) {
        const [a, b] = [...dedos.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        this.acercar(pellizco.r * pellizco.d / Math.max(d, 1));
        enviarOrbita();
      } else if (modo === "puntero") {
        const ahora = performance.now();
        if (ahora - ultimoPuntero > 33) { ultimoPuntero = ahora; this.al.puntero(this.puntoEn(p)); }
      }
    });

    const soltar = e => {
      if (!dedos.has(e.pointerId)) return;
      const p = dedos.get(e.pointerId);
      dedos.delete(e.pointerId);
      quitarDedo(e.pointerId);
      clearTimeout(temporizador);
      if (modo === "puntero") { this.al.puntero(null); }
      else if (modo === "espera" && inicio && performance.now() - inicio.t < 380) this.tocar(p, () => {
        const ahora = performance.now();
        if (ahora - ultimoToque < 320) { this.al.centrar(); this.onda(p.x, p.y); navigator.vibrate?.([15, 40, 15]); ultimoToque = 0; }
        else ultimoToque = ahora;
      });
      else if (modo === "orbita" || modo === "pellizco") enviarOrbita(true);
      if (dedos.size === 1 && modo === "pellizco") { ponerModo("orbita"); inicio = null; }
      if (dedos.size === 0) { ponerModo(null); this.al.modo("ÓRBITA", ""); }
    };
    el.addEventListener("pointerup", soltar);
    el.addEventListener("pointercancel", soltar);
  }

  girar(dx, dy) {
    this.esf.setFromVector3(this.pos.clone().sub(this.obj));
    this.esf.theta -= dx * 0.0055;
    this.esf.phi = THREE.MathUtils.clamp(this.esf.phi - dy * 0.0055, 0.12, Math.PI - 0.12);
    this.pos.copy(this.obj).add(new THREE.Vector3().setFromSpherical(this.esf));
  }

  acercar(radio) {
    this.esf.setFromVector3(this.pos.clone().sub(this.obj));
    this.esf.radius = THREE.MathUtils.clamp(radio, 3, 40);
    this.pos.copy(this.obj).add(new THREE.Vector3().setFromSpherical(this.esf));
  }

  // Punto del modelo bajo el dedo (null si no toca nada visible).
  impacto(p) {
    const w = this.cont.clientWidth, h = this.cont.clientHeight;
    this.rayo.setFromCamera(new THREE.Vector2(p.x / w * 2 - 1, -(p.y / h) * 2 + 1), this.camara);
    for (const i of this.rayo.intersectObject(this.turbina.grupo, true)) {
      const m = [i.object.material].flat()[0];
      if (!i.object.visible || (m && m.transparent && m.opacity < 0.35)) continue;
      let o = i.object;
      while (o && !PIEZAS.includes(o.name)) o = o.parent;
      if (o) return { pieza: o.name, punto: i.point };
    }
    return null;
  }
  puntoEn(p) {
    const i = this.impacto(p);
    return i ? i.punto.toArray().map(x => +x.toFixed(3)) : null;
  }

  tocar(p, sinPieza) {
    const i = this.impacto(p);
    if (!i) { sinPieza(); return; }
    this.onda(p.x, p.y, "oro");
    navigator.vibrate?.(20);
    this.al.pieza(i.pieza);
    this.al.marca(i.punto.toArray().map(x => +x.toFixed(3)));
  }

  onda(x, y, clase = "") {
    const o = document.createElement("div");
    o.className = "onda " + clase;
    o.style.left = x + "px"; o.style.top = y + "px";
    this.cont.appendChild(o);
    setTimeout(() => o.remove(), 750);
  }

  ocultarAyuda() {
    if (this.ayudaOculta) return;
    this.ayudaOculta = true;
    const a = this.cont.querySelector("#ayuda");
    setTimeout(() => { a.style.opacity = 0; }, 2500);
  }

  // ---------- Cuadro ----------
  cuadro() {
    const dt = Math.min(this.reloj.getDelta(), 0.05);
    // Mientras el dedo manda, se ignora la cámara que llega; después se sigue a la presentación con suavidad.
    if (performance.now() > this.tocandoHasta) {
      const k = 1 - Math.exp(-dt * 9);
      this.pos.lerp(this.metaPos, k);
      this.obj.lerp(this.metaObj, k);
    }
    this.camara.position.copy(this.pos).sub(this.obj).multiplyScalar(CERCA).add(this.obj);
    this.camara.lookAt(this.obj);
    this.turbina.girar(dt, 2.4);
    this.moverEtiquetas();
    this.renderer.render(this.escena, this.camara);
    this.pintarLecturas();
  }

  pintarLecturas() {
    const ahora = performance.now();
    if (ahora - (this.ultimaLectura ?? 0) < 120) return;
    this.ultimaLectura = ahora;
    this.esf.setFromVector3(this.pos.clone().sub(this.obj));
    const az = (THREE.MathUtils.radToDeg(this.esf.theta) + 360) % 360;
    const el = 90 - THREE.MathUtils.radToDeg(this.esf.phi);
    const zoom = DIST_BASE / this.esf.radius;
    this.cont.querySelector("#lecturas").innerHTML =
      `AZ <b>${az.toFixed(0).padStart(3, "0")}°</b> · EL <b>${el >= 0 ? "+" : ""}${el.toFixed(0)}°</b><br>ZOOM <b>×${zoom.toFixed(2)}</b> · DIST <b>${this.esf.radius.toFixed(1)}</b>`;
  }
}
