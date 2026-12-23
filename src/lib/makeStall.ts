// WAVELORD MIDNIGHT MARKET - Reusable Director Studio - Free, No Login, No Server - Inspired by @syntaix.ai
import * as THREE from 'three';
import { ROOF_COLOR_MAP, RoofColor, getDisplayStallName } from '../types';
import { createAwningTexture, drawSignCanvas } from './textures';

export interface StallHandle {
  group: THREE.Group;
  awningMat: THREE.MeshStandardMaterial;
  signCanvas: HTMLCanvasElement;
  signTex: THREE.CanvasTexture;
  lanternMats: THREE.MeshStandardMaterial[];
  lanternLights: THREE.PointLight[];
  steamGeo: THREE.BufferGeometry;
  steamPts: THREE.Points;
  updateAppearance: (roofColor: RoofColor, signText: string, lanternsOn: boolean) => void;
  dispose: () => void;
}

/**
 * Reusable 3D composite stall factory for shops, food stalls, or fantasy town buildings.
 * Signature: makeStall(roofColour, signText, lanternsOn, woodTex, maxAniso)
 */
export function makeStall(
  roofColour: RoofColor,
  signText: string,
  lanternsOn: boolean,
  woodTex: THREE.Texture,
  maxAniso = 4
): StallHandle {
  const stall = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.8, metalness: 0.05 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: '#2b1910', roughness: 0.86, metalness: 0.08 });
  const counterTopMat = new THREE.MeshStandardMaterial({ color: '#785035', roughness: 0.46, metalness: 0.06 });
  const brassMat = new THREE.MeshStandardMaterial({ color: '#d49d3a', roughness: 0.25, metalness: 0.88 });
  const ceramicMat = new THREE.MeshStandardMaterial({ color: '#ece3d2', roughness: 0.3, metalness: 0.04 });

  // Plinth
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.12, 1.8), darkWoodMat);
  plinth.position.y = 0.06;
  plinth.receiveShadow = true;
  stall.add(plinth);

  // Counter body with vertical slats
  const counter = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.9, 1.05), woodMat);
  counter.position.set(0, 0.57, 0.28);
  counter.castShadow = true;
  counter.receiveShadow = true;
  stall.add(counter);

  for (let i = -3; i <= 3; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.86, 0.05), darkWoodMat);
    slat.position.set(i * 0.34, 0.57, 0.81);
    stall.add(slat);
  }

  // Serving counter top
  const top = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.1, 1.28), counterTopMat);
  top.position.set(0, 1.07, 0.3);
  top.castShadow = true;
  top.receiveShadow = true;
  stall.add(top);

  // Corner timber posts
  const postGeo = new THREE.BoxGeometry(0.14, 2.85, 0.14);
  [
    [-1.26, 0.72],
    [1.26, 0.72],
    [-1.26, -0.68],
    [1.26, -0.68],
  ].forEach(([px, pz]) => {
    const p = new THREE.Mesh(postGeo, darkWoodMat);
    p.position.set(px, 1.54, pz);
    p.castShadow = true;
    stall.add(p);
  });

  // Back wall + spice jars shelf
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(2.65, 1.9, 0.1), woodMat);
  backWall.position.set(0, 1.08, -0.72);
  backWall.receiveShadow = true;
  stall.add(backWall);

  const shelf = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.07, 0.3), counterTopMat);
  shelf.position.set(0, 1.65, -0.52);
  stall.add(shelf);

  const jarColors = ['#c94a38', '#e6a636', '#2e8b76', '#d87a3b', '#f2e0b4'];
  const jarGeo = new THREE.CylinderGeometry(0.08, 0.09, 0.22, 10);
  jarColors.forEach((hex, idx) => {
    const jar = new THREE.Mesh(
      jarGeo,
      new THREE.MeshStandardMaterial({ color: hex, roughness: 0.35, metalness: 0.08 })
    );
    jar.position.set(-0.68 + idx * 0.34, 1.8, -0.5);
    stall.add(jar);
  });

  // Dynamic striped roof awning
  const rc = ROOF_COLOR_MAP[roofColour];
  let currentAwningTex = createAwningTexture(rc.hex, rc.darkHex, rc.trimHex);
  const awningMat = new THREE.MeshStandardMaterial({
    map: currentAwningTex,
    roughness: 0.72,
    metalness: 0.04,
  });

  const frontRoof = new THREE.Mesh(new THREE.BoxGeometry(3.35, 0.11, 1.55), awningMat);
  frontRoof.position.set(0, 2.96, 0.48);
  frontRoof.rotation.x = 0.28;
  frontRoof.castShadow = true;
  stall.add(frontRoof);

  const backRoof = new THREE.Mesh(new THREE.BoxGeometry(3.35, 0.11, 1.15), awningMat);
  backRoof.position.set(0, 2.98, -0.62);
  backRoof.rotation.x = -0.34;
  stall.add(backRoof);

  const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.42, 8), brassMat);
  ridge.rotation.z = Math.PI / 2;
  ridge.position.set(0, 3.21, -0.08);
  stall.add(ridge);

  // Hanging signboard with live CanvasTexture
  const signCanvas = document.createElement('canvas');
  signCanvas.width = 512;
  signCanvas.height = 160;
  drawSignCanvas(signCanvas, getDisplayStallName(signText), rc.trimHex);
  const signTex = new THREE.CanvasTexture(signCanvas);
  signTex.colorSpace = THREE.SRGBColorSpace;
  signTex.anisotropy = maxAniso;

  const signFrame = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.74, 0.1), darkWoodMat);
  signFrame.position.set(0, 2.45, 0.88);
  signFrame.castShadow = true;
  stall.add(signFrame);

  const signFace = new THREE.Mesh(
    new THREE.PlaneGeometry(2.26, 0.66),
    new THREE.MeshStandardMaterial({
      map: signTex,
      roughness: 0.4,
      metalness: 0.1,
      emissive: '#f4b942',
      emissiveMap: signTex,
      emissiveIntensity: 0.22,
    })
  );
  signFace.position.set(0, 2.45, 0.935);
  stall.add(signFace);

  [-0.95, 0.95].forEach((bx) => {
    const bracket = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.36, 6), brassMat);
    bracket.position.set(bx, 2.86, 0.88);
    stall.add(bracket);
  });

  // Simmering brass pot
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.26, 0.34, 18), brassMat);
  pot.position.set(-0.62, 1.29, 0.34);
  pot.castShadow = true;
  stall.add(pot);

  const broth = new THREE.Mesh(
    new THREE.CircleGeometry(0.28, 16),
    new THREE.MeshStandardMaterial({
      color: '#e59a3a',
      emissive: '#b46214',
      emissiveIntensity: 0.35,
      roughness: 0.15,
    })
  );
  broth.rotation.x = -Math.PI / 2;
  broth.position.set(-0.62, 1.462, 0.34);
  stall.add(broth);

  // Stacked bowls
  [0, 1, 2].forEach((b) => {
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.09, 0.1, 14), ceramicMat);
    bowl.position.set(0.55 + (b === 2 ? 0.35 : 0), 1.17 + (b === 1 ? 0.09 : 0), 0.38);
    stall.add(bowl);
  });

  // Wooden stool
  const stoolTop = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 12), counterTopMat);
  stoolTop.position.set(0.68, 0.48, 1.38);
  stall.add(stoolTop);
  for (let l = 0; l < 4; l++) {
    const ang = (l / 4) * Math.PI * 2 + Math.PI / 4;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.02, 0.48, 6), darkWoodMat);
    leg.position.set(0.68 + Math.cos(ang) * 0.14, 0.24, 1.38 + Math.sin(ang) * 0.14);
    stall.add(leg);
  }

  // Toggleable lanterns
  const lanternMats: THREE.MeshStandardMaterial[] = [];
  const lanternLights: THREE.PointLight[] = [];
  const lanternGeo = new THREE.SphereGeometry(0.19, 14, 10);
  const lCapGeo = new THREE.CylinderGeometry(0.09, 0.1, 0.06, 10);
  const lCordGeo = new THREE.CylinderGeometry(0.01, 0.01, 0.28, 6);
  const lTasselGeo = new THREE.CylinderGeometry(0.018, 0.008, 0.18, 6);
  const tasselMat = new THREE.MeshStandardMaterial({ color: '#c94a38', roughness: 0.85 });

  [
    [-1.42, 2.25, 1.05, '#ffbe4d'],
    [1.42, 2.25, 1.05, '#ffbe4d'],
    [-0.85, 2.02, 1.05, '#ff7242'],
    [0.85, 2.02, 1.05, '#ff7242'],
  ].forEach(([lx, ly, lz, tint], i) => {
    const lg = new THREE.Group();
    lg.position.set(lx as number, ly as number, lz as number);
    const cord = new THREE.Mesh(lCordGeo, darkWoodMat);
    cord.position.y = 0.24;
    const mat = new THREE.MeshStandardMaterial({
      color: lanternsOn ? '#ffe6b3' : '#4a3d33',
      emissive: tint as string,
      emissiveIntensity: lanternsOn ? 1.8 : 0.0,
      roughness: 0.45,
    });
    const body = new THREE.Mesh(lanternGeo, mat);
    body.scale.set(1, 1.25, 1);
    const tCap = new THREE.Mesh(lCapGeo, darkWoodMat);
    tCap.position.y = 0.22;
    const bCap = new THREE.Mesh(lCapGeo, darkWoodMat);
    bCap.position.y = -0.22;
    const tassel = new THREE.Mesh(lTasselGeo, tasselMat);
    tassel.position.y = -0.34;
    lg.add(cord, body, tCap, bCap, tassel);
    stall.add(lg);
    lanternMats.push(mat);

    if (i < 2) {
      const pt = new THREE.PointLight(tint as string, lanternsOn ? 9.5 : 0, 8, 2);
      pt.position.set(lx as number, (ly as number) - 0.1, (lz as number) + 0.15);
      stall.add(pt);
      lanternLights.push(pt);
    }
  });

  // Steam particles
  const steamCount = 14;
  const steamGeo = new THREE.BufferGeometry();
  const steamPos = new Float32Array(steamCount * 3);
  for (let i = 0; i < steamCount; i++) {
    steamPos[i * 3] = -0.62 + (Math.random() - 0.5) * 0.26;
    steamPos[i * 3 + 1] = 1.5 + Math.random() * 1.1;
    steamPos[i * 3 + 2] = 0.34 + (Math.random() - 0.5) * 0.26;
  }
  steamGeo.setAttribute('position', new THREE.BufferAttribute(steamPos, 3));
  const steamPts = new THREE.Points(
    steamGeo,
    new THREE.PointsMaterial({ color: '#fff0d6', size: 0.18, transparent: true, opacity: 0.32, depthWrite: false })
  );
  stall.add(steamPts);

  const updateAppearance = (nextRoof: RoofColor, nextSign: string, nextLanterns: boolean) => {
    const nextRc = ROOF_COLOR_MAP[nextRoof];
    const nextTex = createAwningTexture(nextRc.hex, nextRc.darkHex, nextRc.trimHex);
    currentAwningTex.dispose();
    currentAwningTex = nextTex;
    awningMat.map = nextTex;
    awningMat.needsUpdate = true;

    drawSignCanvas(signCanvas, getDisplayStallName(nextSign), nextRc.trimHex);
    signTex.needsUpdate = true;

    lanternMats.forEach((m) => {
      m.emissiveIntensity = nextLanterns ? 1.85 : 0;
      m.color.setHex(nextLanterns ? 0xffe6b3 : 0x453930);
    });
    lanternLights.forEach((lt) => {
      lt.intensity = nextLanterns ? 9.5 : 0;
    });
  };

  const dispose = () => {
    currentAwningTex.dispose();
    signTex.dispose();
    steamGeo.dispose();
  };

  return {
    group: stall,
    awningMat,
    signCanvas,
    signTex,
    lanternMats,
    lanternLights,
    steamGeo,
    steamPts,
    updateAppearance,
    dispose,
  };
}
