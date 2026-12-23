/**
 * Manages the human survival character: smooth 4-direction movement,
 * idle & walking animations, firing, collision bounds, health, and damage feedback.
 */
export class PlayerSystem {
  constructor(width, height) {
    this.boundsWidth = width;
    this.boundsHeight = height;
    this.reset();
  }

  reset() {
    this.x = 160;
    this.y = this.boundsHeight / 2;
    this.vx = 0;
    this.vy = 0;
    this.radius = 20;
    this.maxSpeed = 320;
    this.accel = 2200;
    this.friction = 14;

    this.facing = 1; // 1 = right, -1 = left
    this.aimX = 1;
    this.aimY = 0;
    this.isMoving = false;
    this.animTime = 0;

    this.maxHealth = 100;
    this.health = this.maxHealth;

    // Survival resources with strict limits
    this.maxMedkits = 3;
    this.medkits = 1;
    this.maxEnergy = 100;
    this.energy = 100;
    this.maxBattery = 100;
    this.battery = 100;
    this.flashlightOn = true;
    this.maxSupplies = 3;
    this.supplies = 1;

    this.fireCooldown = 0;
    this.fireRate = 0.18;

    this.invulnerableTimer = 0;
    this.damageFlashTimer = 0;
    this.floatingTexts = [];
    this.projectiles = [];
  }

  update(dt, input, sound) {
    this.animTime += dt;

    let ix = 0;
    let iy = 0;
    if (input.isDown('ArrowUp') || input.isDown('KeyW')) iy -= 1;
    if (input.isDown('ArrowDown') || input.isDown('KeyS')) iy += 1;
    if (input.isDown('ArrowLeft') || input.isDown('KeyA')) ix -= 1;
    if (input.isDown('ArrowRight') || input.isDown('KeyD')) ix += 1;

    if (ix !== 0 && iy !== 0) {
      const inv = 1 / Math.SQRT2;
      ix *= inv;
      iy *= inv;
    }

    if (ix !== 0 || iy !== 0) {
      this.vx += ix * this.accel * dt;
      this.vy += iy * this.accel * dt;
      const speed = Math.hypot(this.vx, this.vy);
      if (speed > this.maxSpeed) {
        this.vx = (this.vx / speed) * this.maxSpeed;
        this.vy = (this.vy / speed) * this.maxSpeed;
      }
      if (ix !== 0) this.facing = ix > 0 ? 1 : -1;
      this.aimX = ix;
      this.aimY = iy;
      this.isMoving = true;
    } else {
      // Smooth deceleration
      const damp = Math.exp(-this.friction * dt);
      this.vx *= damp;
      this.vy *= damp;
      if (Math.hypot(this.vx, this.vy) < 8) {
        this.vx = 0;
        this.vy = 0;
        this.isMoving = false;
      }
    }

    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // Collision bounds clamping (walls)
    const pad = 28;
    this.x = Math.max(pad, Math.min(this.boundsWidth - pad, this.x));
    this.y = Math.max(pad, Math.min(this.boundsHeight - pad, this.y));

    // Player and solid walls / environmental obstacles collision
    const obstacles = [
      { x: 40, y: 26, w: 170, h: 56 },
      { x: 1020, y: 620, w: 210, h: 74 },
      { x: 260, y: 580, w: 68, h: 34 },
      { x: 910, y: 110, w: 74, h: 36 },
    ];
    for (const o of obstacles) {
      const closestX = Math.max(o.x, Math.min(this.x, o.x + o.w));
      const closestY = Math.max(o.y, Math.min(this.y, o.y + o.h));
      const dx = this.x - closestX;
      const dy = this.y - closestY;
      const dist = Math.hypot(dx, dy);
      if (dist < this.radius && dist > 0.001) {
        this.x = closestX + (dx / dist) * this.radius;
        this.y = closestY + (dy / dist) * this.radius;
      }
    }

    if (this.fireCooldown > 0) this.fireCooldown -= dt;
    if (this.invulnerableTimer > 0) this.invulnerableTimer -= dt;
    if (this.damageFlashTimer > 0) this.damageFlashTimer -= dt;

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.y -= 36 * dt;
      ft.life -= dt;
      if (ft.life <= 0) {
        this.floatingTexts.splice(i, 1);
      }
    }

    if (this.flashlightOn) {
      this.battery = Math.max(0, this.battery - 6 * dt);
      if (this.battery <= 0) {
        this.flashlightOn = false;
      }
    }

    if (input.isDown('Space') && this.fireCooldown <= 0 && this.energy >= 4) {
      const dirX = this.aimX === 0 && this.aimY === 0 ? this.facing : this.aimX;
      const dirY = this.aimY;
      const len = Math.hypot(dirX, dirY) || 1;
      this.projectiles.push({
        x: this.x + (dirX / len) * 22,
        y: this.y - 2 + (dirY / len) * 22,
        vx: (dirX / len) * 760,
        vy: (dirY / len) * 760,
        radius: 5,
      });
      this.energy = Math.max(0, this.energy - 4);
      this.fireCooldown = this.fireRate;
      if (sound) sound.playLaser();
    }

    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (
        p.x < -20 ||
        p.x > this.boundsWidth + 20 ||
        p.y < -20 ||
        p.y > this.boundsHeight + 20
      ) {
        this.projectiles.splice(i, 1);
      }
    }
  }

  takeDamage(amount) {
    if (this.invulnerableTimer > 0) return false;
    this.health = Math.max(0, this.health - amount);
    this.invulnerableTimer = 0.75;
    this.damageFlashTimer = 0.25;
    this.floatingTexts.push({
      x: this.x,
      y: this.y - 26,
      text: `-${amount}`,
      color: '#f87171',
      life: 0.75,
    });
    return true;
  }

  heal(amount) {
    if (this.health >= this.maxHealth) return false;
    const prev = this.health;
    this.health = Math.min(this.maxHealth, this.health + amount);
    const gained = this.health - prev;
    if (gained > 0) {
      this.floatingTexts.push({
        x: this.x,
        y: this.y - 26,
        text: `+${gained}`,
        color: '#4ade80',
        life: 0.75,
      });
    }
    return gained > 0;
  }

  addResource(type, amount) {
    if (type === 'medkit') {
      if (this.medkits >= this.maxMedkits) return false;
      this.medkits = Math.min(this.maxMedkits, this.medkits + 1);
      this._spawnFloatingText('+1 MEDKIT', '#4ade80');
      return true;
    }
    if (type === 'energy') {
      if (this.energy >= this.maxEnergy) return false;
      this.energy = Math.min(this.maxEnergy, this.energy + amount);
      this._spawnFloatingText(`+${amount} ENERGY`, '#38bdf8');
      return true;
    }
    if (type === 'battery') {
      if (this.battery >= this.maxBattery) return false;
      this.battery = Math.min(this.maxBattery, this.battery + amount);
      this._spawnFloatingText(`+${amount} BATTERY`, '#facc15');
      return true;
    }
    if (type === 'supply') {
      if (this.supplies >= this.maxSupplies) return false;
      this.supplies = Math.min(this.maxSupplies, this.supplies + 1);
      this._spawnFloatingText('+1 SUPPLY', '#c084fc');
      return true;
    }
    return false;
  }

  useMedkit(sound) {
    if (this.medkits <= 0 || this.health >= this.maxHealth) return false;
    this.medkits -= 1;
    this.heal(35);
    if (sound) sound.playClick();
    return true;
  }

  useEmergencySupply(sound) {
    if (this.supplies <= 0) return false;
    this.supplies -= 1;
    this.heal(20);
    this.energy = Math.min(this.maxEnergy, this.energy + 25);
    this.battery = Math.min(this.maxBattery, this.battery + 25);
    this._spawnFloatingText('SUPPLY USED', '#c084fc');
    if (sound) sound.playClick();
    return true;
  }

  toggleFlashlight(sound) {
    if (!this.flashlightOn && this.battery <= 0) return false;
    this.flashlightOn = !this.flashlightOn;
    if (sound) sound.playClick();
    return this.flashlightOn;
  }

  _spawnFloatingText(text, color) {
    this.floatingTexts.push({
      x: this.x,
      y: this.y - 26,
      text,
      color,
      life: 0.75,
    });
  }

  render(ctx) {
    // Player plasma projectiles
    ctx.fillStyle = '#4ef2ff';
    for (const p of this.projectiles) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    // Invulnerability blink
    if (this.invulnerableTimer > 0 && Math.floor(this.invulnerableTimer * 16) % 2 === 0) {
      return;
    }

    const walkCycle = this.isMoving ? Math.sin(this.animTime * 14) : 0;
    const idleBob = this.isMoving ? Math.abs(walkCycle) * 2.5 : Math.sin(this.animTime * 3.2) * 1.8;

    ctx.save();
    ctx.translate(this.x, this.y - idleBob);
    ctx.scale(this.facing, 1);

    const hitTint = this.damageFlashTimer > 0;

    // Ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 22 + idleBob, 14, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Survival backpack
    ctx.fillStyle = hitTint ? '#ef4444' : '#334155';
    ctx.fillRect(-13, -8, 7, 16);

    // Legs (walking animation)
    ctx.strokeStyle = hitTint ? '#fca5a5' : '#1e293b';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, 10);
    ctx.lineTo(-4 + walkCycle * 8, 21);
    ctx.moveTo(4, 10);
    ctx.lineTo(4 - walkCycle * 8, 21);
    ctx.stroke();

    // Torso (tactical survival jacket)
    ctx.fillStyle = hitTint ? '#ef4444' : '#0284c7';
    ctx.strokeStyle = hitTint ? '#fecaca' : '#7dd3fc';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-9, -9, 18, 20, 4);
    ctx.fill();
    ctx.stroke();

    // Head / Helmet
    ctx.fillStyle = hitTint ? '#f87171' : '#e2e8f0';
    ctx.beginPath();
    ctx.arc(0, -16, 9, 0, Math.PI * 2);
    ctx.fill();

    // Visor
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(1, -19, 8, 5);

    // Plasma rifle
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(4, -2, 18, 5);
    ctx.fillStyle = '#4ef2ff';
    ctx.fillRect(19, -1, 4, 3);

    ctx.restore();

    // Floating damage / heal indicators
    for (const ft of this.floatingTexts) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, ft.life / 0.75);
      ctx.fillStyle = ft.color;
      ctx.font = 'bold 16px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }
  }
}
