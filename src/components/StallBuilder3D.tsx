// WAVELORD MIDNIGHT MARKET - Reusable Director Studio - Free, No Login, No Server - Inspired by @syntaix.ai
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoofColor, TimeOfDay } from '../types';
import {
  createCobbleTexture,
  createContactShadowTexture,
  createWoodTexture,
  detectSoftwareWebGL,
} from '../lib/textures';
import { StallHandle, makeStall } from '../lib/makeStall';
import { FallbackStall2D } from './FallbackStall2D';

interface StallBuilder3DProps {
  roofColor: RoofColor;
  signText: string;
  lanternsOn: boolean;
  timeOfDay?: TimeOfDay;
  focusSign?: boolean;
  onInteract?: () => void;
  className?: string;
}

export function StallBuilder3D({
  roofColor,
  signText,
  lanternsOn,
  timeOfDay = 'midnight',
  focusSign = false,
  onInteract,
  className = '',
}: StallBuilder3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);
  const onInteractRef = useRef(onInteract);
  onInteractRef.current = onInteract;

  const sceneRefs = useRef<{
    stallHandle?: StallHandle;
    scene?: THREE.Scene;
    hemi?: THREE.HemisphereLight;
    keyLight?: THREE.DirectionalLight;
    rimLight?: THREE.DirectionalLight;
    camTargetPos?: THREE.Vector3;
    lookTargetPos?: THREE.Vector3;
    lanternsOn?: boolean;
    focusSign?: boolean;
  }>({});

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = container.clientWidth || 360;
    const height = container.clientHeight || 300;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.touchAction = 'none';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(timeOfDay === 'dawn' ? '#3d5868' : '#09191f');
    scene.fog = new THREE.FogExp2(timeOfDay === 'dawn' ? '#6a6560' : '#09191f', 0.055);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 50);
    if (focusSign) {
      camera.position.set(0.15, 2.75, 4.1);
    } else {
      camera.position.set(3.2, 2.65, 5.4);
    }

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.enableRotate = true;
    controls.enableZoom = true;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 2.6;
    controls.maxDistance = 8.5;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.minPolarAngle = Math.PI * 0.2;
    controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_ROTATE,
    };
    controls.target.set(0, focusSign ? 2.45 : 1.55, 0.15);
    controls.update();

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const hemi = new THREE.HemisphereLight('#356775', '#2a1b12', 0.65);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#ffd79a', 1.6);
    keyLight.position.set(4.5, 6.2, 4.5);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -4;
    keyLight.shadow.camera.right = 4;
    keyLight.shadow.camera.top = 4;
    keyLight.shadow.camera.bottom = -4;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#4ba09d', 0.75);
    rimLight.position.set(-4, 3.5, -4);
    scene.add(rimLight);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const cobbleTex = createCobbleTexture(maxAniso);
    const woodTex = createWoodTexture('#593824', maxAniso);
    const shadowTex = createContactShadowTexture();

    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(10, 36),
      new THREE.MeshStandardMaterial({ map: cobbleTex, roughness: 0.48, metalness: 0.12 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const contact = new THREE.Mesh(
      new THREE.PlaneGeometry(4.4, 3.4),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.7 })
    );
    contact.rotation.x = -Math.PI / 2;
    contact.position.y = 0.015;
    scene.add(contact);

    // Reusable makeStall() factory
    const stallHandle = makeStall(roofColor, signText, lanternsOn, woodTex, maxAniso);
    scene.add(stallHandle.group);

    let frameId = 0;
    let disposed = false;
    let userDragging = false;
    let lowFpsMode = false;
    let frameSamples = 0;
    let accumSec = 0;

    const onControlStart = () => {
      userDragging = true;
      sceneRefs.current.camTargetPos = undefined;
      onInteractRef.current?.();
    };
    controls.addEventListener('start', onControlStart);

    const onLost = (e: Event) => {
      e.preventDefault();
      setWebglFailed(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onLost, false);

    const resizeObserver = new ResizeObserver(() => {
      const nw = container.clientWidth || 360;
      const nh = container.clientHeight || 300;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    });
    resizeObserver.observe(container);

    const clock = new THREE.Clock();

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
        if (gl.getSyncParameter(sync, gl.SYNC_STATUS) === gl.UNSIGNALED) {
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
      const dt = Math.min(clock.getDelta(), 0.12);
      const t = clock.elapsedTime;

      // Auto-reduce particles on low-end phones if FPS drops below 20
      frameSamples += 1;
      accumSec += dt;
      if (frameSamples >= 30) {
        const avgFps = frameSamples / Math.max(0.01, accumSec);
        if (avgFps < 20 && !lowFpsMode) {
          lowFpsMode = true;
          stallHandle.steamPts.visible = false;
        }
        frameSamples = 0;
        accumSec = 0;
      }

      if (!lowFpsMode) {
        const arr = stallHandle.steamGeo.attributes.position.array as Float32Array;
        const count = arr.length / 3;
        for (let i = 0; i < count; i++) {
          arr[i * 3 + 1] += dt * 0.42;
          arr[i * 3] += Math.sin(t * 2 + i) * dt * 0.04;
          if (arr[i * 3 + 1] > 2.65) {
            arr[i * 3 + 1] = 1.5;
            arr[i * 3] = -0.62 + (Math.random() - 0.5) * 0.22;
          }
        }
        stallHandle.steamGeo.attributes.position.needsUpdate = true;
      }

      const active = Boolean(sceneRefs.current.lanternsOn);
      stallHandle.lanternMats.forEach((m, idx) => {
        const flicker = 0.94 + Math.sin(t * 3.5 + idx * 1.1) * 0.06;
        m.emissiveIntensity = active ? 1.85 * flicker : 0;
      });
      stallHandle.lanternLights.forEach((lt, idx) => {
        const flicker = 0.94 + Math.sin(t * 3.5 + idx * 1.5) * 0.06;
        lt.intensity = active ? 9.5 * flicker : 0;
      });

      if (!userDragging && !sceneRefs.current.focusSign) {
        stallHandle.group.rotation.y = Math.sin(t * 0.38) * 0.14;
      } else if (sceneRefs.current.focusSign) {
        stallHandle.group.rotation.y = THREE.MathUtils.damp(stallHandle.group.rotation.y, 0, 5, dt);
      }

      if (sceneRefs.current.camTargetPos && sceneRefs.current.lookTargetPos) {
        camera.position.lerp(sceneRefs.current.camTargetPos, 1 - Math.exp(-5 * dt));
        controls.target.lerp(sceneRefs.current.lookTargetPos, 1 - Math.exp(-5 * dt));
        if (camera.position.distanceTo(sceneRefs.current.camTargetPos) < 0.03) {
          sceneRefs.current.camTargetPos = undefined;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    sceneRefs.current = {
      stallHandle,
      scene,
      hemi,
      keyLight,
      rimLight,
      lanternsOn,
      focusSign,
    };

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', onLost);
      envTex.dispose();
      cobbleTex.dispose();
      woodTex.dispose();
      shadowTex.dispose();
      stallHandle.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Reactive live updates (roof, sign, lanterns, Midnight/Dawn lighting)
  useEffect(() => {
    const refs = sceneRefs.current;
    refs.lanternsOn = lanternsOn;
    refs.focusSign = focusSign;
    refs.stallHandle?.updateAppearance(roofColor, signText, lanternsOn);

    if (refs.scene && refs.hemi && refs.keyLight && refs.rimLight) {
      if (timeOfDay === 'dawn') {
        refs.scene.background = new THREE.Color('#3b5a6c');
        refs.scene.fog = new THREE.FogExp2('#8c796c', 0.048);
        refs.hemi.color.set('#e8c8a0');
        refs.hemi.groundColor.set('#3d3228');
        refs.hemi.intensity = 1.05;
        refs.keyLight.color.set('#ffe4b8');
        refs.keyLight.intensity = 2.0;
        refs.rimLight.color.set('#f4a672');
        refs.rimLight.intensity = 1.1;
      } else {
        refs.scene.background = new THREE.Color('#09191f');
        refs.scene.fog = new THREE.FogExp2('#09191f', 0.055);
        refs.hemi.color.set('#356775');
        refs.hemi.groundColor.set('#2a1b12');
        refs.hemi.intensity = 0.65;
        refs.keyLight.color.set('#ffd79a');
        refs.keyLight.intensity = 1.6;
        refs.rimLight.color.set('#4ba09d');
        refs.rimLight.intensity = 0.75;
      }
    }

    if (focusSign) {
      refs.camTargetPos = new THREE.Vector3(0.05, 2.55, 3.8);
      refs.lookTargetPos = new THREE.Vector3(0, 2.42, 0.85);
    }
  }, [roofColor, signText, lanternsOn, timeOfDay, focusSign]);

  if (webglFailed) {
    return (
      <FallbackStall2D
        roofColor={roofColor}
        signText={signText}
        lanternsOn={lanternsOn}
        timeOfDay={timeOfDay}
        className={className}
      />
    );
  }

  return (
    <div
      ref={mountRef}
      className={`relative w-full h-full overflow-hidden bg-[#081418] touch-none ${className}`}
      aria-label="Interactive 3D food stall preview"
    />
  );
}

export default StallBuilder3D;
