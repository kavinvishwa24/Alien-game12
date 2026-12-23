/**
 * Manages alien enemies: spawning, wave scaling, movement, and collisions.
 */
export class EnemySystem {
  constructor(width, height) {
    this.boundsWidth = width;
    this.boundsHeight = height;
    this.reset();
  }

  reset() {
    this.enemies = [];
    this.spawnTimer = 0.8;
    this.kills = 0;
  }

  update(dt, player, gameState, environment, sound) {
    this.spawnTimer -= dt;
    const spawnInterval = Math.max(0.35, 1.35 - (gameState.wave - 1) * 0.1);

    if (this.spawnTimer <= 0) {
      this._spawnEnemy(gameState.wave);
      this.spawnTimer = spawnInterval;
    }

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      e.age += dt;
      e.x -= e.speed * dt;
      e.y += Math.sin(e.age * e.oscFreq) * e.oscAmp * dt;

      // Remove if off-screen left
      if (e.x < -e.radius * 2) {
        this.enemies.splice(i, 1);
        continue;
      }

      // Check collision with player projectiles
      let destroyed = false;
      for (let j = player.projectiles.length - 1; j >= 0; j--) {
        const p = player.projectiles[j];
        if (this._circlesOverlap(e.x, e.y, e.radius, p.x, p.y, p.radius)) {
          player.projectiles.splice(j, 1);
          e.hp -= 1;
          if (e.hp <= 0) {
            environment.spawnExplosion(e.x, e.y, '#ff6b4a', 14);
            if (sound) sound.playExplosion();
            this.enemies.splice(i, 1);
            this.kills += 1;
            gameState.addScore(100);
            if (this.kills % 10 === 0) {
              gameState.wave += 1;
            }
            destroyed = true;
            break;
          }
        }
      }
      if (destroyed) continue;

      // Check collision with player
      if (this._circlesOverlap(e.x, e.y, e.radius, player.x, player.y, player.radius)) {
        const tookDamage = player.takeDamage(25);
        environment.spawnExplosion(e.x, e.y, '#facc15', 16);
        if (sound) sound.playExplosion();
        this.enemies.splice(i, 1);
        if (tookDamage && player.health <= 0) {
          gameState.setGameOver();
        }
      }
    }
  }

  _spawnEnemy(wave) {
    const radius = 16 + Math.random() * 10;
    const speed = 150 + Math.random() * 110 + (wave - 1) * 18;
    this.enemies.push({
      x: this.boundsWidth + radius,
      y: 48 + Math.random() * (this.boundsHeight - 96),
      radius,
      speed,
      hp: wave >= 3 && Math.random() < 0.25 ? 2 : 1,
      age: 0,
      oscFreq: 2 + Math.random() * 3,
      oscAmp: 35 + Math.random() * 55,
    });
  }

  _circlesOverlap(x1, y1, r1, x2, y2, r2) {
    const dx = x1 - x2;
    const dy = y1 - y2;
    const r = r1 + r2;
    return dx * dx + dy * dy <= r * r;
  }

  render(ctx) {
    for (const e of this.enemies) {
      ctx.save();
      ctx.translate(e.x, e.y);

      // Alien saucer body
      ctx.fillStyle = e.hp > 1 ? '#f43f5e' : '#a855f7';
      ctx.strokeStyle = '#f5d0fe';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 2, e.radius, e.radius * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Dome
      ctx.fillStyle = '#67e8f9';
      ctx.beginPath();
      ctx.arc(0, -4, e.radius * 0.45, Math.PI, 0);
      ctx.fill();

      ctx.restore();
    }
  }
}
