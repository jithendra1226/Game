import * as THREE from '../vendor/three.module.min.js';
import {
  LANES,
  ROAD_WIDTH,
  SEGMENT_LENGTH,
  SEGMENTS_BEHIND_KEEP,
  VISIBLE_SEGMENTS_AHEAD,
  ZONES,
} from './constants.js';

export class WorldManager {
  constructor(scene, textures) {
    this.scene = scene;
    this.tex = textures;
    this.segments = [];
    this.nextSegmentIndex = 0;
    this.lastZoneId = null;

    this.initSharedAssets();
  }

  initSharedAssets() {
    this.geo = {
      road: new THREE.PlaneGeometry(ROAD_WIDTH, SEGMENT_LENGTH),
      sidewalk: new THREE.BoxGeometry(3.6, 0.28, SEGMENT_LENGTH),
      curb: new THREE.BoxGeometry(0.28, 0.34, SEGMENT_LENGTH),
      coinDisc: new THREE.CylinderGeometry(0.36, 0.36, 0.08, 20),
      coinRim: new THREE.TorusGeometry(0.36, 0.055, 10, 24),
      magnetU: new THREE.TorusGeometry(0.3, 0.095, 10, 20, Math.PI),
      shieldOrb: new THREE.OctahedronGeometry(0.38, 1),
      boostStar: new THREE.OctahedronGeometry(0.4, 0),
      auraRing: new THREE.TorusGeometry(0.56, 0.035, 8, 28),
      capsuleShell: new THREE.SphereGeometry(0.56, 16, 12),
      tunnelArch: new THREE.TorusGeometry(6.6, 0.42, 8, 20, Math.PI),
    };
    this.geo.coinDisc.rotateX(Math.PI / 2);

    this.mat = {
      road: new THREE.MeshStandardMaterial({
        map: this.tex.road,
        roughnessMap: this.tex.roadRough,
        roughness: 0.78,
        metalness: 0.08,
      }),
      rail: new THREE.MeshStandardMaterial({
        map: this.tex.rail,
        roughness: 0.85,
        metalness: 0.12,
      }),
      sidewalk: new THREE.MeshStandardMaterial({ map: this.tex.sidewalk, roughness: 0.82 }),
      curb: new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.55 }),
      hazard: new THREE.MeshStandardMaterial({ map: this.tex.hazard, roughness: 0.4, metalness: 0.15 }),
      barrier: new THREE.MeshStandardMaterial({ map: this.tex.barrier, roughness: 0.38 }),
      rampDeck: new THREE.MeshStandardMaterial({
        map: this.tex.rampDeck,
        roughness: 0.35,
        metalness: 0.55,
      }),
      awning: new THREE.MeshStandardMaterial({ map: this.tex.awning, roughness: 0.65 }),
      coinGold: new THREE.MeshStandardMaterial({
        map: this.tex.coinFace,
        color: 0xffd166,
        emissive: 0x5c3600,
        emissiveIntensity: 0.45,
        metalness: 0.88,
        roughness: 0.18,
      }),
      coinRim: new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0x7c4a03,
        emissiveIntensity: 0.35,
        metalness: 0.92,
        roughness: 0.15,
      }),
      cone: new THREE.MeshStandardMaterial({ color: 0xff5a00, roughness: 0.38 }),
      whiteReflective: new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        emissive: 0x334155,
        roughness: 0.25,
      }),
      steel: new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.68, roughness: 0.32 }),
      chrome: new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.92, roughness: 0.15 }),
      wood: new THREE.MeshStandardMaterial({ color: 0x9c6644, roughness: 0.78 }),
      tunnelWall: new THREE.MeshStandardMaterial({ color: 0x1e2438, roughness: 0.82 }),
      tunnelRib: new THREE.MeshStandardMaterial({ color: 0x333c57, roughness: 0.65, metalness: 0.2 }),
      tunnelGlow: new THREE.MeshStandardMaterial({
        color: 0x00e5ff,
        emissive: 0x00e5ff,
        emissiveIntensity: 1.2,
      }),
      amberGlow: new THREE.MeshStandardMaterial({
        color: 0xffb703,
        emissive: 0xff9f1c,
        emissiveIntensity: 1.1,
      }),
      redGlow: new THREE.MeshStandardMaterial({
        color: 0xff3b30,
        emissive: 0xff2a2a,
        emissiveIntensity: 1.2,
      }),
      tintedGlass: new THREE.MeshStandardMaterial({
        color: 0x0b192c,
        emissive: 0x1e3a5f,
        emissiveIntensity: 0.35,
        roughness: 0.08,
        metalness: 0.82,
        envMapIntensity: 1.5,
      }),
      headlight: new THREE.MeshBasicMaterial({ color: 0xfff8dc }),
      haloMat: new THREE.SpriteMaterial({
        map: this.tex.halo,
        color: 0xfff3b0,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
      tire: new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.88 }),
      busLed: new THREE.MeshBasicMaterial({ map: this.tex.busLed }),
      signCaution: new THREE.MeshBasicMaterial({ map: this.tex.signCaution }),
      signExpress: new THREE.MeshBasicMaterial({ map: this.tex.signExpress }),
      signMarket: new THREE.MeshBasicMaterial({ map: this.tex.signMarket }),
      capsuleShell: new THREE.MeshStandardMaterial({
        color: 0xe0f2fe,
        transparent: true,
        opacity: 0.22,
        roughness: 0.08,
        metalness: 0.3,
        envMapIntensity: 1.4,
      }),
    };
  }

  getZoneForIndex(index) {
    let totalCycle = 0;
    for (const z of ZONES) totalCycle += z.lengthSegments;
    let pos = index % totalCycle;
    for (const z of ZONES) {
      if (pos < z.lengthSegments) return z;
      pos -= z.lengthSegments;
    }
    return ZONES[0];
  }

  reset() {
    for (const seg of this.segments) {
      this.scene.remove(seg.group);
    }
    this.segments = [];
    this.nextSegmentIndex = 0;
    this.lastZoneId = null;

    for (let i = 0; i < VISIBLE_SEGMENTS_AHEAD + 1; i++) {
      this.spawnSegment();
    }
  }

  update(runnerZ, dt, time) {
    const neededAhead = Math.floor(-runnerZ / SEGMENT_LENGTH) + VISIBLE_SEGMENTS_AHEAD;
    while (this.nextSegmentIndex <= neededAhead) {
      this.spawnSegment();
    }

    const minKeepZ = runnerZ + SEGMENT_LENGTH * SEGMENTS_BEHIND_KEEP;
    while (this.segments.length > 0 && this.segments[0].zEnd > minKeepZ) {
      const old = this.segments.shift();
      this.scene.remove(old.group);
    }

    for (const seg of this.segments) {
      for (const c of seg.coins) {
        if (!c.collected) {
          c.mesh.rotation.y += 3.4 * dt;
        }
      }
      for (const p of seg.powerups) {
        if (!p.collected) {
          p.inner.rotation.y += 2.6 * dt;
          p.ring.rotation.x += 1.8 * dt;
          p.ring.rotation.y += 2.2 * dt;
          p.mesh.position.y = p.baseY + Math.sin(time * 4 + p.phase) * 0.16;
        }
      }
      for (const l of seg.lanterns) {
        l.rotation.z = Math.sin(time * 2.4 + l.userData.phase) * 0.11;
      }
      for (const obs of seg.obstacles) {
        if (obs.moveSpeed > 0) {
          obs.z += obs.moveSpeed * dt;
          obs.mesh.position.z = obs.z - seg.zCenter;
        }
      }
    }

    const currentIdx = Math.max(0, Math.floor(-runnerZ / SEGMENT_LENGTH));
    const currentZone = this.getZoneForIndex(currentIdx);
    const zoneChanged = this.lastZoneId !== null && this.lastZoneId !== currentZone.id;
    this.lastZoneId = currentZone.id;
    return { currentZone, zoneChanged };
  }

  spawnSegment() {
    const idx = this.nextSegmentIndex++;
    const zone = this.getZoneForIndex(idx);
    const zStart = -idx * SEGMENT_LENGTH;
    const zEnd = zStart - SEGMENT_LENGTH;
    const zCenter = (zStart + zEnd) * 0.5;

    const group = new THREE.Group();
    group.position.z = zCenter;

    const seg = {
      index: idx,
      zone,
      zStart,
      zEnd,
      zCenter,
      group,
      obstacles: [],
      coins: [],
      powerups: [],
      lanterns: [],
    };

    this.buildBaseTrack(seg);
    this.buildZoneScenery(seg);

    if (idx === 0) {
      this.addCoinLine(seg, 1, -4, -22, 0.72, 5);
    } else if (idx === 1) {
      this.addLowBarrier(seg, 1, -14, 'barrier');
      this.addCoinArc(seg, 1, -14, 9);
      this.addCoinLine(seg, 0, -24, -32, 0.72, 3);
    } else if (idx === 2) {
      this.addOverheadGantry(seg, 1, -14, zone.id);
      this.addCoinLine(seg, 1, -9, -20, 0.52, 4);
      this.addPowerup(seg, 2, -28, 1.05, 'magnet');
    } else {
      this.populateGameplay(seg);
    }

    this.scene.add(group);
    this.segments.push(seg);
  }

  buildBaseTrack(seg) {
    const useRail = seg.zone.id === 'railway' || seg.zone.id === 'tunnel';
    const roadMesh = new THREE.Mesh(this.geo.road, useRail ? this.mat.rail : this.mat.road);
    roadMesh.rotation.x = -Math.PI / 2;
    roadMesh.receiveShadow = true;
    seg.group.add(roadMesh);

    const sideOffset = ROAD_WIDTH * 0.5 + 1.8;
    for (const dir of [-1, 1]) {
      const sw = new THREE.Mesh(this.geo.sidewalk, this.mat.sidewalk);
      sw.position.set(dir * sideOffset, 0.14, 0);
      sw.receiveShadow = true;
      seg.group.add(sw);

      const curb = new THREE.Mesh(this.geo.curb, this.mat.curb);
      curb.position.set(dir * (ROAD_WIDTH * 0.5 + 0.14), 0.17, 0);
      curb.receiveShadow = true;
      seg.group.add(curb);
    }
  }

  buildZoneScenery(seg) {
    const zId = seg.zone.id;

    if (zId === 'tunnel') {
      for (const dir of [-1, 1]) {
        const wall = new THREE.Mesh(new THREE.BoxGeometry(1.4, 7.2, SEGMENT_LENGTH), this.mat.tunnelWall);
        wall.position.set(dir * 6.8, 3.6, 0);
        seg.group.add(wall);
      }
      const roof = new THREE.Mesh(new THREE.BoxGeometry(15.0, 1.2, SEGMENT_LENGTH), this.mat.tunnelWall);
      roof.position.set(0, 7.6, 0);
      seg.group.add(roof);

      for (let z = -15; z <= 15; z += 6) {
        const arch = new THREE.Mesh(this.geo.tunnelArch, this.mat.tunnelRib);
        arch.position.set(0, 0.4, z);
        seg.group.add(arch);

        for (const dir of [-1, 1]) {
          const strip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 4.2), this.mat.tunnelGlow);
          strip.position.set(dir * 5.95, 2.5, z);
          seg.group.add(strip);
        }

        const fixture = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.16, 0.55), this.mat.amberGlow);
        fixture.position.set(0, 6.75, z);
        seg.group.add(fixture);
      }
      return;
    }

    // Modern multi-tier skyscrapers flanking street + distant skyline silhouettes
    const glassTints = [0x93c5fd, 0x7dd3fc, 0xa5f3fc, 0xc4b5fd, 0xfde68a];
    const stoneTints = [0xf1ebe4, 0xe7d8c9, 0xdbeafe, 0xfce7f3];

    for (const dir of [-1, 1]) {
      for (let z = -12; z <= 12; z += 12) {
        const seed = seg.index * 13 + Math.abs(z) * 3 + (dir > 0 ? 5 : 1);
        const isGlass = seed % 2 === 0;
        const h = 11 + (seed % 16);
        const w = 5.8;
        const d = 10.6;

        const mat = new THREE.MeshStandardMaterial({
          color: isGlass ? glassTints[seed % glassTints.length] : stoneTints[seed % stoneTints.length],
          map: isGlass ? this.tex.buildingGlass : this.tex.buildingStone,
          roughness: isGlass ? 0.22 : 0.72,
          metalness: isGlass ? 0.55 : 0.06,
        });

        // Ground-floor podium
        const podium = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 3.6, d + 0.2), this.mat.steel);
        podium.position.set(dir * 10.8, 1.8, z);
        podium.receiveShadow = true;
        seg.group.add(podium);

        // Main tower
        const tower = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
        tower.position.set(dir * 11.0, 3.6 + h * 0.5, z);
        tower.castShadow = true;
        tower.receiveShadow = true;
        seg.group.add(tower);

        // Upper architectural setback + spire
        if (seed % 3 === 0) {
          const upper = new THREE.Mesh(new THREE.BoxGeometry(w * 0.68, 4.2, d * 0.68), mat);
          upper.position.set(dir * 11.0, 3.6 + h + 2.1, z);
          seg.group.add(upper);

          const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.14, 3.5, 8), this.mat.chrome);
          spire.position.set(dir * 11.0, 3.6 + h + 5.8, z);
          seg.group.add(spire);
        }

        // Distant skyline silhouette tower behind main row
        const bgH = 22 + ((seed * 7) % 24);
        const bgTower = new THREE.Mesh(
          new THREE.BoxGeometry(8, bgH, 11),
          new THREE.MeshStandardMaterial({
            color: 0x334155,
            map: this.tex.buildingGlass,
            roughness: 0.6,
            metalness: 0.3,
          })
        );
        bgTower.position.set(dir * 24, bgH * 0.5, z);
        seg.group.add(bgTower);
      }

      // Streetlamps along sidewalk
      for (let z = -12; z <= 12; z += 18) {
        this.addStreetLamp(seg.group, dir * 4.85, z, dir);
      }
    }

    if (zId === 'downtown') {
      for (let z = -12; z <= 12; z += 12) {
        for (const dir of [-1, 1]) {
          this.addPalmTree(seg.group, dir * 5.8, z);
        }
      }
    } else if (zId === 'construction') {
      for (let z = -12; z <= 12; z += 12) {
        for (const dir of [-1, 1]) {
          const scaffold = new THREE.Mesh(new THREE.BoxGeometry(1.1, 5.2, 3.6), this.mat.steel);
          scaffold.position.set(dir * 5.9, 2.6, z);
          seg.group.add(scaffold);
          const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), this.mat.amberGlow);
          beacon.position.set(dir * 5.9, 5.4, z);
          seg.group.add(beacon);
        }
      }
      if (seg.index % 2 === 0) {
        this.addTowerCrane(seg.group, seg.index % 4 === 0 ? -15 : 15, 0);
      }
    } else if (zId === 'market') {
      for (let z = -12; z <= 12; z += 9) {
        for (const dir of [-1, 1]) {
          const stall = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.15, 3.8), this.mat.wood);
          stall.position.set(dir * 5.7, 0.72, z);
          stall.castShadow = true;
          seg.group.add(stall);

          for (const pz of [-1.7, 1.7]) {
            const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.8, 8), this.mat.wood);
            pole.position.set(dir * 4.95, 1.5, z + pz);
            seg.group.add(pole);
          }

          const awning = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.16, 4.1), this.mat.awning);
          awning.position.set(dir * 5.3, 2.75, z);
          awning.rotation.z = dir * 0.24;
          awning.castShadow = true;
          seg.group.add(awning);
        }

        const cable = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.04, 0.04), this.mat.steel);
        cable.position.set(0, 5.5, z);
        seg.group.add(cable);

        for (let lx = -3.6; lx <= 3.6; lx += 1.8) {
          const lantern = new THREE.Group();
          lantern.position.set(lx, 5.5, z);
          lantern.userData.phase = lx + z;

          const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.45, 6), this.mat.steel);
          cord.position.y = -0.22;
          lantern.add(cord);

          const isRed = Math.abs(lx) < 1;
          const bulb = new THREE.Mesh(
            new THREE.SphereGeometry(0.32, 12, 10),
            new THREE.MeshStandardMaterial({
              color: isRed ? 0xff4d6d : 0xffb703,
              emissive: isRed ? 0xc9184a : 0xd97706,
              emissiveIntensity: 0.9,
              roughness: 0.35,
            })
          );
          bulb.scale.set(1.0, 1.25, 1.0);
          bulb.position.y = -0.6;
          lantern.add(bulb);

          for (const capY of [-0.26, -0.94]) {
            const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.07, 10), this.mat.coinGold);
            cap.position.y = capY;
            lantern.add(cap);
          }

          seg.group.add(lantern);
          seg.lanterns.push(lantern);
        }
      }
    } else if (zId === 'railway') {
      for (let z = -12; z <= 12; z += 12) {
        for (const dir of [-1, 1]) {
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 6.4, 10), this.mat.steel);
          pole.position.set(dir * 5.2, 3.2, z);
          seg.group.add(pole);
          const arm = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.12, 0.12), this.mat.steel);
          arm.position.set(dir * 4.5, 5.9, z);
          seg.group.add(arm);
        }
        const wire = new THREE.Mesh(new THREE.BoxGeometry(10.4, 0.06, 0.08), this.mat.chrome);
        wire.position.set(0, 5.85, z);
        seg.group.add(wire);
      }
    }
  }

  addStreetLamp(parent, x, z, dir) {
    const g = new THREE.Group();
    g.position.set(x, 0.25, z);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.11, 4.9, 10), this.mat.steel);
    pole.position.y = 2.45;
    g.add(pole);

    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.08, 0.08), this.mat.steel);
    arm.position.set(-dir * 0.45, 4.85, 0);
    g.add(arm);

    const lampHead = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.12, 0.24), this.mat.headlight);
    lampHead.position.set(-dir * 0.85, 4.78, 0);
    g.add(lampHead);

    const halo = new THREE.Sprite(this.mat.haloMat);
    halo.position.set(-dir * 0.85, 4.7, 0);
    halo.scale.set(1.5, 1.5, 1);
    g.add(halo);

    parent.add(g);
  }

  addPalmTree(parent, x, z) {
    const g = new THREE.Group();
    g.position.set(x, 0.25, z);

    const planter = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.72, 0.42, 12), this.mat.curb);
    planter.position.y = 0.2;
    g.add(planter);

    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x8d5b3c, roughness: 0.85 });
    for (let i = 0; i < 6; i++) {
      const segMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18 - i * 0.015, 0.21 - i * 0.015, 0.72, 9),
        trunkMat
      );
      segMesh.position.set(Math.sin(i * 0.22) * 0.16, 0.55 + i * 0.65, 0);
      segMesh.rotation.z = -i * 0.03;
      segMesh.castShadow = true;
      g.add(segMesh);
    }

    const crownY = 4.35;
    const crownX = Math.sin(5 * 0.22) * 0.16;
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.58 });
    for (let i = 0; i < 8; i++) {
      const ang = (Math.PI * 2 * i) / 8;
      const frondGroup = new THREE.Group();
      frondGroup.position.set(crownX, crownY, 0);
      frondGroup.rotation.y = ang;

      const inner = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 0.42), leafMat);
      inner.position.set(0.55, 0.1, 0);
      inner.rotation.z = 0.15;
      frondGroup.add(inner);

      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.1, 6), leafMat);
      tip.rotation.z = -Math.PI / 2 - 0.35;
      tip.scale.set(0.35, 1, 1.3);
      tip.position.set(1.5, -0.05, 0);
      frondGroup.add(tip);

      g.add(frondGroup);
    }

    parent.add(g);
  }

  addTowerCrane(parent, x, z) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const yellowMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45, metalness: 0.3 });

    const mast = new THREE.Mesh(new THREE.BoxGeometry(1.4, 24, 1.4), yellowMat);
    mast.position.y = 12;
    g.add(mast);

    const jib = new THREE.Mesh(new THREE.BoxGeometry(22, 1.1, 1.1), yellowMat);
    jib.position.set(x < 0 ? 7 : -7, 23.5, 0);
    g.add(jib);

    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.8, 1.9), this.mat.tintedGlass);
    cab.position.set(0, 22.8, 0);
    g.add(cab);

    parent.add(g);
  }

  populateGameplay(seg) {
    const zId = seg.zone.id;
    const laneOrder = [0, 1, 2].sort(() => Math.random() - 0.5);
    const lA = laneOrder[0];
    const lB = laneOrder[1];
    const lC = laneOrder[2];
    const roll = Math.random();

    if (zId === 'downtown' || zId === 'market') {
      if (roll < 0.34) {
        this.addRampAndVehicle(seg, lA, -18, 'bus');
        this.addLowBarrier(seg, lB, -12, zId === 'market' ? 'crate' : 'barrier');
        this.addCoinLine(seg, lC, -6, -26, 0.72, 5);
      } else if (roll < 0.68) {
        this.addOverheadGantry(seg, lA, -14, zId);
        this.addCoinLine(seg, lA, -9, -20, 0.52, 4);
        this.addLowBarrier(seg, lB, -14, zId === 'market' ? 'crate' : 'cones');
        this.addBusOrTrain(seg, lC, -26, 'bus', false);
        this.addCoinLine(seg, lC, -4, -15, 0.72, 3);
      } else {
        this.addBusOrTrain(seg, lA, -12, 'bus', false);
        this.addLowBarrier(seg, lB, -24, zId === 'market' ? 'crate' : 'barrier');
        this.addCoinArc(seg, lB, -24, 9);
        this.addOverheadGantry(seg, lC, -24, zId);
      }
    } else if (zId === 'construction') {
      if (roll < 0.4) {
        this.addOverheadGantry(seg, lA, -12, 'construction');
        this.addOverheadGantry(seg, lB, -12, 'construction');
        this.addLowBarrier(seg, lC, -24, 'cones');
        this.addCoinLine(seg, lA, -7, -18, 0.52, 4);
        this.addCoinArc(seg, lC, -24, 9);
      } else if (roll < 0.75) {
        this.addRampAndVehicle(seg, lA, -19, 'bus');
        this.addLowBarrier(seg, lB, -10, 'cones');
        this.addOverheadGantry(seg, lC, -25, 'construction');
        this.addCoinLine(seg, lC, -20, -30, 0.52, 4);
      } else {
        this.addLowBarrier(seg, lA, -10, 'barrier');
        this.addLowBarrier(seg, lB, -10, 'cones');
        this.addLowBarrier(seg, lC, -24, 'barrier');
        this.addCoinArc(seg, lA, -10, 8);
        this.addCoinArc(seg, lC, -24, 8);
      }
    } else {
      if (roll < 0.36) {
        this.addRampAndVehicle(seg, lA, -18, 'train');
        this.addBusOrTrain(seg, lB, -26, 'train', true);
        this.addCoinLine(seg, lC, -6, -24, 0.72, 5);
      } else if (roll < 0.7) {
        this.addBusOrTrain(seg, lA, -18, 'train', false);
        this.addOverheadGantry(seg, lB, -14, zId);
        this.addCoinLine(seg, lB, -9, -20, 0.52, 4);
        this.addLowBarrier(seg, lC, -26, 'barrier');
        this.addCoinArc(seg, lC, -26, 8);
      } else {
        this.addBusOrTrain(seg, lA, -22, 'train', true);
        this.addBusOrTrain(seg, lB, -12, 'train', false);
        this.addCoinLine(seg, lC, -5, -28, 0.72, 6);
      }
    }

    if (Math.random() < 0.34) {
      const types = ['magnet', 'shield', 'boost'];
      const type = types[Math.floor(Math.random() * types.length)];
      this.addPowerup(seg, lC, -31, 1.05, type);
    }
  }

  addLowBarrier(seg, lane, localZ, style) {
    const x = LANES[lane];
    const g = new THREE.Group();
    g.position.set(x, 0, localZ);

    if (style === 'cones') {
      for (const ox of [-0.66, 0, 0.66]) {
        const base = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.08, 0.48), this.mat.tire);
        base.position.set(ox, 0.04, 0);
        g.add(base);
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.21, 0.96, 14), this.mat.cone);
        cone.position.set(ox, 0.54, 0);
        cone.castShadow = true;
        g.add(cone);
        const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.15, 0.2, 14), this.mat.whiteReflective);
        collar.position.set(ox, 0.62, 0);
        g.add(collar);
      }
    } else if (style === 'crate') {
      const crate = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.96, 0.92), this.mat.wood);
      crate.position.y = 0.48;
      crate.castShadow = true;
      g.add(crate);

      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.14, 0.96), this.mat.awning);
      frame.position.y = 0.88;
      g.add(frame);

      // Colorful fruit produce spheres piled on top
      const fruitColors = [0xff5964, 0xfb8500, 0x84cc16];
      for (let i = -3; i <= 3; i++) {
        const fruit = new THREE.Mesh(
          new THREE.SphereGeometry(0.14, 10, 8),
          new THREE.MeshStandardMaterial({ color: fruitColors[(i + 6) % 3], roughness: 0.45 })
        );
        fruit.position.set(i * 0.24, 1.02, (i % 2) * 0.18);
        g.add(fruit);
      }
    } else {
      const board = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.56, 0.18), this.mat.barrier);
      board.position.y = 0.78;
      board.castShadow = true;
      g.add(board);

      for (const lx of [-0.78, 0.78]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.02, 10), this.mat.steel);
        leg.position.set(lx, 0.51, 0);
        g.add(leg);
        const foot = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.07, 0.46), this.mat.tire);
        foot.position.set(lx, 0.035, 0);
        g.add(foot);
        const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), this.mat.amberGlow);
        beacon.position.set(lx, 1.12, 0);
        g.add(beacon);
      }
    }

    seg.group.add(g);
    seg.obstacles.push({
      kind: 'low',
      lane,
      x,
      z: seg.zCenter + localZ,
      halfW: 0.92,
      halfD: 0.45,
      height: 1.08,
      bottomY: 0,
      walkableTop: false,
      moveSpeed: 0,
      mesh: g,
    });
  }

  addOverheadGantry(seg, lane, localZ, zoneId) {
    const x = LANES[lane];
    const g = new THREE.Group();
    g.position.set(x, 0, localZ);

    for (const lx of [-1.05, 1.05]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, 2.95, 10), this.mat.steel);
      post.position.set(lx, 1.475, 0);
      post.castShadow = true;
      g.add(post);

      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.14, 10), this.mat.tire);
      base.position.set(lx, 0.07, 0);
      g.add(base);
    }

    // Steel truss header + crisp illuminated signboard
    const headerFrame = new THREE.Mesh(new THREE.BoxGeometry(2.34, 1.38, 0.34), this.mat.steel);
    headerFrame.position.y = 2.08;
    headerFrame.castShadow = true;
    g.add(headerFrame);

    const signMat =
      zoneId === 'market'
        ? this.mat.signMarket
        : zoneId === 'railway' || zoneId === 'tunnel'
        ? this.mat.signExpress
        : this.mat.signCaution;

    const signFace = new THREE.Mesh(new THREE.PlaneGeometry(2.14, 1.12), signMat);
    signFace.position.set(0, 2.08, 0.18);
    g.add(signFace);

    // Hazard strip along bottom edge for instant readability
    const bottomEdge = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.16, 0.38), this.mat.hazard);
    bottomEdge.position.y = 1.4;
    g.add(bottomEdge);

    seg.group.add(g);
    seg.obstacles.push({
      kind: 'overhead',
      lane,
      x,
      z: seg.zCenter + localZ,
      halfW: 0.96,
      halfD: 0.38,
      bottomY: 1.32,
      topY: 2.8,
      height: 2.8,
      walkableTop: false,
      moveSpeed: 0,
      mesh: g,
    });
  }

  addRampAndVehicle(seg, lane, vehicleLocalZ, type) {
    const vehicleLength = type === 'train' ? 11.5 : 8.5;
    const rampLength = 6.0;
    const rampLocalZ = vehicleLocalZ + vehicleLength * 0.5 + rampLength * 0.5;
    const x = LANES[lane];

    const rampGroup = new THREE.Group();
    rampGroup.position.set(x, 0, rampLocalZ);

    const rampHeight = 2.4;
    const hyp = Math.hypot(rampLength, rampHeight);
    const angle = Math.atan2(rampHeight, rampLength);

    const deck = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.2, hyp), this.mat.rampDeck);
    deck.position.set(0, rampHeight * 0.5 - 0.05, 0);
    deck.rotation.x = angle;
    deck.castShadow = true;
    deck.receiveShadow = true;
    rampGroup.add(deck);

    // Side steel guardrails
    for (const rx of [-1.03, 1.03]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.32, hyp), this.mat.hazard);
      rail.position.set(rx, rampHeight * 0.5 + 0.12, 0);
      rail.rotation.x = angle;
      rampGroup.add(rail);
    }

    const support = new THREE.Mesh(new THREE.BoxGeometry(1.9, rampHeight * 0.65, rampLength * 0.44), this.mat.steel);
    support.position.set(0, rampHeight * 0.32, -rampLength * 0.25);
    rampGroup.add(support);

    seg.group.add(rampGroup);
    seg.obstacles.push({
      kind: 'ramp',
      lane,
      x,
      z: seg.zCenter + rampLocalZ,
      zFront: seg.zCenter + rampLocalZ + rampLength * 0.5,
      zBack: seg.zCenter + rampLocalZ - rampLength * 0.5,
      halfW: 1.05,
      halfD: rampLength * 0.5,
      height: rampHeight,
      bottomY: 0,
      walkableTop: true,
      moveSpeed: 0,
      mesh: rampGroup,
    });

    this.addBusOrTrain(seg, lane, vehicleLocalZ, type, false);
    this.addCoinLine(seg, lane, vehicleLocalZ + vehicleLength * 0.38, vehicleLocalZ - vehicleLength * 0.38, rampHeight + 0.72, 5);
  }

  addBusOrTrain(seg, lane, localZ, type, moving) {
    const x = LANES[lane];
    const isTrain = type === 'train';
    const length = isTrain ? 11.5 : 8.5;
    const height = 2.4;
    const width = 2.18;

    const g = new THREE.Group();
    g.position.set(x, 0, localZ);

    if (isTrain) {
      this.buildRealisticTrain(g, width, height, length, seg.index + lane);
    } else {
      this.buildRealisticBus(g, width, height, length, seg.index + lane);
    }

    seg.group.add(g);
    seg.obstacles.push({
      kind: 'tall',
      lane,
      x,
      z: seg.zCenter + localZ,
      halfW: width * 0.46,
      halfD: length * 0.5,
      height,
      bottomY: 0,
      walkableTop: true,
      moveSpeed: moving ? 10.5 : 0,
      mesh: g,
    });
  }

  buildRealisticTrain(g, width, height, length, seed) {
    const liveries = [
      { body: 0xe2e8f0, stripe: 0x0284c7, nose: 0x0f172a },
      { body: 0xf8fafc, stripe: 0xe11d48, nose: 0x1e293b },
      { body: 0x1e293b, stripe: 0xf59e0b, nose: 0x090d16 },
    ];
    const scheme = liveries[seed % liveries.length];

    const bodyMat = new THREE.MeshStandardMaterial({
      color: scheme.body,
      metalness: 0.65,
      roughness: 0.24,
    });
    const stripeMat = new THREE.MeshStandardMaterial({
      color: scheme.stripe,
      metalness: 0.45,
      roughness: 0.25,
    });
    const noseMat = new THREE.MeshStandardMaterial({
      color: scheme.nose,
      metalness: 0.6,
      roughness: 0.25,
    });

    // Main streamlined car body
    const mainLen = length - 1.5;
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(width, height - 0.55, mainLen), bodyMat);
    chassis.position.set(0, height * 0.5 + 0.1, -0.65);
    chassis.castShadow = true;
    chassis.receiveShadow = true;
    g.add(chassis);

    // Rounded aerodynamic roof cap
    const roofCap = new THREE.Mesh(new THREE.CylinderGeometry(width * 0.48, width * 0.5, mainLen, 14), bodyMat);
    roofCap.rotation.x = Math.PI / 2;
    roofCap.scale.set(1, 1, 0.34);
    roofCap.position.set(0, height - 0.16, -0.65);
    roofCap.receiveShadow = true;
    g.add(roofCap);

    // Flat walkable roof runner deck
    const roofWalk = new THREE.Mesh(new THREE.BoxGeometry(width - 0.32, 0.12, length - 0.8), this.mat.steel);
    roofWalk.position.set(0, height - 0.02, 0);
    roofWalk.receiveShadow = true;
    g.add(roofWalk);

    // Roof HVAC pods
    for (const rz of [-3.2, 2.2]) {
      const hvac = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.22, 1.55), this.mat.chrome);
      hvac.position.set(0, height + 0.05, rz);
      g.add(hvac);
    }

    // Livery stripe along sides
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(width + 0.03, 0.24, mainLen), stripeMat);
    stripe.position.set(0, 0.92, -0.65);
    g.add(stripe);

    // Aerodynamic sloped front nose (+Z facing player)
    const nose = new THREE.Mesh(new THREE.CylinderGeometry(width * 0.4, width * 0.52, 1.85, 16), noseMat);
    nose.rotation.x = Math.PI / 2;
    nose.scale.set(1.0, 1.0, 0.88);
    nose.position.set(0, 1.05, length * 0.5 - 0.95);
    nose.castShadow = true;
    g.add(nose);

    // Sloped cockpit windshield
    const cabGlass = new THREE.Mesh(new THREE.BoxGeometry(width - 0.34, 0.72, 1.1), this.mat.tintedGlass);
    cabGlass.position.set(0, 1.72, length * 0.5 - 1.15);
    cabGlass.rotation.x = 0.42;
    g.add(cabGlass);

    // Front bumper / cowcatcher
    const bumper = new THREE.Mesh(new THREE.BoxGeometry(width - 0.1, 0.28, 0.55), this.mat.chrome);
    bumper.position.set(0, 0.42, length * 0.5 - 0.22);
    g.add(bumper);

    // Side passenger windows with warm interior light strip
    for (let wz = -length * 0.38; wz <= length * 0.26; wz += 1.6) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(width + 0.04, 0.62, 1.18), this.mat.tintedGlass);
      win.position.set(0, 1.54, wz);
      g.add(win);
    }

    // Dual LED headlights + soft volumetric halos
    for (const hx of [-0.66, 0.66]) {
      const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.12, 12), this.mat.headlight);
      hl.rotation.x = Math.PI / 2;
      hl.position.set(hx, 0.78, length * 0.5 - 0.06);
      g.add(hl);

      const halo = new THREE.Sprite(this.mat.haloMat);
      halo.position.set(hx, 0.78, length * 0.5 + 0.08);
      halo.scale.set(1.3, 1.3, 1);
      g.add(halo);
    }

    // Top marker LED
    const topLed = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.12, 0.1), this.mat.amberGlow);
    topLed.position.set(0, 2.2, length * 0.5 - 1.5);
    g.add(topLed);

    // Bogies & flanged steel wheels
    for (const bz of [-length * 0.34, length * 0.3]) {
      const bogie = new THREE.Mesh(new THREE.BoxGeometry(width - 0.35, 0.28, 1.9), this.mat.steel);
      bogie.position.set(0, 0.32, bz);
      g.add(bogie);
      for (const wz of [bz - 0.6, bz + 0.6]) {
        for (const wx of [-0.88, 0.88]) {
          const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.14, 14), this.mat.chrome);
          wheel.rotation.z = Math.PI / 2;
          wheel.position.set(wx, 0.28, wz);
          g.add(wheel);
        }
      }
    }
  }

  buildRealisticBus(g, width, height, length, seed) {
    const busColors = [0xf59e0b, 0x059669, 0x2563eb];
    const bodyMat = new THREE.MeshStandardMaterial({
      color: busColors[seed % busColors.length],
      metalness: 0.32,
      roughness: 0.3,
    });
    const creamMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(width, height - 0.42, length), bodyMat);
    chassis.position.y = height * 0.5 + 0.14;
    chassis.castShadow = true;
    chassis.receiveShadow = true;
    g.add(chassis);

    // White roof crown + AC pod
    const roof = new THREE.Mesh(new THREE.BoxGeometry(width - 0.14, 0.18, length - 0.22), creamMat);
    roof.position.y = height - 0.04;
    roof.receiveShadow = true;
    g.add(roof);

    const acPod = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.22, 2.4), this.mat.chrome);
    acPod.position.set(0, height + 0.06, -0.6);
    g.add(acPod);

    // Panoramic front windshield + LED route sign ("42 NOVA BAY")
    const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(width - 0.22, 0.88, 0.12), this.mat.tintedGlass);
    frontGlass.position.set(0, 1.48, length * 0.5 + 0.01);
    g.add(frontGlass);

    const ledSign = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.28), this.mat.busLed);
    ledSign.position.set(0, 2.08, length * 0.5 + 0.03);
    g.add(ledSign);

    // Side panoramic windows
    for (let wz = -length * 0.36; wz <= length * 0.36; wz += 1.65) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(width + 0.04, 0.72, 1.32), this.mat.tintedGlass);
      win.position.set(0, 1.56, wz);
      g.add(win);
    }

    // Side mirrors
    for (const mx of [-1, 1]) {
      const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.32, 0.18), this.mat.steel);
      mirror.position.set(mx * (width * 0.5 + 0.14), 1.45, length * 0.5 - 0.15);
      g.add(mirror);
    }

    // Front bumper & grille
    const bumper = new THREE.Mesh(new THREE.BoxGeometry(width + 0.04, 0.28, 0.18), this.mat.steel);
    bumper.position.set(0, 0.42, length * 0.5 + 0.04);
    g.add(bumper);

    // Headlights + Halos
    for (const hx of [-0.74, 0.74]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.1), this.mat.headlight);
      hl.position.set(hx, 0.68, length * 0.5 + 0.03);
      g.add(hl);
      const halo = new THREE.Sprite(this.mat.haloMat);
      halo.position.set(hx, 0.68, length * 0.5 + 0.12);
      halo.scale.set(1.15, 1.15, 1);
      g.add(halo);
    }

    // Rubber tires + alloy hubs
    for (const wz of [-length * 0.32, length * 0.32]) {
      for (const wx of [-width * 0.45, width * 0.45]) {
        const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.24, 16), this.mat.tire);
        tire.rotation.z = Math.PI / 2;
        tire.position.set(wx, 0.36, wz);
        g.add(tire);

        const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.26, 12), this.mat.chrome);
        hub.rotation.z = Math.PI / 2;
        hub.position.set(wx, 0.36, wz);
        g.add(hub);
      }
    }
  }

  addCoinLine(seg, lane, zFrom, zTo, y, count) {
    const x = LANES[lane];
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0.5 : i / (count - 1);
      const lz = THREE.MathUtils.lerp(zFrom, zTo, t);
      this.spawnCoin(seg, x, y, lz);
    }
  }

  addCoinArc(seg, lane, centerLocalZ, count) {
    const x = LANES[lane];
    const span = 6.5;
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0.5 : i / (count - 1);
      const lz = centerLocalZ + span * 0.5 - t * span;
      const y = 0.72 + Math.sin(t * Math.PI) * 1.95;
      this.spawnCoin(seg, x, y, lz);
    }
  }

  spawnCoin(seg, x, y, localZ) {
    const coinGroup = new THREE.Group();
    coinGroup.position.set(x, y, localZ);

    const disc = new THREE.Mesh(this.geo.coinDisc, this.mat.coinGold);
    coinGroup.add(disc);

    const rim = new THREE.Mesh(this.geo.coinRim, this.mat.coinRim);
    coinGroup.add(rim);

    seg.group.add(coinGroup);
    seg.coins.push({
      mesh: coinGroup,
      x,
      y,
      z: seg.zCenter + localZ,
      collected: false,
      magnetized: false,
    });
  }

  addPowerup(seg, lane, localZ, y, type) {
    const x = LANES[lane];
    const g = new THREE.Group();
    g.position.set(x, y, localZ);

    const inner = new THREE.Group();
    g.add(inner);

    let color = 0x00e5ff;
    if (type === 'magnet') {
      color = 0xff4d8d;
      const u = new THREE.Mesh(
        this.geo.magnetU,
        new THREE.MeshStandardMaterial({ color, emissive: 0x9d174d, roughness: 0.2, metalness: 0.4 })
      );
      u.rotation.z = Math.PI;
      inner.add(u);
      for (const tx of [-0.3, 0.3]) {
        const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.16, 10), this.mat.chrome);
        tip.position.set(tx, 0.08, 0);
        inner.add(tip);
      }
    } else if (type === 'shield') {
      color = 0x38bdf8;
      const orb = new THREE.Mesh(
        this.geo.shieldOrb,
        new THREE.MeshStandardMaterial({ color, emissive: 0x0284c7, roughness: 0.18, metalness: 0.55 })
      );
      inner.add(orb);
    } else {
      color = 0xffb703;
      const star = new THREE.Mesh(
        this.geo.boostStar,
        new THREE.MeshStandardMaterial({ color, emissive: 0xb45309, roughness: 0.18, metalness: 0.7 })
      );
      inner.add(star);
    }

    const shell = new THREE.Mesh(this.geo.capsuleShell, this.mat.capsuleShell);
    g.add(shell);

    const ring = new THREE.Mesh(
      this.geo.auraRing,
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85 })
    );
    g.add(ring);

    seg.group.add(g);
    seg.powerups.push({
      type,
      mesh: g,
      inner,
      ring,
      x,
      baseY: y,
      z: seg.zCenter + localZ,
      phase: Math.random() * Math.PI * 2,
      collected: false,
    });
  }
}
