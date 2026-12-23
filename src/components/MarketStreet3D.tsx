import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  createAwningTexture,
  createCobbleTexture,
  createWoodTexture,
  detectSoftwareWebGL,
} from '../lib/textures';

interface MarketStreet3DProps {
  /** If true, lanterns ignite one by one left-to-right over ~5 seconds. */
  animateWakeup?: boolean;
  /** Optional className for container sizing */
  className?: string;
  /** Called once as each lantern batch ignites so parent can trigger subtle warm chime */
  onLanternLit?: (litCount: number, totalCount: number) => void;
}

interface LanternRecord {
  group: THREE.Group;
  bulbMat: THREE.MeshStandardMaterial;
  light: THREE.PointLight | null;
  orderIndex: number; // left-to-right ignition order
  baseRotZ: number;
  phase: number;
}

interface WalkerRecord {
  group: THREE.Group;
  speed: number;
  dir: number;
  laneX: number;
  bobPhase: number;
}

export function MarketStreet3D({
  animateWakeup = false,
  className = '',
  onLanternLit,
}: MarketStreet3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const onLanternLitRef = useRef(onLanternLit);
  onLanternLitRef.current = onLanternLit;
  const animateWakeupRef = useRef(animateWakeup);
  animateWakeupRef.current = animateWakeup;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || 420;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const fogColor = new THREE.Color('#09191f');
    scene.background = fogColor;
    scene.fog = new THREE.FogExp2('#09191f', 0.048);

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 80);
    camera.position.set(0, 2.35, 10.6);
    camera.lookAt(0, 2.1, -6);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    // Warm/cool night market lighting (no stars, no space)
    const hemi = new THREE.HemisphereLight('#244f5c', '#2a1a10', 0.55);
    scene.add(hemi);

    const moonRim = new THREE.DirectionalLight('#6da8b5', 0.45);
    moonRim.position.set(-6, 12, -10);
    scene.add(moonRim);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const cobbleTex = createCobbleTexture(maxAniso);
    const woodTex = createWoodTexture('#4c301e', maxAniso);
    const awningRed = createAwningTexture('#b93f32', '#7d261d', '#f4b942');
    const awningTeal = createAwningTexture('#1c7c76', '#104c48', '#f0cc75');
    const awningGold = createAwningTexture('#c98e27', '#865b12', '#f7e6b5');
    const awningTextures = [awningRed, awningTeal, awningGold];

    // Cobblestone street extending into mist
    const streetGeo = new THREE.PlaneGeometry(16, 48);
    const streetMat = new THREE.MeshStandardMaterial({
      map: cobbleTex,
      roughness: 0.42,
      metalness: 0.15,
    });
    const street = new THREE.Mesh(streetGeo, streetMat);
    street.rotation.x = -Math.PI / 2;
    street.position.set(0, 0, -8);
    street.receiveShadow = true;
    scene.add(street);

    // Subtle puddle strips reflecting lantern gold
    const puddleGeo = new THREE.PlaneGeometry(1.7, 2.8);
    const puddleMat = new THREE.MeshPhysicalMaterial({
      color: '#112a32',
      roughness: 0.08,
      metalness: 0.35,
      transparent: true,
      opacity: 0.6,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    const puddlePositions = [
      [-0.7, 3.8],
      [0.9, 0.2],
      [-0.5, -4.4],
      [0.4, -9.2],
    ];
    puddlePositions.forEach(([px, pz], i) => {
      const p = new THREE.Mesh(puddleGeo, puddleMat);
      p.rotation.x = -Math.PI / 2;
      p.rotation.z = i * 0.4;
      p.position.set(px, 0.02, pz);
      scene.add(p);
    });

    // Build rows of composite wooden market stalls lining both sides
    const woodMat = new THREE.MeshStandardMaterial({
      map: woodTex,
      roughness: 0.82,
      metalness: 0.05,
    });
    const darkBeamMat = new THREE.MeshStandardMaterial({
      color: '#2d1c13',
      roughness: 0.88,
      metalness: 0.08,
    });
    const counterTopMat = new THREE.MeshStandardMaterial({
      color: '#6e472d',
      roughness: 0.55,
      metalness: 0.06,
    });
    const warmWindowMat = new THREE.MeshStandardMaterial({
      color: '#ffd076',
      emissive: '#f4a124',
      emissiveIntensity: 0.85,
      roughness: 0.4,
    });

    const postGeo = new THREE.BoxGeometry(0.16, 2.85, 0.16);
    const counterGeo = new THREE.BoxGeometry(2.6, 0.92, 1.15);
    const counterTopGeo = new THREE.BoxGeometry(2.75, 0.09, 1.32);
    const roofGeo = new THREE.BoxGeometry(3.0, 0.12, 1.9);
    const backWallGeo = new THREE.BoxGeometry(2.75, 2.6, 0.14);
    const windowGlowGeo = new THREE.PlaneGeometry(1.1, 0.65);

    const zRows = [5.2, 1.2, -2.8, -6.8, -10.8, -14.8];
    const buildingGeo = new THREE.BoxGeometry(3.2, 6.2, 3.8);
    const buildingMat = new THREE.MeshStandardMaterial({
      color: '#0e1d24',
      roughness: 0.92,
      metalness: 0.02,
    });

    zRows.forEach((zPos, rIdx) => {
      [-1, 1].forEach((side, sIdx) => {
        const stallGroup = new THREE.Group();
        stallGroup.position.set(side * 3.85, 0, zPos);
        stallGroup.rotation.y = side === -1 ? Math.PI / 2 : -Math.PI / 2;

        // Backing shopfront wall (gives cozy enclosed real-town market feel)
        const backing = new THREE.Mesh(buildingGeo, buildingMat);
        backing.position.set(0, 3.1, -2.25);
        stallGroup.add(backing);

        const upperWin = new THREE.Mesh(windowGlowGeo, warmWindowMat);
        upperWin.position.set(0, 4.1, -0.34);
        stallGroup.add(upperWin);

        const backWall = new THREE.Mesh(backWallGeo, woodMat);
        backWall.position.set(0, 1.3, -0.58);
        stallGroup.add(backWall);

        // Counter & top
        const counter = new THREE.Mesh(counterGeo, woodMat);
        counter.position.set(0, 0.46, 0.35);
        stallGroup.add(counter);

        const top = new THREE.Mesh(counterTopGeo, counterTopMat);
        top.position.set(0, 0.96, 0.38);
        stallGroup.add(top);

        // Corner posts
        [
          [-1.25, 0.85],
          [1.25, 0.85],
          [-1.25, -0.5],
          [1.25, -0.5],
        ].forEach(([px, pz]) => {
          const post = new THREE.Mesh(postGeo, darkBeamMat);
          post.position.set(px, 1.425, pz);
          stallGroup.add(post);
        });

        // Pitched striped awning
        const awnMat = new THREE.MeshStandardMaterial({
          map: awningTextures[(rIdx + sIdx) % awningTextures.length],
          roughness: 0.78,
          metalness: 0.04,
        });
        const roof = new THREE.Mesh(roofGeo, awnMat);
        roof.position.set(0, 2.75, 0.32);
        roof.rotation.x = 0.28;
        stallGroup.add(roof);

        scene.add(stallGroup);
      });
    });

    // Overhead wooden archways spanning the street
    const archBeamGeo = new THREE.BoxGeometry(7.2, 0.22, 0.22);
    const archPillarGeo = new THREE.BoxGeometry(0.28, 4.6, 0.28);
    [2.8, -5.0, -13.0].forEach((az) => {
      const arch = new THREE.Group();
      arch.position.set(0, 0, az);
      const leftP = new THREE.Mesh(archPillarGeo, darkBeamMat);
      leftP.position.set(-3.3, 2.3, 0);
      const rightP = new THREE.Mesh(archPillarGeo, darkBeamMat);
      rightP.position.set(3.3, 2.3, 0);
      const beam = new THREE.Mesh(archBeamGeo, darkBeamMat);
      beam.position.set(0, 4.5, 0);
      arch.add(leftP, rightP, beam);
      scene.add(arch);
    });

    // Far horizon market gate (prevents empty void feel)
    const gate = new THREE.Mesh(new THREE.BoxGeometry(8, 5.2, 0.4), buildingMat);
    gate.position.set(0, 2.6, -21);
    scene.add(gate);
    const gateGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(3.8, 2.6),
      new THREE.MeshBasicMaterial({ color: '#f4b942', transparent: true, opacity: 0.14 })
    );
    gateGlow.position.set(0, 1.8, -20.75);
    scene.add(gateGlow);

    // Stringed paper lanterns lighting up LEFT TO RIGHT!
    const lanterns: LanternRecord[] = [];
    const lanternBodyGeo = new THREE.SphereGeometry(0.24, 14, 10);
    const capGeo = new THREE.CylinderGeometry(0.11, 0.13, 0.08, 10);
    const cordGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.42, 6);
    const tasselGeo = new THREE.CylinderGeometry(0.02, 0.008, 0.22, 6);
    const capMat = new THREE.MeshStandardMaterial({ color: '#2b1810', roughness: 0.5, metalness: 0.4 });
    const tasselMat = new THREE.MeshStandardMaterial({ color: '#c94a38', roughness: 0.85 });
    const wireMat = new THREE.MeshBasicMaterial({ color: '#1b1a18' });

    const stringZs = [6.2, 2.2, -1.8, -5.8, -9.8, -13.8];
    const xs = [-2.55, -1.7, -0.85, 0, 0.85, 1.7, 2.55];

    stringZs.forEach((sz, rowIdx) => {
      // Catenary cable
      const curvePts: THREE.Vector3[] = [];
      for (let i = 0; i <= 10; i++) {
        const t = i / 10;
        const x = THREE.MathUtils.lerp(-3.2, 3.2, t);
        const sag = Math.sin(t * Math.PI) * 0.65;
        curvePts.push(new THREE.Vector3(x, 4.45 - sag, sz));
      }
      const wireGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(curvePts), 16, 0.016, 5, false);
      scene.add(new THREE.Mesh(wireGeo, wireMat));

      xs.forEach((lx, colIdx) => {
        const t = (lx + 3.2) / 6.4;
        const wireY = 4.45 - Math.sin(t * Math.PI) * 0.65;
        const lg = new THREE.Group();
        lg.position.set(lx, wireY, sz);

        const cord = new THREE.Mesh(cordGeo, wireMat);
        cord.position.y = -0.21;
        lg.add(cord);

        const tint = (rowIdx + colIdx) % 3 === 0 ? '#ff6a3c' : '#ffcf66';
        const bulbMat = new THREE.MeshStandardMaterial({
          color: '#3a2b20',
          emissive: tint,
          emissiveIntensity: animateWakeupRef.current ? 0.0 : 1.75,
          roughness: 0.45,
        });
        const body = new THREE.Mesh(lanternBodyGeo, bulbMat);
        body.scale.set(1, 1.28, 1);
        body.position.y = -0.62;
        lg.add(body);

        const topCap = new THREE.Mesh(capGeo, capMat);
        topCap.position.y = -0.34;
        const botCap = new THREE.Mesh(capGeo, capMat);
        botCap.position.y = -0.9;
        const tassel = new THREE.Mesh(tasselGeo, tasselMat);
        tassel.position.y = -1.04;
        lg.add(topCap, botCap, tassel);

        // Selective warm PointLights so mobile GPU stays buttery fast
        let light: THREE.PointLight | null = null;
        if (rowIdx < 3 && (colIdx === 1 || colIdx === 3 || colIdx === 5)) {
          light = new THREE.PointLight(tint, animateWakeupRef.current ? 0 : 7.5, 9.5, 2);
          light.position.y = -0.65;
          lg.add(light);
        }

        scene.add(lg);
        lanterns.push({
          group: lg,
          bulbMat,
          light,
          orderIndex: colIdx, // Left to right ignition!
          baseRotZ: 0,
          phase: rowIdx * 0.9 + colIdx * 0.65,
        });
      });
    });

    // Warm silhouetted market walkers strolling gently in the distance
    const walkers: WalkerRecord[] = [];
    const cloakMat = new THREE.MeshStandardMaterial({ color: '#14242b', roughness: 0.9 });
    const headMat = new THREE.MeshStandardMaterial({ color: '#223137', roughness: 0.85 });
    const torsoGeo = new THREE.CylinderGeometry(0.18, 0.28, 1.05, 8);
    const headGeo = new THREE.SphereGeometry(0.16, 10, 8);

    [
      { x: -1.15, z: -2.0, dir: -1, speed: 0.55 },
      { x: 1.05, z: -5.4, dir: 1, speed: 0.45 },
      { x: -0.35, z: -9.5, dir: -1, speed: 0.38 },
      { x: 1.4, z: 1.6, dir: -1, speed: 0.42 },
    ].forEach((w, idx) => {
      const wg = new THREE.Group();
      const torso = new THREE.Mesh(torsoGeo, cloakMat);
      torso.position.y = 0.65;
      const head = new THREE.Mesh(headGeo, headMat);
      head.position.y = 1.38;
      wg.add(torso, head);
      wg.position.set(w.x, 0, w.z);
      scene.add(wg);
      walkers.push({ group: wg, speed: w.speed, dir: w.dir, laneX: w.x, bobPhase: idx * 1.4 });
    });

    // Rising gentle steam wisps from street food stalls
    const steamCount = 28;
    const steamGeo = new THREE.BufferGeometry();
    const steamPositions = new Float32Array(steamCount * 3);
    const steamSpeeds = new Float32Array(steamCount);
    for (let i = 0; i < steamCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      steamPositions[i * 3] = side * (2.4 + Math.random() * 0.6);
      steamPositions[i * 3 + 1] = 1.05 + Math.random() * 2.2;
      steamPositions[i * 3 + 2] = 5.5 - Math.random() * 18;
      steamSpeeds[i] = 0.35 + Math.random() * 0.4;
    }
    steamGeo.setAttribute('position', new THREE.BufferAttribute(steamPositions, 3));
    const steamMat = new THREE.PointsMaterial({
      color: '#ffe6b8',
      size: 0.32,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    });
    const steamPoints = new THREE.Points(steamGeo, steamMat);
    scene.add(steamPoints);

    // Handle WebGL context loss safely
    const onLost = (e: Event) => {
      e.preventDefault();
    };
    renderer.domElement.addEventListener('webglcontextlost', onLost, false);

    // Resize observer
    const resizeObserver = new ResizeObserver(() => {
      const nw = container.clientWidth || window.innerWidth;
      const nh = container.clientHeight || 420;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    });
    resizeObserver.observe(container);

    // Animation loop with software WebGL pacing
    let frameId = 0;
    let disposed = false;
    let lastLitCols = animateWakeupRef.current ? 0 : xs.length;
    const clock = new THREE.Clock();
    const startTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed) {
          gl.deleteSync(sync);
          return;
        }
        const status = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.08);
      const elapsed = (performance.now() - startTime) / 1000;

      // Gentle camera dolly gliding forward down the midnight market street
      const camZ = animateWakeupRef.current
        ? 10.6 - Math.min(elapsed * 0.42, 2.4)
        : 9.8 + Math.sin(elapsed * 0.25) * 0.6;
      const camX = Math.sin(elapsed * 0.32) * 0.45;
      camera.position.set(camX, 2.35 + Math.sin(elapsed * 0.4) * 0.06, camZ);
      camera.lookAt(0, 2.1, -6);

      // Left-to-right lantern ignition wave
      let litColsNow = 0;
      lanterns.forEach((l) => {
        const triggerTime = l.orderIndex * 0.65 + 0.35;
        let intensity = 1;
        if (animateWakeupRef.current) {
          intensity = THREE.MathUtils.clamp((elapsed - triggerTime) / 0.55, 0, 1);
        }
        if (intensity > 0.3 && l.orderIndex + 1 > litColsNow) {
          litColsNow = l.orderIndex + 1;
        }
        const flicker = 0.94 + Math.sin(elapsed * 3.1 + l.phase) * 0.06;
        l.bulbMat.emissiveIntensity = intensity * 1.95 * flicker;
        l.bulbMat.color.setHex(intensity > 0.2 ? 0xffe4aa : 0x2c2019);
        if (l.light) {
          l.light.intensity = intensity * 8.5 * flicker;
        }
        l.group.rotation.z = Math.sin(elapsed * 1.35 + l.phase) * 0.055;
      });

      if (animateWakeupRef.current && litColsNow > lastLitCols) {
        lastLitCols = litColsNow;
        onLanternLitRef.current?.(litColsNow, xs.length);
      }

      // Gently animate walkers
      walkers.forEach((w) => {
        w.group.position.z += w.dir * w.speed * dt;
        if (w.group.position.z < -15) w.group.position.z = 6;
        if (w.group.position.z > 7) w.group.position.z = -14;
        w.group.position.y = Math.abs(Math.sin(elapsed * 4.2 + w.bobPhase)) * 0.04;
      });

      // Gently drift steam up
      const posArr = steamGeo.attributes.position.array as Float32Array;
      for (let i = 0; i < steamCount; i++) {
        posArr[i * 3 + 1] += steamSpeeds[i] * dt;
        if (posArr[i * 3 + 1] > 3.6) {
          posArr[i * 3 + 1] = 1.05;
        }
      }
      steamGeo.attributes.position.needsUpdate = true;

      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', onLost);
      envTex.dispose();
      cobbleTex.dispose();
      woodTex.dispose();
      awningTextures.forEach((t) => t.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      className={`relative w-full h-full overflow-hidden bg-[#081418] ${className}`}
      aria-label="3D Midnight Market street with warm hanging paper lanterns"
    />
  );
}
