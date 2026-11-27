import { POWERUP_DURATIONS, STORAGE_KEY } from './constants.js';

export class UIManager {
  constructor() {
    this.el = {
      hud: document.getElementById('hud'),
      score: document.getElementById('hud-score'),
      mult: document.getElementById('hud-mult'),
      distance: document.getElementById('hud-distance'),
      coins: document.getElementById('hud-coins'),
      powerupBar: document.getElementById('powerup-bar'),
      zoneBanner: document.getElementById('zone-banner'),
      zoneName: document.getElementById('zone-name'),
      tutorialHint: document.getElementById('tutorial-hint'),
      tutorialBadge: document.getElementById('tutorial-badge'),
      tutorialText: document.getElementById('tutorial-text'),
      touchHint: document.getElementById('touch-hint'),
      speedVignette: document.getElementById('speed-vignette'),

      screenStart: document.getElementById('screen-start'),
      screenPause: document.getElementById('screen-pause'),
      screenResults: document.getElementById('screen-results'),

      startBestDist: document.getElementById('start-best-dist'),
      startBestScore: document.getElementById('start-best-score'),
      startTotalCoins: document.getElementById('start-total-coins'),

      resDistance: document.getElementById('res-distance'),
      resBestDist: document.getElementById('res-best-dist'),
      resScore: document.getElementById('res-score'),
      resBestScore: document.getElementById('res-best-score'),
      resCoins: document.getElementById('res-coins'),
      resTotalCoins: document.getElementById('res-total-coins'),
      newBestBanner: document.getElementById('new-best-banner'),
      resultsSubtitle: document.getElementById('results-subtitle'),

      btnPlay: document.getElementById('btn-play'),
      btnPause: document.getElementById('btn-pause'),
      btnResume: document.getElementById('btn-resume'),
      btnRestartPause: document.getElementById('btn-restart-pause'),
      btnMenuPause: document.getElementById('btn-menu-pause'),
      btnPlayAgain: document.getElementById('btn-play-again'),
      btnMenuResults: document.getElementById('btn-menu-results'),

      btnMuteHud: document.getElementById('btn-mute-hud'),
      btnMuteStart: document.getElementById('btn-mute-start'),
      btnMutePause: document.getElementById('btn-mute-pause'),
      btnTutorialToggle: document.getElementById('btn-tutorial-toggle'),
    };

    this.saveData = this.loadSave();
    this.zoneTimer = 0;
    this.isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    this.refreshStartStats();
    this.updateTutorialToggleText();
  }

  loadSave() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          bestDistance: Number(parsed.bestDistance) || 0,
          bestScore: Number(parsed.bestScore) || 0,
          totalCoins: Number(parsed.totalCoins) || 0,
          hintsEnabled: parsed.hintsEnabled !== false,
        };
      }
    } catch {
      // ignore storage errors
    }
    return { bestDistance: 0, bestScore: 0, totalCoins: 0, hintsEnabled: true };
  }

  persistSave() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.saveData));
    } catch {
      // ignore storage errors
    }
  }

  refreshStartStats() {
    this.el.startBestDist.textContent = `${this.saveData.bestDistance}m`;
    this.el.startBestScore.textContent = this.saveData.bestScore.toLocaleString();
    this.el.startTotalCoins.textContent = this.saveData.totalCoins.toLocaleString();
  }

  updateMuteButtons(muted) {
    const icon = muted ? '🔇' : '🔊';
    const label = muted ? '🔇 Sound: OFF' : '🔊 Sound: ON';
    this.el.btnMuteHud.querySelector('.sound-icon').textContent = icon;
    this.el.btnMuteStart.textContent = label;
    this.el.btnMutePause.textContent = label;
  }

  toggleHints() {
    this.saveData.hintsEnabled = !this.saveData.hintsEnabled;
    this.persistSave();
    this.updateTutorialToggleText();
    return this.saveData.hintsEnabled;
  }

  updateTutorialToggleText() {
    this.el.btnTutorialToggle.textContent = this.saveData.hintsEnabled ? '💡 Hints: ON' : '💡 Hints: OFF';
  }

  showScreen(state) {
    this.el.screenStart.classList.toggle('hidden', state !== 'START');
    this.el.screenPause.classList.toggle('hidden', state !== 'PAUSED');
    this.el.screenResults.classList.toggle('hidden', state !== 'GAMEOVER');
    this.el.hud.classList.toggle('hidden', state !== 'PLAYING' && state !== 'PAUSED' && state !== 'CRASHING');
    this.el.touchHint.classList.toggle('hidden', !this.isTouchDevice || state !== 'PLAYING');

    if (state === 'START') {
      this.refreshStartStats();
      this.el.speedVignette.classList.add('hidden');
      this.el.tutorialHint.classList.add('hidden');
      this.el.zoneBanner.classList.add('hidden');
    }
  }

  showZoneBanner(name) {
    this.el.zoneName.textContent = name;
    this.el.zoneBanner.classList.remove('hidden');
    this.zoneTimer = 2.6;
  }

  updateHUD(dt, distance, score, coins, mult, activePowerups, speedRatio) {
    this.el.distance.textContent = `${distance}m`;
    this.el.score.textContent = Math.floor(score).toLocaleString();
    this.el.coins.textContent = coins.toLocaleString();
    this.el.mult.textContent = `${mult}x`;
    this.el.mult.classList.toggle('boosted', mult > 1);

    this.el.speedVignette.classList.toggle('hidden', activePowerups.boost <= 0 && speedRatio < 0.72);

    if (this.zoneTimer > 0) {
      this.zoneTimer -= dt;
      if (this.zoneTimer <= 0) {
        this.el.zoneBanner.classList.add('hidden');
      }
    }

    // Power-up bars
    const activeEntries = [];
    if (activePowerups.magnet > 0) {
      activeEntries.push({ key: 'magnet', label: '🧲 MAGNET', rem: activePowerups.magnet });
    }
    if (activePowerups.shield > 0) {
      activeEntries.push({ key: 'shield', label: '🛡️ SHIELD', rem: activePowerups.shield });
    }
    if (activePowerups.boost > 0) {
      activeEntries.push({ key: 'boost', label: '⚡ 2X BOOST', rem: activePowerups.boost });
    }

    if (activeEntries.length === 0) {
      if (this.el.powerupBar.childElementCount > 0) {
        this.el.powerupBar.innerHTML = '';
      }
    } else {
      this.el.powerupBar.innerHTML = activeEntries
        .map((e) => {
          const pct = Math.max(0, Math.min(100, (e.rem / POWERUP_DURATIONS[e.key]) * 100));
          return `
            <div class="powerup-chip">
              <div class="powerup-chip-head">
                <span>${e.label}</span>
                <span>${e.rem.toFixed(1)}s</span>
              </div>
              <div class="powerup-track">
                <div class="powerup-fill ${e.key}" style="width: ${pct.toFixed(1)}%"></div>
              </div>
            </div>
          `;
        })
        .join('');
    }

    // Contextual Tutorial Hints during opening segments
    if (!this.saveData.hintsEnabled || distance > 92) {
      this.el.tutorialHint.classList.add('hidden');
      return;
    }

    let hint = null;
    if (distance >= 2 && distance <= 16) {
      hint = {
        badge: '⇄',
        text: this.isTouchDevice
          ? 'Swipe Left / Right to switch lanes'
          : 'Press ← → or A / D (or Swipe) to switch lanes',
      };
    } else if (distance >= 32 && distance <= 48) {
      hint = {
        badge: '↑',
        text: this.isTouchDevice
          ? 'Swipe Up to JUMP over barriers!'
          : 'Press ↑ / Space (or Swipe Up) to JUMP!',
      };
    } else if (distance >= 66 && distance <= 86) {
      hint = {
        badge: '↓',
        text: this.isTouchDevice
          ? 'Swipe Down to SLIDE under arches!'
          : 'Press ↓ / S (or Swipe Down) to SLIDE under!',
      };
    }

    if (hint) {
      this.el.tutorialBadge.textContent = hint.badge;
      this.el.tutorialText.textContent = hint.text;
      this.el.tutorialHint.classList.remove('hidden');
    } else {
      this.el.tutorialHint.classList.add('hidden');
    }
  }

  recordRunAndShowResults(distance, score, coins) {
    const finalScore = Math.floor(score);
    const isNewBest = distance > this.saveData.bestDistance || finalScore > this.saveData.bestScore;

    if (distance > this.saveData.bestDistance) this.saveData.bestDistance = distance;
    if (finalScore > this.saveData.bestScore) this.saveData.bestScore = finalScore;
    this.saveData.totalCoins += coins;
    this.persistSave();

    this.el.resDistance.textContent = `${distance}m`;
    this.el.resBestDist.textContent = `Best: ${this.saveData.bestDistance}m`;
    this.el.resScore.textContent = finalScore.toLocaleString();
    this.el.resBestScore.textContent = `Best: ${this.saveData.bestScore.toLocaleString()}`;
    this.el.resCoins.textContent = `+${coins}`;
    this.el.resTotalCoins.textContent = `Total Bank: ${this.saveData.totalCoins.toLocaleString()}`;

    this.el.newBestBanner.classList.toggle('hidden', !isNewBest || distance < 10);
    this.el.resultsSubtitle.textContent =
      distance >= 500
        ? 'Blazing pace across Nova Bay!'
        : distance >= 200
        ? 'Smooth dodging! Ready to push even farther?'
        : 'Every run sharpens your reflexes — go again!';

    this.showScreen('GAMEOVER');
  }
}
