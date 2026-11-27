import * as THREE from '../vendor/three.module.min.js';
import { PHYSICS, POWERUP_DURATIONS, ZONES } from './constants.js';
import { createGameTextures } from './textures.js';
import { SoundEngine } from './audio.js';
import { ParticleSystem } from './particles.js';
import { Runner } from './runner.js';
import { WorldManager } from './world.js';
import { UIManager } from './ui.js';

class SkylineSprintGame {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.ui = new UIManager();
    this.sound = new SoundEngine();
    this.ui.updateMuteButtons(this.sound.muted);

    this.textures = createGameTextures();
    this.initThree();
    this.buildSkyBackdrop();

    this.particles = new ParticleSystem(this.scene);
    this.runner = new Runner(this.scene, this.textures.shadow);
    this.world = new WorldManager(this.scene, this.textures);
    this.world.reset();

    this.state = 'START';
    this.elapsed = 0;
    this.runTime = 0;
    this.speed = PHYSICS.START_SPEED;
    this.distance = 0;
    this.score = 0;
    this.coins = 0;
    this.coinStreak = 0;
    this.coinStreakTimer = 0;
    this.activePowerups = { magnet: 0, shield: 0, boost: 0 };

    this.cameraShake = 0;
    this.crashDelayTimer = 0;
    this.camPos = new THREE.Vector3(2.8, 2.7, 5.2);
    this.camLook = new THREE.Vector3(0, 1.3, -2);

    this.currentSky = new THREE.Color(ZONES[0].skyColor);
    this.currentFog = new THREE.Color(ZONES[0].fogColor);

    this.bindEvents();
    this.ui.showScreen('START');

    this.lastTime = performance.now();
    requestAnimationFrame((now) => this.loop(now));
  }

  initThree() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(ZONES[0].skyColor);
    this.scene.fog = new THREE.Fog(ZONES[0].fogColor, 54, 175);

    // PMREM environment reflection map for glossy trains, metallic gold coins, and glass skyscrapers
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    pmrem.compileEquirectangularShader();
    this.envRT = pmrem.fromEquirectangular(this.textures.envEquirect);
    this.scene.environment = this.envRT.texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 260);

    // Lighting: warm golden sun + sky hemisphere + cool rear rim light for crisp silhouette
    this.hemiLight = new THREE.HemisphereLight(ZONES[0].hemiSky, ZONES[0].hemiGround, ZONES[0].ambientInt);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(ZONES[0].sunColor, ZONES[0].sunInt);
    this.sunLight.position.set(18, 30, 14);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 96;
    const d = 24;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.rimLight = new THREE.DirectionalLight(0x7dd3fc, 0.55);
    this.rimLight.position.set(-14, 12, -22);
    this.scene.add(this.rimLight);
    this.scene.add(this.rimLight.target);
  }

  buildSkyBackdrop() {
    this.skyGroup = new THREE.Group();
    this.scene.add(this.skyGroup);

    // Warm sun disc + soft atmospheric glow on the horizon
    const sunDisc = new THREE.Mesh(
      new THREE.CircleGeometry(10, 28),
      new THREE.MeshBasicMaterial({ color: 0xfff8dc, fog: false })
    );
    sunDisc.position.set(24, 34, -170);
    this.skyGroup.add(sunDisc);

    const sunHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.textures.halo,
        color: 0xffe4a0,
        transparent: true,
        opacity: 0.72,
        fog: false,
      })
    );
    sunHalo.position.set(24, 34, -171);
    sunHalo.scale.set(55, 55, 1);
    this.skyGroup.add(sunHalo);

    // Volumetric-style soft stylized horizon clouds
    const cloudMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.72,
      fog: false,
    });
    this.clouds = [];
    for (let i = 0; i < 10; i++) {
      const c = new THREE.Group();
      const baseX = -85 + i * 20;
      const baseY = 26 + (i % 3) * 8;
      const baseZ = -140 - (i % 4) * 12;
      for (let j = 0; j < 3; j++) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(4 + (j === 1 ? 1.8 : 0), 10, 8), cloudMat);
        puff.scale.set(1.8, 0.72, 0.8);
        puff.position.set((j - 1) * 4.5, j === 1 ? 1.2 : 0, 0);
        c.add(puff);
      }
      c.position.set(baseX, baseY, baseZ);
      this.skyGroup.add(c);
      this.clouds.push({ group: c, baseX, speed: 0.8 + (i % 3) * 0.4 });
    }
  }

  bindEvents() {
    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });

    this.ui.el.btnPlay.addEventListener('click', () => {
      this.sound.playClick();
      this.startRun();
    });

    this.ui.el.btnPause.addEventListener('click', () => {
      this.sound.playClick();
      this.togglePause();
    });

    this.ui.el.btnResume.addEventListener('click', () => {
      this.sound.playClick();
      this.resumeGame();
    });

    this.ui.el.btnRestartPause.addEventListener('click', () => {
      this.sound.playClick();
      this.startRun();
    });

    this.ui.el.btnPlayAgain.addEventListener('click', () => {
      this.sound.playClick();
      this.startRun();
    });

    const goToMenu = () => {
      this.sound.playClick();
      this.returnToMenu();
    };
    this.ui.el.btnMenuPause.addEventListener('click', goToMenu);
    this.ui.el.btnMenuResults.addEventListener('click', goToMenu);

    const toggleMute = () => {
      this.sound.ensureContext();
      const muted = this.sound.toggleMute();
      this.ui.updateMuteButtons(muted);
      if (!muted) this.sound.playClick();
    };
    this.ui.el.btnMuteHud.addEventListener('click', toggleMute);
    this.ui.el.btnMuteStart.addEventListener('click', toggleMute);
    this.ui.el.btnMutePause.addEventListener('click', toggleMute);

    this.ui.el.btnTutorialToggle.addEventListener('click', () => {
      this.sound.playClick();
      this.ui.toggleHints();
    });

    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      const k = e.code;

      if (this.state === 'PLAYING') {
        if (k === 'ArrowLeft' || k === 'KeyA') {
          if (this.runner.switchLane(-1)) this.sound.playLane();
        } else if (k === 'ArrowRight' || k === 'KeyD') {
          if (this.runner.switchLane(1)) this.sound.playLane();
        } else if (k === 'ArrowUp' || k === 'KeyW' || k === 'Space') {
          e.preventDefault();
          if (this.runner.requestJump()) this.sound.playJump();
        } else if (k === 'ArrowDown' || k === 'KeyS') {
          e.preventDefault();
          if (this.runner.requestSlide()) this.sound.playSlide();
        } else if (k === 'Escape' || k === 'KeyP') {
          this.togglePause();
        }
      } else if (this.state === 'PAUSED') {
        if (k === 'Escape' || k === 'KeyP' || k === 'Space') {
          this.resumeGame();
        }
      } else if (this.state === 'GAMEOVER') {
        if (k === 'Enter' || k === 'Space' || k === 'KeyR') {
          this.startRun();
        }
      } else if (this.state === 'START') {
        if (k === 'Enter' || k === 'Space') {
          this.startRun();
        }
      }
    });

    let swipeStart = null;
    let swipeConsumed = false;
    const SWIPE_THRESHOLD = 26;

    const beginSwipe = (x, y) => {
      if (this.state !== 'PLAYING') return;
      swipeStart = { x, y };
      swipeConsumed = false;
    };

    const moveSwipe = (x, y) => {
      if (!swipeStart || swipeConsumed || this.state !== 'PLAYING') return;
      const dx = x - swipeStart.x;
      const dy = y - swipeStart.y;
      if (Math.hypot(dx, dy) < SWIPE_THRESHOLD) return;

      swipeConsumed = true;
      if (Math.abs(dx) > Math.abs(dy)) {
        if (dx < 0) {
          if (this.runner.switchLane(-1)) this.sound.playLane();
        } else {
          if (this.runner.switchLane(1)) this.sound.playLane();
        }
      } else {
        if (dy < 0) {
          if (this.runner.requestJump()) this.sound.playJump();
        } else {
          if (this.runner.requestSlide()) this.sound.playSlide();
        }
      }
    };

    const endSwipe = () => {
      swipeStart = null;
      swipeConsumed = false;
    };

    this.canvas.addEventListener('touchstart', (e) => {
      if (e.touches.length > 0) {
        beginSwipe(e.touches[0].clientX, e.touches[0].clientY);
      }
    }, { passive: true });

    this.canvas.addEventListener('touchmove', (e) => {
      if (e.touches.length > 0) {
        moveSwipe(e.touches[0].clientX, e.touches[0].clientY);
      }
    }, { passive: true });

    this.canvas.addEventListener('touchend', endSwipe, { passive: true });
    this.canvas.addEventListener('touchcancel', endSwipe, { passive: true });

    this.canvas.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'touch') beginSwipe(e.clientX, e.clientY);
    });
    window.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'touch') moveSwipe(e.clientX, e.clientY);
    });
    window.addEventListener('pointerup', (e) => {
      if (e.pointerType !== 'touch') endSwipe();
    });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.state === 'PLAYING') {
        this.togglePause();
      }
    });
  }

  startRun() {
    this.sound.ensureContext();
    this.sound.startMusic();
    this.sound.setMusicDuck(false);
    this.sound.setTunnelFilter(false);

    this.runner.reset();
    this.world.reset();
    this.particles.clear();

    this.state = 'PLAYING';
    this.runTime = 0;
    this.speed = PHYSICS.START_SPEED;
    this.distance = 0;
    this.score = 0;
    this.coins = 0;
    this.coinStreak = 0;
    this.coinStreakTimer = 0;
    this.activePowerups = { magnet: 0, shield: 0, boost: 0 };
    this.cameraShake = 0;

    this.camPos.set(0, 4.1, 6.8);
    this.camLook.set(0, 1.5, -8.5);
    this.applyZoneAtmosphere(ZONES[0], 1);

    this.ui.showScreen('PLAYING');
    this.ui.showZoneBanner(ZONES[0].name);
  }

  togglePause() {
    if (this.state === 'PLAYING') {
      this.state = 'PAUSED';
      this.sound.setMusicDuck(true);
      this.ui.showScreen('PAUSED');
    } else if (this.state === 'PAUSED') {
      this.resumeGame();
    }
  }

  resumeGame() {
    if (this.state !== 'PAUSED') return;
    this.state = 'PLAYING';
    this.sound.setMusicDuck(false);
    this.ui.showScreen('PLAYING');
  }

  returnToMenu() {
    this.state = 'START';
    this.sound.setMusicDuck(true);
    this.sound.setTunnelFilter(false);
    this.runner.reset();
    this.world.reset();
    this.particles.clear();
    this.applyZoneAtmosphere(ZONES[0], 1);
    this.ui.showScreen('START');
  }

  applyZoneAtmosphere(zone, blend) {
    this.currentSky.lerp(new THREE.Color(zone.skyColor), blend);
    this.currentFog.lerp(new THREE.Color(zone.fogColor), blend);
    this.scene.background.copy(this.currentSky);
    this.scene.fog.color.copy(this.currentFog);

    this.hemiLight.color.lerp(new THREE.Color(zone.hemiSky), blend);
    this.hemiLight.groundColor.lerp(new THREE.Color(zone.hemiGround), blend);
    this.hemiLight.intensity = THREE.MathUtils.lerp(this.hemiLight.intensity, zone.ambientInt, blend);

    this.sunLight.color.lerp(new THREE.Color(zone.sunColor), blend);
    this.sunLight.intensity = THREE.MathUtils.lerp(this.sunLight.intensity, zone.sunInt, blend);

    this.skyGroup.visible = zone.id !== 'tunnel';
  }

  computeGroundHeight() {
    let groundY = 0;
    const rx = this.runner.x;
    const rz = this.runner.z;
    const ry = this.runner.y;

    for (const seg of this.world.segments) {
      if (rz > seg.zStart + 16 || rz < seg.zEnd - 16) continue;
      for (const obs of seg.obstacles) {
        if (Math.abs(rx - obs.x) > obs.halfW + 0.25) continue;

        if (obs.kind === 'ramp') {
          if (rz <= obs.zFront + 0.2 && rz >= obs.zBack - 0.2) {
            const t = THREE.MathUtils.clamp((obs.zFront - rz) / (obs.zFront - obs.zBack), 0, 1);
            groundY = Math.max(groundY, t * obs.height);
          }
        } else if (obs.walkableTop) {
          if (rz <= obs.z + obs.halfD + 0.3 && rz >= obs.z - obs.halfD - 0.3) {
            if (ry >= obs.height - 0.55) {
              groundY = Math.max(groundY, obs.height);
            }
          }
        }
      }
    }
    return groundY;
  }

  checkCollisions() {
    if (this.runner.invulnTimer > 0) return;
    const rx = this.runner.x;
    const ry = this.runner.y;
    const rz = this.runner.z;
    const rTop = ry + this.runner.getHeight();

    for (const seg of this.world.segments) {
      if (rz > seg.zStart + 14 || rz < seg.zEnd - 14) continue;
      for (const obs of seg.obstacles) {
        if (obs.kind === 'ramp') continue;
        if (Math.abs(rx - obs.x) > obs.halfW + 0.22) continue;
        if (Math.abs(rz - obs.z) > obs.halfD + 0.25) continue;

        let hit = false;
        if (obs.kind === 'low') {
          hit = ry < obs.height - 0.16;
        } else if (obs.kind === 'overhead') {
          hit = rTop > obs.bottomY + 0.14 && ry < obs.topY - 0.12;
        } else if (obs.kind === 'tall') {
          hit = !(obs.walkableTop && ry >= obs.height - 0.52);
        }

        if (hit) {
          if (this.activePowerups.shield > 0) {
            this.activePowerups.shield = 0;
            this.runner.invulnTimer = 1.35;
            this.cameraShake = 0.55;
            this.particles.emitShieldBreak(this.runner.group.position);
            this.sound.playShieldBreak();
          } else {
            this.triggerGameOver();
          }
          return;
        }
      }
    }
  }

  collectItems(dt, mult) {
    const rx = this.runner.x;
    const ry = this.runner.y + 0.9;
    const rz = this.runner.z;
    const magnetOn = this.activePowerups.magnet > 0;

    for (const seg of this.world.segments) {
      if (rz > seg.zStart + 18 || rz < seg.zEnd - 18) continue;

      for (const c of seg.coins) {
        if (c.collected) continue;
        const dx = rx - c.x;
        const dy = ry - c.y;
        const dz = rz - c.z;
        const distSq = dx * dx + dy * dy + dz * dz;

        if (magnetOn && distSq < 144) {
          c.magnetized = true;
        }
        if (c.magnetized) {
          const pull = Math.min(1, 14 * dt);
          c.x += dx * pull;
          c.y += dy * pull;
          c.z += dz * pull;
          c.mesh.position.set(c.x, c.y, c.z - seg.zCenter);
        }

        const cdx = rx - c.x;
        const cdy = ry - c.y;
        const cdz = rz - c.z;
        if (cdx * cdx + cdy * cdy + cdz * cdz < 1.35) {
          c.collected = true;
          c.mesh.visible = false;
          this.coins += 1;
          this.score += 12 * mult;
          this.sound.playCoin(this.coinStreak);
          this.coinStreak += 1;
          this.coinStreakTimer = 0.48;
          this.particles.emitCoinBurst(new THREE.Vector3(c.x, c.y, c.z));
        }
      }

      for (const p of seg.powerups) {
        if (p.collected) continue;
        const dx = rx - p.x;
        const dy = ry - p.baseY;
        const dz = rz - p.z;
        if (dx * dx + dy * dy + dz * dz < 1.9) {
          p.collected = true;
          p.mesh.visible = false;
          this.activePowerups[p.type] = POWERUP_DURATIONS[p.type];
          this.sound.playPowerup();
          this.particles.emitCoinBurst(new THREE.Vector3(p.x, p.baseY, p.z));
        }
      }
    }
  }

  triggerGameOver() {
    this.state = 'CRASHING';
    this.crashDelayTimer = 0.85;
    this.cameraShake = 0.95;
    this.runner.triggerCrash();
    this.particles.emitCrash(this.runner.group.position);
    this.sound.playCrash();
    this.sound.setMusicDuck(true);
  }

  updateSkyPosition(z, dt) {
    this.skyGroup.position.z = z;
    for (const c of this.clouds) {
      c.group.position.x += c.speed * dt;
      if (c.group.position.x > 110) c.group.position.x = -110;
    }
  }

  loop(now) {
    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;
    this.elapsed += dt;

    if (this.state === 'START') {
      this.runner.updateIdle(dt, this.elapsed);
      this.updateSkyPosition(0, dt);
      const targetPos = new THREE.Vector3(
        Math.sin(this.elapsed * 0.42) * 1.9 + 1.55,
        2.35,
        4.4
      );
      this.camPos.lerp(targetPos, Math.min(1, 5 * dt));
      this.camLook.lerp(new THREE.Vector3(0, 1.25, -2.5), Math.min(1, 5 * dt));
      this.camera.position.copy(this.camPos);
      this.camera.lookAt(this.camLook);
      this.sunLight.position.set(18, 30, 14);
      this.sunLight.target.position.set(0, 0, -10);
      this.rimLight.position.set(-14, 12, -22);
      this.rimLight.target.position.set(0, 1, 0);
      this.renderer.render(this.scene, this.camera);
    } else if (this.state === 'PLAYING') {
      this.runTime += dt;
      this.speed = Math.min(PHYSICS.MAX_SPEED, PHYSICS.START_SPEED + this.runTime * PHYSICS.SPEED_RAMP_PER_SEC);
      const speedRatio = (this.speed - PHYSICS.START_SPEED) / (PHYSICS.MAX_SPEED - PHYSICS.START_SPEED);
      this.sound.setSpeedFactor(speedRatio);

      for (const key of ['magnet', 'shield', 'boost']) {
        if (this.activePowerups[key] > 0) {
          this.activePowerups[key] = Math.max(0, this.activePowerups[key] - dt);
        }
      }
      if (this.coinStreakTimer > 0) {
        this.coinStreakTimer -= dt;
        if (this.coinStreakTimer <= 0) this.coinStreak = 0;
      }

      const mult = this.activePowerups.boost > 0 ? 2 : 1;
      const groundY = this.computeGroundHeight();
      const runnerEvents = this.runner.update(dt, this.speed, groundY, this.activePowerups, this.particles);

      if (runnerEvents.landed) {
        this.cameraShake = Math.max(this.cameraShake, 0.1);
      }

      const { currentZone, zoneChanged } = this.world.update(this.runner.z, dt, this.elapsed);
      if (zoneChanged) {
        this.ui.showZoneBanner(currentZone.name);
        this.sound.setTunnelFilter(currentZone.id === 'tunnel');
      }
      this.applyZoneAtmosphere(currentZone, Math.min(1, dt * 2.2));
      this.updateSkyPosition(this.runner.z, dt);

      this.collectItems(dt, mult);
      this.checkCollisions();
      this.particles.update(dt);

      const newDist = Math.max(this.distance, Math.floor(-this.runner.z));
      const distDelta = newDist - this.distance;
      this.distance = newDist;
      this.score += distDelta * 2 * mult;

      this.ui.updateHUD(dt, this.distance, this.score, this.coins, mult, this.activePowerups, speedRatio);

      const targetCamX = this.runner.x * 0.56;
      const targetCamY = 3.95 + this.runner.y * 0.55;
      const targetCamZ = this.runner.z + 6.9;

      this.camPos.x += (targetCamX - this.camPos.x) * Math.min(1, 9 * dt);
      this.camPos.y += (targetCamY - this.camPos.y) * Math.min(1, 8 * dt);
      this.camPos.z = targetCamZ;

      const targetLook = new THREE.Vector3(this.runner.x * 0.42, 1.45 + this.runner.y * 0.65, this.runner.z - 8.5);
      this.camLook.lerp(targetLook, Math.min(1, 12 * dt));

      let shakeX = 0;
      let shakeY = 0;
      if (this.cameraShake > 0) {
        shakeX = (Math.random() - 0.5) * this.cameraShake * 0.65;
        shakeY = (Math.random() - 0.5) * this.cameraShake * 0.65;
        this.cameraShake = Math.max(0, this.cameraShake - dt * 2.1);
      }

      this.camera.position.set(this.camPos.x + shakeX, this.camPos.y + shakeY, this.camPos.z);
      this.camera.lookAt(this.camLook);

      const targetFov = 60 + speedRatio * 9 + (this.activePowerups.boost > 0 ? 4 : 0);
      if (Math.abs(this.camera.fov - targetFov) > 0.05) {
        this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, 6 * dt);
        this.camera.updateProjectionMatrix();
      }

      this.sunLight.position.set(18, 30, this.runner.z + 14);
      this.sunLight.target.position.set(0, 0, this.runner.z - 12);
      this.rimLight.position.set(-14, 12, this.runner.z - 22);
      this.rimLight.target.position.set(0, 1, this.runner.z);

      this.renderer.render(this.scene, this.camera);
    } else if (this.state === 'CRASHING') {
      this.runner.update(dt, 0, 0, this.activePowerups, this.particles);
      this.particles.update(dt);

      let shakeX = 0;
      let shakeY = 0;
      if (this.cameraShake > 0) {
        shakeX = (Math.random() - 0.5) * this.cameraShake * 0.85;
        shakeY = (Math.random() - 0.5) * this.cameraShake * 0.85;
        this.cameraShake = Math.max(0, this.cameraShake - dt * 1.8);
      }
      this.camera.position.set(this.camPos.x + shakeX, this.camPos.y + shakeY, this.runner.z + 7.2);
      this.camera.lookAt(this.runner.x, this.runner.y + 1.1, this.runner.z - 2);
      this.renderer.render(this.scene, this.camera);

      this.crashDelayTimer -= dt;
      if (this.crashDelayTimer <= 0) {
        this.state = 'GAMEOVER';
        this.ui.recordRunAndShowResults(this.distance, this.score, this.coins);
      }
    } else {
      this.renderer.render(this.scene, this.camera);
    }

    requestAnimationFrame((t) => this.loop(t));
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new SkylineSprintGame();
});
