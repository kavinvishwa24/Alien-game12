import { GAME_STATES } from './gameState.js';

/**
 * Renders the Heads-Up Display (health, score, wave, FPS) and state overlays.
 */
export class HUDSystem {
  constructor(width, height) {
    this.width = width;
    this.height = height;
  }

  render(ctx, gameState, player, enemies) {
    // Red damage feedback vignette
    if (player.damageFlashTimer > 0) {
      const alpha = Math.min(0.45, player.damageFlashTimer * 1.8);
      ctx.fillStyle = `rgba(239, 68, 68, ${alpha})`;
      ctx.fillRect(0, 0, this.width, this.height);
    }

    // Top-left: Health bar
    const barX = 24;
    const barY = 22;
    const barW = 220;
    const barH = 18;
    const hpRatio = Math.max(0, player.health / player.maxHealth);

    ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
    ctx.fillRect(barX, barY, barW, barH);

    ctx.fillStyle = hpRatio > 0.35 ? '#22c55e' : '#ef4444';
    ctx.fillRect(barX + 2, barY + 2, (barW - 4) * hpRatio, barH - 4);

    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(barX, barY, barW, barH);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 14px "Segoe UI", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`HP: ${player.health}/${player.maxHealth}`, barX, barY + 36);

    // Available Resources Panel
    ctx.font = '600 13px "Segoe UI", sans-serif';
    ctx.fillStyle = '#4ade80';
    ctx.fillText(`MEDKITS [H]: ${player.medkits}/${player.maxMedkits}`, barX, barY + 58);
    ctx.fillStyle = '#38bdf8';
    ctx.fillText(`ENERGY: ${Math.floor(player.energy)}/${player.maxEnergy}`, barX, barY + 76);
    ctx.fillStyle = '#facc15';
    ctx.fillText(
      `BATTERY [F]: ${Math.floor(player.battery)}% (${player.flashlightOn ? 'ON' : 'OFF'})`,
      barX,
      barY + 94
    );
    ctx.fillStyle = '#c084fc';
    ctx.fillText(`SUPPLIES [E]: ${player.supplies}/${player.maxSupplies}`, barX, barY + 112);

    ctx.fillStyle = '#fde047';
    ctx.fillText('OBJECTIVE: Activate Generator [E] & Survive', barX, barY + 132);

    // Top-center: Score, Wave, Remaining Enemies & Survival Timer
    ctx.textAlign = 'center';
    ctx.font = 'bold 20px "Segoe UI", sans-serif';
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(`SCORE: ${gameState.score}`, this.width / 2, 34);

    const mins = Math.floor(gameState.survivalTime / 60);
    const secs = Math.floor(gameState.survivalTime % 60);
    const timeStr = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    const remaining = enemies ? enemies.getRemainingCount() : 0;

    ctx.font = '600 14px "Segoe UI", sans-serif';
    ctx.fillStyle = '#38bdf8';
    ctx.fillText(
      `LEVEL ${gameState.selectedLevel}   •   WAVE ${gameState.wave}   •   ENEMIES: ${remaining}   •   TIME: ${timeStr}`,
      this.width / 2,
      56
    );

    // Wave break intermission banner
    if (gameState.isPlaying() && enemies && enemies.waveBreakTimer > 0) {
      ctx.save();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#4ade80';
      ctx.font = 'bold 34px "Segoe UI", sans-serif';
      ctx.fillText(`WAVE ${gameState.wave} CLEARED!`, this.width / 2, this.height / 2 - 20);
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '600 18px "Segoe UI", sans-serif';
      ctx.fillText(
        `Next wave in ${Math.ceil(enemies.waveBreakTimer)}s...`,
        this.width / 2,
        this.height / 2 + 16
      );
      ctx.restore();
    }

    // Top-right: High Score & FPS
    ctx.textAlign = 'right';
    ctx.font = '600 14px "Segoe UI", sans-serif';
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText(`HIGH: ${gameState.highScore}`, this.width - 24, 34);
    ctx.fillStyle = '#94a3b8';
    ctx.fillText(`FPS: ${gameState.fps}`, this.width - 24, 54);

    // Guided movement tutorial on Wave 1
    if (gameState.isPlaying() && gameState.wave === 1 && !gameState.extractionActive) {
      ctx.save();
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
      ctx.fillRect(this.width / 2 - 260, this.height - 46, 520, 30);
      ctx.fillStyle = '#bae6fd';
      ctx.font = '600 13px "Segoe UI", sans-serif';
      ctx.fillText(
        'TUTORIAL: Move with WASD / Arrows  •  Shoot with Space  •  Activate Switches with E',
        this.width / 2,
        this.height - 26
      );
      ctx.restore();
    }

    // Extraction Landing Zone & Countdown
    if (gameState.isPlaying() && gameState.extractionActive) {
      const ex = 1120;
      const ey = 360;
      ctx.save();
      ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(ex, ey, 75, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = '#facc15';
      ctx.font = 'bold 14px "Segoe UI", sans-serif';
      ctx.fillText('RESCUE LANDING ZONE', ex, ey - 84);

      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 28px "Segoe UI", sans-serif';
      ctx.fillText(
        `EXTRACTION IN ${Math.ceil(gameState.extractionTimer)}s — STAY INSIDE ZONE!`,
        this.width / 2,
        110
      );
      ctx.restore();
    }

    // State overlays (MENU is rendered by the interactive HTML5 menu overlay)
    if (gameState.state === GAME_STATES.PAUSED) {
      this._renderOverlay(
        ctx,
        'PAUSED',
        'Take a breather, pilot.',
        'Press P or ENTER to Resume'
      );
    } else if (gameState.state === GAME_STATES.GAME_OVER) {
      this._renderOverlay(
        ctx,
        'GAME OVER',
        `Final Score: ${gameState.score}   •   Wave Reached: ${gameState.wave}`,
        'Press ENTER or R to Restart'
      );
    } else if (gameState.state === GAME_STATES.VICTORY) {
      this._renderOverlay(
        ctx,
        'LEVEL 1 COMPLETE!',
        `Extracted Safely!   •   Final Score: ${gameState.score}`,
        'Press ENTER or R to Play Again'
      );
    }
  }

  _renderOverlay(ctx, title, subtitle, prompt) {
    ctx.save();
    ctx.fillStyle = 'rgba(5, 8, 20, 0.72)';
    ctx.fillRect(0, 0, this.width, this.height);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 54px "Segoe UI", sans-serif';
    ctx.fillText(title, this.width / 2, this.height / 2 - 42);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '18px "Segoe UI", sans-serif';
    ctx.fillText(subtitle, this.width / 2, this.height / 2 + 12);

    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 20px "Segoe UI", sans-serif';
    ctx.fillText(prompt, this.width / 2, this.height / 2 + 64);
    ctx.restore();
  }
}
