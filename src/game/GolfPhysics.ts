import * as THREE from 'three';
import { BlueLagoonScene, CUP_RADIUS, PIN_POS } from '../scene/BlueLagoonScene';
import { CharacterBuff, Club, SurfaceType } from '../types';

export interface ShotParams {
  startPos: THREE.Vector3;
  aimAngleRad: number; // 0 = -Z (toward pin)
  powerRatio: number;  // 0..1.1
  impactOffset: number; // -1..1 (0 = Pangya!)
  club: Club;
  spinX: number; // -1..1 (curve)
  spinY: number; // -1..1 (backspin/topspin)
  windDirRad: number;
  windSpeed: number; // 0..9 m/s
  buff: CharacterBuff;
  isTomahawk: boolean;
}

export class GolfPhysics {
  public pos = new THREE.Vector3();
  public vel = new THREE.Vector3();
  public active = false;
  public holedOut = false;
  public lastSurface: SurfaceType = 'tee';
  private isTomahawk = false;
  private buff: CharacterBuff = {};
  private spinX = 0;
  private spinY = 0;
  private windVec = new THREE.Vector3();

  public launch(params: ShotParams, scene: BlueLagoonScene): void {
    this.pos.copy(params.startPos);
    this.active = true;
    this.holedOut = false;
    this.isTomahawk = params.isTomahawk;
    this.buff = params.buff;
    this.spinX = params.spinX * (params.buff.spinMult ?? 1);
    this.spinY = params.spinY * (params.buff.spinMult ?? 1);

    const surface = scene.getSurfaceAt(this.pos.x, this.pos.z);
    let surfacePenalty = 1.0;
    if (surface === 'rough' && !params.buff.ignoreRough) surfacePenalty = 0.85;
    if (surface === 'bunker' && !params.buff.ignoreBunker) surfacePenalty = 0.68;

    const powerMult = 1 + (params.buff.powerBonus ?? 0);
    const targetYards = params.club.maxYards * params.powerRatio * surfacePenalty * powerMult;

    // Slight aim error if impact wasn't Pangya!
    const aimError = params.impactOffset * 0.14;
    const finalAngle = params.aimAngleRad + aimError;

    const dirX = -Math.sin(finalAngle);
    const dirZ = -Math.cos(finalAngle);

    if (params.club.id === 'PT') {
      // Putting: flat roll along ground
      const speed = Math.max(4, targetYards * 0.95);
      this.vel.set(dirX * speed, 0, dirZ * speed);
    } else {
      const loftRad = THREE.MathUtils.degToRad(
        params.isTomahawk ? Math.min(58, params.club.loftDeg + 18) : params.club.loftDeg
      );
      const gravity = 24 * (1 - (params.buff.gravityReduction ?? 0));
      // Approximate ballistic speed to reach targetYards
      const speed = Math.sqrt((targetYards * gravity) / Math.max(0.25, Math.sin(2 * loftRad)));
      const vHoriz = speed * Math.cos(loftRad);
      const vVert = speed * Math.sin(loftRad);
      this.vel.set(dirX * vHoriz, vVert, dirZ * vHoriz);
    }

    const windFactor = (1 - (params.buff.windReduction ?? 0)) * (params.isTomahawk ? 0.25 : 1.0);
    this.windVec.set(
      Math.sin(params.windDirRad) * params.windSpeed * 0.42 * windFactor,
      0,
      Math.cos(params.windDirRad) * params.windSpeed * 0.42 * windFactor
    );
  }

  public step(dt: number, scene: BlueLagoonScene, club: Club): void {
    if (!this.active) return;

    const subSteps = 3;
    const h = dt / subSteps;

    for (let i = 0; i < subSteps; i++) {
      const groundY = scene.getHeightAt(this.pos.x, this.pos.z);
      const inAir = this.pos.y > groundY + 0.08;

      if (inAir && club.id !== 'PT') {
        const gravity = 24 * (1 - (this.buff.gravityReduction ?? 0));
        this.vel.y -= gravity * h;
        // Wind & curve
        this.vel.x += (this.windVec.x + this.spinX * 2.2) * h;
        this.vel.z += this.windVec.z * h;
      } else {
        // Rolling on ground
        this.pos.y = groundY;
        const surface = scene.getSurfaceAt(this.pos.x, this.pos.z);
        this.lastSurface = surface;

        if (surface === 'water') {
          this.vel.set(0, 0, 0);
          this.active = false;
          return;
        }

        // Green slope (only nudges while ball still has momentum)
        if (surface === 'green' && Math.hypot(this.vel.x, this.vel.z) > 0.6) {
          const slope = scene.getGreenSlopeAt(this.pos.x, this.pos.z);
          const slopeMult = 1 - (this.buff.greenSlopeReduction ?? 0);
          this.vel.x += slope.sx * 18 * slopeMult * h;
          this.vel.z += slope.sz * 18 * slopeMult * h;
        }

        // Friction
        let friction = 1.6;
        if (surface === 'rough') friction = 3.2;
        if (surface === 'bunker') friction = 7.5;
        if (surface === 'green') friction = 1.15;
        if (this.buff.rollBonus) {
          friction /= 1 + this.buff.rollBonus;
        }

        const damp = Math.max(0, 1 - friction * h);
        this.vel.x *= damp;
        this.vel.z *= damp;

        // Check cup capture
        const distToPin = Math.hypot(this.pos.x - PIN_POS.x, this.pos.z - PIN_POS.z);
        const horizSpeed = Math.hypot(this.vel.x, this.vel.z);
        if (distToPin <= CUP_RADIUS && horizSpeed < 16) {
          this.pos.copy(PIN_POS);
          this.vel.set(0, 0, 0);
          this.active = false;
          this.holedOut = true;
          return;
        }
      }

      this.pos.addScaledVector(this.vel, h);

      // Ground collision
      const newGroundY = scene.getHeightAt(this.pos.x, this.pos.z);
      if (this.pos.y <= newGroundY) {
        this.pos.y = newGroundY;
        const surface = scene.getSurfaceAt(this.pos.x, this.pos.z);
        this.lastSurface = surface;

        if (surface === 'water') {
          this.vel.set(0, 0, 0);
          this.active = false;
          return;
        }

        if (this.vel.y < -1.5) {
          if (this.isTomahawk || surface === 'bunker') {
            // Stop almost immediately
            this.vel.set(0, 0, 0);
            this.active = false;
            return;
          }
          // Bounce
          const restitution = surface === 'green' ? 0.35 : 0.42;
          this.vel.y = -this.vel.y * restitution;
          // Backspin reduces forward speed on bounce
          const spinBrake = Math.max(0.4, 1 - this.spinY * 0.25);
          this.vel.x *= spinBrake;
          this.vel.z *= spinBrake;
        } else {
          this.vel.y = 0;
        }
      }

      // Stop threshold
      const horizSpeed = Math.hypot(this.vel.x, this.vel.z);
      if (this.pos.y <= newGroundY + 0.08 && Math.abs(this.vel.y) < 0.6 && horizSpeed < 0.55) {
        this.vel.set(0, 0, 0);
        this.active = false;
        return;
      }
    }
  }
}
