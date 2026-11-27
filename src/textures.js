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
  tex.anisotropy = 8;
  return tex;
}

export function createGameTextures() {
  // 1. High-detail Road Asphalt
  const road = makeCanvas(1024, 1024);
  {
    const { ctx } = road;
    const baseGrad = ctx.createLinearGradient(0, 0, 1024, 0);
    baseGrad.addColorStop(0, '#222633');
    baseGrad.addColorStop(0.5, '#2b3040');
    baseGrad.addColorStop(1, '#222633');
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, 1024, 1024);

    // Subtle tire-wear tracks in each of the 3 lanes
    for (const cx of [200, 512, 824]) {
      for (const ox of [-58, 58]) {
        const g = ctx.createLinearGradient(cx + ox - 32, 0, cx + ox + 32, 0);
        g.addColorStop(0, 'rgba(10,14,22,0)');
        g.addColorStop(0.5, 'rgba(10,14,22,0.22)');
        g.addColorStop(1, 'rgba(10,14,22,0)');
        ctx.fillStyle = g;
        ctx.fillRect(cx + ox - 32, 0, 64, 1024);
      }
    }

    // Fine asphalt grain
    for (let i = 0; i < 8000; i++) {
      const x = Math.random() * 1024;
      const y = Math.random() * 1024;
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.032)' : 'rgba(0,0,0,0.09)';
      ctx.fillRect(x, y, 2, 2);
    }

    // Double amber shoulder lines
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(26, 0, 14, 1024);
    ctx.fillRect(984, 0, 14, 1024);

    // Crisp dashed lane dividers + reflective road studs
    for (const divX of [348, 676]) {
      for (let y = 24; y < 1024; y += 128) {
        ctx.fillStyle = 'rgba(241, 245, 249, 0.92)';
        ctx.fillRect(divX - 7, y, 14, 72);
        // Reflective cat-eye stud
        ctx.fillStyle = '#e0f2fe';
        ctx.fillRect(divX - 5, y + 92, 10, 10);
      }
    }
  }

  // 1b. Road Roughness Map (tire tracks slightly smoother/glossier)
  const roadRough = makeCanvas(512, 512);
  {
    const { ctx } = roadRough;
    ctx.fillStyle = '#c8c8c8';
    ctx.fillRect(0, 0, 512, 512);
    for (const cx of [100, 256, 412]) {
      ctx.fillStyle = '#888888';
      ctx.fillRect(cx - 40, 0, 24, 512);
      ctx.fillRect(cx + 16, 0, 24, 512);
    }
    for (let i = 0; i < 3000; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? '#dcdcdc' : '#a0a0a0';
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
    }
  }

  // 2. Detailed Railway Ballast, Sleepers & Steel Rails
  const rail = makeCanvas(1024, 1024);
  {
    const { ctx } = rail;
    ctx.fillStyle = '#252936';
    ctx.fillRect(0, 0, 1024, 1024);

    for (let i = 0; i < 6500; i++) {
      const shade = Math.random();
      ctx.fillStyle = shade > 0.65 ? 'rgba(203,213,225,0.08)' : shade > 0.3 ? 'rgba(15,23,42,0.18)' : 'rgba(148,163,184,0.06)';
      ctx.fillRect(Math.random() * 1024, Math.random() * 1024, 4, 4);
    }

    for (const cx of [200, 512, 824]) {
      // Gravel bed
      const bg = ctx.createLinearGradient(cx - 125, 0, cx + 125, 0);
      bg.addColorStop(0, 'rgba(30,36,48,0)');
      bg.addColorStop(0.15, '#3b4254');
      bg.addColorStop(0.85, '#3b4254');
      bg.addColorStop(1, 'rgba(30,36,48,0)');
      ctx.fillStyle = bg;
      ctx.fillRect(cx - 125, 0, 250, 1024);

      // Concrete/timber sleepers with subtle shading
      for (let y = 12; y < 1024; y += 64) {
        ctx.fillStyle = '#4a3a2f';
        ctx.fillRect(cx - 98, y, 196, 26);
        ctx.fillStyle = '#634f41';
        ctx.fillRect(cx - 98, y + 2, 196, 8);
        // Steel tie plates
        ctx.fillStyle = '#64748b';
        ctx.fillRect(cx - 78, y + 4, 24, 18);
        ctx.fillRect(cx + 54, y + 4, 24, 18);
      }

      // Twin steel rails with specular highlight
      for (const rx of [cx - 66, cx + 66]) {
        ctx.fillStyle = '#64748b';
        ctx.fillRect(rx - 9, 0, 18, 1024);
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(rx - 4, 0, 8, 1024);
      }
    }
  }

  // 3. Detailed Sidewalk Paving + Tactile Edge Strip
  const sidewalk = makeCanvas(512, 512);
  {
    const { ctx } = sidewalk;
    ctx.fillStyle = '#aeb8c4';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 2000; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)';
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 3, 3);
    }
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 4;
    for (let y = 0; y <= 512; y += 128) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }
    for (let x = 0; x <= 512; x += 128) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 512);
      ctx.stroke();
    }
  }

  // 4. Industrial Hazard Stripes
  const hazard = makeCanvas(512, 256);
  {
    const { ctx } = hazard;
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(0, 0, 512, 256);
    ctx.fillStyle = '#18181b';
    for (let x = -256; x < 768; x += 96) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 48, 0);
      ctx.lineTo(x - 48, 256);
      ctx.lineTo(x - 96, 256);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, 504, 248);
  }

  // 5. Reflective Red/White Road Barrier
  const barrier = makeCanvas(512, 256);
  {
    const { ctx } = barrier;
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 512, 256);
    ctx.fillStyle = '#dc2626';
    for (let x = -256; x < 768; x += 96) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 48, 0);
      ctx.lineTo(x - 48, 256);
      ctx.lineTo(x - 96, 256);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(0, 232, 512, 24);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(0, 0, 512, 18);
  }

  // 6. Metallic Ramp Tread-Plate with Glowing Chevrons
  const rampDeck = makeCanvas(512, 512);
  {
    const { ctx } = rampDeck;
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, 0, 512, 512);

    // Side safety rails
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(0, 0, 38, 512);
    ctx.fillRect(474, 0, 38, 512);

    // Diamond tread dots
    ctx.fillStyle = '#475569';
    for (let y = 16; y < 512; y += 32) {
      for (let x = 56; x < 456; x += 32) {
        ctx.fillRect(x, y, 8, 4);
      }
    }

    // Glowing upward chevron arrows
    for (let y = 80; y < 480; y += 130) {
      ctx.strokeStyle = '#00e5ff';
      ctx.lineWidth = 22;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(130, y + 48);
      ctx.lineTo(256, y);
      ctx.lineTo(382, y + 48);
      ctx.stroke();
    }
  }

  // 7. Modern Skyscraper Curtain Wall Glass
  const buildingGlass = makeCanvas(512, 512);
  {
    const { ctx } = buildingGlass;
    const bg = ctx.createLinearGradient(0, 0, 0, 512);
    bg.addColorStop(0, '#bae6fd');
    bg.addColorStop(0.5, '#38bdf8');
    bg.addColorStop(1, '#1e3a5f');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 512);

    for (let y = 0; y < 512; y += 64) {
      // Spandrel floor slab
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, y, 512, 14);
      for (let x = 0; x < 512; x += 64) {
        // Glass pane variation
        const warm = Math.random() > 0.72;
        const dark = Math.random() > 0.7;
        ctx.fillStyle = warm
          ? 'rgba(254, 240, 138, 0.55)'
          : dark
          ? 'rgba(15, 23, 42, 0.45)'
          : 'rgba(224, 242, 254, 0.25)';
        ctx.fillRect(x + 4, y + 16, 56, 46);
        // Diagonal reflection sheen
        ctx.fillStyle = 'rgba(255,255,255,0.16)';
        ctx.beginPath();
        ctx.moveTo(x + 6, y + 18);
        ctx.lineTo(x + 28, y + 18);
        ctx.lineTo(x + 12, y + 60);
        ctx.lineTo(x + 6, y + 60);
        ctx.closePath();
        ctx.fill();
      }
    }
    // Vertical mullions
    ctx.fillStyle = '#0f172a';
    for (let x = 0; x <= 512; x += 64) {
      ctx.fillRect(x - 3, 0, 6, 512);
    }
  }

  // 8. Urban Architectural Facade (Warm Stone / Terracotta / Concrete)
  const buildingStone = makeCanvas(512, 512);
  {
    const { ctx } = buildingStone;
    ctx.fillStyle = '#e2dcd3';
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 128) {
      ctx.fillStyle = '#cfc6b8';
      ctx.fillRect(0, y, 512, 16);
      for (let x = 20; x < 480; x += 120) {
        // Window recess frame
        ctx.fillStyle = '#475569';
        ctx.fillRect(x, y + 28, 76, 84);
        const lit = Math.random() > 0.45;
        ctx.fillStyle = lit ? '#fde68a' : '#1e293b';
        ctx.fillRect(x + 6, y + 34, 64, 72);
        // Mullion cross
        ctx.fillStyle = '#334155';
        ctx.fillRect(x + 36, y + 34, 4, 72);
        ctx.fillRect(x + 6, y + 68, 64, 4);
        // Sill
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(x - 6, y + 110, 88, 10);
      }
    }
  }

  // 9. Market Striped Fabric Awning
  const awning = makeCanvas(512, 256);
  {
    const { ctx } = awning;
    const colors = ['#e63946', '#fffbf2', '#fb8500', '#fffbf2'];
    const stripeW = 512 / 8;
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = colors[i % colors.length];
      ctx.fillRect(i * stripeW, 0, stripeW, 256);
    }
    const shade = ctx.createLinearGradient(0, 0, 0, 256);
    shade.addColorStop(0, 'rgba(255,255,255,0.12)');
    shade.addColorStop(1, 'rgba(0,0,0,0.25)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, 512, 256);
  }

  // 10. Coin Embossed Face Texture
  const coinFace = makeCanvas(256, 256);
  {
    const { ctx } = coinFace;
    const g = ctx.createRadialGradient(128, 128, 12, 128, 128, 124);
    g.addColorStop(0, '#fff7cc');
    g.addColorStop(0.55, '#fbbf24');
    g.addColorStop(0.85, '#d97706');
    g.addColorStop(1, '#fef08a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);

    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(128, 128, 96, 0, Math.PI * 2);
    ctx.stroke();

    // Star emblem
    ctx.fillStyle = '#fffbeb';
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 52 : 22;
      const a = (Math.PI * i) / 5 - Math.PI / 2;
      const px = 128 + Math.cos(a) * r;
      const py = 128 + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  }

  // 11. Gantry Signboards
  const makeSign = (bgHex, borderHex, topTxt, botTxt) => {
    const c = makeCanvas(512, 192);
    const { ctx } = c;
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, 512, 192);
    ctx.strokeStyle = borderHex;
    ctx.lineWidth = 12;
    ctx.strokeRect(10, 10, 492, 172);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 42px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(topTxt, 256, 82);
    ctx.fillStyle = borderHex;
    ctx.font = '800 32px "Segoe UI", sans-serif';
    ctx.fillText(botTxt, 256, 138);
    return toTexture(c.canvas, 1, 1);
  };

  // 12. Bus LED Display
  const busLed = makeCanvas(256, 64);
  {
    const { ctx } = busLed;
    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, 0, 256, 64);
    ctx.fillStyle = '#fbbf24';
    ctx.font = '900 28px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('42 NOVA BAY', 128, 42);
  }

  // 13. Equirectangular City-Sky Environment Map for PBR Reflections
  const envC = makeCanvas(512, 256);
  {
    const { ctx } = envC;
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0.0, '#1e64b7');
    g.addColorStop(0.38, '#7dd3fc');
    g.addColorStop(0.50, '#fef3c7');
    g.addColorStop(0.54, '#64748b');
    g.addColorStop(1.0, '#1e293b');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 256);

    // Bright sun specular highlight in sky reflection
    const sun = ctx.createRadialGradient(360, 74, 4, 360, 74, 62);
    sun.addColorStop(0, 'rgba(255, 252, 230, 1)');
    sun.addColorStop(0.35, 'rgba(255, 224, 150, 0.7)');
    sun.addColorStop(1, 'rgba(255, 224, 150, 0)');
    ctx.fillStyle = sun;
    ctx.fillRect(290, 8, 140, 140);
  }
  const envTex = new THREE.CanvasTexture(envC.canvas);
  envTex.mapping = THREE.EquirectangularReflectionMapping;
  envTex.colorSpace = THREE.SRGBColorSpace;

  // 14. Soft Shadow & Light Halo
  const shadow = makeCanvas(128, 128);
  {
    const { ctx } = shadow;
    const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
    grad.addColorStop(0, 'rgba(6, 10, 20, 0.62)');
    grad.addColorStop(0.55, 'rgba(6, 10, 20, 0.28)');
    grad.addColorStop(1, 'rgba(6, 10, 20, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }

  const halo = makeCanvas(128, 128);
  {
    const { ctx } = halo;
    const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
    grad.addColorStop(0, 'rgba(255, 248, 210, 0.95)');
    grad.addColorStop(0.35, 'rgba(255, 220, 120, 0.45)');
    grad.addColorStop(1, 'rgba(255, 200, 80, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }

  return {
    road: toTexture(road.canvas, 1, 3),
    roadRough: toTexture(roadRough.canvas, 1, 3, false),
    rail: toTexture(rail.canvas, 1, 3),
    sidewalk: toTexture(sidewalk.canvas, 1, 6),
    hazard: toTexture(hazard.canvas, 2, 1),
    barrier: toTexture(barrier.canvas, 2, 1),
    rampDeck: toTexture(rampDeck.canvas, 1, 2),
    buildingGlass: toTexture(buildingGlass.canvas, 1, 2),
    buildingStone: toTexture(buildingStone.canvas, 1, 2),
    awning: toTexture(awning.canvas, 1, 1),
    coinFace: toTexture(coinFace.canvas, 1, 1),
    signExpress: makeSign('#065f46', '#34d399', 'EXPRESS TRACK', '▼ SLIDE BELOW ▼'),
    signCaution: makeSign('#18181b', '#fbbf24', 'LOW CLEARANCE', '▼ DUCK / SLIDE ▼'),
    signMarket: makeSign('#7f1d1d', '#fde047', 'LANTERN BAZAAR', '▼ SLIDE UNDER ▼'),
    busLed: toTexture(busLed.canvas, 1, 1),
    envEquirect: envTex,
    shadow: toTexture(shadow.canvas, 1, 1, false),
    halo: toTexture(halo.canvas, 1, 1, true),
  };
}
