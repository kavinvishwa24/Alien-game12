/**
 * Manages the player ship: movement, firing, health, and rendering.
 */
export class PlayerSystem {
  constructor(width, height) {
    this.boundsWidth = width;
    this.boundsHeight = height;
    this.reset();
  }

  reset() {
    this.x = 120;
    this.y = this.boundsHeight / 2;
    this.radius = 18;
    this.speed = 380;
    this.maxHealth = 100;
    this.health = this.maxHealth;
    this.fireCooldown = 0;
    this.fireRate = 0.16;
    this.invulnerableTimer = 0;
    this.projectiles = [];
  }

  update(dt, input, sound) {
    let dx = 0;
    let dy = 0;

    if (input.isDown('ArrowUp') || input.isDown('KeyW')) dy -= 1;
    if (input.isDown('ArrowDown') || input.isDown('KeyS')) dy += 1;
    if (input.isDown('ArrowLeft') || input.isDown('KeyA')) dx -= 1;
    if (input.isDown('ArrowRight') || input.isDown('KeyD')) dx += 1;

    if (dx !== 0 && dy !== 0) {
      const inv = 1 / Math.SQRT2;
      dx *= inv;
      dy *= inv;
    }

    this.x += dx * this.speed * dt;
    this.y += dy * this.speed * dt;

    // Clamp to playable bounds
    const pad = 28;
    this.x = Math.max(pad, Math.min(this.boundsWidth - pad, this.x));
    this.y = Math.max(pad, Math.min(this.boundsHeight - pad, this.y));

    if (this.fireCooldown > 0) {
      this.fireCooldown -= dt;
    }
    if (this.invulnerableTimer > 0) {
      this.invulnerableTimer -= dt;
    }

    if (input.isDown('Space') && this.fireCooldown <= 0) {
      this.projectiles.push({
        x: this.x + 22,
        y: this.y,
        vx: 760,
        radius: 5,
      });
      this.fireCooldown = this.fireRate;
      if (sound) sound.playLaser();
    }

    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.x += p.vx * dt;
      if (p.x > this.boundsWidth + 20) {
        this.projectiles.splice(i, 1);
      }
    }
  }

  takeDamage(amount) {
    if (this.invulnerableTimer > 0) return false;
    this.health = Math.max(0, this.health - amount);
    this.invulnerableTimer = 0.75;
    return true;
  }

  render(ctx) {
    // Player projectiles
    ctx.fillStyle = '#4ef2ff';
    for (const p of this.projectiles) {
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, 10, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Blink when invulnerable
    if (this.invulnerableTimer > 0 && Math.floor(this.invulnerableTimer * 16) % 2 === 0) {
      return;
    }

    ctx.save();
    ctx.translate(this.x, this.y);

    // Thruster flame
    ctx.fillStyle = '#ff9d2e';
    ctx.beginPath();
    ctx.moveTo(-18, -6);
    ctx.lineTo(-30 - Math.random() * 8, 0);
    ctx.lineTo(-18, 6);
    ctx.closePath();
    ctx.fill();

    // Ship hull
    ctx.fillStyle = '#38bdf8';
    ctx.strokeStyle = '#bae6fd';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(22, 0);
    ctx.lineTo(-16, -15);
    ctx.lineTo(-10, 0);
    ctx.lineTo(-16, 15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cockpit
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.ellipse(4, 0, 7, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}
