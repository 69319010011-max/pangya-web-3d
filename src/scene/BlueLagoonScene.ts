import * as THREE from 'three';
import { SurfaceType } from '../types';

export const TEE_POS = new THREE.Vector3(0, 0, 0);
export const PIN_POS = new THREE.Vector3(0, 1.2, -210);
export const CUP_RADIUS = 0.75;

export class BlueLagoonScene {
  public scene: THREE.Scene;
  public waterMesh!: THREE.Mesh;
  private flagCloth!: THREE.Mesh;

  constructor() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x4fc3f7);
    this.scene.fog = new THREE.FogExp2(0x81d4fa, 0.0014);

    this.setupLights();
    this.buildSkyAndClouds();
    this.buildOcean();
    this.buildIslandAndCourse();
    this.buildLighthouse();
    this.buildPalmTrees();
    this.buildPinAndCup();
  }

  private setupLights(): void {
    const hemi = new THREE.HemisphereLight(0xdff6ff, 0x3b7a57, 0.9);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff5e0, 1.4);
    sun.position.set(80, 140, 60);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 2048;
    sun.shadow.mapSize.height = 2048;
    sun.shadow.camera.near = 10;
    sun.shadow.camera.far = 450;
    const d = 180;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    this.scene.add(sun);
  }

  private buildSkyAndClouds(): void {
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.9,
      flatShading: true,
    });
    const cloudPositions = [
      [-90, 65, -180],
      [70, 75, -260],
      [130, 58, -140],
      [-120, 62, -90],
      [10, 82, -310],
    ];
    for (const [cx, cy, cz] of cloudPositions) {
      const group = new THREE.Group();
      for (let i = 0; i < 4; i++) {
        const puff = new THREE.Mesh(
          new THREE.SphereGeometry(8 + (i % 2) * 4, 8, 6),
          cloudMat
        );
        puff.position.set((i - 1.5) * 7, (i % 2) * 2.5, (i % 3) * 2);
        puff.scale.set(1.3, 0.7, 1);
        group.add(puff);
      }
      group.position.set(cx, cy, cz);
      this.scene.add(group);
    }
  }

  private buildOcean(): void {
    const waterGeo = new THREE.PlaneGeometry(1600, 1600, 32, 32);
    waterGeo.rotateX(-Math.PI / 2);
    const waterMat = new THREE.MeshStandardMaterial({
      color: 0x00a8e8,
      roughness: 0.18,
      metalness: 0.15,
    });
    this.waterMesh = new THREE.Mesh(waterGeo, waterMat);
    this.waterMesh.position.y = -2.2;
    this.scene.add(this.waterMesh);
  }

  private buildIslandAndCourse(): void {
    // Island base (sand/rough)
    const islandGeo = new THREE.BoxGeometry(110, 4, 310);
    const roughMat = new THREE.MeshStandardMaterial({ color: 0x2e8b57, roughness: 0.9 });
    const island = new THREE.Mesh(islandGeo, roughMat);
    island.position.set(0, -2.05, -115);
    island.receiveShadow = true;
    this.scene.add(island);

    // Sandy beach rim
    const beachGeo = new THREE.BoxGeometry(118, 2.2, 318);
    const beachMat = new THREE.MeshStandardMaterial({ color: 0xf4d58d, roughness: 0.95 });
    const beach = new THREE.Mesh(beachGeo, beachMat);
    beach.position.set(0, -2.3, -115);
    beach.receiveShadow = true;
    this.scene.add(beach);

    // Fairway strip
    const fairwayGeo = new THREE.PlaneGeometry(44, 245, 16, 48);
    fairwayGeo.rotateX(-Math.PI / 2);
    const fairwayMat = new THREE.MeshStandardMaterial({ color: 0x3ec962, roughness: 0.8 });
    const fairway = new THREE.Mesh(fairwayGeo, fairwayMat);
    fairway.position.set(0, 0.03, -108);
    fairway.receiveShadow = true;
    this.scene.add(fairway);

    // Tee Box
    const teeGeo = new THREE.BoxGeometry(14, 0.25, 10);
    const teeMat = new THREE.MeshStandardMaterial({ color: 0x52de75, roughness: 0.7 });
    const tee = new THREE.Mesh(teeGeo, teeMat);
    tee.position.set(0, -0.08, 0);
    tee.receiveShadow = true;
    this.scene.add(tee);

    // Tee markers
    const markerGeo = new THREE.SphereGeometry(0.35, 8, 8);
    const markerMat = new THREE.MeshStandardMaterial({ color: 0xffffff });
    const mL = new THREE.Mesh(markerGeo, markerMat);
    mL.position.set(-4, 0.3, 0);
    const mR = new THREE.Mesh(markerGeo, markerMat);
    mR.position.set(4, 0.3, 0);
    this.scene.add(mL, mR);

    // Right-side Bunker (Sand Trap)
    const bunkerGeo = new THREE.CylinderGeometry(13, 14, 0.25, 24);
    const bunkerMat = new THREE.MeshStandardMaterial({ color: 0xf6e2a1, roughness: 1.0 });
    const bunker = new THREE.Mesh(bunkerGeo, bunkerMat);
    bunker.position.set(17, 0.02, -162);
    bunker.scale.set(1.0, 1, 1.25);
    bunker.receiveShadow = true;
    this.scene.add(bunker);

    // Elevated Green
    const greenGeo = new THREE.CylinderGeometry(21, 24, 1.25, 32);
    const greenMat = new THREE.MeshStandardMaterial({ color: 0x62eb7d, roughness: 0.65 });
    const green = new THREE.Mesh(greenGeo, greenMat);
    green.position.set(0, 0.58, -210);
    green.receiveShadow = true;
    this.scene.add(green);
  }

  private buildLighthouse(): void {
    const group = new THREE.Group();
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xfafafa, roughness: 0.6 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xffc300, roughness: 0.35, metalness: 0.3 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x222831, roughness: 0.5 });

    // Base
    const base = new THREE.Mesh(new THREE.CylinderGeometry(7.5, 9, 6, 16), goldMat);
    base.position.y = 3;
    base.castShadow = true;
    group.add(base);

    // Tower
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 6.2, 26, 16), whiteMat);
    tower.position.y = 19;
    tower.castShadow = true;
    group.add(tower);

    // Lantern room
    const lantern = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.6, 4, 12), darkMat);
    lantern.position.y = 33.5;
    group.add(lantern);

    // Gold dome roof
    const dome = new THREE.Mesh(new THREE.ConeGeometry(5.5, 6.5, 16), goldMat);
    dome.position.y = 38.5;
    dome.castShadow = true;
    group.add(dome);

    group.position.set(20, 0, -246);
    this.scene.add(group);
  }

  private buildPalmTrees(): void {
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x8d5b4c, roughness: 0.9 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x2ecc71, roughness: 0.7, side: THREE.DoubleSide });

    const treeCoords = [
      [-32, -25],
      [34, -35],
      [-35, -75],
      [36, -90],
      [-33, -130],
      [35, -140],
      [-34, -185],
      [-28, -230],
      [34, -225],
    ];

    for (const [tx, tz] of treeCoords) {
      const tree = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1.1, 14, 8), trunkMat);
      trunk.position.y = 7;
      trunk.rotation.z = (tx > 0 ? -1 : 1) * 0.08;
      trunk.castShadow = true;
      tree.add(trunk);

      for (let i = 0; i < 6; i++) {
        const leaf = new THREE.Mesh(new THREE.ConeGeometry(1.8, 7, 5), leafMat);
        leaf.position.set(0, 14, 0);
        leaf.rotation.z = Math.PI / 2.6;
        leaf.rotation.y = (i * Math.PI * 2) / 6;
        leaf.translateY(3.2);
        leaf.castShadow = true;
        tree.add(leaf);
      }

      tree.position.set(tx, 0, tz);
      this.scene.add(tree);
    }
  }

  private buildPinAndCup(): void {
    // Cup
    const cup = new THREE.Mesh(
      new THREE.CylinderGeometry(CUP_RADIUS, CUP_RADIUS, 0.1, 16),
      new THREE.MeshBasicMaterial({ color: 0x111111 })
    );
    cup.position.set(PIN_POS.x, PIN_POS.y + 0.01, PIN_POS.z);
    this.scene.add(cup);

    // Flagpole
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.12, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0xffffff })
    );
    pole.position.set(PIN_POS.x, PIN_POS.y + 5, PIN_POS.z);
    pole.castShadow = true;
    this.scene.add(pole);

    // Flag cloth
    const flagGeo = new THREE.PlaneGeometry(3.2, 1.8);
    const flagMat = new THREE.MeshStandardMaterial({
      color: 0xff3b30,
      side: THREE.DoubleSide,
    });
    this.flagCloth = new THREE.Mesh(flagGeo, flagMat);
    this.flagCloth.position.set(PIN_POS.x + 1.6, PIN_POS.y + 9.0, PIN_POS.z);
    this.scene.add(this.flagCloth);
  }

  public update(timeSec: number): void {
    if (this.flagCloth) {
      this.flagCloth.rotation.y = Math.sin(timeSec * 4) * 0.18;
    }
  }

  public getSurfaceAt(x: number, z: number): SurfaceType {
    // Out of bounds / water
    if (Math.abs(x) > 54 || z > 38 || z < -268) {
      return 'water';
    }
    // Green
    const distToPin = Math.hypot(x - PIN_POS.x, z - PIN_POS.z);
    if (distToPin <= 21) {
      return 'green';
    }
    // Bunker
    const dxB = (x - 17) / 13;
    const dzB = (z + 162) / 16;
    if (dxB * dxB + dzB * dzB <= 1.0) {
      return 'bunker';
    }
    // Tee
    if (Math.abs(x) <= 7 && Math.abs(z) <= 5) {
      return 'tee';
    }
    // Fairway
    if (Math.abs(x) <= 22 && z <= 14 && z >= -230) {
      return 'fairway';
    }
    return 'rough';
  }

  public getHeightAt(x: number, z: number): number {
    const surface = this.getSurfaceAt(x, z);
    if (surface === 'water') return -2.2;
    if (surface === 'green') return PIN_POS.y;
    if (surface === 'bunker') return 0.14;
    return 0.04;
  }

  public getGreenSlopeAt(x: number, z: number): { sx: number; sz: number } {
    // Subtle slope on the green toward the front-left
    if (this.getSurfaceAt(x, z) !== 'green') return { sx: 0, sz: 0 };
    return { sx: -0.015, sz: 0.02 };
  }
}
