// Procedural High-Resolution PBR Texture Generator for SKYWING CITY
// Generates albedo (map), roughnessMap, and emissiveMap CanvasTextures completely in code.

import * as THREE from 'three';

function createCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function finalizeTexture(canvas, repeatX = 1, repeatY = 1, isColor = true) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

// Seeded pseudo-random for crisp deterministic architectural facades
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generates a realistic architectural skyscraper/building facade texture set:
 * - map (diffuse)
 * - roughnessMap (glass is glossy/dark, concrete/stone is matte/bright)
 * - emissiveMap (warm interior lit office/apartment windows for dusk & depth)
 */
export function createBuildingFacadeSet(style = 'glassBlue', seed = 101) {
  const W = 512;
  const H = 512;
  const rand = mulberry32(seed);

  const diffC = createCanvas(W, H);
  const dCtx = diffC.getContext('2d');

  const roughC = createCanvas(W, H);
  const rCtx = roughC.getContext('2d');

  const emisC = createCanvas(W, H);
  const eCtx = emisC.getContext('2d');

  // Default dark emissive
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, W, H);

  if (style === 'glassBlue' || style === 'glassGold') {
    const isGold = style === 'glassGold';
    // Base metallic mullion frame
    dCtx.fillStyle = isGold ? '#2e2a24' : '#1b2430';
    dCtx.fillRect(0, 0, W, H);

    rCtx.fillStyle = '#808080'; // metallic frame mid-roughness
    rCtx.fillRect(0, 0, W, H);

    const cols = 8;
    const rows = 12;
    const cellW = W / cols;
    const cellH = H / rows;
    const padX = 4;
    const padY = 5;

    for (let r = 0; r < rows; r++) {
      // Spandrel floor band
      dCtx.fillStyle = isGold ? '#3c352b' : '#222f40';
      dCtx.fillRect(0, r * cellH, W, 8);

      for (let c = 0; c < cols; c++) {
        const x = c * cellW + padX;
        const y = r * cellH + 8 + padY * 0.5;
        const ww = cellW - padX * 2;
        const wh = cellH - 8 - padY;

        // Subtle glass panel reflection & interior shade variation
        const shade = rand();
        const grad = dCtx.createLinearGradient(x, y, x, y + wh);
        if (isGold) {
          grad.addColorStop(0, shade > 0.5 ? '#5b636b' : '#4a5259');
          grad.addColorStop(0.55, shade > 0.3 ? '#6f6552' : '#534d42');
          grad.addColorStop(1, '#2d2b28');
        } else {
          grad.addColorStop(0, shade > 0.5 ? '#4c6d8c' : '#3a5775');
          grad.addColorStop(0.6, shade > 0.3 ? '#2c4663' : '#21364f');
          grad.addColorStop(1, '#162436');
        }
        dCtx.fillStyle = grad;
        dCtx.fillRect(x, y, ww, wh);

        // Interior blinds / ceiling detail
        if (rand() > 0.45) {
          dCtx.fillStyle = 'rgba(255,255,255,0.08)';
          dCtx.fillRect(x, y, ww, wh * (0.2 + rand() * 0.35));
        }

        // Very glossy glass roughness (dark = smooth mirror)
        rCtx.fillStyle = `rgb(${24 + Math.floor(rand() * 20)}, ${24 + Math.floor(rand() * 20)}, ${24 + Math.floor(rand() * 20)})`;
        rCtx.fillRect(x, y, ww, wh);

        // Warm / cool lit offices
        if (rand() > 0.62) {
          const warm = rand() > 0.25;
          const intensity = 0.45 + rand() * 0.55;
          eCtx.fillStyle = warm
            ? `rgba(255, 212, 145, ${intensity})`
            : `rgba(185, 224, 255, ${intensity * 0.85})`;
          eCtx.fillRect(x + 2, y + 2, ww - 4, wh - 4);
        }
      }
    }
  } else if (style === 'concreteModern') {
    // Architectural precast concrete & recessed ribbon windows
    dCtx.fillStyle = '#c8c3ba';
    dCtx.fillRect(0, 0, W, H);
    rCtx.fillStyle = '#dcdcdc';
    rCtx.fillRect(0, 0, W, H);

    // Subtle concrete noise grain
    for (let i = 0; i < 2400; i++) {
      const gx = rand() * W;
      const gy = rand() * H;
      const v = 175 + Math.floor(rand() * 40);
      dCtx.fillStyle = `rgba(${v},${v - 3},${v - 8},0.22)`;
      dCtx.fillRect(gx, gy, 3, 3);
    }

    const rows = 8;
    const cols = 6;
    const cellW = W / cols;
    const cellH = H / rows;

    for (let r = 0; r < rows; r++) {
      // Horizontal architectural ledge shadow
      dCtx.fillStyle = 'rgba(40,42,46,0.28)';
      dCtx.fillRect(0, r * cellH, W, 5);

      for (let c = 0; c < cols; c++) {
        const x = c * cellW + 10;
        const y = r * cellH + 14;
        const ww = cellW - 20;
        const wh = cellH - 26;

        // Recessed window frame
        dCtx.fillStyle = '#383d42';
        dCtx.fillRect(x - 3, y - 3, ww + 6, wh + 6);

        // Glass pane
        const grad = dCtx.createLinearGradient(x, y, x, y + wh);
        grad.addColorStop(0, '#364d63');
        grad.addColorStop(1, '#1d2a38');
        dCtx.fillStyle = grad;
        dCtx.fillRect(x, y, ww, wh);

        rCtx.fillStyle = '#222222';
        rCtx.fillRect(x, y, ww, wh);

        if (rand() > 0.65) {
          eCtx.fillStyle = `rgba(255, 206, 130, ${0.5 + rand() * 0.45})`;
          eCtx.fillRect(x + 2, y + 2, ww - 4, wh - 4);
        }
      }
    }
  } else {
    // Warm limestone / terracotta European-Istanbul residential facade
    const isBrick = style === 'brickWarm';
    dCtx.fillStyle = isBrick ? '#9e5d47' : '#d6cab6';
    dCtx.fillRect(0, 0, W, H);
    rCtx.fillStyle = '#e6e6e6';
    rCtx.fillRect(0, 0, W, H);

    // Subtle stone/brick courses
    const courseH = isBrick ? 12 : 24;
    for (let y = 0; y < H; y += courseH) {
      dCtx.fillStyle = 'rgba(30,22,18,0.12)';
      dCtx.fillRect(0, y, W, 1.5);
      for (let x = 0; x < W; x += 32) {
        const shift = ((y / courseH) % 2) * 16;
        dCtx.fillStyle = `rgba(255,248,235,${rand() * 0.08})`;
        dCtx.fillRect(x + shift, y + 2, 28, courseH - 3);
      }
    }

    const rows = 6;
    const cols = 5;
    const cellW = W / cols;
    const cellH = H / rows;

    for (let r = 0; r < rows; r++) {
      // Cornice band
      dCtx.fillStyle = isBrick ? '#cfc2b0' : '#bfb19a';
      dCtx.fillRect(0, r * cellH, W, 6);

      for (let c = 0; c < cols; c++) {
        const x = c * cellW + 18;
        const y = r * cellH + 16;
        const ww = cellW - 36;
        const wh = cellH - 30;

        // Stone window sill & trim
        dCtx.fillStyle = '#e7dfd1';
        dCtx.fillRect(x - 4, y - 4, ww + 8, wh + 10);

        // Dark interior glass
        dCtx.fillStyle = '#243240';
        dCtx.fillRect(x, y, ww, wh);

        // Mullion cross
        dCtx.fillStyle = '#d9d0c1';
        dCtx.fillRect(x + ww * 0.5 - 1.5, y, 3, wh);
        dCtx.fillRect(x, y + wh * 0.45, ww, 3);

        rCtx.fillStyle = '#252525';
        rCtx.fillRect(x, y, ww, wh);

        if (rand() > 0.58) {
          eCtx.fillStyle = `rgba(255, 198, 118, ${0.55 + rand() * 0.4})`;
          eCtx.fillRect(x + 2, y + 2, ww - 4, wh - 4);
        }
      }
    }
  }

  return {
    map: finalizeTexture(diffC, 1, 1, true),
    roughnessMap: finalizeTexture(roughC, 1, 1, false),
    emissiveMap: finalizeTexture(emisC, 1, 1, true),
  };
}

/**
 * Generates realistic asphalt road texture with dashed centerlines and concrete wear.
 */
export function createAsphaltTexture() {
  const W = 512;
  const H = 512;
  const c = createCanvas(W, H);
  const ctx = c.getContext('2d');
  const rand = mulberry32(404);

  ctx.fillStyle = '#2c3036';
  ctx.fillRect(0, 0, W, H);

  // Asphalt aggregate speckle
  for (let i = 0; i < 8000; i++) {
    const x = rand() * W;
    const y = rand() * H;
    const v = 30 + Math.floor(rand() * 36);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Subtle tire wear tracks
  ctx.fillStyle = 'rgba(18, 20, 24, 0.25)';
  ctx.fillRect(W * 0.22, 0, 28, H);
  ctx.fillRect(W * 0.72, 0, 28, H);

  // Side white edge lines
  ctx.fillStyle = 'rgba(235, 240, 245, 0.65)';
  ctx.fillRect(16, 0, 5, H);
  ctx.fillRect(W - 21, 0, 5, H);

  // Dashed yellow/white center lane line
  ctx.fillStyle = 'rgba(245, 208, 102, 0.8)';
  for (let y = 16; y < H; y += 64) {
    ctx.fillRect(W * 0.5 - 3, y, 6, 34);
  }

  return finalizeTexture(c, 1, 1, true);
}

/**
 * Generates lush park grass texture with subtle organic mowing/soil variation.
 */
export function createGrassTexture() {
  const W = 512;
  const H = 512;
  const c = createCanvas(W, H);
  const ctx = c.getContext('2d');
  const rand = mulberry32(777);

  ctx.fillStyle = '#3f6a3b';
  ctx.fillRect(0, 0, W, H);

  for (let i = 0; i < 9000; i++) {
    const x = rand() * W;
    const y = rand() * H;
    const g = 88 + Math.floor(rand() * 48);
    const r = Math.floor(g * 0.58);
    const b = Math.floor(g * 0.44);
    ctx.fillStyle = `rgba(${r},${g},${b},0.42)`;
    ctx.fillRect(x, y, 3, 6);
  }

  return finalizeTexture(c, 6, 6, true);
}

/**
 * Generates rooftop gravel/tar concrete texture.
 */
export function createRoofTexture() {
  const W = 256;
  const H = 256;
  const c = createCanvas(W, H);
  const ctx = c.getContext('2d');
  const rand = mulberry32(909);

  ctx.fillStyle = '#6c7075';
  ctx.fillRect(0, 0, W, H);

  for (let i = 0; i < 3000; i++) {
    const v = 85 + Math.floor(rand() * 45);
    ctx.fillStyle = `rgba(${v},${v},${v},0.35)`;
    ctx.fillRect(rand() * W, rand() * H, 2, 2);
  }

  // Parapet border
  ctx.strokeStyle = '#9aa0a6';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, W - 10, H - 10);

  return finalizeTexture(c, 1, 1, true);
}

/**
 * Generates realistic raptor / falcon layered plumage feather texture for the 3D bird!
 */
export function createFeatherTexture() {
  const W = 512;
  const H = 512;
  const c = createCanvas(W, H);
  const ctx = c.getContext('2d');
  const rand = mulberry32(2026);

  // Warm peregrine/golden-eagle slate-brown gradient
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#4e3929');
  bg.addColorStop(0.5, '#6b4e37');
  bg.addColorStop(1, '#32251c');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Overlapping scalloped feather rows
  const rows = 20;
  const cols = 14;
  const fw = W / cols;
  const fh = H / rows;

  for (let r = 0; r < rows + 1; r++) {
    const offset = (r % 2) * (fw * 0.5);
    for (let col = -1; col <= cols; col++) {
      const cx = col * fw + offset;
      const cy = r * fh;

      ctx.beginPath();
      ctx.ellipse(cx, cy, fw * 0.58, fh * 0.82, 0, 0, Math.PI * 2);

      const tone = rand();
      const grad = ctx.createLinearGradient(cx, cy - fh, cx, cy + fh);
      grad.addColorStop(0, tone > 0.5 ? '#7c5c40' : '#5e4430');
      grad.addColorStop(0.75, '#3b2b1e');
      grad.addColorStop(1, '#c8a982'); // crisp light feather rim!
      ctx.fillStyle = grad;
      ctx.fill();

      // Feather shaft (rachis)
      ctx.strokeStyle = 'rgba(220, 195, 160, 0.28)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx, cy - fh * 0.65);
      ctx.lineTo(cx, cy + fh * 0.65);
      ctx.stroke();
    }
  }

  return finalizeTexture(c, 1, 1, true);
}
