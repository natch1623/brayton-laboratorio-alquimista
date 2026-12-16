// Mando a distancia: se conecta a la sala que abre la presentación (js/remoto.js).
import { Peer } from "https://esm.sh/peerjs@1.5.4?bundle-deps";

let visor = null; // visor 3D táctil (js/visor.js); se carga aparte para que los botones funcionen aunque falle WebGL

const PREFIJO = "brayton-alq-";
const DURACION = 30 * 60; // segundos de la exposición
const $ = s => document.querySelector(s);

let peer = null, con = null, estado = null, reintento = null, codigo = "";

// ---------- Entrada del código ----------
function pedirCodigo() {
  $("#entrada").hidden = false;
  $("#control").hidden = true;
  $("#codigo").value = localStorage.getItem("brayton-ultima-sala") ?? "";
  $("#codigo").focus();
}
$("#entrada").addEventListener("submit", e => {
  e.preventDefault();
  const c = $("#codigo").value.trim().toUpperCase();
  if (c.length < 4) return;
  location.hash = c;
  arrancar(c);
});

// ---------- Conexión ----------
function marcar(ok, texto) {
  $("#punto").classList.toggle("ok", ok);
  $("#conexion").textContent = texto;
  $("#siguiente").disabled = $("#anterior").disabled = !ok;
}

function conectar() {
  clearTimeout(reintento);
  if (!peer || peer.destroyed) return;
  if (peer.disconnected) { peer.reconnect(); return; }
  con?.close();
  con = peer.connect(PREFIJO + codigo, { reliable: true });
  const limite = setTimeout(() => { if (!con.open) { marcar(false, "No responde la presentación. Reintentando…"); programar(); } }, 8000);
  con.on("open", () => {
    clearTimeout(limite);
    marcar(true, `Sala ${codigo} · conectado`);
    con.send({ tipo: "hola" });
  });
  con.on("data", m => {
    if (m?.tipo === "estado") pintar(m);
    else if (m?.tipo === "camara") visor?.recibirCamara(m.p, m.o);
  });
  con.on("close", () => { marcar(false, "Conexión perdida. Reintentando…"); programar(); });
  con.on("error", () => { marcar(false, "Error de conexión. Reintentando…"); programar(); });
}
function programar(ms = 2000) { clearTimeout(reintento); reintento = setTimeout(conectar, ms); }

function arrancar(c) {
  codigo = c;
  localStorage.setItem("brayton-ultima-sala", c);
  $("#entrada").hidden = true;
  $("#control").hidden = false;
  marcar(false, `Buscando la sala ${c}…`);
  peer?.destroy();
  peer = new Peer({ debug: 0 });
  peer.on("open", conectar);
  peer.on("disconnected", () => { marcar(false, "Sin servidor. Reintentando…"); setTimeout(() => !peer.destroyed && peer.reconnect(), 1500); });
  peer.on("error", err => {
    if (err.type === "peer-unavailable") marcar(false, `La sala ${c} no está abierta. Reintentando…`);
    else marcar(false, `Problema de red (${err.type}). Reintentando…`);
    programar(3000);
  });
}

// ---------- Visor 3D ----------
async function iniciarVisor() {
  try {
    const { Visor } = await import("./visor.js");
    visor = await Visor.crear($("#visor"), {
      orbita: (p, o) => enviar({ tipo: "orbita", p, o }, false),
      pieza: pieza => enviar({ tipo: "pieza", pieza }),
      marca: punto => enviar({ tipo: "marca", punto }, false),
      puntero: punto => enviar({ tipo: "puntero", punto }, false),
      centrar: () => enviar({ tipo: "accion", accion: "centrar" }, false),
      modo: (texto, clase) => { $("#modo").textContent = texto; $("#modo").className = clase; },
    });
    if (estado) visor.recibirEstado(estado);
  } catch (e) {
    console.warn("[mando] Sin visor 3D", e);
    $("#sin3d").hidden = false;
  }
}

// Al volver a la app (pantalla bloqueada, cambio de pestaña) se comprueba la conexión.
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") { pedirPantalla(); if (codigo && !con?.open) conectar(); }
});

// ---------- Órdenes ----------
function enviar(m, vibrar = true) {
  if (!con?.open) return;
  con.send(m);
  if (vibrar) navigator.vibrate?.(15);
}
$("#siguiente").addEventListener("click", () => enviar({ tipo: "accion", accion: "siguiente" }));
$("#anterior").addEventListener("click", () => enviar({ tipo: "accion", accion: "anterior" }));
document.addEventListener("click", e => {
  const b = e.target.closest("[data-accion]");
  if (b && b.id !== "siguiente" && b.id !== "anterior") { enviar({ tipo: "accion", accion: b.dataset.accion }); cerrarHojas(); }
  const h = e.target.closest("[data-hoja]");
  if (h) $("#hoja-" + h.dataset.hoja).hidden = false;
  if (e.target.closest("[data-cerrar]")) cerrarHojas();
  const s = e.target.closest("[data-seccion]");
  if (s) { enviar({ tipo: "seccion", seccion: Number(s.dataset.seccion) }); cerrarHojas(); }
});
function cerrarHojas() { document.querySelectorAll(".hoja").forEach(h => h.hidden = true); }

// Teclas de volumen no son accesibles desde la web; se aceptan flechas de un teclado o clicker Bluetooth.
addEventListener("keydown", e => {
  if (e.target instanceof HTMLInputElement) return;
  if (["ArrowRight", "PageDown", " "].includes(e.key)) { e.preventDefault(); enviar({ tipo: "accion", accion: "siguiente" }); }
  if (["ArrowLeft", "PageUp"].includes(e.key)) { e.preventDefault(); enviar({ tipo: "accion", accion: "anterior" }); }
});

// ---------- Estado ----------
const aSeg = t => { const [m, s] = t.split(":").map(Number); return m * 60 + s; };
function pintar(m) {
  const primera = !estado;
  estado = m;
  $("#seccion").textContent = m.sec ? `${m.sec} · ${m.seccion}` : m.seccion;
  $("#titulo").textContent = m.titulo || "";
  $("#contador").textContent = `${m.paso + 1} / ${m.total}`;
  $("#progreso").style.width = `${((m.paso + 1) / m.total) * 100}%`;
  $("#anterior").disabled = m.paso <= 0 && !m.foco;
  $("#siguiente").disabled = m.paso >= m.total - 1 && !m.foco;
  pintarDestino(m);
  visor?.recibirEstado(m);
  $("#b-mov").setAttribute("aria-pressed", String(!!m.reducido));
  if (primera || $("#lista").children.length !== m.secciones.length) {
    $("#lista").innerHTML = m.secciones.map((s, i) =>
      `<li><button type="button" data-seccion="${i}"><span class="n">${i}</span>${s.nombre}<span class="t">${s.tiempo}</span></button></li>`).join("");
  }
  document.querySelectorAll("#lista button").forEach((b, i) => b.classList.toggle("aqui", i === m.sec));
  // El cronómetro arranca solo al salir de la portada.
  if (m.paso > 0 && !corriendo && transcurrido() === 0) alternarReloj();
  pintarReloj();
}

// En foco, Siguiente recorre las piezas: se indica cuál viene y cuál se está viendo.
function pintarDestino(m) {
  $("#destino").textContent = "";
  $("#enfoque").innerHTML = "";
  if (!m.foco || !m.piezas) return;
  const i = m.piezas.findIndex(p => p.id === m.foco);
  $("#destino").textContent = i < m.piezas.length - 1 ? `→ ${m.piezas[i + 1].nombre.replace(" de combustión", "")}` : "→ vista general";
  $("#enfoque").innerHTML = `<div class="e">Viendo de cerca</div><div class="n">${m.piezas[i].nombre}</div>`;
}

// ---------- Cronómetro ----------
let inicio = 0, acumulado = 0, corriendo = false;
const transcurrido = () => acumulado + (corriendo ? (Date.now() - inicio) / 1000 : 0);
function alternarReloj() {
  if (corriendo) { acumulado = transcurrido(); corriendo = false; }
  else { inicio = Date.now(); corriendo = true; }
  pintarReloj();
}
const mmss = s => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
function pintarReloj() {
  const t = transcurrido();
  const r = $("#reloj");
  r.textContent = mmss(t);
  r.classList.toggle("pausa", !corriendo);
  let tarde = t > DURACION;
  if (estado) {
    const sig = estado.secciones[estado.sec + 1];
    const plan = sig ? aSeg(sig.tiempo) : DURACION;
    $("#plan").textContent = `sección hasta ${mmss(plan)}`;
    if (t > plan + 30) tarde = true;
  }
  r.classList.toggle("tarde", tarde);
}
setInterval(pintarReloj, 500);
let pulsacion = null;
$("#reloj").addEventListener("pointerdown", () => { pulsacion = setTimeout(() => { acumulado = 0; corriendo = false; pulsacion = "reinicio"; navigator.vibrate?.(60); pintarReloj(); }, 800); });
$("#reloj").addEventListener("pointerup", () => { if (pulsacion !== "reinicio") { clearTimeout(pulsacion); alternarReloj(); } pulsacion = null; });
$("#reloj").addEventListener("pointerleave", () => { if (pulsacion !== "reinicio") clearTimeout(pulsacion); pulsacion = null; });

// ---------- Pantalla encendida ----------
let bloqueo = null;
async function pedirPantalla() {
  try { if ("wakeLock" in navigator && !bloqueo) { bloqueo = await navigator.wakeLock.request("screen"); bloqueo.addEventListener("release", () => bloqueo = null); } } catch { /* sin permiso */ }
}
document.addEventListener("pointerdown", pedirPantalla, { once: true });

// ---------- Inicio ----------
const desdeEnlace = location.hash.slice(1).trim().toUpperCase();
if (desdeEnlace) arrancar(desdeEnlace); else pedirCodigo();
iniciarVisor();
pedirPantalla();
