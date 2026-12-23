/**
 * Renders and updates the space environment: parallax starfield,
 * distant planet, and explosion/thruster particles.
 */
export class EnvironmentSystem {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.time = 0;
    this.stars = this._createStars(140);
    this.bgSaucers = this._createBackgroundSaucers(7);
    this.particles = [];
    this.safeZone = null;
    this.safeZoneCooldown = 8;
  }

  _createStars(count) {
    const stars = [];
    for (let i = 0; i < count; i++) {
      const layer = Math.random();
      stars.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        radius: 0.7 + layer * 1.8,
        speed: 18 + layer * 95,
        alpha: 0.35 + layer * 0.65,
      });
    }
    return stars;
  }

  _createBackgroundSaucers(count) {
    const saucers = [];
    for (let i = 0; i < count; i++) {
      const scale = 0.55 + Math.random() * 0.9;
      saucers.push({
        x: Math.random() * this.width,
        y: 70 + Math.random() * (this.height - 180),
        speed: 22 + Math.random() * 48,
        scale,
        phase: Math.random() * Math.PI * 2,
        beam: Math.random() < 0.45,
      });
    }
    return saucers;
  }

  spawnExplosion(x, y, color = '#ff6b4a', count = 14) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 40 + Math.random() * 180;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.35 + Math.random() * 0.35,
        maxLife: 0.7,
        radius: 1.5 + Math.random() * 3,
        color,
      });
    }
  }

  reset() {
    this.particles.length = 0;
    this.safeZone = null;
    this.safeZoneCooldown = 8;
  }

  isPlayerInSafeZone(player) {
    if (!this.safeZone) return false;
    const dx = player.x - this.safeZone.x;
    const dy = player.y - this.safeZone.y;
    return dx * dx + dy * dy <= this.safeZone.radius * this.safeZone.radius;
  }

  /**
   * Returns true during darker environmental phases when Shadow Aliens can appear.
   */
  isDarkPhase() {
    return Math.sin(this.time * 0.35) < -0.15;
  }

  update(dt) {
    this.time += dt;

    for (const star of this.stars) {
      star.x -= star.speed * dt;
      if (star.x < 0) {
        star.x = this.width;
        star.y = Math.random() * this.height;
      }
    }

    for (const s of this.bgSaucers) {
      s.x -= s.speed * dt;
      s.y += Math.sin(this.time * 1.4 + s.phase) * 14 * dt;
      if (s.x < -80) {
        s.x = this.width + 80;
        s.y = 70 + Math.random() * (this.height - 180);
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }

    // Temporary Safe Zone lifecycle
    if (this.safeZone) {
      this.safeZone.life -= dt;
      if (this.safeZone.life <= 0) {
        this.safeZone = null;
        this.safeZoneCooldown = 10 + Math.random() * 5;
      }
    } else {
      this.safeZoneCooldown -= dt;
      if (this.safeZoneCooldown <= 0) {
        this.safeZone = {
          x: 160 + Math.random() * (this.width - 320),
          y: 120 + Math.random() * (this.height - 240),
          radius: 75,
          life: 6.5,
          maxLife: 6.5,
        };
      }
    }
  }

  render(ctx) {
    // Deep space gradient
    const bg = ctx.createLinearGradient(0, 0, 0, this.height);
    bg.addColorStop(0, '#050814');
    bg.addColorStop(0.5, '#091124');
    bg.addColorStop(1, '#050710');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, this.width, this.height);

    // Distant planet accent
    ctx.save();
    ctx.beginPath();
    ctx.arc(this.width * 0.82, this.height * 0.22, 72, 0, Math.PI * 2);
    const planetGrad = ctx.createRadialGradient(
      this.width * 0.8,
      this.height * 0.19,
      12,
      this.width * 0.82,
      this.height * 0.22,
      72
    );
    planetGrad.addColorStop(0, 'rgba(92, 148, 255, 0.35)');
    planetGrad.addColorStop(1, 'rgba(18, 32, 68, 0.05)');
    ctx.fillStyle = planetGrad;
    ctx.fill();
    ctx.restore();

    // Pulsing alien invasion nebula glow
    const pulse = 0.14 + Math.sin(this.time * 1.6) * 0.05;
    const nebula = ctx.createRadialGradient(
      this.width * 0.5,
      this.height * 0.45,
      40,
      this.width * 0.5,
      this.height * 0.45,
      this.width * 0.65
    );
    nebula.addColorStop(0, `rgba(168, 85, 247, ${pulse})`);
    nebula.addColorStop(0.55, `rgba(14, 165, 233, ${pulse * 0.55})`);
    nebula.addColorStop(1, 'rgba(5, 8, 20, 0)');
    ctx.fillStyle = nebula;
    ctx.fillRect(0, 0, this.width, this.height);

    // Parallax stars
    for (const star of this.stars) {
      ctx.fillStyle = `rgba(220, 236, 255, ${star.alpha})`;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    // Animated background alien invasion saucers
    for (const s of this.bgSaucers) {
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.scale(s.scale, s.scale);
      ctx.globalAlpha = 0.28;

      if (s.beam) {
        const beamGrad = ctx.createLinearGradient(0, 8, 0, 110);
        beamGrad.addColorStop(0, 'rgba(56, 189, 248, 0.35)');
        beamGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = beamGrad;
        ctx.beginPath();
        ctx.moveTo(-10, 8);
        ctx.lineTo(10, 8);
        ctx.lineTo(28, 110);
        ctx.lineTo(-28, 110);
        ctx.closePath();
        ctx.fill();
      }

      ctx.fillStyle = '#a855f7';
      ctx.beginPath();
      ctx.ellipse(0, 0, 26, 9, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(0, -4, 11, Math.PI, 0);
      ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = 1;

    // Temporary Safe Zone
    if (this.safeZone) {
      const sz = this.safeZone;
      const pulseAlpha = 0.22 + Math.sin(this.time * 6) * 0.08;
      ctx.save();
      ctx.fillStyle = `rgba(34, 197, 94, ${pulseAlpha})`;
      ctx.strokeStyle = '#4ade80';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(sz.x, sz.y, sz.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#bbf7d0';
      ctx.font = 'bold 12px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`SAFE ZONE (${sz.life.toFixed(1)}s)`, sz.x, sz.y - sz.radius - 8);
      ctx.restore();
    }

    // Particles
    for (const p of this.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}
