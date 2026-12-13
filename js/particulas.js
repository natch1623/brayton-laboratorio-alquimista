// Flujo de aire por la máquina. El color sigue la temperatura del tramo y la velocidad
// de avance cae donde el gas se comprime (mayor densidad) y crece en la expansión.
import * as THREE from "three";
import { resolver } from "./termo.js";

const X0 = -4.6, X1 = 5.2;
const sol = resolver();
const [e1, e2, e3, e4] = sol.estados;
const lerp = (a, b, t) => a + (b - a) * t;
const tramo = (x, a, b) => Math.min(1, Math.max(0, (x - a) / (b - a)));
const suave = t => t * t * (3 - 2 * t);

// Pasaje anular: radio de cubo y de punta según x (coherente con el modelo provisional).
function pasaje(x) {
  if (x < -2.62) { const t = tramo(x, X0, -2.62); return [lerp(0.05, 0.42, suave(t)), lerp(1.6, 1.06, suave(t))]; }
  if (x < -0.42) { const t = tramo(x, -2.62, -0.42); return [lerp(0.42, 0.6, t), lerp(1.06, 0.79, t)]; }
  if (x < 1.05) return [0.62, 0.95];
  if (x < 2.15) { const t = tramo(x, 1.05, 2.15); return [lerp(0.62, 0.52, t), lerp(0.95, 1.24, t)]; }
  const t = tramo(x, 2.15, 3.8); return [lerp(0.52, 0.1, t), lerp(1.24, 1.74, t)];
}

// Temperatura del gas a lo largo de la máquina (K).
export function temperatura(x) {
  if (x < -2.62) return e1.T;
  if (x < -0.42) { const t = tramo(x, -2.62, -0.42); return e1.T * ((e2.p / e1.p) ** t) ** ((1.4 - 1) / 1.4); }
  if (x < 1.05) return lerp(e2.T, e3.T, suave(tramo(x, -0.35, 0.95)));
  if (x < 2.15) { const t = tramo(x, 1.05, 2.15); return e3.T * ((e4.p / e3.p) ** t) ** ((1.4 - 1) / 1.4); }
  return e4.T;
}

function velocidad(x) {
  if (x < -2.62) return 1.0;
  if (x < -0.42) return lerp(0.95, 0.42, tramo(x, -2.62, -0.42));
  if (x < 1.05) return lerp(0.42, 0.75, tramo(x, -0.42, 1.05));
  if (x < 2.15) return lerp(0.75, 1.35, tramo(x, 1.05, 2.15));
  return 1.45;
}

// Rampa de color por temperatura: aire frío azul, violeta comprimido, oro, ámbar, carmesí, incandescente.
const RAMPA = [[300, "#5f97d3"], [543, "#a77bf0"], [773, "#f5c542"], [1000, "#ffa63d"], [1200, "#e8402e"], [1400, "#ffe9c4"]]
  .map(([T, c]) => [T, new THREE.Color(c)]);
const CENIZA = new THREE.Color("#8d8b93");
export function colorTemperatura(T, destino = new THREE.Color()) {
  if (T <= RAMPA[0][0]) return destino.copy(RAMPA[0][1]);
  for (let i = 1; i < RAMPA.length; i++) {
    if (T <= RAMPA[i][0]) return destino.copy(RAMPA[i - 1][1]).lerp(RAMPA[i][1], (T - RAMPA[i - 1][0]) / (RAMPA[i][0] - RAMPA[i - 1][0]));
  }
  return destino.copy(RAMPA[RAMPA.length - 1][1]);
}

export class Flujo {
  constructor(escena, cantidad = 2600) {
    this.n = cantidad;
    this.frente = X0; // solo se ven las partículas que ya alcanzó el frente
    this.intensidad = 1;
    this.datos = Array.from({ length: cantidad }, () => ({
      x: lerp(X0, X1, Math.random()), a: Math.random() * Math.PI * 2, f: Math.random(),
      j: 0.75 + Math.random() * 0.5, d: Math.random(),
    }));
    const geo = new THREE.BufferGeometry();
    this.pos = new Float32Array(cantidad * 3);
    this.col = new Float32Array(cantidad * 3);
    this.alfa = new Float32Array(cantidad);
    geo.setAttribute("position", new THREE.BufferAttribute(this.pos, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(this.col, 3));
    geo.setAttribute("alfa", new THREE.BufferAttribute(this.alfa, 1));
    this.material = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { uTam: { value: 0.06 }, uEscala: { value: 1 } },
      vertexShader: `
        attribute vec3 color; attribute float alfa;
        uniform float uTam; uniform float uEscala;
        varying vec3 vColor; varying float vAlfa;
        void main() {
          vColor = color; vAlfa = alfa;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = uTam * uEscala / -mv.z;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `
        varying vec3 vColor; varying float vAlfa;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          float nucleo = smoothstep(0.5, 0.0, d);
          gl_FragColor = vec4(vColor * (0.85 + 0.6 * nucleo), vAlfa * nucleo);
        }`,
    });
    this.puntos = new THREE.Points(geo, this.material);
    this.puntos.frustumCulled = false;
    escena.add(this.puntos);
    this.color = new THREE.Color();
    this.actualizar(0);
  }

  limitar(cantidad) { this.puntos.geometry.setDrawRange(0, cantidad); }

  actualizar(dt) {
    const c = this.color;
    for (let i = 0; i < this.n; i++) {
      const p = this.datos[i];
      p.x += velocidad(p.x) * p.j * dt * 1.25;
      p.a += dt * (p.x > -2.62 && p.x < -0.42 ? 1.1 : p.x > 1.05 && p.x < 2.15 ? -1.3 : 0.15);
      if (p.x > X1) { p.x = X0 + Math.random() * 0.3; p.a = Math.random() * Math.PI * 2; }
      const [rc, rp] = pasaje(p.x);
      let r = rc + p.f * (rp - rc);
      let a = p.a;
      // Dentro de la cámara el aire se reparte entre los diez tubos de llama.
      const enCamara = suave(Math.min(tramo(p.x, -0.5, -0.2), 1 - tramo(p.x, 0.95, 1.2)));
      if (enCamara > 0) {
        const tubo = Math.round(p.a / (Math.PI / 5)) * (Math.PI / 5);
        a = lerp(p.a, tubo + (p.f - 0.5) * 0.3, enCamara);
        r = lerp(r, 0.86 + (p.d - 0.5) * 0.22, enCamara);
      }
      // Escape: el chorro se abre y se disipa.
      const dispersion = Math.max(0, p.x - 3.4);
      r += dispersion * dispersion * 0.5 * p.d;
      this.pos[i * 3] = p.x;
      this.pos[i * 3 + 1] = r * Math.cos(a);
      this.pos[i * 3 + 2] = r * Math.sin(a);
      colorTemperatura(temperatura(p.x), c);
      if (dispersion > 0) c.lerp(CENIZA, Math.min(1, dispersion / 1.6));
      this.col[i * 3] = c.r; this.col[i * 3 + 1] = c.g; this.col[i * 3 + 2] = c.b;
      const borde = Math.min(1, Math.max(0, (this.frente - p.x) / 0.35));
      const desvanecer = 1 - Math.min(1, dispersion / (X1 - 3.4));
      this.alfa[i] = borde * desvanecer * this.intensidad * (0.55 + 0.45 * p.d);
    }
    const g = this.puntos.geometry;
    g.attributes.position.needsUpdate = true;
    g.attributes.color.needsUpdate = true;
    g.attributes.alfa.needsUpdate = true;
  }
}

export const LIMITES = { X0, X1 };
