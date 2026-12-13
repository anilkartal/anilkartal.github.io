// Procedural Photorealistic 3D City Generator for SKYWING CITY
// Builds a multi-district metropolis with PBR glass skyscrapers, historic blocks,
// river canal + arch bridges, Central Park, instanced trees, street lamps & moving traffic.

import * as THREE from 'three';
import {
  createBuildingFacadeSet,
  createAsphaltTexture,
  createGrassTexture,
  createRoofTexture,
} from './textures.js';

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

export function buildCity(scene) {
  const rand = mulberry32(1337);
  const cityGroup = new THREE.Group();
  scene.add(cityGroup);

  const colliders = []; // { minX, maxX, minZ, maxZ, height }
  const buildingMaterials = []; // for dynamic dusk/day emissive control
  const cars = [];

  // Shared PBR Textures & Materials
  const asphaltTex = createAsphaltTexture();
  const grassTex = createGrassTexture();
  const roofTex = createRoofTexture();

  const facadeStyles = [
    { key: 'glassBlue', metalness: 0.55, roughness: 0.35, seed: 101 },
    { key: 'glassGold', metalness: 0.62, roughness: 0.32, seed: 202 },
    { key: 'concreteModern', metalness: 0.12, roughness: 0.82, seed: 303 },
    { key: 'brickWarm', metalness: 0.05, roughness: 0.9, seed: 404 },
    { key: 'limestone', metalness: 0.06, roughness: 0.88, seed: 505 },
  ];

  const facadeMaterials = {};
  for (const st of facadeStyles) {
    const texSet = createBuildingFacadeSet(st.key, st.seed);
    const mat = new THREE.MeshStandardMaterial({
      map: texSet.map,
      roughnessMap: texSet.roughnessMap,
      emissive: new THREE.Color('#ffd48a'),
      emissiveMap: texSet.emissiveMap,
      emissiveIntensity: 0.35,
      metalness: st.metalness,
      roughness: st.roughness,
      envMapIntensity: st.key.startsWith('glass') ? 1.65 : 0.75,
    });
    facadeMaterials[st.key] = mat;
    buildingMaterials.push(mat);
  }

  const roofMat = new THREE.MeshStandardMaterial({
    map: roofTex,
    roughness: 0.9,
    metalness: 0.08,
  });

  const sidewalkMat = new THREE.MeshStandardMaterial({
    color: 0x9aa0a6,
    roughness: 0.92,
    metalness: 0.05,
  });

  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x454e59,
    roughness: 0.42,
    metalness: 0.78,
  });

  const darkAccentMat = new THREE.MeshStandardMaterial({
    color: 0x222933,
    roughness: 0.5,
    metalness: 0.6,
  });

  // =========================================================================
  // 1. BASE GROUND, DISTANT TERRAIN & ROAD GRID
  // =========================================================================
  const CITY_HALF = 250;
  const baseGroundGeo = new THREE.PlaneGeometry(1800, 1800);
  baseGroundGeo.rotateX(-Math.PI / 2);
  const baseGroundMat = new THREE.MeshStandardMaterial({
    color: 0x353c44,
    roughness: 0.95,
    metalness: 0.02,
  });
  const baseGround = new THREE.Mesh(baseGroundGeo, baseGroundMat);
  baseGround.position.y = -0.3;
  baseGround.receiveShadow = true;
  cityGroup.add(baseGround);

  // Grid parameters: 7x7 blocks, river runs down col index 3 (center X = 0)
  const GRID = 7;
  const BLOCK = 52;
  const ROAD = 16;
  const STEP = BLOCK + ROAD; // 68m per cell
  const ORIGIN = -((GRID - 1) * STEP) / 2; // -204

  // Horizontal & Vertical Roads
  for (let i = 0; i <= GRID; i++) {
    const pos = ORIGIN - STEP / 2 + i * STEP;
    // Z-axis roads (running North-South), skip center river channel
    if (Math.abs(pos) > 22) {
      const roadTexV = asphaltTex.clone();
      roadTexV.needsUpdate = true;
      roadTexV.repeat.set(1, 22);
      const rMat = new THREE.MeshStandardMaterial({
        map: roadTexV,
        roughness: 0.82,
        metalness: 0.06,
      });
      const rMesh = new THREE.Mesh(new THREE.PlaneGeometry(ROAD, GRID * STEP + 40), rMat);
      rMesh.rotation.x = -Math.PI / 2;
      rMesh.position.set(pos, 0.02, 0);
      rMesh.receiveShadow = true;
      cityGroup.add(rMesh);
    }

    // X-axis roads (running East-West)
    const roadTexH = asphaltTex.clone();
    roadTexH.needsUpdate = true;
    roadTexH.repeat.set(1, 22);
    const rMatH = new THREE.MeshStandardMaterial({
      map: roadTexH,
      roughness: 0.82,
      metalness: 0.06,
    });
    const rMeshH = new THREE.Mesh(new THREE.PlaneGeometry(ROAD, GRID * STEP + 40), rMatH);
    rMeshH.rotation.x = -Math.PI / 2;
    rMeshH.rotation.z = Math.PI / 2;
    rMeshH.position.set(0, 0.03, pos);
    rMeshH.receiveShadow = true;
    cityGroup.add(rMeshH);
  }

  // =========================================================================
  // 2. CENTRAL RIVER CANAL & 3 ARCHITECTURAL ARCH BRIDGES
  // =========================================================================
  const riverWidth = 34;
  const riverLength = 1400;

  // Riverbed recessed embankment walls
  const quayGeo = new THREE.BoxGeometry(4, 2.2, riverLength);
  const quayMat = new THREE.MeshStandardMaterial({
    color: 0x7b7e82,
    roughness: 0.88,
    metalness: 0.08,
  });
  const quayL = new THREE.Mesh(quayGeo, quayMat);
  quayL.position.set(-riverWidth / 2 - 2, 0.5, 0);
  quayL.receiveShadow = true;
  const quayR = new THREE.Mesh(quayGeo, quayMat);
  quayR.position.set(riverWidth / 2 + 2, 0.5, 0);
  quayR.receiveShadow = true;
  cityGroup.add(quayL, quayR);

  // Reflective animated water surface
  const waterGeo = new THREE.PlaneGeometry(riverWidth, riverLength, 24, 96);
  waterGeo.rotateX(-Math.PI / 2);
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x16425b,
    roughness: 0.1,
    metalness: 0.82,
    envMapIntensity: 1.9,
  });
  const riverWater = new THREE.Mesh(waterGeo, waterMat);
  riverWater.position.y = -0.15;
  riverWater.receiveShadow = true;
  cityGroup.add(riverWater);

  // 3 Iconic Arch Bridges spanning the river
  const bridgeZs = [-136, 0, 136];
  const bridgeMat = new THREE.MeshStandardMaterial({
    color: 0xd9dce0,
    roughness: 0.52,
    metalness: 0.45,
  });

  bridgeZs.forEach((bz) => {
    const bGroup = new THREE.Group();
    bGroup.position.set(0, 0, bz);

    // Bridge deck (elevated slightly so bird can fly under or over!)
    const deck = new THREE.Mesh(new THREE.BoxGeometry(riverWidth + 14, 1.4, 15), darkAccentMat);
    deck.position.y = 7.2;
    deck.castShadow = true;
    deck.receiveShadow = true;
    bGroup.add(deck);

    // Twin graceful parabolic steel arches
    const archGeo = new THREE.TorusGeometry(riverWidth * 0.52, 0.65, 10, 36, Math.PI);
    const arch1 = new THREE.Mesh(archGeo, bridgeMat);
    arch1.position.set(0, 7.2, -6.4);
    arch1.castShadow = true;
    const arch2 = new THREE.Mesh(archGeo, bridgeMat);
    arch2.position.set(0, 7.2, 6.4);
    arch2.castShadow = true;
    bGroup.add(arch1, arch2);

    // Vertical suspender cables
    for (let cx = -13; cx <= 13; cx += 4.3) {
      const h = Math.sqrt(Math.max(1, (riverWidth * 0.52) ** 2 - cx * cx));
      const cableGeo = new THREE.CylinderGeometry(0.1, 0.1, h, 6);
      const c1 = new THREE.Mesh(cableGeo, bridgeMat);
      c1.position.set(cx, 7.2 + h * 0.5, -6.4);
      const c2 = new THREE.Mesh(cableGeo, bridgeMat);
      c2.position.set(cx, 7.2 + h * 0.5, 6.4);
      bGroup.add(c1, c2);
    }

    // Approach ramps
    const rampGeo = new THREE.BoxGeometry(16, 1.2, 14);
    const rampL = new THREE.Mesh(rampGeo, darkAccentMat);
    rampL.position.set(-riverWidth / 2 - 12, 3.6, 0);
    rampL.rotation.z = 0.42;
    const rampR = new THREE.Mesh(rampGeo, darkAccentMat);
    rampR.position.set(riverWidth / 2 + 12, 3.6, 0);
    rampR.rotation.z = -0.42;
    bGroup.add(rampL, rampR);

    cityGroup.add(bGroup);
  });

  // =========================================================================
  // 3. CITY BLOCKS: SKYSCRAPERS, HISTORIC DISTRICTS & CENTRAL PARK
  // =========================================================================
  const treePositions = [];

  function addBoxBuilding(x, z, w, d, h, styleKey, hasSpire = false, hasHelipad = false) {
    // Create per-building cloned material UV scaling via geometry UVs so windows never stretch!
    const geo = new THREE.BoxGeometry(w, h, d);
    const uv = geo.attributes.uv;
    const norm = geo.attributes.normal;
    for (let i = 0; i < uv.count; i++) {
      const nx = Math.abs(norm.getX(i));
      const nz = Math.abs(norm.getZ(i));
      const u = uv.getX(i);
      const v = uv.getY(i);
      if (nx > 0.5) {
        uv.setXY(i, u * (d / 18), v * (h / 24));
      } else if (nz > 0.5) {
        uv.setXY(i, u * (w / 18), v * (h / 24));
      }
    }

    const sideMat = facadeMaterials[styleKey];
    const mats = [sideMat, sideMat, roofMat, roofMat, sideMat, sideMat];
    const mesh = new THREE.Mesh(geo, mats);
    mesh.position.set(x, h / 2 + 0.3, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    cityGroup.add(mesh);

    // Rooftop details: HVAC boxes, parapet, or spire
    if (hasSpire) {
      // Architectural crown setback
      const crownH = 12 + rand() * 14;
      const crown = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.62, crownH, d * 0.62),
        sideMat
      );
      crown.position.set(x, h + 0.3 + crownH / 2, z);
      crown.castShadow = true;
      cityGroup.add(crown);

      // Tall metallic needle spire + red aviation beacon
      const spireH = 22 + rand() * 18;
      const spire = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.75, spireH, 8),
        metalMat
      );
      spire.position.set(x, h + 0.3 + crownH + spireH / 2, z);
      cityGroup.add(spire);

      const beacon = new THREE.Mesh(
        new THREE.SphereGeometry(0.55, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xff3b30 })
      );
      beacon.position.set(x, h + 0.3 + crownH + spireH + 0.4, z);
      cityGroup.add(beacon);

      colliders.push({
        minX: x - w / 2 - 1.2,
        maxX: x + w / 2 + 1.2,
        minZ: z - d / 2 - 1.2,
        maxZ: z + d / 2 + 1.2,
        height: h + crownH + 2,
      });
    } else {
      // Rooftop mechanical penthouse
      const hvac = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.35, 2.4, d * 0.32),
        metalMat
      );
      hvac.position.set(x + (rand() - 0.5) * w * 0.2, h + 1.5, z + (rand() - 0.5) * d * 0.2);
      cityGroup.add(hvac);

      if (hasHelipad) {
        const pad = new THREE.Mesh(
          new THREE.CylinderGeometry(Math.min(w, d) * 0.34, Math.min(w, d) * 0.34, 0.3, 24),
          darkAccentMat
        );
        pad.position.set(x, h + 0.45, z);
        cityGroup.add(pad);

        const ring = new THREE.Mesh(
          new THREE.RingGeometry(Math.min(w, d) * 0.24, Math.min(w, d) * 0.28, 24),
          new THREE.MeshBasicMaterial({ color: 0xfbbf24, side: THREE.DoubleSide })
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(x, h + 0.62, z);
        cityGroup.add(ring);
      }

      colliders.push({
        minX: x - w / 2 - 1.2,
        maxX: x + w / 2 + 1.2,
        minZ: z - d / 2 - 1.2,
        maxZ: z + d / 2 + 1.2,
        height: h + 2.5,
      });
    }
  }

  for (let gx = 0; gx < GRID; gx++) {
    for (let gz = 0; gz < GRID; gz++) {
      // Skip center column (River Canal!)
      if (gx === 3) continue;

      const bx = ORIGIN + gx * STEP;
      const bz = ORIGIN + gz * STEP;
      const distCenter = Math.hypot(bx, bz);

      // Central Park blocks (gx === 2, gz === 3 and gx === 4, gz === 3)
      if ((gx === 2 && gz === 3) || (gx === 4 && gz === 3)) {
        const parkBase = new THREE.Mesh(
          new THREE.BoxGeometry(BLOCK, 0.5, BLOCK),
          new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.92 })
        );
        parkBase.position.set(bx, 0.25, bz);
        parkBase.receiveShadow = true;
        cityGroup.add(parkBase);

        // Circular stone plaza & turquoise fountain pond
        const pond = new THREE.Mesh(
          new THREE.CylinderGeometry(9.5, 9.5, 0.35, 28),
          waterMat
        );
        pond.position.set(bx, 0.48, bz);
        cityGroup.add(pond);

        const rim = new THREE.Mesh(
          new THREE.TorusGeometry(9.6, 0.55, 8, 32),
          sidewalkMat
        );
        rim.rotation.x = Math.PI / 2;
        rim.position.set(bx, 0.65, bz);
        cityGroup.add(rim);

        // Scatter lush park trees around pond
        for (let t = 0; t < 26; t++) {
          const a = (t / 26) * Math.PI * 2 + rand() * 0.2;
          const r = 13 + rand() * 11;
          const tx = bx + Math.cos(a) * r;
          const tz = bz + Math.sin(a) * r;
          if (Math.abs(tx - bx) < BLOCK / 2 - 3 && Math.abs(tz - bz) < BLOCK / 2 - 3) {
            treePositions.push({ x: tx, z: tz, scale: 0.85 + rand() * 0.65 });
          }
        }
        continue;
      }

      // Sidewalk concrete slab for city block
      const slab = new THREE.Mesh(new THREE.BoxGeometry(BLOCK, 0.45, BLOCK), sidewalkMat);
      slab.position.set(bx, 0.22, bz);
      slab.receiveShadow = true;
      cityGroup.add(slab);

      // Street trees along block corners
      const cornerOff = BLOCK / 2 - 2.2;
      treePositions.push(
        { x: bx - cornerOff, z: bz - cornerOff, scale: 0.72 },
        { x: bx + cornerOff, z: bz + cornerOff, scale: 0.72 }
      );

      // Determine district density & height profile
      const isDowntown = distCenter < 135;
      const isMidtown = distCenter < 210;

      if (isDowntown && rand() > 0.25) {
        // 1 or 2 iconic glass/steel skyscrapers on this block
        const tallH = 68 + rand() * 72;
        const w = 22 + rand() * 14;
        const d = 22 + rand() * 14;
        const style = rand() > 0.42 ? 'glassBlue' : 'glassGold';
        addBoxBuilding(
          bx,
          bz,
          w,
          d,
          tallH,
          style,
          tallH > 102,
          tallH <= 102 && rand() > 0.55
        );
      } else {
        // Subdivide block into 2x2 realistic mid-rise / historic buildings
        const sub = BLOCK / 2 - 3.5;
        const offsets = [
          [-sub / 2 - 1, -sub / 2 - 1],
          [sub / 2 + 1, -sub / 2 - 1],
          [-sub / 2 - 1, sub / 2 + 1],
          [sub / 2 + 1, sub / 2 + 1],
        ];
        offsets.forEach(([ox, oz]) => {
          const w = 15 + rand() * 5.5;
          const d = 15 + rand() * 5.5;
          const baseH = isMidtown ? 26 + rand() * 36 : 14 + rand() * 24;
          const rStyle = rand();
          const style =
            rStyle < 0.28
              ? 'concreteModern'
              : rStyle < 0.58
                ? 'limestone'
                : rStyle < 0.82
                  ? 'brickWarm'
                  : 'glassBlue';
          addBoxBuilding(bx + ox, bz + oz, w, d, baseH, style, false, false);
        });
      }
    }
  }

  // =========================================================================
  // 4. INSTANCED REALISTIC TREES (TRUNKS + LAYERED CANOPY)
  // =========================================================================
  const treeCount = treePositions.length;
  const trunkGeo = new THREE.CylinderGeometry(0.28, 0.45, 3.8, 7);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4b382a, roughness: 0.95 });
  const canopyGeo = new THREE.DodecahedronGeometry(2.6, 1);
  const canopyMat = new THREE.MeshStandardMaterial({ color: 0x3b6e38, roughness: 0.88 });

  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
  const canopies1 = new THREE.InstancedMesh(canopyGeo, canopyMat, treeCount);
  const canopies2 = new THREE.InstancedMesh(canopyGeo, canopyMat, treeCount);
  trunks.castShadow = true;
  canopies1.castShadow = true;
  canopies1.receiveShadow = true;

  const dummy = new THREE.Object3D();
  treePositions.forEach((tp, idx) => {
    const s = tp.scale;
    dummy.position.set(tp.x, 1.9 * s, tp.z);
    dummy.scale.set(s, s, s);
    dummy.rotation.set(0, idx * 1.1, 0);
    dummy.updateMatrix();
    trunks.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(tp.x, 4.7 * s, tp.z);
    dummy.scale.set(s * 1.1, s * 0.92, s * 1.1);
    dummy.updateMatrix();
    canopies1.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(tp.x + 0.5 * s, 6.1 * s, tp.z - 0.3 * s);
    dummy.scale.set(s * 0.72, s * 0.72, s * 0.72);
    dummy.updateMatrix();
    canopies2.setMatrixAt(idx, dummy.matrix);
  });
  cityGroup.add(trunks, canopies1, canopies2);

  // =========================================================================
  // 5. MOVING CITY TRAFFIC CARS (ALONG AVENUES)
  // =========================================================================
  const carColors = [0xd9463e, 0xe5e7eb, 0x1e293b, 0x3b82f6, 0xf59e0b, 0x64748b];
  const carBodyGeo = new THREE.BoxGeometry(1.9, 1.0, 4.0);
  const carCabinGeo = new THREE.BoxGeometry(1.6, 0.7, 2.0);
  const carHeadMat = new THREE.MeshBasicMaterial({ color: 0xfff3c4 });
  const carTailMat = new THREE.MeshBasicMaterial({ color: 0xff3b30 });

  for (let i = 0; i < 42; i++) {
    const carGroup = new THREE.Group();
    const color = carColors[i % carColors.length];
    const body = new THREE.Mesh(
      carBodyGeo,
      new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.65 })
    );
    body.position.y = 0.7;
    const cabin = new THREE.Mesh(
      carCabinGeo,
      new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.15, metalness: 0.8 })
    );
    cabin.position.set(0, 1.45, -0.2);

    const hl = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.22, 0.12), carHeadMat);
    hl.position.set(0, 0.72, 2.02);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.22, 0.12), carTailMat);
    tl.position.set(0, 0.72, -2.02);

    carGroup.add(body, cabin, hl, tl);

    const isHorizontal = i % 2 === 0;
    const laneIdx = Math.floor(rand() * (GRID + 1));
    const roadCoord = ORIGIN - STEP / 2 + laneIdx * STEP;
    // Avoid river road
    const safeRoadCoord = !isHorizontal && Math.abs(roadCoord) < 22 ? roadCoord + STEP : roadCoord;
    const dir = rand() > 0.5 ? 1 : -1;
    const laneOffset = dir * 3.2;
    const speed = 11 + rand() * 12;
    const posAlong = (rand() - 0.5) * 440;

    if (isHorizontal) {
      carGroup.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      carGroup.position.set(posAlong, 0.05, safeRoadCoord + laneOffset);
    } else {
      carGroup.rotation.y = dir > 0 ? 0 : Math.PI;
      carGroup.position.set(safeRoadCoord + laneOffset, 0.05, posAlong);
    }

    cityGroup.add(carGroup);
    cars.push({ mesh: carGroup, isHorizontal, dir, speed, limit: 240 });
  }

  // Animate moving traffic & subtle river shimmer
  function update(dt, time) {
    for (const car of cars) {
      if (car.isHorizontal) {
        car.mesh.position.x += car.dir * car.speed * dt;
        if (car.mesh.position.x > car.limit) car.mesh.position.x = -car.limit;
        if (car.mesh.position.x < -car.limit) car.mesh.position.x = car.limit;
      } else {
        car.mesh.position.z += car.dir * car.speed * dt;
        if (car.mesh.position.z > car.limit) car.mesh.position.z = -car.limit;
        if (car.mesh.position.z < -car.limit) car.mesh.position.z = car.limit;
      }
    }
    // Gentle water normal/position breathing
    riverWater.position.y = -0.15 + Math.sin(time * 1.4) * 0.06;
  }

  function setWindowEmissive(intensity) {
    for (const mat of buildingMaterials) {
      mat.emissiveIntensity = intensity;
    }
  }

  return {
    group: cityGroup,
    colliders,
    cityHalf: CITY_HALF,
    update,
    setWindowEmissive,
  };
}
