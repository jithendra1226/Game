import * as THREE from '../vendor/three.module.min.js';

export class ParticleSystem {
  constructor(scene, poolSize = 140) {
    this.scene = scene;
    this.particles = [];
    const geo = new THREE.OctahedronGeometry(0.14, 0);

    for (let i = 0; i < poolSize; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1 });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.visible = false;
      scene.add(mesh);
      this.particles.push({
        mesh,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 1,
        gravity: 0,
        baseScale: 1,
      });
    }
    this.cursor = 0;
  }

  spawn(pos, vel, color, life = 0.45, scale = 1, gravity = -12) {
    const p = this.particles[this.cursor];
    this.cursor = (this.cursor + 1) % this.particles.length;

    p.mesh.position.copy(pos);
    p.mesh.material.color.setHex(color);
    p.mesh.material.opacity = 1;
    p.mesh.scale.setScalar(scale);
    p.mesh.visible = true;

    p.vx = vel.x;
    p.vy = vel.y;
    p.vz = vel.z;
    p.life = life;
    p.maxLife = life;
    p.gravity = gravity;
    p.baseScale = scale;
  }

  emitCoinBurst(pos) {
    for (let i = 0; i < 8; i++) {
      const angle = (Math.PI * 2 * i) / 8;
      this.spawn(
        pos,
        new THREE.Vector3(Math.cos(angle) * 3.2, 2.2 + Math.random() * 2.5, Math.sin(angle) * 3.2),
        i % 2 === 0 ? 0xffd166 : 0xfff3b0,
        0.36,
        0.85,
        -10
      );
    }
  }

  emitDust(pos, count = 4) {
    for (let i = 0; i < count; i++) {
      this.spawn(
        new THREE.Vector3(pos.x + (Math.random() - 0.5) * 0.5, pos.y + 0.12, pos.z + 0.2),
        new THREE.Vector3((Math.random() - 0.5) * 1.8, 1.2 + Math.random() * 1.4, 2 + Math.random() * 2),
        0xe2e8f0,
        0.32,
        0.9,
        -3
      );
    }
  }

  emitBoostSpark(pos) {
    this.spawn(
      new THREE.Vector3(pos.x + (Math.random() - 0.5) * 0.6, pos.y + 0.7 + Math.random() * 0.6, pos.z + 0.4),
      new THREE.Vector3((Math.random() - 0.5) * 1.4, 0.6 + Math.random(), 4.5),
      Math.random() > 0.5 ? 0xf59e0b : 0xa855f7,
      0.28,
      0.8,
      0
    );
  }

  emitShieldBreak(pos) {
    for (let i = 0; i < 20; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI;
      const spd = 5 + Math.random() * 6;
      this.spawn(
        new THREE.Vector3(pos.x, pos.y + 1.0, pos.z),
        new THREE.Vector3(
          Math.sin(phi) * Math.cos(theta) * spd,
          Math.abs(Math.cos(phi)) * spd + 2,
          Math.sin(phi) * Math.sin(theta) * spd
        ),
        i % 2 === 0 ? 0x00e5ff : 0x7dd3fc,
        0.55,
        1.25,
        -16
      );
    }
  }

  emitCrash(pos) {
    for (let i = 0; i < 24; i++) {
      const theta = Math.random() * Math.PI * 2;
      const spd = 4 + Math.random() * 7;
      this.spawn(
        new THREE.Vector3(pos.x, pos.y + 0.9, pos.z),
        new THREE.Vector3(Math.cos(theta) * spd, 3 + Math.random() * 6, Math.sin(theta) * spd),
        i % 3 === 0 ? 0xff5964 : i % 3 === 1 ? 0xffb703 : 0xffffff,
        0.65,
        1.3,
        -18
      );
    }
  }

  update(dt) {
    for (const p of this.particles) {
      if (!p.mesh.visible) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.mesh.visible = false;
        continue;
      }
      p.vy += p.gravity * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += 7 * dt;
      p.mesh.rotation.y += 5 * dt;

      const t = p.life / p.maxLife;
      p.mesh.scale.setScalar(p.baseScale * t);
      p.mesh.material.opacity = t;
    }
  }

  clear() {
    for (const p of this.particles) {
      p.mesh.visible = false;
      p.life = 0;
    }
  }
}
