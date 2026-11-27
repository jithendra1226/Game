import * as THREE from '../vendor/three.module.min.js';
import { LANES, PHYSICS } from './constants.js';

export class Runner {
  constructor(scene, shadowTex) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.rig = new THREE.Group();
    this.group.add(this.rig);

    this.buildCharacterMesh();
    this.buildAuras();

    // Contact shadow below character
    const shadowGeo = new THREE.PlaneGeometry(1.5, 1.5);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.75,
    });
    this.shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    this.shadowMesh.rotation.x = -Math.PI / 2;
    this.shadowMesh.position.y = 0.03;
    scene.add(this.shadowMesh);

    scene.add(this.group);

    this.reset();
  }

  buildCharacterMesh() {
    const jacketMat = new THREE.MeshStandardMaterial({ color: 0x00b4d8, roughness: 0.45 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xffb703, roughness: 0.35, emissive: 0x331d00 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xf4b98e, roughness: 0.55 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: 0xff5964, roughness: 0.4 });
    const soleMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 });
    const packMat = new THREE.MeshStandardMaterial({ color: 0xff5964, roughness: 0.45 });
    const visorMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      emissive: 0x00e5ff,
      emissiveIntensity: 0.55,
      roughness: 0.15,
      metalness: 0.5,
    });

    this.hips = new THREE.Group();
    this.hips.position.y = 0.92;
    this.rig.add(this.hips);

    // Torso
    this.torso = new THREE.Group();
    this.hips.add(this.torso);

    const chest = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.64, 0.34), jacketMat);
    chest.position.y = 0.34;
    chest.castShadow = true;
    this.torso.add(chest);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.12, 0.36), trimMat);
    stripe.position.y = 0.38;
    this.torso.add(stripe);

    // Stylish courier backpack
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.48, 0.24), packMat);
    pack.position.set(0, 0.36, 0.25);
    pack.castShadow = true;
    this.torso.add(pack);

    const packAccent = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.26), trimMat);
    packAccent.position.set(0, 0.48, 0.25);
    this.torso.add(packAccent);

    // Head + sporty visor + cap
    this.headGroup = new THREE.Group();
    this.headGroup.position.set(0, 0.72, 0);
    this.torso.add(this.headGroup);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.42), skinMat);
    head.position.y = 0.2;
    head.castShadow = true;
    this.headGroup.add(head);

    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.13, 0.18), visorMat);
    visor.position.set(0, 0.22, -0.17);
    this.headGroup.add(visor);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.16, 0.46), trimMat);
    cap.position.set(0, 0.4, 0.02);
    this.headGroup.add(cap);

    const capBrim = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.06, 0.22), packMat);
    capBrim.position.set(0, 0.36, 0.28); // backwards cap
    this.headGroup.add(capBrim);

    // Arms
    this.leftArm = this.makeLimb(0.16, 0.52, jacketMat, skinMat);
    this.leftArm.position.set(-0.38, 0.58, 0);
    this.torso.add(this.leftArm);

    this.rightArm = this.makeLimb(0.16, 0.52, jacketMat, skinMat);
    this.rightArm.position.set(0.38, 0.58, 0);
    this.torso.add(this.rightArm);

    // Legs
    this.leftLeg = this.makeLeg(pantsMat, shoeMat, soleMat);
    this.leftLeg.position.set(-0.16, 0.02, 0);
    this.hips.add(this.leftLeg);

    this.rightLeg = this.makeLeg(pantsMat, shoeMat, soleMat);
    this.rightLeg.position.set(0.16, 0.02, 0);
    this.hips.add(this.rightLeg);
  }

  makeLimb(w, h, sleeveMat, handMat) {
    const pivot = new THREE.Group();
    const upper = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), sleeveMat);
    upper.position.y = -h * 0.46;
    upper.castShadow = true;
    pivot.add(upper);

    const hand = new THREE.Mesh(new THREE.BoxGeometry(w * 0.9, 0.14, w * 0.9), handMat);
    hand.position.y = -h + 0.02;
    pivot.add(hand);
    return pivot;
  }

  makeLeg(pantsMat, shoeMat, soleMat) {
    const pivot = new THREE.Group();
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.68, 0.22), pantsMat);
    leg.position.y = -0.34;
    leg.castShadow = true;
    pivot.add(leg);

    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.18, 0.34), shoeMat);
    shoe.position.set(0, -0.76, -0.05);
    shoe.castShadow = true;
    pivot.add(shoe);

    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.06, 0.36), soleMat);
    sole.position.set(0, -0.86, -0.05);
    pivot.add(sole);
    return pivot;
  }

  buildAuras() {
    // Shield energy dome
    const shieldGeo = new THREE.IcosahedronGeometry(1.18, 1);
    const shieldMat = new THREE.MeshBasicMaterial({
      color: 0x00e5ff,
      wireframe: true,
      transparent: true,
      opacity: 0.45,
    });
    this.shieldMesh = new THREE.Mesh(shieldGeo, shieldMat);
    this.shieldMesh.position.y = 1.0;
    this.shieldMesh.visible = false;
    this.group.add(this.shieldMesh);

    const shieldCoreMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    });
    this.shieldCore = new THREE.Mesh(new THREE.SphereGeometry(1.14, 16, 12), shieldCoreMat);
    this.shieldCore.position.y = 1.0;
    this.shieldCore.visible = false;
    this.group.add(this.shieldCore);

    // Magnet ring
    const magGeo = new THREE.TorusGeometry(0.85, 0.05, 8, 24);
    const magMat = new THREE.MeshBasicMaterial({ color: 0xff4d8d, transparent: true, opacity: 0.8 });
    this.magnetRing = new THREE.Mesh(magGeo, magMat);
    this.magnetRing.position.y = 1.05;
    this.magnetRing.rotation.x = Math.PI / 2;
    this.magnetRing.visible = false;
    this.group.add(this.magnetRing);

    // Boost halo ring
    const boostGeo = new THREE.TorusGeometry(0.75, 0.05, 8, 24);
    const boostMat = new THREE.MeshBasicMaterial({ color: 0xffb703, transparent: true, opacity: 0.85 });
    this.boostRing = new THREE.Mesh(boostGeo, boostMat);
    this.boostRing.position.y = 0.25;
    this.boostRing.rotation.x = Math.PI / 2;
    this.boostRing.visible = false;
    this.group.add(this.boostRing);
  }

  reset() {
    this.lane = 1; // 0: left, 1: center, 2: right
    this.x = LANES[1];
    this.y = 0;
    this.z = 0;
    this.vy = 0;
    this.groundY = 0;
    this.isGrounded = true;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;

    this.isSliding = false;
    this.slideTimer = 0;
    this.wantSlideOnLand = false;

    this.runPhase = 0;
    this.squash = 1;
    this.tiltZ = 0;
    this.invulnTimer = 0;
    this.crashed = false;
    this.crashTimer = 0;

    this.group.position.set(0, 0, 0);
    this.rig.position.set(0, 0, 0);
    this.rig.rotation.set(0, 0, 0);
    this.rig.scale.set(1, 1, 1);
    this.shadowMesh.position.set(0, 0.03, 0);
    this.shadowMesh.scale.set(1, 1, 1);

    this.shieldMesh.visible = false;
    this.shieldCore.visible = false;
    this.magnetRing.visible = false;
    this.boostRing.visible = false;
  }

  switchLane(delta) {
    if (this.crashed) return false;
    const next = Math.max(0, Math.min(2, this.lane + delta));
    if (next === this.lane) return false;
    this.lane = next;
    return true;
  }

  requestJump() {
    if (this.crashed) return false;
    this.jumpBufferTimer = PHYSICS.JUMP_BUFFER;
    return this.tryConsumeJump();
  }

  tryConsumeJump() {
    if (this.jumpBufferTimer > 0 && (this.isGrounded || this.coyoteTimer > 0)) {
      this.vy = PHYSICS.JUMP_VELOCITY;
      this.isGrounded = false;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      this.isSliding = false;
      this.slideTimer = 0;
      this.wantSlideOnLand = false;
      this.squash = 1.24; // stretch upward on takeoff
      return true;
    }
    return false;
  }

  requestSlide() {
    if (this.crashed) return false;
    if (!this.isGrounded) {
      // Fast fall!
      this.vy = Math.min(this.vy, PHYSICS.FAST_FALL_VELOCITY);
      this.wantSlideOnLand = true;
      return true;
    }
    this.isSliding = true;
    this.slideTimer = PHYSICS.SLIDE_DURATION;
    this.squash = 0.78;
    return true;
  }

  triggerCrash() {
    this.crashed = true;
    this.crashTimer = 0;
    this.vy = 6.5;
  }

  getHeight() {
    return this.isSliding ? PHYSICS.RUNNER_SLIDE_HEIGHT : PHYSICS.RUNNER_STAND_HEIGHT;
  }

  updateIdle(dt, time) {
    this.hips.position.y = 0.92 + Math.sin(time * 5) * 0.035;
    this.torso.rotation.x = 0.08;
    this.leftArm.rotation.x = Math.sin(time * 5) * 0.25;
    this.rightArm.rotation.x = -Math.sin(time * 5) * 0.25;
    this.leftLeg.rotation.x = Math.sin(time * 5) * 0.15;
    this.rightLeg.rotation.x = -Math.sin(time * 5) * 0.15;
    this.rig.rotation.set(0, Math.sin(time * 1.4) * 0.14, 0);
    this.group.position.set(0, 0, 0);
    this.shadowMesh.position.set(0, 0.03, 0);
  }

  update(dt, speed, groundY, activePowerups, particles) {
    if (this.crashed) {
      this.crashTimer += dt;
      this.vy += PHYSICS.GRAVITY * dt;
      this.y = Math.max(0, this.y + this.vy * dt);
      this.z += 4.5 * dt; // slight knockback
      this.rig.rotation.x = Math.min(Math.PI * 0.48, this.crashTimer * 3.8);
      this.rig.rotation.z = Math.sin(this.crashTimer * 8) * 0.25;
      this.group.position.set(this.x, this.y, this.z);
      this.shadowMesh.position.set(this.x, 0.03, this.z);
      return { jumped: false, landed: false };
    }

    this.groundY = groundY;

    // Horizontal lane interpolation
    const targetX = LANES[this.lane];
    const dx = targetX - this.x;
    this.x += dx * Math.min(1, PHYSICS.LANE_SWITCH_SPEED * dt);
    const targetTilt = THREE.MathUtils.clamp(-dx * 0.14, -0.34, 0.34);
    this.tiltZ += (targetTilt - this.tiltZ) * Math.min(1, 14 * dt);

    // Move forward along -Z
    this.z -= speed * dt;

    // Timers
    if (this.jumpBufferTimer > 0) this.jumpBufferTimer -= dt;
    if (this.invulnTimer > 0) this.invulnTimer -= dt;

    let jumped = false;
    let landed = false;

    if (this.isGrounded) {
      this.coyoteTimer = PHYSICS.COYOTE_TIME;
    } else if (this.coyoteTimer > 0) {
      this.coyoteTimer -= dt;
    }

    if (this.tryConsumeJump()) {
      jumped = true;
    }

    // Vertical physics
    if (!this.isGrounded || this.y > groundY + 0.001) {
      this.vy += PHYSICS.GRAVITY * dt;
      this.y += this.vy * dt;
      if (this.y <= groundY) {
        this.y = groundY;
        this.vy = 0;
        if (!this.isGrounded) {
          landed = true;
          this.squash = 0.74;
          particles.emitDust(this.group.position, 5);
          if (this.wantSlideOnLand) {
            this.wantSlideOnLand = false;
            this.isSliding = true;
            this.slideTimer = PHYSICS.SLIDE_DURATION;
          }
        }
        this.isGrounded = true;
      } else {
        this.isGrounded = false;
      }
    } else {
      this.y = groundY;
      this.vy = 0;
    }

    // Slide timer
    if (this.isSliding) {
      this.slideTimer -= dt;
      if (this.slideTimer <= 0) {
        this.isSliding = false;
      }
    }

    // Squash & stretch recovery
    this.squash += (1 - this.squash) * Math.min(1, 14 * dt);
    const invXZ = 1 / Math.sqrt(Math.max(0.5, this.squash));
    this.rig.scale.set(invXZ, this.squash, invXZ);

    // Limb animation
    this.runPhase += dt * (speed * 0.72);
    if (this.isSliding) {
      this.rig.position.y = -0.32;
      this.rig.rotation.x = 1.05; // lean back low slide
      this.hips.position.y = 0.78;
      this.torso.rotation.x = -0.15;
      this.leftLeg.rotation.x = -1.15;
      this.rightLeg.rotation.x = -0.9;
      this.leftArm.rotation.x = 0.6;
      this.rightArm.rotation.x = -0.5;
    } else if (!this.isGrounded) {
      this.rig.position.y = 0;
      this.rig.rotation.x = -0.1;
      this.hips.position.y = 0.92;
      this.torso.rotation.x = 0.16;
      this.leftLeg.rotation.x = 0.55;
      this.rightLeg.rotation.x = -0.75;
      this.leftArm.rotation.x = -0.9;
      this.rightArm.rotation.x = 0.6;
    } else {
      const s = Math.sin(this.runPhase);
      const c = Math.cos(this.runPhase);
      this.rig.position.y = Math.abs(c) * 0.08;
      this.rig.rotation.x = 0;
      this.hips.position.y = 0.92;
      this.torso.rotation.x = 0.2;
      this.leftLeg.rotation.x = s * 0.95;
      this.rightLeg.rotation.x = -s * 0.95;
      this.leftArm.rotation.x = -s * 0.85;
      this.rightArm.rotation.x = s * 0.85;
    }

    this.rig.rotation.z = this.tiltZ;

    // Blink briefly during post-shield-break invulnerability
    if (this.invulnTimer > 0) {
      this.rig.visible = Math.floor(this.invulnTimer * 18) % 2 === 0;
    } else {
      this.rig.visible = true;
    }

    this.group.position.set(this.x, this.y, this.z);

    // Contact shadow tracks surface directly underneath
    const heightAbove = Math.max(0, this.y - groundY);
    const shadowScale = Math.max(0.45, 1.05 - heightAbove * 0.18);
    this.shadowMesh.position.set(this.x, groundY + 0.03, this.z);
    this.shadowMesh.scale.set(shadowScale, shadowScale, 1);
    this.shadowMesh.material.opacity = Math.max(0.2, 0.78 - heightAbove * 0.16);

    // Power-up visuals
    const hasShield = activePowerups.shield > 0;
    this.shieldMesh.visible = hasShield;
    this.shieldCore.visible = hasShield;
    if (hasShield) {
      this.shieldMesh.rotation.y += 1.6 * dt;
      this.shieldMesh.rotation.x += 0.9 * dt;
      const pulse = 1 + Math.sin(this.runPhase * 0.6) * 0.04;
      this.shieldMesh.scale.setScalar(pulse);
    }

    const hasMagnet = activePowerups.magnet > 0;
    this.magnetRing.visible = hasMagnet;
    if (hasMagnet) {
      this.magnetRing.rotation.z += 4.5 * dt;
      this.magnetRing.position.y = 1.0 + Math.sin(this.runPhase * 0.7) * 0.12;
    }

    const hasBoost = activePowerups.boost > 0;
    this.boostRing.visible = hasBoost;
    if (hasBoost) {
      this.boostRing.rotation.z -= 6.0 * dt;
      if (Math.random() < 0.55) {
        particles.emitBoostSpark(this.group.position);
      }
    }

    return { jumped, landed };
  }
}
