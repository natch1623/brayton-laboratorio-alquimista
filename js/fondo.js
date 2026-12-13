// Polvo luminoso y constelaciones dibujados con código en un lienzo 2D (1920×1080).
export class Fondo {
  constructor(lienzo) {
    this.lienzo = lienzo;
    this.ctx = lienzo.getContext("2d");
    this.color = "#fff4d6";
    this.constelacion = 1; // opacidad de las constelaciones
    this.polvo = 1; // opacidad del polvo
    this.atractor = null; // { x, y, fuerza }
    this.motas = Array.from({ length: 170 }, () => this.mota(true));
    // Estrellas fijas con enlaces a sus vecinas más cercanas, como un mapa celeste.
    this.estrellas = Array.from({ length: 70 }, () => ({ x: Math.random() * 1920, y: Math.random() * 1080, r: 0.8 + Math.random() * 1.8, t: Math.random() * 6 }));
    // Orbes desenfocados que derivan muy despacio y dan profundidad.
    this.orbes = Array.from({ length: 9 }, () => ({ x: Math.random() * 1920, y: Math.random() * 1080, r: 60 + Math.random() * 160,
      vx: -6 + Math.random() * 12, vy: -4 + Math.random() * 8, t: Math.random() * 6 }));
    this.fugaces = [];
    this.proximaFugaz = 3;
    this.enlaces = [];
    this.estrellas.forEach((a, i) => {
      const cercanas = this.estrellas.map((b, j) => [j, Math.hypot(a.x - b.x, a.y - b.y)])
        .filter(([j, d]) => j !== i && d < 230).sort((p, q) => p[1] - q[1]).slice(0, 2);
      for (const [j] of cercanas) if (i < j) this.enlaces.push([a, this.estrellas[j]]);
    });
  }

  mota(inicial) {
    return {
      x: inicial ? Math.random() * 1920 : -20, y: Math.random() * 1080,
      vx: 4 + Math.random() * 14, vy: -3 + Math.random() * 6,
      r: 0.6 + Math.random() * 2.2, t: Math.random() * 6,
    };
  }

  dimensionar(densidad) {
    this.lienzo.width = Math.round(1920 * densidad);
    this.lienzo.height = Math.round(1080 * densidad);
    this.ctx.setTransform(densidad, 0, 0, densidad, 0, 0);
  }

  cuadro(dt, tiempo, quieto) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, 1920, 1080);
    ctx.fillStyle = this.color;
    ctx.strokeStyle = this.color;
    if (this.polvo > 0.01) {
      for (const o of this.orbes) {
        if (!quieto) { o.x += o.vx * dt; o.y += o.vy * dt; if (o.x < -200) o.x = 2120; if (o.x > 2120) o.x = -200; if (o.y < -200) o.y = 1280; if (o.y > 1280) o.y = -200; }
        const g = ctx.createRadialGradient(o.x, o.y, 0, o.x, o.y, o.r);
        g.addColorStop(0, this.color); g.addColorStop(1, "transparent");
        ctx.globalAlpha = this.polvo * (0.05 + 0.035 * Math.sin(tiempo * 0.4 + o.t));
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = this.color;
    }
    if (this.constelacion > 0.01) {
      // Estrellas fugaces de vez en cuando.
      if (!quieto) {
        this.proximaFugaz -= dt;
        if (this.proximaFugaz <= 0) {
          this.proximaFugaz = 2.5 + Math.random() * 5;
          const a = 0.35 + Math.random() * 0.4;
          this.fugaces.push({ x: Math.random() * 1500, y: Math.random() * 380, vx: Math.cos(a) * 900, vy: Math.sin(a) * 900, vida: 0 });
        }
      }
      ctx.lineWidth = 1.6;
      this.fugaces = this.fugaces.filter(f => {
        if (!quieto) { f.vida += dt; f.x += f.vx * dt; f.y += f.vy * dt; }
        const k = Math.sin(Math.min(f.vida / 0.9, 1) * Math.PI);
        const g = ctx.createLinearGradient(f.x, f.y, f.x - f.vx * 0.16, f.y - f.vy * 0.16);
        g.addColorStop(0, this.color); g.addColorStop(1, "transparent");
        ctx.globalAlpha = this.constelacion * k * 0.85;
        ctx.strokeStyle = g;
        ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(f.x - f.vx * 0.16, f.y - f.vy * 0.16); ctx.stroke();
        return f.vida < 0.9;
      });
      ctx.strokeStyle = this.color;
      ctx.globalAlpha = 0.16 * this.constelacion;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      for (const [a, b] of this.enlaces) { ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); }
      ctx.stroke();
      for (const s of this.estrellas) {
        ctx.globalAlpha = this.constelacion * (0.45 + 0.35 * Math.sin(tiempo * 0.8 + s.t));
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
        if (s.r > 2.2) { // las más brillantes llevan un destello en cruz
          ctx.globalAlpha *= 0.5; ctx.lineWidth = 0.7;
          ctx.beginPath(); ctx.moveTo(s.x - s.r * 4, s.y); ctx.lineTo(s.x + s.r * 4, s.y); ctx.moveTo(s.x, s.y - s.r * 4); ctx.lineTo(s.x, s.y + s.r * 4); ctx.stroke();
        }
      }
    }
    if (this.polvo > 0.01) {
      for (const m of this.motas) {
        if (!quieto) {
          if (this.atractor) {
            const dx = this.atractor.x - m.x; const dy = this.atractor.y - m.y;
            const d = Math.hypot(dx, dy) + 1;
            m.vx += dx / d * this.atractor.fuerza * dt; m.vy += dy / d * this.atractor.fuerza * dt;
            if (d < 30) Object.assign(m, this.mota(false), { x: Math.random() * 1920, y: Math.random() < 0.5 ? -10 : 1090 });
          }
          m.x += m.vx * dt; m.y += m.vy * dt;
          if (m.x > 1940 || m.y < -20 || m.y > 1100) Object.assign(m, this.mota(false));
        }
        ctx.globalAlpha = this.polvo * (0.25 + 0.5 * (0.5 + 0.5 * Math.sin(tiempo * 1.7 + m.t)));
        ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  soltar() {
    this.atractor = null;
    for (const m of this.motas) { m.vx = 4 + Math.random() * 14; m.vy = -3 + Math.random() * 6; }
  }
}
