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

    // Shared geometries & materials for crisp performance
    this.initSharedAssets();
  }

  initSharedAssets() {
    this.geo = {
      road: new THREE.PlaneGeometry(ROAD_WIDTH, SEGMENT_LENGTH),
      sidewalk: new THREE.BoxGeometry(3.4, 0.28, SEGMENT_LENGTH),
      curb: new THREE.BoxGeometry(0.28, 0.34, SEGMENT_LENGTH),
      coin: new THREE.CylinderGeometry(0.38, 0.38, 0.11, 14),
      magnetU: new THREE.TorusGeometry(0.36, 0.11, 8, 16, Math.PI),
      shieldOrb: new THREE.IcosahedronGeometry(0.45, 0),
      boostStar: new THREE.OctahedronGeometry(0.46, 0),
      auraRing: new THREE.TorusGeometry(0.56, 0.045, 6, 20),
    };
    this.geo.coin.rotateX(Math.PI / 2);

    this.mat = {
      road: new THREE.MeshStandardMaterial({ map: this.tex.road, roughness: 0.85 }),
      rail: new THREE.MeshStandardMaterial({ map: this.tex.rail, roughness: 0.9 }),
      sidewalk: new THREE.MeshStandardMaterial({ map: this.tex.sidewalk, roughness: 0.85 }),
      curb: new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6 }),
      hazard: new THREE.MeshStandardMaterial({ map: this.tex.hazard, roughness: 0.45 }),
      barrier: new THREE.MeshStandardMaterial({ map: this.tex.barrier, roughness: 0.45 }),
      building: new THREE.MeshStandardMaterial({ map: this.tex.building, roughness: 0.7 }),
      awning: new THREE.MeshStandardMaterial({ map: this.tex.awning, roughness: 0.6 }),
      coin: new THREE.MeshStandardMaterial({
        color: 0xffd166,
        emissive: 0x7c4a03,
        metalness: 0.65,
        roughness: 0.25,
      }),
      cone: new THREE.MeshStandardMaterial({ color: 0xff6b00, roughness: 0.45 }),
      steel: new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.5, roughness: 0.4 }),
      wood: new THREE.MeshStandardMaterial({ color: 0xb47b48, roughness: 0.75 }),
      tunnelWall: new THREE.MeshStandardMaterial({ color: 0x262d47, roughness: 0.8 }),
      tunnelGlow: new THREE.MeshStandardMaterial({
        color: 0x00e5ff,
        emissive: 0x00e5ff,
        emissiveIntensity: 0.9,
      }),
      amberGlow: new THREE.MeshStandardMaterial({
        color: 0xffb703,
        emissive: 0xff9f1c,
        emissiveIntensity: 0.9,
      }),
      windowGlow: new THREE.MeshStandardMaterial({
        color: 0xe0f2fe,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.45,
      }),
      headlight: new THREE.MeshBasicMaterial({ color: 0xfff3b0 }),
      wheel: new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.8 }),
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
    // Spawn ahead
    const neededAhead = Math.floor(-runnerZ / SEGMENT_LENGTH) + VISIBLE_SEGMENTS_AHEAD;
    while (this.nextSegmentIndex <= neededAhead) {
      this.spawnSegment();
    }

    // Remove behind
    const minKeepZ = runnerZ + SEGMENT_LENGTH * SEGMENTS_BEHIND_KEEP;
    while (this.segments.length > 0 && this.segments[0].zEnd > minKeepZ) {
      const old = this.segments.shift();
      this.scene.remove(old.group);
    }

    // Animate coins, power-ups, lanterns, and moving trains/buses
    for (const seg of this.segments) {
      for (const c of seg.coins) {
        if (!c.collected) {
          c.mesh.rotation.y += 3.6 * dt;
        }
      }
      for (const p of seg.powerups) {
        if (!p.collected) {
          p.mesh.rotation.y += 2.4 * dt;
          p.mesh.position.y = p.baseY + Math.sin(time * 4 + p.phase) * 0.16;
        }
      }
      for (const l of seg.lanterns) {
        l.rotation.z = Math.sin(time * 2.5 + l.userData.phase) * 0.1;
      }
      for (const obs of seg.obstacles) {
        if (obs.moveSpeed > 0) {
          obs.z += obs.moveSpeed * dt;
          obs.mesh.position.z = obs.z - seg.zCenter;
        }
      }
    }

    // Determine current zone at runner position
    const currentIdx = Math.max(0, Math.floor(-runnerZ / SEGMENT_LENGTH));
    const currentZone = this.getZoneForIndex(currentIdx);
    const zoneChanged = this.lastZoneId !== null && this.lastZoneId !== currentZone.id;
    this.lastZoneId = currentZone.id;
    return { currentZone, zoneChanged };
  }

  spawnSegment() {
    const idx = this.nextSegmentIndex++;
    const zone = this.getZoneForIndex(idx);
    const zStart = -idx * SEGMENT_LENGTH; // closer to player (larger Z)
    const zEnd = zStart - SEGMENT_LENGTH; // farther ahead (more negative Z)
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

    // Segment 0 is safe starter runway with welcoming coins; Segment 1-2 teach jump/slide cleanly
    if (idx === 0) {
      this.addCoinLine(seg, 1, -4, -22, 0.7, 5);
    } else if (idx === 1) {
      // Gentle first jump barrier in center lane + coin arc
      this.addLowBarrier(seg, 1, -14, 'barrier');
      this.addCoinArc(seg, 1, -14, 10);
      this.addCoinLine(seg, 0, -24, -32, 0.7, 3);
    } else if (idx === 2) {
      // Gentle first overhead arch to slide under
      this.addOverheadGantry(seg, 1, -14, zone.id);
      this.addCoinLine(seg, 1, -9, -20, 0.5, 4);
      this.addPowerup(seg, 2, -28, 1.0, 'magnet');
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

    const sideOffset = ROAD_WIDTH * 0.5 + 1.7;
    for (const dir of [-1, 1]) {
      const sw = new THREE.Mesh(this.geo.sidewalk, this.mat.sidewalk);
      sw.position.set(dir * sideOffset, 0.14, 0);
      sw.receiveShadow = true;
      seg.group.add(sw);

      const curb = new THREE.Mesh(this.geo.curb, this.mat.curb);
      curb.position.set(dir * (ROAD_WIDTH * 0.5 + 0.14), 0.17, 0);
      seg.group.add(curb);
    }
  }

  buildZoneScenery(seg) {
    const zId = seg.zone.id;

    if (zId === 'tunnel') {
      // Enclosing arched tunnel ribs & glowing guide lights
      const wallMat = this.mat.tunnelWall;
      for (const dir of [-1, 1]) {
        const wall = new THREE.Mesh(new THREE.BoxGeometry(1.4, 7.6, SEGMENT_LENGTH), wallMat);
        wall.position.set(dir * 6.5, 3.8, 0);
        seg.group.add(wall);
      }
      const roof = new THREE.Mesh(new THREE.BoxGeometry(14.4, 1.0, SEGMENT_LENGTH), wallMat);
      roof.position.set(0, 7.5, 0);
      seg.group.add(roof);

      for (let z = -15; z <= 15; z += 6) {
        for (const dir of [-1, 1]) {
          const strip = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.2, 0.5), this.mat.tunnelGlow);
          strip.position.set(dir * 5.75, 3.6, z);
          seg.group.add(strip);
        }
        const ceilingLight = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.16, 0.6), this.mat.amberGlow);
        ceilingLight.position.set(0, 6.95, z);
        seg.group.add(ceilingLight);
      }
      return;
    }

    // Flanking city buildings / scenery blocks on left & right
    const palette =
      zId === 'market'
        ? [0xff5964, 0xffb703, 0x2ec4b6, 0xfb8500]
        : zId === 'construction'
        ? [0x64748b, 0x94a3b8, 0xf59e0b, 0x475569]
        : [0x38bdf8, 0xfb7185, 0xfbbf24, 0x34d399, 0xa78bfa];

    for (const dir of [-1, 1]) {
      for (let z = -12; z <= 12; z += 12) {
        const h = 8 + ((seg.index * 7 + Math.abs(z) + (dir > 0 ? 3 : 0)) % 14);
        const w = 5.4;
        const d = 10.2;
        const color = palette[(seg.index + (dir > 0 ? 1 : 2) + Math.abs(z)) % palette.length];
        const bMat = new THREE.MeshStandardMaterial({
          color,
          map: this.tex.building,
          roughness: 0.72,
        });
        const bldg = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bMat);
        bldg.position.set(dir * 10.5, h * 0.5, z);
        bldg.castShadow = true;
        bldg.receiveShadow = true;
        seg.group.add(bldg);

        // Rooftop trim
        const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.45, d + 0.3), this.mat.curb);
        cap.position.set(dir * 10.5, h + 0.2, z);
        seg.group.add(cap);
      }
    }

    // Zone-specific roadside details
    if (zId === 'downtown') {
      for (let z = -12; z <= 12; z += 12) {
        for (const dir of [-1, 1]) {
          this.addPalmTree(seg.group, dir * 5.6, z);
        }
      }
    } else if (zId === 'construction') {
      for (let z = -12; z <= 12; z += 12) {
        for (const dir of [-1, 1]) {
          const scaffold = new THREE.Mesh(new THREE.BoxGeometry(1.1, 4.8, 3.6), this.mat.steel);
          scaffold.position.set(dir * 5.8, 2.4, z);
          seg.group.add(scaffold);
          const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), this.mat.amberGlow);
          beacon.position.set(dir * 5.8, 5.0, z);
          seg.group.add(beacon);
        }
      }
    } else if (zId === 'market') {
      for (let z = -12; z <= 12; z += 8) {
        for (const dir of [-1, 1]) {
          const stall = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.1, 3.4), this.mat.wood);
          stall.position.set(dir * 5.5, 0.65, z);
          seg.group.add(stall);
          const awning = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.18, 3.8), this.mat.awning);
          awning.position.set(dir * 5.2, 2.55, z);
          awning.rotation.z = dir * 0.22;
          seg.group.add(awning);
        }
        // Overhead string of colorful paper lanterns
        const cable = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.05, 0.05), this.mat.steel);
        cable.position.set(0, 5.4, z);
        seg.group.add(cable);
        for (let lx = -3.6; lx <= 3.6; lx += 1.8) {
          const lantern = new THREE.Mesh(
            new THREE.SphereGeometry(0.32, 10, 8),
            new THREE.MeshStandardMaterial({
              color: Math.abs(lx) < 1 ? 0xff5964 : 0xffb703,
              emissive: Math.abs(lx) < 1 ? 0xaa1122 : 0xaa5500,
              emissiveIntensity: 0.7,
            })
          );
          lantern.position.set(lx, 4.95, z);
          lantern.userData.phase = lx + z;
          seg.group.add(lantern);
          seg.lanterns.push(lantern);
        }
      }
    } else if (zId === 'railway') {
      for (let z = -12; z <= 12; z += 12) {
        for (const dir of [-1, 1]) {
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 6.2, 8), this.mat.steel);
          pole.position.set(dir * 5.3, 3.1, z);
          seg.group.add(pole);
        }
        const wire = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.08, 0.1), this.mat.steel);
        wire.position.set(0, 6.0, z);
        seg.group.add(wire);
      }
    }
  }

  addPalmTree(parent, x, z) {
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.22, 3.4, 7),
      new THREE.MeshStandardMaterial({ color: 0x9a6b44, roughness: 0.85 })
    );
    trunk.position.set(x, 1.8, z);
    parent.add(trunk);

    const leafMat = new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.65 });
    for (let i = 0; i < 5; i++) {
      const leaf = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 0.45), leafMat);
      const ang = (Math.PI * 2 * i) / 5;
      leaf.position.set(x + Math.cos(ang) * 0.6, 3.5, z + Math.sin(ang) * 0.6);
      leaf.rotation.y = -ang;
      leaf.rotation.z = -0.28;
      parent.add(leaf);
    }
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
        // Bus with ramp onto roof + coins on roof + low barrier in another lane
        this.addRampAndVehicle(seg, lA, -18, 'bus');
        this.addLowBarrier(seg, lB, -12, zId === 'market' ? 'crate' : 'barrier');
        this.addCoinLine(seg, lC, -6, -26, 0.7, 5);
      } else if (roll < 0.68) {
        // Overhead arch + low barriers in other lanes (forces slide or jump)
        this.addOverheadGantry(seg, lA, -14, zId);
        this.addCoinLine(seg, lA, -9, -20, 0.5, 4);
        this.addLowBarrier(seg, lB, -14, zId === 'market' ? 'crate' : 'cones');
        this.addBusOrTrain(seg, lC, -26, 'bus', false);
        this.addCoinLine(seg, lC, -4, -15, 0.7, 3);
      } else {
        // Staggered slalom with jump arc
        this.addBusOrTrain(seg, lA, -12, 'bus', false);
        this.addLowBarrier(seg, lB, -24, zId === 'market' ? 'crate' : 'barrier');
        this.addCoinArc(seg, lB, -24, 9);
        this.addOverheadGantry(seg, lC, -24, zId);
      }
    } else if (zId === 'construction') {
      if (roll < 0.4) {
        // Double overhead scaffolding + open lane with low cones
        this.addOverheadGantry(seg, lA, -12, 'construction');
        this.addOverheadGantry(seg, lB, -12, 'construction');
        this.addLowBarrier(seg, lC, -24, 'cones');
        this.addCoinLine(seg, lA, -7, -18, 0.5, 4);
        this.addCoinArc(seg, lC, -24, 9);
      } else if (roll < 0.75) {
        // Ramp over construction barrier onto flatbed/bus + hazard cones
        this.addRampAndVehicle(seg, lA, -19, 'bus');
        this.addLowBarrier(seg, lB, -10, 'cones');
        this.addOverheadGantry(seg, lC, -25, 'construction');
        this.addCoinLine(seg, lC, -20, -30, 0.5, 4);
      } else {
        this.addLowBarrier(seg, lA, -10, 'barrier');
        this.addLowBarrier(seg, lB, -10, 'cones');
        this.addLowBarrier(seg, lC, -24, 'barrier');
        this.addCoinArc(seg, lA, -10, 8);
        this.addCoinArc(seg, lC, -24, 8);
      }
    } else {
      // Railway & Tunnel: commuter trains (some stationary with ramps, some oncoming!)
      if (roll < 0.36) {
        this.addRampAndVehicle(seg, lA, -18, 'train');
        this.addBusOrTrain(seg, lB, -26, 'train', true); // oncoming express!
        this.addCoinLine(seg, lC, -6, -24, 0.7, 5);
      } else if (roll < 0.7) {
        this.addBusOrTrain(seg, lA, -18, 'train', false);
        this.addOverheadGantry(seg, lB, -14, zId);
        this.addCoinLine(seg, lB, -9, -20, 0.5, 4);
        this.addLowBarrier(seg, lC, -26, 'barrier');
        this.addCoinArc(seg, lC, -26, 8);
      } else {
        this.addBusOrTrain(seg, lA, -22, 'train', true);
        this.addBusOrTrain(seg, lB, -12, 'train', false);
        this.addCoinLine(seg, lC, -5, -28, 0.7, 6);
      }
    }

    // Power-up spawn chance (~34% per segment)
    if (Math.random() < 0.34) {
      const types = ['magnet', 'shield', 'boost'];
      const type = types[Math.floor(Math.random() * types.length)];
      this.addPowerup(seg, lC, -31, 1.0, type);
    }
  }

  addLowBarrier(seg, lane, localZ, style) {
    const x = LANES[lane];
    const g = new THREE.Group();
    g.position.set(x, 0, localZ);

    if (style === 'cones') {
      for (const ox of [-0.6, 0, 0.6]) {
        const base = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.1, 0.46), this.mat.cone);
        base.position.set(ox, 0.05, 0);
        g.add(base);
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.95, 10), this.mat.cone);
        cone.position.set(ox, 0.55, 0);
        cone.castShadow = true;
        g.add(cone);
      }
    } else if (style === 'crate') {
      const crate = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.05, 0.9), this.mat.wood);
      crate.position.y = 0.525;
      crate.castShadow = true;
      g.add(crate);
      const band = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.2, 0.94), this.mat.awning);
      band.position.y = 0.78;
      g.add(band);
    } else {
      // Classic striped road barrier
      const board = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.58, 0.24), this.mat.barrier);
      board.position.y = 0.76;
      board.castShadow = true;
      g.add(board);
      for (const lx of [-0.75, 0.75]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.95, 0.32), this.mat.steel);
        leg.position.set(lx, 0.475, 0);
        g.add(leg);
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

    const beamMat = zoneId === 'market' ? this.mat.awning : this.mat.hazard;
    for (const lx of [-1.02, 1.02]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.8, 0.22), this.mat.steel);
      post.position.set(lx, 1.4, 0);
      post.castShadow = true;
      g.add(post);
    }
    const header = new THREE.Mesh(new THREE.BoxGeometry(2.26, 1.4, 0.46), beamMat);
    header.position.y = 2.05; // bottom is at 2.05 - 0.7 = 1.35m!
    header.castShadow = true;
    g.add(header);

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
    // Place ramp cleanly right in front of vehicle front (+Z side)
    const vehicleLength = type === 'train' ? 11.5 : 8.5;
    const rampLength = 6.0;
    const rampLocalZ = vehicleLocalZ + vehicleLength * 0.5 + rampLength * 0.5;
    const x = LANES[lane];

    // Wedge ramp built using tilted box/extruded profile
    const rampGroup = new THREE.Group();
    rampGroup.position.set(x, 0, rampLocalZ);

    const rampHeight = 2.4;
    const hyp = Math.hypot(rampLength, rampHeight);
    const angle = Math.atan2(rampHeight, rampLength);

    const deck = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.22, hyp), this.mat.hazard);
    deck.position.set(0, rampHeight * 0.5 - 0.05, 0);
    deck.rotation.x = angle;
    deck.castShadow = true;
    deck.receiveShadow = true;
    rampGroup.add(deck);

    // Side support triangles (approximated with stepped blocks for solid look)
    const support = new THREE.Mesh(new THREE.BoxGeometry(1.95, rampHeight * 0.65, rampLength * 0.45), this.mat.steel);
    support.position.set(0, rampHeight * 0.32, -rampLength * 0.25);
    rampGroup.add(support);

    seg.group.add(rampGroup);
    seg.obstacles.push({
      kind: 'ramp',
      lane,
      x,
      z: seg.zCenter + rampLocalZ,
      zFront: seg.zCenter + rampLocalZ + rampLength * 0.5, // player hits first
      zBack: seg.zCenter + rampLocalZ - rampLength * 0.5,  // meets vehicle
      halfW: 1.05,
      halfD: rampLength * 0.5,
      height: rampHeight,
      bottomY: 0,
      walkableTop: true,
      moveSpeed: 0,
      mesh: rampGroup,
    });

    this.addBusOrTrain(seg, lane, vehicleLocalZ, type, false);
    // Elevated coin line along roof!
    this.addCoinLine(seg, lane, vehicleLocalZ + vehicleLength * 0.38, vehicleLocalZ - vehicleLength * 0.38, rampHeight + 0.7, 5);
  }

  addBusOrTrain(seg, lane, localZ, type, moving) {
    const x = LANES[lane];
    const isTrain = type === 'train';
    const length = isTrain ? 11.5 : 8.5;
    const height = 2.4;
    const width = 2.15;

    const g = new THREE.Group();
    g.position.set(x, 0, localZ);

    const bodyColors = isTrain ? [0x0ea5e9, 0xf59e0b, 0xef4444] : [0xfbbf24, 0x10b981, 0x3b82f6];
    const bodyColor = bodyColors[(seg.index + lane) % bodyColors.length];
    const bodyMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.38 });

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(width, height - 0.3, length), bodyMat);
    chassis.position.y = height * 0.5 + 0.15;
    chassis.castShadow = true;
    chassis.receiveShadow = true;
    g.add(chassis);

    // Roof panel
    const roof = new THREE.Mesh(new THREE.BoxGeometry(width - 0.12, 0.18, length - 0.2), this.mat.curb);
    roof.position.y = height;
    roof.receiveShadow = true;
    g.add(roof);

    // Windshield & side windows
    const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(width - 0.25, 0.75, 0.12), this.mat.windowGlow);
    frontGlass.position.set(0, 1.65, length * 0.5 + 0.01);
    g.add(frontGlass);

    for (let wz = -length * 0.35; wz <= length * 0.35; wz += 1.7) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(width + 0.04, 0.62, 1.15), this.mat.windowGlow);
      win.position.set(0, 1.65, wz);
      g.add(win);
    }

    // Headlights on front (+Z facing player)
    for (const hx of [-0.68, 0.68]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.1), this.mat.headlight);
      hl.position.set(hx, 0.72, length * 0.5 + 0.02);
      g.add(hl);
    }

    // Wheels
    for (const wz of [-length * 0.34, length * 0.34]) {
      for (const wx of [-width * 0.45, width * 0.45]) {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.22, 10), this.mat.wheel);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(wx, 0.32, wz);
        g.add(wheel);
      }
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
      const y = 0.7 + Math.sin(t * Math.PI) * 1.95;
      this.spawnCoin(seg, x, y, lz);
    }
  }

  spawnCoin(seg, x, y, localZ) {
    const mesh = new THREE.Mesh(this.geo.coin, this.mat.coin);
    mesh.position.set(x, y, localZ);
    seg.group.add(mesh);
    seg.coins.push({
      mesh,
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

    let color = 0x00e5ff;
    if (type === 'magnet') {
      color = 0xff4d8d;
      const u = new THREE.Mesh(
        this.geo.magnetU,
        new THREE.MeshStandardMaterial({ color, emissive: 0x700c36, roughness: 0.25 })
      );
      u.rotation.z = Math.PI;
      g.add(u);
    } else if (type === 'shield') {
      color = 0x38bdf8;
      const orb = new THREE.Mesh(
        this.geo.shieldOrb,
        new THREE.MeshStandardMaterial({ color, emissive: 0x0369a1, roughness: 0.2 })
      );
      g.add(orb);
    } else {
      color = 0xffb703;
      const star = new THREE.Mesh(
        this.geo.boostStar,
        new THREE.MeshStandardMaterial({ color, emissive: 0x92400e, roughness: 0.2 })
      );
      g.add(star);
    }

    const ring = new THREE.Mesh(
      this.geo.auraRing,
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.75 })
    );
    g.add(ring);

    seg.group.add(g);
    seg.powerups.push({
      type,
      mesh: g,
      x,
      baseY: y,
      z: seg.zCenter + localZ,
      phase: Math.random() * Math.PI * 2,
      collected: false,
    });
  }
}
