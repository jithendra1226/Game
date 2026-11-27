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

    // Soft grounded contact shadow
    const shadowGeo = new THREE.PlaneGeometry(1.55, 1.55);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.78,
    });
    this.shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    this.shadowMesh.rotation.x = -Math.PI / 2;
    this.shadowMesh.position.y = 0.03;
    scene.add(this.shadowMesh);

    scene.add(this.group);
    this.reset();
  }

  buildCharacterMesh() {
    const jacketMat = new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      roughness: 0.42,
      metalness: 0.12,
    });
    const jacketDarkMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.55,
      metalness: 0.15,
    });
    const accentGlowMat = new THREE.MeshStandardMaterial({
      color: 0x00e5ff,
      emissive: 0x00b4d8,
      emissiveIntensity: 0.65,
      roughness: 0.25,
    });
    const coralMat = new THREE.MeshStandardMaterial({
      color: 0xff4d6d,
      roughness: 0.4,
      metalness: 0.1,
    });
    const pantsMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.68,
    });
    const skinMat = new THREE.MeshStandardMaterial({
      color: 0xebb18a,
      roughness: 0.52,
    });
    const hairMat = new THREE.MeshStandardMaterial({
      color: 0x1f1916,
      roughness: 0.75,
    });
    const soleMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.45,
    });
    const visorMat = new THREE.MeshStandardMaterial({
      color: 0x061a2e,
      emissive: 0x00b4d8,
      emissiveIntensity: 0.4,
      roughness: 0.08,
      metalness: 0.85,
      envMapIntensity: 1.5,
    });

    // Pelvis / Hips root
    this.hips = new THREE.Group();
    this.hips.position.y = 0.94;
    this.rig.add(this.hips);

    const pelvis = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 12), pantsMat);
    pelvis.scale.set(1.08, 0.78, 0.85);
    pelvis.castShadow = true;
    this.hips.add(pelvis);

    // Waistband belt
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.215, 0.09, 14), jacketDarkMat);
    belt.position.y = 0.08;
    belt.scale.set(1.05, 1, 0.82);
    this.hips.add(belt);

    // Torso (tapered athletic chest + shoulders)
    this.torso = new THREE.Group();
    this.torso.position.y = 0.09;
    this.hips.add(this.torso);

    const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.185, 0.52, 16), jacketMat);
    chest.position.y = 0.27;
    chest.scale.set(1.16, 1, 0.76);
    chest.castShadow = true;
    this.torso.add(chest);

    // Shoulder yoke
    const shoulders = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.34, 8, 12), jacketDarkMat);
    shoulders.rotation.z = Math.PI / 2;
    shoulders.position.y = 0.49;
    shoulders.scale.set(1, 1, 0.95);
    shoulders.castShadow = true;
    this.torso.add(shoulders);

    // Jacket zipper & glowing cyan chest seam
    const zipper = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.48, 0.03), accentGlowMat);
    zipper.position.set(0, 0.27, -0.175);
    this.torso.add(zipper);

    // Collar / tucked hood
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.055, 8, 16), coralMat);
    collar.rotation.x = Math.PI / 2 - 0.15;
    collar.position.set(0, 0.54, 0.02);
    this.torso.add(collar);

    // Sleek Aero Courier Backpack
    const packBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.22, 8, 14), jacketDarkMat);
    packBody.position.set(0, 0.3, 0.22);
    packBody.scale.set(1.15, 1, 0.72);
    packBody.castShadow = true;
    this.torso.add(packBody);

    const packShell = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.18, 8, 12), coralMat);
    packShell.position.set(0, 0.31, 0.26);
    packShell.scale.set(1.02, 0.92, 0.55);
    this.torso.add(packShell);

    const packLight = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.035, 0.04), accentGlowMat);
    packLight.position.set(0, 0.36, 0.31);
    this.torso.add(packLight);

    // Neck & Sculpted Head
    this.headGroup = new THREE.Group();
    this.headGroup.position.set(0, 0.57, 0);
    this.torso.add(this.headGroup);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.14, 12), skinMat);
    neck.position.y = 0.04;
    this.headGroup.add(neck);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.175, 18, 16), skinMat);
    head.position.y = 0.22;
    head.scale.set(0.92, 1.08, 0.98);
    head.castShadow = true;
    this.headGroup.add(head);

    // Subtle nose & ears
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.065, 8), skinMat);
    nose.rotation.x = -Math.PI / 2;
    nose.position.set(0, 0.21, -0.175);
    this.headGroup.add(nose);

    for (const dir of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), skinMat);
      ear.scale.set(0.45, 0.9, 0.7);
      ear.position.set(dir * 0.16, 0.22, 0.01);
      this.headGroup.add(ear);
    }

    // Dynamic styled hair (crown + swept-back spikes)
    const hairCrown = new THREE.Mesh(new THREE.SphereGeometry(0.182, 16, 14), hairMat);
    hairCrown.position.set(0, 0.27, 0.025);
    hairCrown.scale.set(0.95, 0.96, 1.02);
    this.headGroup.add(hairCrown);

    for (let i = -2; i <= 2; i++) {
      const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.16, 8), hairMat);
      tuft.position.set(i * 0.045, 0.36 - Math.abs(i) * 0.015, 0.11);
      tuft.rotation.x = Math.PI * 0.42;
      tuft.rotation.z = -i * 0.15;
      this.headGroup.add(tuft);
    }

    // Wrap-around Sport Visor Sunglasses
    const visor = new THREE.Mesh(
      new THREE.CylinderGeometry(0.172, 0.172, 0.075, 18, 1, true, Math.PI * 0.66, Math.PI * 0.68),
      visorMat
    );
    visor.position.set(0, 0.24, -0.02);
    this.headGroup.add(visor);

    const visorRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.174, 0.012, 6, 18, Math.PI * 0.7),
      coralMat
    );
    visorRim.rotation.x = Math.PI / 2;
    visorRim.rotation.z = Math.PI * 0.65;
    visorRim.position.set(0, 0.275, -0.02);
    this.headGroup.add(visorRim);

    // Articulated Arms (Shoulder -> Upper Arm -> Elbow -> Forearm -> Hand)
    this.leftArm = this.makeArticulatedArm(jacketMat, jacketDarkMat, skinMat, -1);
    this.leftArm.shoulder.position.set(-0.29, 0.49, 0);
    this.torso.add(this.leftArm.shoulder);

    this.rightArm = this.makeArticulatedArm(jacketMat, jacketDarkMat, skinMat, 1);
    this.rightArm.shoulder.position.set(0.29, 0.49, 0);
    this.torso.add(this.rightArm.shoulder);

    // Articulated Legs (Hip -> Thigh -> Knee -> Shin -> Sneaker)
    this.leftLeg = this.makeArticulatedLeg(pantsMat, accentGlowMat, coralMat, soleMat, -1);
    this.leftLeg.hip.position.set(-0.12, -0.02, 0);
    this.hips.add(this.leftLeg.hip);

    this.rightLeg = this.makeArticulatedLeg(pantsMat, accentGlowMat, coralMat, soleMat, 1);
    this.rightLeg.hip.position.set(0.12, -0.02, 0);
    this.hips.add(this.rightLeg.hip);
  }

  makeArticulatedArm(sleeveMat, cuffMat, skinMat, side) {
    const shoulder = new THREE.Group();

    const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.2, 6, 10), sleeveMat);
    upperArm.position.y = -0.14;
    upperArm.castShadow = true;
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.y = -0.27;
    shoulder.add(elbow);

    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.19, 6, 10), cuffMat);
    forearm.position.y = -0.12;
    forearm.castShadow = true;
    elbow.add(forearm);

    // Fingerless athletic glove / hand
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 10), skinMat);
    hand.scale.set(0.85, 1.15, 0.95);
    hand.position.set(side * 0.01, -0.26, -0.01);
    elbow.add(hand);

    return { shoulder, elbow };
  }

  makeArticulatedLeg(pantsMat, stripeMat, shoeMat, soleMat, side) {
    const hip = new THREE.Group();

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.098, 0.27, 8, 12), pantsMat);
    thigh.position.y = -0.19;
    thigh.castShadow = true;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.y = -0.41;
    hip.add(knee);

    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.076, 0.28, 8, 12), pantsMat);
    shin.position.y = -0.19;
    shin.castShadow = true;
    knee.add(shin);

    // Glowing runner stripe along calf
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.26, 0.03), stripeMat);
    stripe.position.set(side * 0.072, -0.19, 0);
    knee.add(stripe);

    // Detailed Sneaker
    const ankle = new THREE.Group();
    ankle.position.y = -0.42;
    knee.add(ankle);

    const shoeUpper = new THREE.Mesh(new THREE.CapsuleGeometry(0.078, 0.14, 6, 10), shoeMat);
    shoeUpper.rotation.x = Math.PI / 2;
    shoeUpper.position.set(0, -0.03, -0.055);
    shoeUpper.scale.set(1.0, 1.0, 0.78);
    shoeUpper.castShadow = true;
    ankle.add(shoeUpper);

    const midsole = new THREE.Mesh(new THREE.CapsuleGeometry(0.084, 0.16, 6, 10), soleMat);
    midsole.rotation.x = Math.PI / 2;
    midsole.position.set(0, -0.075, -0.055);
    midsole.scale.set(1.04, 1.04, 0.45);
    ankle.add(midsole);

    return { hip, knee, ankle };
  }

  buildAuras() {
    // Shield energy dome
    const shieldGeo = new THREE.IcosahedronGeometry(1.18, 1);
    const shieldMat = new THREE.MeshBasicMaterial({
      color: 0x00e5ff,
      wireframe: true,
      transparent: true,
      opacity: 0.42,
    });
    this.shieldMesh = new THREE.Mesh(shieldGeo, shieldMat);
    this.shieldMesh.position.y = 1.0;
    this.shieldMesh.visible = false;
    this.group.add(this.shieldMesh);

    const shieldCoreMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
    });
    this.shieldCore = new THREE.Mesh(new THREE.SphereGeometry(1.14, 18, 14), shieldCoreMat);
    this.shieldCore.position.y = 1.0;
    this.shieldCore.visible = false;
    this.group.add(this.shieldCore);

    // Magnet ring
    const magGeo = new THREE.TorusGeometry(0.84, 0.042, 8, 28);
    const magMat = new THREE.MeshBasicMaterial({ color: 0xff4d8d, transparent: true, opacity: 0.85 });
    this.magnetRing = new THREE.Mesh(magGeo, magMat);
    this.magnetRing.position.y = 1.05;
    this.magnetRing.rotation.x = Math.PI / 2;
    this.magnetRing.visible = false;
    this.group.add(this.magnetRing);

    // Boost halo ring
    const boostGeo = new THREE.TorusGeometry(0.75, 0.045, 8, 28);
    const boostMat = new THREE.MeshBasicMaterial({ color: 0xffb703, transparent: true, opacity: 0.88 });
    this.boostRing = new THREE.Mesh(boostGeo, boostMat);
    this.boostRing.position.y = 0.22;
    this.boostRing.rotation.x = Math.PI / 2;
    this.boostRing.visible = false;
    this.group.add(this.boostRing);
  }

  reset() {
    this.lane = 1;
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
      this.squash = 1.18;
      return true;
    }
    return false;
  }

  requestSlide() {
    if (this.crashed) return false;
    if (!this.isGrounded) {
      this.vy = Math.min(this.vy, PHYSICS.FAST_FALL_VELOCITY);
      this.wantSlideOnLand = true;
      return true;
    }
    this.isSliding = true;
    this.slideTimer = PHYSICS.SLIDE_DURATION;
    this.squash = 0.82;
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
    const b = Math.sin(time * 4.5);
    this.hips.position.y = 0.94 + b * 0.025;
    this.hips.rotation.y = Math.sin(time * 1.6) * 0.12;
    this.torso.rotation.x = 0.07;
    this.torso.rotation.y = -Math.sin(time * 1.6) * 0.1;
    this.headGroup.rotation.x = -0.05;
    this.leftArm.shoulder.rotation.x = 0.25 + b * 0.15;
    this.leftArm.elbow.rotation.x = 0.95;
    this.rightArm.shoulder.rotation.x = 0.25 - b * 0.15;
    this.rightArm.elbow.rotation.x = 0.95;
    this.leftLeg.hip.rotation.x = 0.08;
    this.leftLeg.knee.rotation.x = -0.16;
    this.rightLeg.hip.rotation.x = -0.08;
    this.rightLeg.knee.rotation.x = -0.12;
    this.rig.rotation.set(0, Math.sin(time * 1.1) * 0.12, 0);
    this.group.position.set(0, 0, 0);
    this.shadowMesh.position.set(0, 0.03, 0);
  }

  update(dt, speed, groundY, activePowerups, particles) {
    if (this.crashed) {
      this.crashTimer += dt;
      this.vy += PHYSICS.GRAVITY * dt;
      this.y = Math.max(0, this.y + this.vy * dt);
      this.z += 4.5 * dt;
      this.rig.rotation.x = Math.min(Math.PI * 0.48, this.crashTimer * 3.8);
      this.rig.rotation.z = Math.sin(this.crashTimer * 8) * 0.25;
      this.group.position.set(this.x, this.y, this.z);
      this.shadowMesh.position.set(this.x, 0.03, this.z);
      return { jumped: false, landed: false };
    }

    this.groundY = groundY;
    const targetX = LANES[this.lane];
    const dx = targetX - this.x;
    this.x += dx * Math.min(1, PHYSICS.LANE_SWITCH_SPEED * dt);
    const targetTilt = THREE.MathUtils.clamp(-dx * 0.15, -0.34, 0.34);
    this.tiltZ += (targetTilt - this.tiltZ) * Math.min(1, 14 * dt);

    this.z -= speed * dt;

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

    if (!this.isGrounded || this.y > groundY + 0.001) {
      this.vy += PHYSICS.GRAVITY * dt;
      this.y += this.vy * dt;
      if (this.y <= groundY) {
        this.y = groundY;
        this.vy = 0;
        if (!this.isGrounded) {
          landed = true;
          this.squash = 0.78;
          particles.emitDust(this.group.position, 6);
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

    if (this.isSliding) {
      this.slideTimer -= dt;
      if (this.slideTimer <= 0) {
        this.isSliding = false;
      }
    }

    this.squash += (1 - this.squash) * Math.min(1, 14 * dt);
    const invXZ = 1 / Math.sqrt(Math.max(0.6, this.squash));
    this.rig.scale.set(invXZ, this.squash, invXZ);

    // Articulated human sprint/jump/slide kinematics
    this.runPhase += dt * (speed * 0.72);
    if (this.isSliding) {
      this.rig.position.y = -0.34;
      this.rig.rotation.x = 1.02; // low aerodynamic lean back
      this.hips.position.y = 0.82;
      this.hips.rotation.y = 0.2;
      this.torso.rotation.x = -0.18;
      this.torso.rotation.y = -0.25;
      this.headGroup.rotation.x = -0.65; // keeps eyes forward!

      this.leftLeg.hip.rotation.x = 1.35;
      this.leftLeg.knee.rotation.x = -0.15;
      this.rightLeg.hip.rotation.x = 0.45;
      this.rightLeg.knee.rotation.x = -1.45;

      this.leftArm.shoulder.rotation.x = -0.55;
      this.leftArm.elbow.rotation.x = 0.6;
      this.rightArm.shoulder.rotation.x = 0.75;
      this.rightArm.elbow.rotation.x = 0.5;
    } else if (!this.isGrounded) {
      this.rig.position.y = 0;
      this.rig.rotation.x = -0.08;
      this.hips.position.y = 0.94;
      this.hips.rotation.y = 0;
      this.torso.rotation.x = 0.22;
      this.torso.rotation.y = 0;
      this.headGroup.rotation.x = -0.14;

      // Athletic mid-air stride
      this.leftLeg.hip.rotation.x = 0.95;
      this.leftLeg.knee.rotation.x = -1.25;
      this.rightLeg.hip.rotation.x = -0.55;
      this.rightLeg.knee.rotation.x = -0.55;

      this.leftArm.shoulder.rotation.x = -0.85;
      this.leftArm.elbow.rotation.x = 1.1;
      this.rightArm.shoulder.rotation.x = 0.75;
      this.rightArm.elbow.rotation.x = 0.9;
    } else {
      const p = this.runPhase;
      const s = Math.sin(p);
      const c = Math.cos(p);

      this.rig.position.y = Math.abs(c) * 0.085;
      this.rig.rotation.x = 0;
      this.hips.position.y = 0.94;
      this.hips.rotation.y = s * 0.14;

      this.torso.rotation.x = 0.24; // athletic forward lean
      this.torso.rotation.y = -s * 0.2;
      this.headGroup.rotation.x = -0.18;

      // Left leg: positive hip rotation swings leg forward!
      this.leftLeg.hip.rotation.x = s * 1.02;
      this.leftLeg.knee.rotation.x = -Math.max(0.12, 0.72 - c * 0.72);
      this.leftLeg.ankle.rotation.x = s * 0.22;

      // Right leg opposite phase
      this.rightLeg.hip.rotation.x = -s * 1.02;
      this.rightLeg.knee.rotation.x = -Math.max(0.12, 0.72 + c * 0.72);
      this.rightLeg.ankle.rotation.x = -s * 0.22;

      // Pumping arms with bent elbows
      this.leftArm.shoulder.rotation.x = -s * 0.95;
      this.leftArm.elbow.rotation.x = 1.15 - s * 0.35;

      this.rightArm.shoulder.rotation.x = s * 0.95;
      this.rightArm.elbow.rotation.x = 1.15 + s * 0.35;
    }

    this.rig.rotation.z = this.tiltZ;

    if (this.invulnTimer > 0) {
      this.rig.visible = Math.floor(this.invulnTimer * 18) % 2 === 0;
    } else {
      this.rig.visible = true;
    }

    this.group.position.set(this.x, this.y, this.z);

    const heightAbove = Math.max(0, this.y - groundY);
    const shadowScale = Math.max(0.45, 1.05 - heightAbove * 0.18);
    this.shadowMesh.position.set(this.x, groundY + 0.03, this.z);
    this.shadowMesh.scale.set(shadowScale, shadowScale, 1);
    this.shadowMesh.material.opacity = Math.max(0.2, 0.78 - heightAbove * 0.16);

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
