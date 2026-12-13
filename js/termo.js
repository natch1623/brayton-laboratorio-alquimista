// Motor del ciclo Brayton simple con aire estándar frío (cp y γ constantes).
// Estados: 1 entrada del compresor, 2 salida del compresor, 3 entrada de la turbina, 4 salida de la turbina.

export const REF = { t1: 300, t3: 1400, p1: 100, rp: 8, cp: 1.005, gamma: 1.4, flujo: 10 };
export const A = (REF.gamma - 1) / REF.gamma;
export const R = REF.cp * A; // kJ/(kg·K), coherente con cp y γ

export function resolver(rp = REF.rp, etaC = 1, etaT = 1) {
  const { t1, t3, p1, cp, flujo } = REF;
  const razon = rp ** A;
  const t2s = t1 * razon;
  const t4s = t3 / razon;
  const t2 = t1 + (t2s - t1) / etaC;
  const t4 = t3 - etaT * (t3 - t4s);
  const p2 = p1 * rp;
  const wc = cp * (t2 - t1);
  const wt = cp * (t3 - t4);
  const wnet = wt - wc;
  const qin = cp * (t3 - t2);
  const qout = cp * (t4 - t1);
  const estado = (T, p) => ({ T, p, v: R * T / p, s: cp * Math.log(T / t1) - R * Math.log(p / p1) });
  return {
    rp, t2s, t4s, wc, wt, wnet, qin, qout,
    eta: wnet / qin,
    potencia: flujo * wnet / 1000, // MW
    estados: [estado(t1, p1), estado(t2, p2), estado(t3, p2), estado(t4, p1)],
  };
}

// Trayectorias del ciclo ideal: 1→2 y 3→4 isentrópicas, 2→3 y 4→1 isobáricas.
export function tramos(sol, muestras = 72) {
  const e = sol.estados;
  const punto = (T, p) => ({ T, p, v: R * T / p, s: REF.cp * Math.log(T / REF.t1) - R * Math.log(p / REF.p1) });
  const isentropica = (a, b) => Array.from({ length: muestras }, (_, i) => {
    const p = a.p * (b.p / a.p) ** (i / (muestras - 1));
    return punto(a.T * (p / a.p) ** A, p);
  });
  const isobara = (a, b) => Array.from({ length: muestras }, (_, i) =>
    punto(a.T * (b.T / a.T) ** (i / (muestras - 1)), a.p));
  return [isentropica(e[0], e[1]), isobara(e[1], e[2]), isentropica(e[2], e[3]), isobara(e[3], e[0])];
}

export const fmt = (x, d = 2) => x.toLocaleString("es-ES", { minimumFractionDigits: d, maximumFractionDigits: d });
