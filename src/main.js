import { GAME_STATES, GameStateSystem } from './systems/gameState.js';
import { EnvironmentSystem } from './systems/environment.js';
import { PlayerSystem } from './systems/player.js';
import { EnemySystem } from './systems/enemies.js';
import { HUDSystem } from './systems/hud.js';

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
  isDown(code) {
    return this.keys.has(code);
  },
};

const gameState = new GameStateSystem();
const environment = new EnvironmentSystem(GAME_WIDTH, GAME_HEIGHT);
const player = new PlayerSystem(GAME_WIDTH, GAME_HEIGHT);
const enemies = new EnemySystem(GAME_WIDTH, GAME_HEIGHT);
const hud = new HUDSystem(GAME_WIDTH, GAME_HEIGHT);

function startOrRestartGame() {
  environment.reset();
  player.reset();
  enemies.reset();
  gameState.startNewGame();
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
  } else if (gameState.state === GAME_STATES.GAME_OVER && (e.code === 'Enter' || e.code === 'KeyR')) {
    startOrRestartGame();
  }
});

window.addEventListener('keyup', (e) => {
  input.keys.delete(e.code);
});

let lastTime = 0;
let fpsAccumulator = 0;
let fpsFrames = 0;

function update(dt) {
  environment.update(dt);

  if (gameState.isPlaying()) {
    player.update(dt, input);
    enemies.update(dt, player, gameState, environment);
  }
}

function render() {
  environment.render(ctx);
  player.render(ctx);
  enemies.render(ctx);
  hud.render(ctx, gameState, player);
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
