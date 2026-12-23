const ALIEN_TYPES = {
  small: {
    radius: 16,
    speed: 170,
    hp: 1,
    damage: 20,
    score: 100,
    detectRadius: 340,
    trackStrength: 0.55,
    color: '#a855f7',
    accent: '#f5d0fe',
  },
  fast: {
    radius: 13,
    speed: 285,
    hp: 1,
    damage: 15,
    score: 150,
    detectRadius: 420,
    trackStrength: 0.85,
    color: '#06b6d4',
    accent: '#a5f3fc',
  },
  heavy: {
    radius: 26,
    speed: 95,
    hp: 4,
    damage: 35,
    score: 300,
    detectRadius: 300,
    trackStrength: 0.35,
    color: '#e11d48',
    accent: '#fda4af',
  },
  shadow: {
    radius: 18,
    speed: 215,
    hp: 2,
    damage: 25,
    score: 250,
    detectRadius: 480,
    trackStrength: 0.9,
    color: '#1e1b4b',
    accent: '#818cf8',
  },
};

/**
 * Manages alien enemies: Small, Fast, Heavy, and Shadow aliens,
 * with movement animations, player detection/tracking, collisions, and disappearance effects.
 */
export class EnemySystem {
  constructor(width, height) {
    this.boundsWidth = width;
    this.boundsHeight = height;
    this.reset();
  }

  reset(startWave = 1) {
    this.enemies = [];
    this.disappearEffects = [];
    this.spawnTimer = 0.6;
    this.kills = 0;
    this.waveBreakTimer = 0;
    this.enemiesToSpawn = this._calcWaveQuota(startWave);
  }

  _calcWaveQuota(wave) {
    if (wave === 1) return 5;
    if (wave === 2) return 9;
    return 9 + (wave - 2) * 4;
  }

  getRemainingCount() {
    return this.enemiesToSpawn + this.enemies.length;
  }

  update(dt, player, gameState, environment, sound) {
    // Update disappearance effects
    for (let i = this.disappearEffects.length - 1; i >= 0; i--) {
      const fx = this.disappearEffects[i];
      fx.life -= dt;
      fx.radius += 55 * dt;
      if (fx.life <= 0) {
        this.disappearEffects.splice(i, 1);
      }
    }

    // Short break between waves
    if (this.waveBreakTimer > 0) {
      this.waveBreakTimer -= dt;
      if (this.waveBreakTimer <= 0) {
        this.waveBreakTimer = 0;
        gameState.wave += 1;
        this.enemiesToSpawn = this._calcWaveQuota(gameState.wave);
        this.spawnTimer = 0.4;
      }
      return;
    }

    // Spawn enemies for the current wave
    if (this.enemiesToSpawn > 0) {
      this.spawnTimer -= dt;
      const spawnInterval = Math.max(0.3, 1.25 - (gameState.wave - 1) * 0.1);
      if (this.spawnTimer <= 0) {
        this._spawnEnemy(gameState.wave, environment.isDarkPhase());
        this.enemiesToSpawn -= 1;
        this.spawnTimer = spawnInterval;
      }
    } else if (this.enemies.length === 0) {
      if (gameState.wave >= gameState.targetWaves) {
        gameState.extractionActive = true;
      } else {
        // Wave cleared -> start 3s intermission break
        this.waveBreakTimer = 3.0;
      }
      return;
    }

    const inSafeZone = environment.isPlayerInSafeZone(player);

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      e.age += dt;

      // AI State Machine: idle -> patrol -> follow/approach -> attack -> return to patrol
      const dx = player.x - e.x;
      const dy = player.y - e.y;
      const dist = Math.hypot(dx, dy) || 1;

      if (dist <= e.radius + player.radius + 8) {
        e.aiState = 'attack';
      } else if (dist <= e.detectRadius) {
        e.aiState = 'follow';
      } else if (e.aiState === 'follow' || e.aiState === 'attack') {
        e.aiState = 'patrol';
      }

      e.tracking = e.aiState === 'follow' || e.aiState === 'attack';

      let targetVx = 0;
      let targetVy = 0;

      if (e.aiState === 'idle') {
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) {
          e.aiState = 'patrol';
          e.patrolAngle = Math.random() * Math.PI * 2;
          e.stateTimer = 2 + Math.random() * 2;
        }
      } else if (e.aiState === 'patrol') {
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) {
          e.aiState = 'idle';
          e.stateTimer = 0.8 + Math.random() * 0.8;
        }
        targetVx = Math.cos(e.patrolAngle) * (e.speed * 0.55);
        targetVy = Math.sin(e.patrolAngle) * (e.speed * 0.55);
      } else {
        // Follow & approach player
        targetVx = (dx / dist) * e.speed;
        targetVy = (dy / dist) * e.speed;
      }

      const steer = e.tracking ? e.trackStrength * 4.5 : 2.5;
      e.vx += (targetVx - e.vx) * Math.min(1, steer * dt);
      e.vy += (targetVy - e.vy) * Math.min(1, steer * dt);

      e.x += e.vx * dt;
      e.y += e.vy * dt;

      // Avoid overlapping other enemy sprites (soft separation)
      for (let k = 0; k < this.enemies.length; k++) {
        if (k === i) continue;
        const other = this.enemies[k];
        const sdx = e.x - other.x;
        const sdy = e.y - other.y;
        const sDist = Math.hypot(sdx, sdy) || 0.01;
        const minSep = e.radius + other.radius + 4;
        if (sDist < minSep) {
          const push = (minSep - sDist) * 0.5;
          e.x += (sdx / sDist) * push;
          e.y += (sdy / sDist) * push;
        }
      }

      // Prevent enemies from moving through solid facility walls & arena bounds
      e.x = Math.max(e.radius + 20, Math.min(this.boundsWidth - e.radius - 20, e.x));
      e.y = Math.max(e.radius + 20, Math.min(this.boundsHeight - e.radius - 20, e.y));
      const walls = [
        { x: 40, y: 26, w: 170, h: 56 },
        { x: 1020, y: 620, w: 210, h: 74 },
        { x: 260, y: 580, w: 68, h: 34 },
        { x: 910, y: 110, w: 74, h: 36 },
      ];
      for (const w of walls) {
        const closestX = Math.max(w.x, Math.min(e.x, w.x + w.w));
        const closestY = Math.max(w.y, Math.min(e.y, w.y + w.h));
        const wdx = e.x - closestX;
        const wdy = e.y - closestY;
        const wDist = Math.hypot(wdx, wdy);
        if (wDist < e.radius && wDist > 0.001) {
          e.x = closestX + (wdx / wDist) * e.radius;
          e.y = closestY + (wdy / wDist) * e.radius;
        }
      }

      // Repel enemies from temporary Safe Zone
      if (environment.safeZone) {
        const sz = environment.safeZone;
        const sdx = e.x - sz.x;
        const sdy = e.y - sz.y;
        const sDist = Math.hypot(sdx, sdy) || 1;
        const minDist = sz.radius + e.radius;
        if (sDist < minDist) {
          e.x = sz.x + (sdx / sDist) * minDist;
          e.y = sz.y + (sdy / sDist) * minDist;
        }
      }

      // Check collision with player projectiles
      let destroyed = false;
      for (let j = player.projectiles.length - 1; j >= 0; j--) {
        const p = player.projectiles[j];
        if (this._circlesOverlap(e.x, e.y, e.radius, p.x, p.y, p.radius)) {
          player.projectiles.splice(j, 1);
          e.hp -= 1;
          if (e.hp <= 0) {
            this._triggerDisappear(e, environment, sound);
            this.enemies.splice(i, 1);
            this.kills += 1;
            gameState.addScore(e.score);
            destroyed = true;
            break;
          }
        }
      }
      if (destroyed) continue;

      // Check collision with player (avoidable, shielded inside Safe Zone)
      if (!inSafeZone && this._circlesOverlap(e.x, e.y, e.radius, player.x, player.y, player.radius)) {
        const tookDamage = player.takeDamage(e.damage);
        this._triggerDisappear(e, environment, sound, '#facc15');
        this.enemies.splice(i, 1);
        if (tookDamage && player.health <= 0) {
          gameState.setGameOver();
        }
      }
    }
  }

  _triggerDisappear(enemy, environment, sound, overrideColor = null) {
    const color = overrideColor || enemy.accent;
    environment.spawnExplosion(enemy.x, enemy.y, color, 16);
    this.disappearEffects.push({
      x: enemy.x,
      y: enemy.y,
      radius: enemy.radius,
      life: 0.3,
      maxLife: 0.3,
      color,
    });
    if (sound) sound.playExplosion();
  }

  _pickType(wave, isDarkPhase) {
    const roll = Math.random();
    if (wave <= 2) return 'small';
    if (wave === 3) return roll < 0.45 ? 'fast' : 'small';
    if (wave === 4) {
      if (isDarkPhase && roll < 0.25) return 'shadow';
      return roll < 0.55 ? 'fast' : 'small';
    }
    // Wave 5+: Introduce heavy aliens & combine all types
    if (isDarkPhase && roll < 0.22) return 'shadow';
    if (roll < 0.42) return 'heavy';
    if (roll < 0.72) return 'fast';
    return 'small';
  }

  _spawnEnemy(wave, isDarkPhase) {
    const type = this._pickType(wave, isDarkPhase);
    const cfg = ALIEN_TYPES[type];
    const speedBoost = (wave - 1) * 12;

    this.enemies.push({
      type,
      x: this.boundsWidth + cfg.radius,
      y: 52 + Math.random() * (this.boundsHeight - 104),
      vx: -(cfg.speed + speedBoost),
      vy: 0,
      radius: cfg.radius,
      speed: cfg.speed + speedBoost,
      hp: cfg.hp,
      maxHp: cfg.hp,
      damage: cfg.damage,
      score: cfg.score,
      detectRadius: cfg.detectRadius,
      trackStrength: cfg.trackStrength,
      color: cfg.color,
      accent: cfg.accent,
      tracking: false,
      aiState: 'patrol',
      stateTimer: 1.5,
      patrolAngle: Math.PI,
      age: 0,
      oscFreq: 2 + Math.random() * 2.5,
      oscAmp: 35 + Math.random() * 45,
    });
  }

  _circlesOverlap(x1, y1, r1, x2, y2, r2) {
    const dx = x1 - x2;
    const dy = y1 - y2;
    const r = r1 + r2;
    return dx * dx + dy * dy <= r * r;
  }

  render(ctx) {
    // Disappearance shockwave rings
    for (const fx of this.disappearEffects) {
      const alpha = Math.max(0, fx.life / fx.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = fx.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(fx.x, fx.y, fx.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    for (const e of this.enemies) {
      const hover = Math.sin(e.age * 5) * 3;
      ctx.save();
      ctx.translate(e.x, e.y + hover);

      if (e.type === 'shadow') {
        ctx.globalAlpha = 0.72;
      }

      // Saucer / hull
      ctx.fillStyle = e.color;
      ctx.strokeStyle = e.accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 2, e.radius, e.radius * 0.56, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Dome / glowing core
      ctx.fillStyle = e.tracking ? '#facc15' : '#67e8f9';
      ctx.beginPath();
      ctx.arc(0, -4, e.radius * 0.42, Math.PI, 0);
      ctx.fill();

      // Heavy alien HP bar when damaged
      if (e.maxHp > 1 && e.hp < e.maxHp) {
        const w = e.radius * 1.6;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
        ctx.fillRect(-w / 2, -e.radius - 10, w, 5);
        ctx.fillStyle = '#f43f5e';
        ctx.fillRect(-w / 2, -e.radius - 10, w * (e.hp / e.maxHp), 5);
      }

      ctx.restore();
    }
  }
}
