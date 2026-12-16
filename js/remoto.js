// Control remoto desde el teléfono.
// La presentación abre un "peer" con un código de sala; el teléfono (control.html) se conecta a él
// por WebRTC usando el servidor público de PeerJS solo para el primer contacto.
// Los mensajes van directos entre los dos dispositivos.

const PREFIJO = "brayton-alq-";
const LETRAS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // sin 0/O ni 1/I para dictarlo sin confusión

let peer = null;
let conexiones = new Set();
let obtenerEstado = () => ({});
let ejecutar = () => {};
let alCambiarConexiones = () => {};
let codigo = null;

function nuevoCodigo() {
  let c = "";
  for (let i = 0; i < 5; i++) c += LETRAS[Math.floor(Math.random() * LETRAS.length)];
  return c;
}

export function enlaceControl() {
  const url = new URL("control.html", location.href);
  url.hash = codigo ?? "";
  return url.href;
}
export const codigoSala = () => codigo;
export const conectados = () => conexiones.size;

// Envía un mensaje cualquiera a todos los teléfonos conectados.
export function difundir(m) {
  for (const c of conexiones) if (c.open) c.send(m);
}

// Envía el estado actual a todos los teléfonos conectados.
export function notificar() {
  const estado = { tipo: "estado", ...obtenerEstado() };
  for (const c of conexiones) if (c.open) c.send(estado);
}

function abrir(Peer, intentos = 0) {
  codigo = intentos === 0 ? (localStorage.getItem("brayton-sala") || nuevoCodigo()) : nuevoCodigo();
  localStorage.setItem("brayton-sala", codigo);
  peer = new Peer(PREFIJO + codigo, { debug: 0 });

  peer.on("open", () => alCambiarConexiones());
  peer.on("connection", c => {
    c.on("open", () => {
      conexiones.add(c);
      alCambiarConexiones();
      c.send({ tipo: "estado", ...obtenerEstado() });
    });
    c.on("data", m => {
      if (!m || typeof m !== "object") return;
      if (m.tipo === "hola") c.send({ tipo: "estado", ...obtenerEstado() });
      else ejecutar(m);
    });
    const quitar = () => { conexiones.delete(c); alCambiarConexiones(); };
    c.on("close", quitar);
    c.on("error", quitar);
  });
  peer.on("disconnected", () => { if (!peer.destroyed) setTimeout(() => peer.reconnect(), 1500); });
  peer.on("error", err => {
    if (err.type === "unavailable-id" && intentos < 3) {
      // Otra pestaña usa este código: se crea uno nuevo.
      peer.destroy();
      abrir(Peer, intentos + 1);
    } else {
      console.warn("[remoto]", err.type, err.message);
    }
    alCambiarConexiones();
  });
}

export async function iniciar({ estado, accion, cambio }) {
  obtenerEstado = estado;
  ejecutar = accion;
  alCambiarConexiones = cambio ?? (() => {});
  try {
    const { Peer } = await import("https://esm.sh/peerjs@1.5.4?bundle-deps");
    abrir(Peer);
  } catch (e) {
    console.warn("[remoto] No se pudo cargar PeerJS; el control remoto no está disponible.", e);
  }
}

export const listo = () => !!peer && peer.open;

// Dibuja el código QR del enlace dentro de un elemento.
export async function dibujarQR(elemento) {
  const { default: qrcode } = await import("https://esm.sh/qrcode-generator@1.4.4");
  const qr = qrcode(0, "M");
  qr.addData(enlaceControl());
  qr.make();
  elemento.innerHTML = qr.createSvgTag({ cellSize: 8, margin: 2, scalable: true });
}
