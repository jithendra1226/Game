import * as THREE from '../vendor/three.module.min.js';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return { canvas: c, ctx: c.getContext('2d') };
}

function toTexture(canvas, repeatX = 1, repeatY = 1, srgb = true) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createGameTextures() {
  // 1. Road Asphalt with crisp 3-lane markings & subtle grain
  const road = makeCanvas(512, 512);
  {
    const { ctx } = road;
    ctx.fillStyle = '#2b3040';
    ctx.fillRect(0, 0, 512, 512);

    // Subtle aggregate texture
    for (let i = 0; i < 2400; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.08)';
      ctx.fillRect(x, y, 2, 2);
    }

    // Outer shoulder lines
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(14, 0, 10, 512);
    ctx.fillRect(488, 0, 10, 512);

    // Lane dividers (between 3 lanes at ~1/3 and 2/3 of inner road)
    ctx.fillStyle = 'rgba(248, 250, 252, 0.88)';
    const div1 = 174;
    const div2 = 338;
    for (let y = 16; y < 512; y += 64) {
      ctx.fillRect(div1 - 4, y, 8, 36);
      ctx.fillRect(div2 - 4, y, 8, 36);
    }

    // Subtle center track sheen
    ctx.fillStyle = 'rgba(255,255,255,0.025)';
    ctx.fillRect(58, 0, 80, 512);
    ctx.fillRect(216, 0, 80, 512);
    ctx.fillRect(374, 0, 80, 512);
  }

  // 2. Railway Gravel & Wooden Sleepers
  const rail = makeCanvas(512, 512);
  {
    const { ctx } = rail;
    ctx.fillStyle = '#262b38';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 2000; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.12)';
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 3, 3);
    }
    const laneCenters = [100, 256, 412];
    for (const cx of laneCenters) {
      // Ballast strip
      ctx.fillStyle = '#363d4f';
      ctx.fillRect(cx - 56, 0, 112, 512);
      // Sleepers
      ctx.fillStyle = '#5c4738';
      for (let y = 8; y < 512; y += 32) {
        ctx.fillRect(cx - 46, y, 92, 12);
      }
      // Steel rails
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(cx - 34, 0, 7, 512);
      ctx.fillRect(cx + 27, 0, 7, 512);
    }
  }

  // 3. Sidewalk Tiles
  const sidewalk = makeCanvas(256, 256);
  {
    const { ctx } = sidewalk;
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 4;
    for (let y = 0; y <= 256; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y);
      ctx.stroke();
    }
    for (let x = 0; x <= 256; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 256);
      ctx.stroke();
    }
  }

  // 4. Construction Hazard Stripes
  const hazard = makeCanvas(256, 128);
  {
    const { ctx } = hazard;
    ctx.fillStyle = '#ffb703';
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = '#1e293b';
    for (let x = -128; x < 384; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 24, 0);
      ctx.lineTo(x - 24, 128);
      ctx.lineTo(x - 48, 128);
      ctx.closePath();
      ctx.fill();
    }
  }

  // 5. Red/White Barrier Stripes
  const barrier = makeCanvas(256, 128);
  {
    const { ctx } = barrier;
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = '#ef4444';
    for (let x = -128; x < 384; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 24, 0);
      ctx.lineTo(x - 24, 128);
      ctx.lineTo(x - 48, 128);
      ctx.closePath();
      ctx.fill();
    }
  }

  // 6. Building Facade Windows
  const building = makeCanvas(256, 256);
  {
    const { ctx } = building;
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 14; y < 246; y += 32) {
      for (let x = 14; x < 246; x += 32) {
        const lit = Math.random() > 0.3;
        ctx.fillStyle = lit ? '#7dd3fc' : '#334155';
        ctx.fillRect(x, y, 20, 22);
        if (lit) {
          ctx.fillStyle = 'rgba(255,255,255,0.45)';
          ctx.fillRect(x + 2, y + 2, 6, 18);
        }
      }
    }
  }

  // 7. Market Striped Awning
  const awning = makeCanvas(256, 128);
  {
    const { ctx } = awning;
    const colors = ['#ff5964', '#fff8f0', '#ffb703', '#fff8f0'];
    const stripeW = 256 / 8;
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = colors[i % colors.length];
      ctx.fillRect(i * stripeW, 0, stripeW, 128);
    }
  }

  // 8. Soft Blob Shadow Texture
  const shadow = makeCanvas(128, 128);
  {
    const { ctx } = shadow;
    const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
    grad.addColorStop(0, 'rgba(8, 12, 24, 0.55)');
    grad.addColorStop(0.6, 'rgba(8, 12, 24, 0.25)');
    grad.addColorStop(1, 'rgba(8, 12, 24, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }

  return {
    road: toTexture(road, 1, 3),
    rail: toTexture(rail, 1, 3),
    sidewalk: toTexture(sidewalk, 1, 6),
    hazard: toTexture(hazard, 2, 1),
    barrier: toTexture(barrier, 2, 1),
    building: toTexture(building, 1, 2),
    awning: toTexture(awning, 1, 1),
    shadow: toTexture(shadow, 1, 1, false),
  };
}
