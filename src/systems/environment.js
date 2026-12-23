/**
 * Renders and updates the space environment: parallax starfield,
 * distant planet, and explosion/thruster particles.
 */
export class EnvironmentSystem {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.stars = this._createStars(140);
    this.particles = [];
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
  }

  update(dt) {
    for (const star of this.stars) {
      star.x -= star.speed * dt;
      if (star.x < 0) {
        star.x = this.width;
        star.y = Math.random() * this.height;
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

    // Parallax stars
    for (const star of this.stars) {
      ctx.fillStyle = `rgba(220, 236, 255, ${star.alpha})`;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
      ctx.fill();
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
