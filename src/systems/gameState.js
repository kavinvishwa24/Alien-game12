export const GAME_STATES = Object.freeze({
  MENU: 'MENU',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  GAME_OVER: 'GAME_OVER',
  VICTORY: 'VICTORY',
});

/**
 * Manages game lifecycle states, score, wave progression, and high score.
 */
export class GameStateSystem {
  constructor() {
    this.state = GAME_STATES.MENU;
    this.score = 0;
    this.highScore = 0;
    this.selectedLevel = 1;
    this.wave = 1;
    this.targetWaves = 5;
    this.extractionActive = false;
    this.extractionTimer = 8.0;
    this.survivalTime = 0;
    this.fps = 60;
  }

  setSelectedLevel(level) {
    this.selectedLevel = level;
  }

  startNewGame() {
    this.score = 0;
    this.wave = this.selectedLevel;
    this.extractionActive = false;
    this.extractionTimer = 8.0;
    this.survivalTime = 0;
    this.state = GAME_STATES.PLAYING;
  }

  togglePause() {
    if (this.state === GAME_STATES.PLAYING) {
      this.state = GAME_STATES.PAUSED;
    } else if (this.state === GAME_STATES.PAUSED) {
      this.state = GAME_STATES.PLAYING;
    }
  }

  setGameOver() {
    this.state = GAME_STATES.GAME_OVER;
    if (this.score > this.highScore) {
      this.highScore = this.score;
    }
  }

  addScore(points) {
    this.score += points;
    if (this.score > this.highScore) {
      this.highScore = this.score;
    }
  }

  isPlaying() {
    return this.state === GAME_STATES.PLAYING;
  }
}
