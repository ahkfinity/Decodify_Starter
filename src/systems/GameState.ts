import { bus } from '@/core/EventBus';

/**
 * Run state that must survive a scene restart: lives, coins, score.
 *
 * Kept as a module singleton on purpose — restarting the GameScene (death,
 * retry) should not wipe the run.
 */
class GameState {
  lives = 3;
  /** Coins collected across the whole run (shown in the HUD). */
  coins = 0;
  score = 0;
  /** Coins collected in the current level (saved as the level best). */
  levelCoins = 0;
  /** Bullets currently loaded. Refilled by ammo pickups, reset every level start. */
  ammo = 0;
  /** Bullets picked up in the current level (used to decide when to nag about ammo). */
  levelAmmoCollected = 0;
  currentLevelId = '';
  /** Level whose castle the player already entered, so a restart resumes inside it. */
  castleLevelId = '';

  startRun(levelId: string): void {
    this.castleLevelId = '';
    this.lives = 3;
    this.coins = 0;
    this.score = 0;
    this.startLevel(levelId);
  }

  /** Entering a new level keeps lives/score, resets per-level counters. */
  startLevel(levelId: string): void {
    this.currentLevelId = levelId;
    this.levelCoins = 0;
    this.ammo = 0;
    this.levelAmmoCollected = 0;
    bus.emit('ammo:changed', { ammo: this.ammo });
  }

  addCoin(): void {
    this.coins += 1;
    this.levelCoins += 1;
    this.addScore(10);
    bus.emit('coins:changed', { coins: this.coins });
  }

  addScore(points: number): void {
    this.score += points;
    bus.emit('score:changed', { score: this.score });
  }

  addAmmo(amount = 1): void {
    this.ammo += amount;
    this.levelAmmoCollected += amount;
    bus.emit('ammo:changed', { ammo: this.ammo });
  }

  /** Spend one bullet. Returns false when the magazine is empty. */
  useAmmo(): boolean {
    if (this.ammo <= 0) return false;
    this.ammo -= 1;
    bus.emit('ammo:changed', { ammo: this.ammo });
    return true;
  }

  addLife(): void {
    this.lives += 1;
    bus.emit('lives:changed', { lives: this.lives });
  }

  /** Returns true when the player still has lives left. */
  loseLife(): boolean {
    this.lives = Math.max(0, this.lives - 1);
    bus.emit('lives:changed', { lives: this.lives });
    return this.lives > 0;
  }

  reset(): void {
    this.lives = 3;
    this.coins = 0;
    this.score = 0;
    this.levelCoins = 0;
    this.ammo = 0;
    this.levelAmmoCollected = 0;
    this.currentLevelId = '';
    this.castleLevelId = '';
  }
}

export const gameState = new GameState();
