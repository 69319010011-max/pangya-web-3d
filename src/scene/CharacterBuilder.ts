import * as THREE from 'three';
import { CharacterDef } from '../types';

export interface CharacterRig {
  group: THREE.Group;
  clubPivot: THREE.Group;
}

export function buildCharacterRig(charDef: CharacterDef): CharacterRig {
  const group = new THREE.Group();
  const c = charDef.colors;

  const skinMat = new THREE.MeshStandardMaterial({ color: c.skin, roughness: 0.6 });
  const hairMat = new THREE.MeshStandardMaterial({ color: c.hair, roughness: 0.5 });
  const topMat = new THREE.MeshStandardMaterial({ color: c.top, roughness: 0.6 });
  const bottomMat = new THREE.MeshStandardMaterial({ color: c.bottom, roughness: 0.7 });
  const accentMat = new THREE.MeshStandardMaterial({ color: c.accent, roughness: 0.4 });

  // Legs
  const legGeo = new THREE.CylinderGeometry(0.16, 0.13, 0.9, 8);
  const leftLeg = new THREE.Mesh(legGeo, bottomMat);
  leftLeg.position.set(-0.2, 0.45, 0);
  leftLeg.castShadow = true;
  const rightLeg = new THREE.Mesh(legGeo, bottomMat);
  rightLeg.position.set(0.2, 0.45, 0);
  rightLeg.castShadow = true;
  group.add(leftLeg, rightLeg);

  // Torso
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.26, 0.95, 10), topMat);
  torso.position.y = 1.35;
  torso.castShadow = true;
  group.add(torso);

  // Head (anime chibi proportions)
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 16), skinMat);
  head.position.y = 2.22;
  head.castShadow = true;
  group.add(head);

  // Hair cap
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.44, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat
  );
  hair.position.y = 2.24;
  hair.rotation.x = -0.15;
  group.add(hair);

  // Accessories per anime character
  if (charDef.accessory === 'blindfold') {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.16, 16), accentMat);
    band.position.y = 2.26;
    group.add(band);
  } else if (charDef.accessory === 'bell') {
    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), accentMat);
    bell.position.set(0, 1.82, 0.34);
    group.add(bell);
  } else if (charDef.accessory === 'strawhat') {
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.06, 16), accentMat);
    brim.position.y = 2.52;
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.45, 0.28, 16), accentMat);
    crown.position.y = 2.66;
    group.add(brim, crown);
  } else if (charDef.accessory === 'spiky') {
    for (let i = 0; i < 5; i++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.45, 6), hairMat);
      spike.position.set((i - 2) * 0.14, 2.68, -0.05);
      spike.rotation.z = (i - 2) * -0.25;
      group.add(spike);
    }
  } else if (charDef.accessory === 'headband') {
    const hb = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.12, 16), accentMat);
    hb.position.y = 2.38;
    group.add(hb);
  } else if (charDef.accessory === 'cape') {
    const cape = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.9, 0.08), topMat);
    cape.position.set(0, 1.35, -0.32);
    group.add(cape);
  }

  // Golf Club Pivot
  const clubPivot = new THREE.Group();
  clubPivot.position.set(0.36, 1.35, 0.2);

  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.045, 1.65, 8),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.7, roughness: 0.2 })
  );
  shaft.position.y = -0.75;
  shaft.castShadow = true;
  clubPivot.add(shaft);

  const headClub = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.16, 0.2),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8, roughness: 0.2 })
  );
  headClub.position.set(0.12, -1.55, 0.05);
  headClub.castShadow = true;
  clubPivot.add(headClub);

  // Ready stance
  clubPivot.rotation.z = 0.45;
  clubPivot.rotation.x = 0.25;
  group.add(clubPivot);

  return { group, clubPivot };
}
