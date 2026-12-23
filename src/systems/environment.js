/**
 * Renders and updates the space environment: parallax starfield,
 * animated alien invasion saucers, temporary safe zones, medical supplies,
 * and explosion particles.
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
    this.medkits = [];
    this.medkitCooldown = 12;
    this.switches = this._createSwitches();
    this.hazards = [
      { x: 460, y: 360, radius: 34 },
      { x: 820, y: 240, radius: 34 },
    ];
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

  _createSwitches() {
    return [
      { id: 'generator', label: 'Emergency Generator', x: 240, y: 210, active: false, anim: 0 },
      { id: 'door', label: 'Security Door', x: 640, y: 110, active: false, anim: 0 },
      { id: 'floodlight', label: 'Floodlights', x: 1000, y: 230, active: false, anim: 0 },
      { id: 'barrier', label: 'Electrical Barrier', x: 640, y: 560, active: false, anim: 0 },
    ];
  }

  reset() {
    this.particles.length = 0;
    this.safeZone = null;
    this.safeZoneCooldown = 8;
    this.medkits.length = 0;
    this.medkitCooldown = 12;
    this.switches = this._createSwitches();
  }

  tryInteractSwitch(player, sound) {
    for (const sw of this.switches) {
      const dist = Math.hypot(player.x - sw.x, player.y - sw.y);
      if (dist <= 58) {
        sw.active = !sw.active;
        sw.anim = 0.6;
        this.spawnExplosion(sw.x, sw.y, sw.active ? '#38bdf8' : '#94a3b8', 12);
        if (sw.id === 'generator' && sw.active) {
          player.addResource('energy', 20);
        }
        if (sound) sound.playClick();
        return true;
      }
    }
    return false;
  }

  isPlayerInSafeZone(player) {
    if (!this.safeZone) return false;
    const dx = player.x - this.safeZone.x;
    const dy = player.y - this.safeZone.y;
    return dx * dx + dy * dy <= this.safeZone.radius * this.safeZone.radius;
  }

  isPlayerInExtractionZone(player) {
    const ex = 1120;
    const ey = 360;
    const r = 75;
    const dx = player.x - ex;
    const dy = player.y - ey;
    return dx * dx + dy * dy <= r * r;
  }

  /**
   * Returns true during darker environmental phases when Shadow Aliens can appear.
   */
  isDarkPhase() {
    return Math.sin(this.time * 0.35) < -0.15;
  }

  collectMedkits(player, sound) {
    for (let i = this.medkits.length - 1; i >= 0; i--) {
      const m = this.medkits[i];
      const dx = player.x - m.x;
      const dy = player.y - m.y;
      const r = player.radius + m.radius;
      if (dx * dx + dy * dy <= r * r) {
        if (player.addResource(m.type, m.amount)) {
          this.spawnExplosion(m.x, m.y, m.color, 10);
          if (sound) sound.playClick();
          this.medkits.splice(i, 1);
        }
      }
    }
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

    for (const sw of this.switches) {
      if (sw.anim > 0) {
        sw.anim = Math.max(0, sw.anim - dt);
      }
    }

    // Check environmental hazard damage
    if (this.playerRef && !this.isPlayerInSafeZone(this.playerRef)) {
      for (const h of this.hazards) {
        const dist = Math.hypot(this.playerRef.x - h.x, this.playerRef.y - h.y);
        if (dist <= this.playerRef.radius + h.radius) {
          this.playerRef.takeDamage(10);
        }
      }
    }

    // Limited Resource Pickups spawning (max 3 active on map)
    if (this.medkits.length < 3) {
      this.medkitCooldown -= dt;
      if (this.medkitCooldown <= 0) {
        const types = [
          { type: 'medkit', amount: 1, color: '#22c55e', label: '+' },
          { type: 'energy', amount: 40, color: '#38bdf8', label: 'E' },
          { type: 'battery', amount: 45, color: '#facc15', label: 'B' },
          { type: 'supply', amount: 1, color: '#c084fc', label: 'S' },
        ];
        const pick = types[Math.floor(Math.random() * types.length)];
        this.medkits.push({
          x: 120 + Math.random() * (this.width - 240),
          y: 90 + Math.random() * (this.height - 180),
          radius: 14,
          ...pick,
        });
        this.medkitCooldown = 6.5 + Math.random() * 4;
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
    // Floodlights cutout when Floodlights switch is active
    const flood = this.switches.find((s) => s.id === 'floodlight');
    if (flood && flood.active) {
      const fg = ctx.createRadialGradient(flood.x, flood.y, 20, flood.x, flood.y, 340);
      fg.addColorStop(0, 'rgba(0, 0, 0, 0.95)');
      fg.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(flood.x, flood.y, 340, 0, Math.PI * 2);
      ctx.fill();
    }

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

    this._renderFacility(ctx);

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
      // Floodlights cutout when Floodlights switch is active
    const flood = this.switches.find((s) => s.id === 'floodlight');
    if (flood && flood.active) {
      const fg = ctx.createRadialGradient(flood.x, flood.y, 20, flood.x, flood.y, 340);
      fg.addColorStop(0, 'rgba(0, 0, 0, 0.95)');
      fg.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(flood.x, flood.y, 340, 0, Math.PI * 2);
      ctx.fill();
    }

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
      // Floodlights cutout when Floodlights switch is active
    const flood = this.switches.find((s) => s.id === 'floodlight');
    if (flood && flood.active) {
      const fg = ctx.createRadialGradient(flood.x, flood.y, 20, flood.x, flood.y, 340);
      fg.addColorStop(0, 'rgba(0, 0, 0, 0.95)');
      fg.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(flood.x, flood.y, 340, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
    }

    // Resource Pickups (Medkits, Energy Cells, Flashlight Battery, Emergency Supplies)
    for (const m of this.medkits) {
      ctx.save();
      ctx.translate(m.x, m.y + Math.sin(this.time * 4) * 3);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
      ctx.strokeStyle = m.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-13, -13, 26, 26, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = m.color;
      ctx.font = 'bold 15px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(m.label, 0, 1);
      // Floodlights cutout when Floodlights switch is active
    const flood = this.switches.find((s) => s.id === 'floodlight');
    if (flood && flood.active) {
      const fg = ctx.createRadialGradient(flood.x, flood.y, 20, flood.x, flood.y, 340);
      fg.addColorStop(0, 'rgba(0, 0, 0, 0.95)');
      fg.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(flood.x, flood.y, 340, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
    }

    // Interactive Facility Switches & Systems
    for (const sw of this.switches) {
      ctx.save();
      ctx.translate(sw.x, sw.y);

      // Activation pulse ring
      if (sw.anim > 0) {
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 3;
        ctx.globalAlpha = sw.anim / 0.6;
        ctx.beginPath();
        ctx.arc(0, 0, 22 + (0.6 - sw.anim) * 45, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      // Switch console
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = sw.active ? '#22c55e' : '#f59e0b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-14, -14, 28, 28, 5);
      ctx.fill();
      ctx.stroke();

      // Status LED
      ctx.fillStyle = sw.active ? '#4ade80' : '#ef4444';
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();

      // Status text
      ctx.fillStyle = sw.active ? '#86efac' : '#cbd5e1';
      ctx.font = 'bold 11px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${sw.label}: ${sw.active ? 'ON' : 'OFF'}`, 0, -20);
      // Floodlights cutout when Floodlights switch is active
    const flood = this.switches.find((s) => s.id === 'floodlight');
    if (flood && flood.active) {
      const fg = ctx.createRadialGradient(flood.x, flood.y, 20, flood.x, flood.y, 340);
      fg.addColorStop(0, 'rgba(0, 0, 0, 0.95)');
      fg.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(flood.x, flood.y, 340, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
    }

    // Electrical Barrier beam when active
    const barrier = this.switches.find((s) => s.id === 'barrier');
    if (barrier && barrier.active) {
      ctx.save();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(barrier.x - 120, barrier.y + 34);
      ctx.lineTo(barrier.x + 120, barrier.y + 34);
      ctx.stroke();
      // Floodlights cutout when Floodlights switch is active
    const flood = this.switches.find((s) => s.id === 'floodlight');
    if (flood && flood.active) {
      const fg = ctx.createRadialGradient(flood.x, flood.y, 20, flood.x, flood.y, 340);
      fg.addColorStop(0, 'rgba(0, 0, 0, 0.95)');
      fg.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(flood.x, flood.y, 340, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
    }

    // Security Door bar when active
    const door = this.switches.find((s) => s.id === 'door');
    if (door && door.active) {
      ctx.save();
      ctx.fillStyle = 'rgba(148, 163, 184, 0.75)';
      ctx.fillRect(door.x - 90, door.y + 26, 180, 12);
      // Floodlights cutout when Floodlights switch is active
    const flood = this.switches.find((s) => s.id === 'floodlight');
    if (flood && flood.active) {
      const fg = ctx.createRadialGradient(flood.x, flood.y, 20, flood.x, flood.y, 340);
      fg.addColorStop(0, 'rgba(0, 0, 0, 0.95)');
      fg.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(flood.x, flood.y, 340, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
    }

    // Environmental Hazards (toxic/radiation pools)
    for (const h of this.hazards) {
      ctx.save();
      ctx.fillStyle = 'rgba(234, 179, 8, 0.22)';
      ctx.strokeStyle = '#eab308';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(h.x, h.y, h.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 11px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('HAZARD', h.x, h.y + 4);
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

    // Dark corners vignette
    const vignette = ctx.createRadialGradient(
      this.width * 0.5,
      this.height * 0.5,
      this.width * 0.28,
      this.width * 0.5,
      this.height * 0.5,
      this.width * 0.72
    );
    vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vignette.addColorStop(1, 'rgba(2, 4, 12, 0.72)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, this.width, this.height);
  }

  _renderFacility(ctx) {
    ctx.save();

    // Abandoned research facility floor grid
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.06)';
    ctx.lineWidth = 1;
    for (let x = 0; x < this.width; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, this.height);
      ctx.stroke();
    }
    for (let y = 0; y < this.height; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(this.width, y);
      ctx.stroke();
    }

    // Damaged buildings (ruined lab structures)
    ctx.fillStyle = 'rgba(30, 41, 59, 0.75)';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2;
    ctx.fillRect(40, 26, 170, 56);
    ctx.strokeRect(40, 26, 170, 56);
    ctx.fillRect(1020, 620, 210, 74);
    ctx.strokeRect(1020, 620, 210, 74);

    // Perimeter fences
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.setLineDash([6, 6]);
    ctx.strokeRect(18, 18, this.width - 36, this.height - 36);
    ctx.setLineDash([]);

    // Containers
    const containers = [
      { x: 260, y: 580, w: 68, h: 34, color: '#0f766e' },
      { x: 910, y: 110, w: 74, h: 36, color: '#9a3412' },
    ];
    for (const c of containers) {
      ctx.fillStyle = c.color;
      ctx.globalAlpha = 0.65;
      ctx.fillRect(c.x, c.y, c.w, c.h);
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(c.x, c.y, c.w, c.h);
    }
    ctx.globalAlpha = 1;

    // Broken laboratory equipment (cracked containment pods)
    const pods = [
      { x: 380, y: 130 },
      { x: 820, y: 560 },
    ];
    for (const pod of pods) {
      ctx.fillStyle = 'rgba(14, 165, 233, 0.16)';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(pod.x - 18, pod.y - 24, 36, 48, 8);
      ctx.fill();
      ctx.stroke();
    }

    // Emergency lights (pulsing red/amber)
    const emerPulse = 0.25 + Math.abs(Math.sin(this.time * 4.5)) * 0.45;
    const lights = [
      { x: 215, y: 54 },
      { x: 1020, y: 650 },
    ];
    for (const l of lights) {
      const grad = ctx.createRadialGradient(l.x, l.y, 4, l.x, l.y, 68);
      grad.addColorStop(0, `rgba(239, 68, 68, ${emerPulse})`);
      grad.addColorStop(1, 'rgba(239, 68, 68, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(l.x, l.y, 68, 0, Math.PI * 2);
      ctx.fill();
    }

    // Alien environmental decorations (bioluminescent spore clusters)
    const spores = [
      { x: 140, y: 630 },
      { x: 1130, y: 170 },
      { x: 640, y: 80 },
    ];
    for (const sp of spores) {
      ctx.fillStyle = 'rgba(168, 85, 247, 0.42)';
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 14 + Math.sin(this.time * 3) * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#c084fc';
      ctx.beginPath();
      ctx.arc(sp.x + 12, sp.y - 6, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Floodlights cutout when Floodlights switch is active
    const flood = this.switches.find((s) => s.id === 'floodlight');
    if (flood && flood.active) {
      const fg = ctx.createRadialGradient(flood.x, flood.y, 20, flood.x, flood.y, 340);
      fg.addColorStop(0, 'rgba(0, 0, 0, 0.95)');
      fg.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(flood.x, flood.y, 340, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  /**
   * Renders dynamic darkness, flickering environmental lights, emergency red lighting,
   * and the player's battery-powered flashlight cone.
   */
  renderLighting(ctx, player) {
    this.playerRef = player;
    const darkAlpha = this.isDarkPhase() ? 0.8 : 0.55;

    // 1. Darkness layer with flashlight & flickering light cutouts
    ctx.save();
    ctx.fillStyle = `rgba(2, 4, 12, ${darkAlpha})`;
    ctx.fillRect(0, 0, this.width, this.height);

    // Cut out illuminated areas using destination-out
    ctx.globalCompositeOperation = 'destination-out';

    // Player personal dim aura
    const auraGrad = ctx.createRadialGradient(player.x, player.y, 10, player.x, player.y, 70);
    auraGrad.addColorStop(0, 'rgba(0, 0, 0, 0.85)');
    auraGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = auraGrad;
    ctx.beginPath();
    ctx.arc(player.x, player.y, 70, 0, Math.PI * 2);
    ctx.fill();

    // Player flashlight cone (when ON and battery > 0)
    if (player.flashlightOn && player.battery > 0) {
      const dirX = player.aimX === 0 && player.aimY === 0 ? player.facing : player.aimX;
      const dirY = player.aimY;
      const angle = Math.atan2(dirY, dirX);
      const coneLen = 320;

      const coneGrad = ctx.createRadialGradient(player.x, player.y, 16, player.x, player.y, coneLen);
      coneGrad.addColorStop(0, 'rgba(0, 0, 0, 1)');
      coneGrad.addColorStop(0.7, 'rgba(0, 0, 0, 0.75)');
      coneGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');

      ctx.fillStyle = coneGrad;
      ctx.beginPath();
      ctx.moveTo(player.x, player.y);
      ctx.arc(player.x, player.y, coneLen, angle - 0.42, angle + 0.42);
      ctx.closePath();
      ctx.fill();
    }

    // Flickering environmental lights
    const flicker = Math.sin(this.time * 23) * Math.sin(this.time * 7) > -0.35 ? 1 : 0.25;
    const envLights = [
      { x: 380, y: 130, r: 110 * flicker },
      { x: 820, y: 560, r: 110 * flicker },
    ];
    for (const l of envLights) {
      const g = ctx.createRadialGradient(l.x, l.y, 8, l.x, l.y, l.r);
      g.addColorStop(0, 'rgba(0, 0, 0, 0.8)');
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(l.x, l.y, l.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Floodlights cutout when Floodlights switch is active
    const flood = this.switches.find((s) => s.id === 'floodlight');
    if (flood && flood.active) {
      const fg = ctx.createRadialGradient(flood.x, flood.y, 20, flood.x, flood.y, 340);
      fg.addColorStop(0, 'rgba(0, 0, 0, 0.95)');
      fg.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(flood.x, flood.y, 340, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    // 2. Emergency red lighting overlay
    const emerPulse = 0.16 + Math.abs(Math.sin(this.time * 4.5)) * 0.22;
    const emerLights = [
      { x: 215, y: 54 },
      { x: 1020, y: 650 },
    ];
    for (const l of emerLights) {
      const grad = ctx.createRadialGradient(l.x, l.y, 4, l.x, l.y, 130);
      grad.addColorStop(0, `rgba(239, 68, 68, ${emerPulse})`);
      grad.addColorStop(1, 'rgba(239, 68, 68, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(l.x, l.y, 130, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
