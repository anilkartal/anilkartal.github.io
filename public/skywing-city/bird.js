// Articulated Realistic 3D Peregrine Falcon / Eagle & Aerodynamic Flight Controller
import * as THREE from 'three';
import { createFeatherTexture } from './textures.js';

export class SkyBird {
  constructor(scene) {
    this.root = new THREE.Group();
    this.visual = new THREE.Group(); // local banking/pitching visual rig
    this.root.add(this.visual);
    scene.add(this.root);

    // Flight state
    this.position = this.root.position;
    this.position.set(0, 48, 175); // Start overlooking the river & downtown skyline!
    this.yaw = 0; // 0 = flying toward -Z (into downtown!)
    this.pitch = -0.04;
    this.roll = 0;
    this.speed = 24; // m/s (~86 km/h)
    this.stamina = 100;
    this.flapPhase = 0;
    this.flapBlend = 0.25;
    this.isBoosting = false;
    this.isBraking = false;
    this.inThermal = false;

    this._buildModel();
    this._buildWingtipTrails(scene);
  }

  _buildModel() {
    const featherTex = createFeatherTexture();

    const plumageMat = new THREE.MeshStandardMaterial({
      map: featherTex,
      roughness: 0.72,
      metalness: 0.06,
    });

    const darkFeatherMat = new THREE.MeshStandardMaterial({
      color: 0x261e19,
      roughness: 0.68,
      metalness: 0.08,
    });

    const creamChestMat = new THREE.MeshStandardMaterial({
      color: 0xe5d8c3,
      roughness: 0.78,
      metalness: 0.04,
    });

    const beakMat = new THREE.MeshStandardMaterial({
      color: 0xeab308,
      roughness: 0.35,
      metalness: 0.2,
    });

    const eyeMat = new THREE.MeshStandardMaterial({
      color: 0x09090b,
      roughness: 0.08,
      metalness: 0.4,
    });

    // Bird faces -Z in local coordinates!
    // 1. Streamlined Torso
    const torsoGeo = new THREE.SphereGeometry(0.42, 20, 16);
    torsoGeo.scale(0.86, 0.72, 2.35);
    const torso = new THREE.Mesh(torsoGeo, plumageMat);
    torso.castShadow = true;
    this.visual.add(torso);

    // Light patterned breast underside
    const breastGeo = new THREE.SphereGeometry(0.36, 16, 12);
    breastGeo.scale(0.82, 0.62, 1.85);
    const breast = new THREE.Mesh(breastGeo, creamChestMat);
    breast.position.set(0, -0.09, -0.1);
    this.visual.add(breast);

    // 2. Neck & Raptor Head
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.14, -0.95);
    this.visual.add(headGroup);
    this.headGroup = headGroup;

    const neck = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), creamChestMat);
    neck.scale.set(0.95, 0.9, 1.35);
    neck.position.set(0, -0.02, 0.12);
    headGroup.add(neck);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 14), darkFeatherMat);
    head.scale.set(0.92, 0.88, 1.28);
    head.position.set(0, 0.05, -0.12);
    head.castShadow = true;
    headGroup.add(head);

    // Curved Raptor Beak
    const beakBase = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.24, 8), beakMat);
    beakBase.rotation.x = -Math.PI / 2 - 0.15;
    beakBase.position.set(0, 0.02, -0.4);
    headGroup.add(beakBase);

    const beakTip = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.14, 7), darkFeatherMat);
    beakTip.rotation.x = -Math.PI / 2 - 0.55;
    beakTip.position.set(0, -0.03, -0.52);
    headGroup.add(beakTip);

    // Eyes
    const eyeGeo = new THREE.SphereGeometry(0.042, 10, 10);
    const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
    eyeL.position.set(-0.15, 0.09, -0.22);
    const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
    eyeR.position.set(0.15, 0.09, -0.22);
    headGroup.add(eyeL, eyeR);

    // 3. Articulated 2-Segment Wings (Left & Right) with Fanned Primary Feathers
    const createWing = (side) => {
      // side: -1 = left (-X), +1 = right (+X)
      const shoulder = new THREE.Group();
      shoulder.position.set(side * 0.26, 0.08, -0.18);
      this.visual.add(shoulder);

      // Inner wing airfoil
      const innerShape = new THREE.Shape();
      innerShape.moveTo(0, 0.34);
      innerShape.quadraticCurveTo(side * 0.65, 0.38, side * 1.28, 0.24);
      innerShape.lineTo(side * 1.25, -0.28);
      innerShape.quadraticCurveTo(side * 0.55, -0.42, 0, -0.34);
      innerShape.closePath();

      const innerGeo = new THREE.ExtrudeGeometry(innerShape, {
        depth: 0.065,
        bevelEnabled: true,
        bevelThickness: 0.022,
        bevelSize: 0.02,
        bevelSegments: 2,
      });
      innerGeo.rotateX(Math.PI / 2);
      const innerMesh = new THREE.Mesh(innerGeo, plumageMat);
      innerMesh.position.y = 0.03;
      innerMesh.castShadow = true;
      shoulder.add(innerMesh);

      // Elbow pivot for outer wing
      const elbow = new THREE.Group();
      elbow.position.set(side * 1.22, 0.0, 0.02);
      shoulder.add(elbow);

      // Outer wing tapered section
      const outerShape = new THREE.Shape();
      outerShape.moveTo(0, 0.24);
      outerShape.quadraticCurveTo(side * 0.55, 0.22, side * 1.15, 0.04);
      outerShape.lineTo(side * 0.95, -0.24);
      outerShape.quadraticCurveTo(side * 0.45, -0.3, 0, -0.26);
      outerShape.closePath();

      const outerGeo = new THREE.ExtrudeGeometry(outerShape, {
        depth: 0.045,
        bevelEnabled: true,
        bevelThickness: 0.015,
        bevelSize: 0.015,
        bevelSegments: 2,
      });
      outerGeo.rotateX(Math.PI / 2);
      const outerMesh = new THREE.Mesh(outerGeo, darkFeatherMat);
      outerMesh.position.y = 0.02;
      outerMesh.castShadow = true;
      elbow.add(outerMesh);

      // 6 Fanned Primary Wingtip Flight Feathers
      const featherGeo = new THREE.BoxGeometry(0.62, 0.022, 0.11);
      for (let f = 0; f < 6; f++) {
        const frac = f / 5;
        const feather = new THREE.Mesh(featherGeo, darkFeatherMat);
        feather.position.set(
          side * (0.98 + (1 - frac) * 0.22),
          0.0,
          -0.02 + frac * 0.24
        );
        feather.rotation.y = -side * (0.08 + frac * 0.42);
        feather.castShadow = true;
        elbow.add(feather);
      }

      // Wingtip tracker anchor for aerodynamic trails
      const tipAnchor = new THREE.Object3D();
      tipAnchor.position.set(side * 1.42, 0, 0.06);
      elbow.add(tipAnchor);

      return { shoulder, elbow, tipAnchor };
    };

    this.leftWing = createWing(-1);
    this.rightWing = createWing(1);

    // 4. Fanned Articulated Tail
    this.tailGroup = new THREE.Group();
    this.tailGroup.position.set(0, 0.02, 0.88);
    this.visual.add(this.tailGroup);

    this.tailFeathers = [];
    const tailGeo = new THREE.BoxGeometry(0.18, 0.026, 0.95);
    for (let i = -2; i <= 2; i++) {
      const tf = new THREE.Mesh(tailGeo, i === 0 ? plumageMat : darkFeatherMat);
      tf.position.set(i * 0.09, 0, 0.44);
      tf.rotation.y = -i * 0.14;
      tf.castShadow = true;
      this.tailGroup.add(tf);
      this.tailFeathers.push({ mesh: tf, index: i });
    }
  }

  _buildWingtipTrails(scene) {
    this.trailLength = 26;
    const makeTrail = () => {
      const positions = new Float32Array(this.trailLength * 3);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const mat = new THREE.LineBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.22,
      });
      const line = new THREE.Line(geo, mat);
      line.frustumCulled = false;
      scene.add(line);
      return { line, geo, mat, points: [], initialized: false };
    };
    this.trailL = makeTrail();
    this.trailR = makeTrail();
    this._tmpVecL = new THREE.Vector3();
    this._tmpVecR = new THREE.Vector3();
  }

  _updateTrail(trail, worldPos, opacity) {
    if (!trail.initialized) {
      for (let i = 0; i < this.trailLength; i++) {
        trail.points.push(worldPos.clone());
      }
      trail.initialized = true;
    } else {
      trail.points.pop();
      trail.points.unshift(worldPos.clone());
    }
    const arr = trail.geo.attributes.position.array;
    for (let i = 0; i < this.trailLength; i++) {
      const p = trail.points[i];
      arr[i * 3] = p.x;
      arr[i * 3 + 1] = p.y;
      arr[i * 3 + 2] = p.z;
    }
    trail.geo.attributes.position.needsUpdate = true;
    trail.mat.opacity = opacity;
  }

  /**
   * Updates flight physics, wing articulation, building collision deflection, and trails.
   */
  update(dt, input, colliders, cityHalf, targetWaypoint = null) {
    let steerTurn = 0; // -1 left, +1 right
    let steerPitch = 0; // +1 climb, -1 dive
    let wantBoost = false;
    let wantBrake = false;

    if (targetWaypoint) {
      // Smooth Scenic Autopilot toward next checkpoint ring!
      const toTarget = new THREE.Vector3().subVectors(targetWaypoint, this.position);
      const horizDist = Math.hypot(toTarget.x, toTarget.z);
      const desiredYaw = Math.atan2(-toTarget.x, -toTarget.z);
      let yawDiff = desiredYaw - this.yaw;
      while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
      while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;

      steerTurn = THREE.MathUtils.clamp(-yawDiff * 1.45, -1, 1);

      const desiredPitch = THREE.MathUtils.clamp(
        Math.atan2(toTarget.y, Math.max(horizDist, 12)),
        -0.42,
        0.42
      );
      steerPitch = THREE.MathUtils.clamp((desiredPitch - this.pitch) * 2.8, -1, 1);
      wantBoost = horizDist > 85 && this.stamina > 35;
    } else {
      if (input.left) steerTurn -= 1;
      if (input.right) steerTurn += 1;
      if (input.up) steerPitch += 1;
      if (input.down) steerPitch -= 1;
      wantBoost = input.boost && this.stamina > 2;
      wantBrake = input.brake;
    }

    // Smooth banking roll & turning
    const targetRoll = -steerTurn * 0.78;
    this.roll = THREE.MathUtils.lerp(this.roll, targetRoll, 1 - Math.exp(-dt * 5.2));
    this.yaw -= steerTurn * (1.28 + (this.speed / 45) * 0.35) * dt;

    // Pitch control (clamped for natural aerodynamics)
    const targetPitch = THREE.MathUtils.clamp(this.pitch + steerPitch * 1.25 * dt, -0.78, 0.68);
    if (Math.abs(steerPitch) < 0.01 && !targetWaypoint) {
      // Gentle self-leveling when hands off pitch
      this.pitch = THREE.MathUtils.lerp(this.pitch, 0, 1 - Math.exp(-dt * 1.1));
    } else {
      this.pitch = targetPitch;
    }

    // Aerodynamic speed: diving accelerates, climbing decelerates, Shift boosts!
    this.isBoosting = wantBoost && this.stamina > 2;
    this.isBraking = wantBrake;

    const gravityAccel = -Math.sin(this.pitch) * 24.0;
    let thrust = 0;
    if (this.isBoosting) {
      thrust = 22.0;
      this.stamina = Math.max(0, this.stamina - 24 * dt);
    } else {
      this.stamina = Math.min(100, this.stamina + (this.inThermal ? 42 : 14) * dt);
    }

    const baseCruise = wantBrake ? 12.5 : 23.0;
    const drag = (this.speed - baseCruise) * (wantBrake ? 2.4 : 0.65);
    this.speed = THREE.MathUtils.clamp(
      this.speed + (gravityAccel + thrust - drag) * dt,
      11.0,
      54.0
    );

    // Velocity vector in world space (-Z forward)
    const cosP = Math.cos(this.pitch);
    const dirX = -Math.sin(this.yaw) * cosP;
    const dirY = Math.sin(this.pitch);
    const dirZ = -Math.cos(this.yaw) * cosP;

    this.position.x += dirX * this.speed * dt;
    this.position.y += dirY * this.speed * dt;
    this.position.z += dirZ * this.speed * dt;

    // Thermal updraft gentle lift
    if (this.inThermal) {
      this.position.y += 14.5 * dt;
    }

    // Soft ground & sky ceiling boundaries
    if (this.position.y < 3.5) {
      this.position.y = 3.5;
      if (this.pitch < 0) this.pitch = Math.max(0.06, this.pitch + 2.5 * dt);
    }
    if (this.position.y > 195) {
      this.position.y = 195;
      if (this.pitch > 0) this.pitch = Math.min(-0.04, this.pitch - 1.5 * dt);
    }

    // Soft city perimeter turn-back (keeps bird over the metropolis)
    const edgeLimit = cityHalf + 35;
    if (Math.abs(this.position.x) > edgeLimit || Math.abs(this.position.z) > edgeLimit) {
      const toCenterYaw = Math.atan2(this.position.x, this.position.z);
      let diff = toCenterYaw - this.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.yaw += diff * dt * 1.8;
    }

    // Soft Building Collision Deflection
    let collided = false;
    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];
      if (
        this.position.y < c.height &&
        this.position.x > c.minX &&
        this.position.x < c.maxX &&
        this.position.z > c.minZ &&
        this.position.z < c.maxZ
      ) {
        // Push bird out via nearest face or lift over rooftop
        const dTop = c.height - this.position.y;
        const dL = this.position.x - c.minX;
        const dR = c.maxX - this.position.x;
        const dF = this.position.z - c.minZ;
        const dB = c.maxZ - this.position.z;
        const minD = Math.min(dTop, dL, dR, dF, dB);

        if (minD === dTop && dTop < 5.0) {
          this.position.y = c.height + 0.8;
          this.pitch = Math.max(this.pitch, 0.14);
        } else if (minD === dL) {
          this.position.x = c.minX - 0.6;
        } else if (minD === dR) {
          this.position.x = c.maxX + 0.6;
        } else if (minD === dF) {
          this.position.z = c.minZ - 0.6;
        } else {
          this.position.z = c.maxZ + 0.6;
        }
        this.speed = Math.max(13, this.speed * 0.88);
        collided = true;
        break;
      }
    }

    // Apply orientation to 3D bird rig
    this.root.rotation.order = 'YXZ';
    this.root.rotation.set(this.pitch, this.yaw, 0);
    this.visual.rotation.z = this.roll;

    // Articulated Wing Flapping & Diving Tuck Animation
    const wantsFlap = this.isBoosting || this.pitch > 0.14 || this.speed < 18;
    const targetFlapBlend = wantsFlap ? 1.0 : 0.08;
    this.flapBlend = THREE.MathUtils.lerp(this.flapBlend, targetFlapBlend, 1 - Math.exp(-dt * 4.5));

    const flapFreq = this.isBoosting ? 13.5 : 8.5;
    this.flapPhase += dt * flapFreq;

    const diveTuck = THREE.MathUtils.clamp((this.speed - 30) / 22, 0, 1);
    const stroke = Math.sin(this.flapPhase) * 0.58 * this.flapBlend;
    const outerLag = Math.sin(this.flapPhase - 0.72) * 0.45 * this.flapBlend;
    const glideArch = 0.08 * (1 - this.flapBlend) - diveTuck * 0.16;

    // Left Wing
    this.leftWing.shoulder.rotation.z = -(stroke + glideArch);
    this.leftWing.shoulder.rotation.y = diveTuck * 0.36; // Sweep back in fast dive!
    this.leftWing.elbow.rotation.z = -outerLag - 0.06;
    this.leftWing.elbow.rotation.y = diveTuck * 0.25;

    // Right Wing
    this.rightWing.shoulder.rotation.z = stroke + glideArch;
    this.rightWing.shoulder.rotation.y = -diveTuck * 0.36;
    this.rightWing.elbow.rotation.z = outerLag + 0.06;
    this.rightWing.elbow.rotation.y = -diveTuck * 0.25;

    // Subtle body bob during wingbeats
    this.visual.position.y = -Math.sin(this.flapPhase) * 0.09 * this.flapBlend;

    // Fanned Tail Spread on Airbrake
    const tailSpread = this.isBraking ? 1.75 : 1.0;
    this.tailGroup.rotation.x = this.isBraking ? -0.32 : -this.pitch * 0.25;
    this.tailFeathers.forEach((tf) => {
      tf.mesh.rotation.y = -tf.index * 0.14 * tailSpread;
    });

    // Update Wingtip Trails (visible when flying fast!)
    this.root.updateMatrixWorld(true);
    this.leftWing.tipAnchor.getWorldPosition(this._tmpVecL);
    this.rightWing.tipAnchor.getWorldPosition(this._tmpVecR);
    const trailOpacity = THREE.MathUtils.clamp((this.speed - 25) / 26, 0, 0.38);
    this._updateTrail(this.trailL, this._tmpVecL, trailOpacity);
    this._updateTrail(this.trailR, this._tmpVecR, trailOpacity);

    return { collided };
  }
}
