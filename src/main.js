// Main game entry point (loaded after src/systems/*.js)

const GAME_WIDTH = 1280;
const GAME_HEIGHT = 720;
const MAX_DELTA_TIME = 0.05; // Clamp dt to 50ms to keep physics stable across tab switches

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Ensure exact logical resolution
canvas.width = GAME_WIDTH;
canvas.height = GAME_HEIGHT;

const input = {
  keys: new Set(),
  mouseDown: false,
  isDown(code) {
    if (code === 'Space' && this.mouseDown) return true;
    return this.keys.has(code);
  },
};

canvas.addEventListener('mousedown', (e) => {
  if (e.button === 0 && gameState.isPlaying()) {
    input.mouseDown = true;
    const rect = canvas.getBoundingClientRect();
    const scaleX = GAME_WIDTH / rect.width;
    const scaleY = GAME_HEIGHT / rect.height;
    const mx = (e.clientX - rect.left) * scaleX;
    const my = (e.clientY - rect.top) * scaleY;
    const dx = mx - player.x;
    const dy = my - player.y;
    const len = Math.hypot(dx, dy) || 1;
    player.aimX = dx / len;
    player.aimY = dy / len;
    player.facing = dx >= 0 ? 1 : -1;
  }
});

window.addEventListener('mouseup', () => {
  input.mouseDown = false;
});

const gameState = new GameStateSystem();
const environment = new EnvironmentSystem(GAME_WIDTH, GAME_HEIGHT);
const player = new PlayerSystem(GAME_WIDTH, GAME_HEIGHT);
const enemies = new EnemySystem(GAME_WIDTH, GAME_HEIGHT);
const hud = new HUDSystem(GAME_WIDTH, GAME_HEIGHT);
const sound = new SoundSystem();

const menuOverlay = document.getElementById('menuOverlay');
const pauseOverlay = document.getElementById('pauseOverlay');
const selectedLevelBadge = document.getElementById('selectedLevelBadge');
const btnStart = document.getElementById('btnStart');
const btnLevel = document.getElementById('btnLevel');
const btnInstructions = document.getElementById('btnInstructions');
const btnSound = document.getElementById('btnSound');
const btnCredits = document.getElementById('btnCredits');
const btnResume = document.getElementById('btnResume');
const btnRestartLevel = document.getElementById('btnRestartLevel');
const btnMainMenu = document.getElementById('btnMainMenu');

function openModal(id) {
  sound.playClick();
  document.getElementById(id).classList.remove('hidden');
}

function closeModal(id) {
  sound.playClick();
  document.getElementById(id).classList.add('hidden');
}

btnStart.addEventListener('click', () => {
  sound.playClick();
  startOrRestartGame();
});

btnLevel.addEventListener('click', () => openModal('panelLevel'));
btnInstructions.addEventListener('click', () => openModal('panelInstructions'));
btnCredits.addEventListener('click', () => openModal('panelCredits'));

btnSound.addEventListener('click', () => {
  const isOn = sound.toggle();
  btnSound.textContent = `Sound: ${isOn ? 'ON' : 'OFF'}`;
});

document.querySelectorAll('.close-modal').forEach((btn) => {
  btn.addEventListener('click', () => closeModal(btn.dataset.close));
});

document.querySelectorAll('.level-option').forEach((btn) => {
  btn.addEventListener('click', () => {
    sound.playClick();
    const level = Number(btn.dataset.level);
    gameState.setSelectedLevel(level);
    document.querySelectorAll('.level-option').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    selectedLevelBadge.textContent = `Starting Level: ${btn.textContent.trim()}`;
    closeModal('panelLevel');
  });
});

btnResume.addEventListener('click', () => {
  sound.playClick();
  gameState.togglePause();
  pauseOverlay.classList.add('hidden');
});

btnRestartLevel.addEventListener('click', () => {
  sound.playClick();
  pauseOverlay.classList.add('hidden');
  startOrRestartGame();
});

btnMainMenu.addEventListener('click', () => {
  sound.playClick();
  pauseOverlay.classList.add('hidden');
  gameState.state = GAME_STATES.MENU;
  menuOverlay.classList.remove('hidden');
});

function startOrRestartGame() {
  environment.reset();
  player.reset();
  gameState.startNewGame();
  enemies.reset(gameState.wave);
  menuOverlay.classList.add('hidden');
  pauseOverlay.classList.add('hidden');
}

window.addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
    e.preventDefault();
  }
  input.keys.add(e.code);

  if (gameState.state === GAME_STATES.MENU && (e.code === 'Enter' || e.code === 'Space')) {
    startOrRestartGame();
  } else if (e.code === 'KeyP' || (gameState.state === GAME_STATES.PAUSED && e.code === 'Enter')) {
    gameState.togglePause();
    pauseOverlay.classList.toggle('hidden', gameState.state !== GAME_STATES.PAUSED);
  } else if ((gameState.state === GAME_STATES.GAME_OVER || gameState.state === GAME_STATES.VICTORY) && (e.code === 'Enter' || e.code === 'KeyR')) {
    startOrRestartGame();
  } else if (gameState.isPlaying()) {
    if (e.code === 'KeyH' || e.code === 'Digit1') {
      player.useMedkit(sound);
    } else if (e.code === 'KeyE') {
      if (!environment.tryInteractSwitch(player, sound)) {
        player.useEmergencySupply(sound);
      }
    } else if (e.code === 'Digit2') {
      player.useEmergencySupply(sound);
    } else if (e.code === 'KeyF') {
      player.toggleFlashlight(sound);
    }
  }
});

window.addEventListener('keyup', (e) => {
  input.keys.delete(e.code);
});

let lastTime = 0;
let fpsAccumulator = 0;
let fpsFrames = 0;
let shakeTimer = 0;

function triggerShake(duration = 0.2) {
  shakeTimer = Math.max(shakeTimer, duration);
}

function update(dt) {
  if (gameState.state === GAME_STATES.PAUSED) {
    return;
  }

  environment.update(dt);

  if (shakeTimer > 0) {
    shakeTimer = Math.max(0, shakeTimer - dt);
  }

  if (gameState.isPlaying()) {
    const prevHp = player.health;
    const prevExtraction = gameState.extractionActive;

    gameState.survivalTime += dt;
    player.update(dt, input, sound);
    environment.collectMedkits(player, sound);

    if (gameState.extractionActive) {
      if (!prevExtraction) {
        sound.playExtraction();
        triggerShake(0.25);
      }
      if (environment.isPlayerInExtractionZone(player)) {
        gameState.extractionTimer -= dt;
        if (gameState.extractionTimer <= 0) {
          gameState.extractionTimer = 0;
          gameState.state = GAME_STATES.VICTORY;
          sound.playExtraction();
        }
      }
    } else {
      enemies.update(dt, player, gameState, environment, sound);
    }

    if (player.health < prevHp) {
      triggerShake(0.22);
      sound.playAlarm();
    }
  }
}

function render() {
  ctx.save();
  if (shakeTimer > 0) {
    const mag = 6 * (shakeTimer / 0.25);
    ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
  }

  environment.render(ctx);
  player.render(ctx);
  enemies.render(ctx);
  if (gameState.isPlaying()) {
    environment.renderLighting(ctx, player);
  }
  hud.render(ctx, gameState, player, enemies);

  ctx.restore();
}

function gameLoop(timestamp) {
  if (lastTime === 0) {
    lastTime = timestamp;
  }

  const rawDt = (timestamp - lastTime) / 1000;
  lastTime = timestamp;
  const dt = Math.min(rawDt, MAX_DELTA_TIME);

  // Track smoothed FPS
  fpsAccumulator += rawDt;
  fpsFrames += 1;
  if (fpsAccumulator >= 0.5) {
    gameState.fps = Math.round(fpsFrames / fpsAccumulator);
    fpsAccumulator = 0;
    fpsFrames = 0;
  }

  update(dt);
  render();

  requestAnimationFrame(gameLoop);
}

requestAnimationFrame(gameLoop);
