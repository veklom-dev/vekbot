/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Sovereign Perimeter 3D Viewport (VeklomAuthorityGate + Gnosis Safe + Containment Force Field)
 *
 * Implements:
 * - Software-WebGL guard (isSoftwareGl) with afterDraw() fenceSync pacing
 * - Composite 3-12 part procedural THREE.Group meshes grounded flush on y = 0
 * - Studio RoomEnvironment PBR reflections + warm key / cool hemisphere lighting + FogExp2
 * - Explicit WebGL context teardown (WEBGL_lose_context) on unmount to prevent 8-16 context exhaustion
 * - Zero-CPU suspension when minimized or flipped to Slot B
 */

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { simulationEngine } from '../../core/simulationEngine';

interface SovereignPerimeter3DProps {
  heightClass?: string;
  suspended?: boolean;
  fullStage?: boolean;
  onSelectNode?: (node: { name: string; type: string; address: string; status: string; desc: string } | null) => void;
}

const _tmpVec = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export const SovereignPerimeter3D: React.FC<SovereignPerimeter3DProps> = ({
  heightClass = 'h-[260px]',
  suspended = false,
  fullStage = false,
  onSelectNode,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const suspendedRef = useRef(suspended);
  const onSelectRef = useRef(onSelectNode);
  const [webglError, setWebglError] = useState(false);

  suspendedRef.current = suspended;
  onSelectRef.current = onSelectNode;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const width = Math.max(240, container.clientWidth);
    const height = Math.max(180, container.clientHeight);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(true);
      return;
    }

    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.replaceChildren(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x060d0b);
    scene.fog = new THREE.FogExp2(0x060d0b, fullStage ? 0.052 : 0.058);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(fullStage ? 0.8 : 0.5, fullStage ? 6.2 : 5.4, fullStage ? 12.2 : 10.8);

    // Studio Environment Reflection (mandatory for metallic PBR fidelity)
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    // Warm key + cool hemisphere fill + rim light
    const keyLight = new THREE.DirectionalLight(0xfff1dc, 2.2);
    keyLight.position.set(6, 11, 7);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.left = -8;
      keyLight.shadow.camera.right = 8;
      keyLight.shadow.camera.top = 8;
      keyLight.shadow.camera.bottom = -8;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const hemiLight = new THREE.HemisphereLight(0x6ee7b7, 0x0b1620, 1.05);
    scene.add(hemiLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.4);
    rimLight.position.set(-7, 5, -6);
    scene.add(rimLight);

    // Architectural ground plane + offset grid (no Z-fighting, melts into horizon fog)
    const floorGeo = new THREE.CircleGeometry(34, 48);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x07110e,
      roughness: 0.92,
      metalness: 0.08,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0;
    floor.receiveShadow = !isSoftwareGl;
    scene.add(floor);

    const gridHelper = new THREE.GridHelper(34, 34, 0x164e3e, 0x0b211c);
    gridHelper.position.y = 0.02;
    scene.add(gridHelper);

    // Shared soft contact shadow disc texture
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 64;
    shadowCanvas.height = 64;
    const sCtx = shadowCanvas.getContext('2d');
    if (sCtx) {
      const grad = sCtx.createRadialGradient(32, 32, 4, 32, 32, 30);
      grad.addColorStop(0, 'rgba(0,0,0,0.65)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      sCtx.fillStyle = grad;
      sCtx.fillRect(0, 0, 64, 64);
    }
    const shadowTex = new THREE.CanvasTexture(shadowCanvas);
    const makeContactShadow = (radius: number) => {
      const m = new THREE.Mesh(
        new THREE.CircleGeometry(radius, 24),
        new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0.55, depthWrite: false })
      );
      m.rotation.x = -Math.PI / 2;
      m.position.y = 0.015;
      return m;
    };

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI / 2 - 0.08;
    controls.minDistance = 5;
    controls.maxDistance = 24;
    controls.target.set(0.6, 1.3, -0.6);
    controls.update();

    const interactables: THREE.Object3D[] = [];

    // 1. Composite Gnosis Safe Core Treasury (5 parts, grounded at y=0)
    const safeGroup = new THREE.Group();
    safeGroup.userData = {
      name: 'Gnosis Safe Core Treasury',
      type: 'Zone 1 Smart Account Multi-Sig',
      address: '0x2901B6d42...GnosisSafeBase',
      status: 'IMMUTABLE_LOCKED',
      desc: 'Clamped with ERC-7579 VeklomAuthorityGate. Holds $3.89M institutional reserve.',
    };
    safeGroup.add(makeContactShadow(1.85));
    const safePlinth = new THREE.Mesh(
      new THREE.CylinderGeometry(1.4, 1.55, 0.28, 32),
      new THREE.MeshStandardMaterial({ color: 0x111c21, roughness: 0.72, metalness: 0.35 })
    );
    safePlinth.position.y = 0.14;
    safeGroup.add(safePlinth);
    const safeBody = new THREE.Mesh(
      new THREE.BoxGeometry(1.45, 1.5, 1.45),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.28, metalness: 0.85 })
    );
    safeBody.position.y = 1.03;
    safeBody.castShadow = !isSoftwareGl;
    safeGroup.add(safeBody);
    const safeCap = new THREE.Mesh(
      new THREE.BoxGeometry(1.56, 0.14, 1.56),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.22, metalness: 0.9 })
    );
    safeCap.position.y = 1.82;
    safeGroup.add(safeCap);
    const safeWheel = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.075, 16, 32),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.15, metalness: 0.95 })
    );
    safeWheel.position.set(0, 1.05, 0.76);
    safeGroup.add(safeWheel);
    safeGroup.position.set(-2.3, 0, 0.4);
    scene.add(safeGroup);
    interactables.push(safeGroup);

    // 2. Composite VeklomAuthorityGate.sol Inline Gate (5 parts)
    const gateGroup = new THREE.Group();
    gateGroup.userData = {
      name: 'VeklomAuthorityGate.sol',
      type: 'ERC-7579 Law 0 Execution Sink',
      address: '0x833589fcd6edb6e08f4c7c32d4f71b54bda02913',
      status: 'INLINE_ARMED (ΔC ≡ 0)',
      desc: 'Inline bytecode gate enforcing $500 daily / $150 per-tx caps and IEEE 2874 boundary.',
    };
    gateGroup.add(makeContactShadow(1.65));
    const gateBase = new THREE.Mesh(
      new THREE.CylinderGeometry(1.15, 1.25, 0.18, 24),
      new THREE.MeshStandardMaterial({ color: 0x0d211b, roughness: 0.7, metalness: 0.3 })
    );
    gateBase.position.y = 0.09;
    gateGroup.add(gateBase);
    const pylonMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x047857,
      emissiveIntensity: 0.55,
      roughness: 0.22,
      metalness: 0.85,
    });
    const pylonL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.35, 0.9), pylonMat);
    pylonL.position.set(-0.68, 1.35, 0);
    gateGroup.add(pylonL);
    const pylonR = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.35, 0.9), pylonMat);
    pylonR.position.set(0.68, 1.35, 0);
    gateGroup.add(pylonR);
    const gateArch = new THREE.Mesh(
      new THREE.BoxGeometry(1.68, 0.22, 0.96),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.8 })
    );
    gateArch.position.y = 2.6;
    gateGroup.add(gateArch);
    const laserBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.055, 2.2, 16),
      new THREE.MeshBasicMaterial({ color: 0x34d399 })
    );
    laserBeam.position.y = 1.32;
    gateGroup.add(laserBeam);
    gateGroup.position.set(0.8, 0, -0.5);
    scene.add(gateGroup);
    interactables.push(gateGroup);

    // 3. Composite Morpho Prime USDC Yield Sink (4 parts)
    const morphoGroup = new THREE.Group();
    morphoGroup.userData = {
      name: 'Morpho Prime USDC Vault',
      type: 'Authorized Destination Sink',
      address: '0xBBBBBbbBBb9cC5e90e3b3Af64bdAF63C379904EB',
      status: 'ALLOWLIST_VERIFIED',
      desc: 'Base L2 isolated lending sink. Verified target for autonomous rebalancing.',
    };
    morphoGroup.add(makeContactShadow(1.55));
    const mBase = new THREE.Mesh(
      new THREE.CylinderGeometry(1.15, 1.3, 0.24, 24),
      new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.55, metalness: 0.55 })
    );
    mBase.position.y = 0.12;
    morphoGroup.add(mBase);
    const mShell = new THREE.Mesh(
      new THREE.CylinderGeometry(0.76, 0.76, 1.85, 24),
      new THREE.MeshPhysicalMaterial({
        color: 0x38bdf8,
        roughness: 0.12,
        metalness: 0.1,
        transmission: isSoftwareGl ? 0 : 0.78,
        transparent: true,
        opacity: isSoftwareGl ? 0.36 : 0.92,
        depthWrite: false,
      })
    );
    mShell.position.y = 1.16;
    morphoGroup.add(mShell);
    const mCore = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.38, 0),
      new THREE.MeshStandardMaterial({
        color: 0x7dd3fc,
        emissive: 0x0284c7,
        emissiveIntensity: 1.1,
        roughness: 0.2,
        metalness: 0.7,
      })
    );
    mCore.position.y = 1.16;
    morphoGroup.add(mCore);
    morphoGroup.position.set(3.8, 0, -1.6);
    scene.add(morphoGroup);
    interactables.push(morphoGroup);

    // 4. Autonomous Agent Runner (3 parts)
    const agentGroup = new THREE.Group();
    agentGroup.userData = {
      name: 'Autonomous AI Agent Node',
      type: 'Ephemeral Capability Lease Runner',
      address: '0x7e81...ephemeral_fsm_key',
      status: 'GUARDED_EXECUTION',
      desc: 'Bound by Smart Allowance caps and 90s TTL session key.',
    };
    const agentOrb = new THREE.Mesh(
      new THREE.SphereGeometry(0.38, 24, 24),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.9,
        roughness: 0.18,
        metalness: 0.85,
      })
    );
    agentGroup.add(agentOrb);
    const agentRingA = new THREE.Mesh(
      new THREE.TorusGeometry(0.56, 0.03, 12, 28),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.25, metalness: 0.9 })
    );
    agentGroup.add(agentRingA);
    const agentRingB = new THREE.Mesh(
      new THREE.TorusGeometry(0.68, 0.02, 12, 28),
      new THREE.MeshBasicMaterial({ color: 0x34d399 })
    );
    agentRingB.rotation.x = Math.PI / 2;
    agentGroup.add(agentRingB);
    agentGroup.position.set(-0.6, 1.4, 0.1);
    scene.add(agentGroup);
    interactables.push(agentGroup);

    // Intention Spline Tube (Safe -> Gate -> Morpho)
    const routeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-2.3, 1.2, 0.4),
      new THREE.Vector3(-0.7, 2.0, 0.1),
      new THREE.Vector3(0.8, 1.4, -0.5),
      new THREE.Vector3(2.3, 1.8, -1.0),
      new THREE.Vector3(3.8, 1.2, -1.6),
    ]);
    const tubeMat = new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.65,
    });
    const tubeMesh = new THREE.Mesh(new THREE.TubeGeometry(routeCurve, 36, 0.038, 8, false), tubeMat);
    scene.add(tubeMesh);

    // 5. IEEE 2874 Sovereign Containment Force Field (Custom Fresnel Shader)
    const shieldUniforms = {
      uTime: { value: 0 },
      uThreat: { value: 0 },
      uSafeColor: { value: new THREE.Color(0x10b981) },
      uAlertColor: { value: new THREE.Color(0xef4444) },
    };

    const shieldMat = new THREE.ShaderMaterial({
      uniforms: shieldUniforms,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      vertexShader: `
        uniform float uTime;
        uniform float uThreat;
        varying vec3 vNormal;
        varying vec3 vViewPos;
        varying vec3 vPos;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vViewPos = -mv.xyz;
          vPos = position;
          float ripple = sin(position.y * 4.0 + uTime * (3.0 + uThreat * 10.0)) * 0.04 * (0.25 + uThreat * 0.75);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position + normal * ripple, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uThreat;
        uniform vec3 uSafeColor;
        uniform vec3 uAlertColor;
        varying vec3 vNormal;
        varying vec3 vViewPos;
        varying vec3 vPos;
        void main() {
          vec3 n = normalize(vNormal);
          vec3 v = normalize(vViewPos);
          float fresnel = pow(1.0 - max(dot(n, v), 0.0), 2.4);
          float grid = smoothstep(0.78, 1.0, sin(vPos.y * 12.0 - uTime * 2.2) * cos(vPos.x * 12.0) * 0.5 + 0.5);
          vec3 col = mix(uSafeColor, uAlertColor, uThreat);
          float alpha = clamp(fresnel * 0.45 + grid * (0.14 + uThreat * 0.25) + uThreat * 0.18, 0.03, 0.75);
          gl_FragColor = vec4(col * (1.2 + fresnel * 0.9), alpha);
        }
      `,
    });

    const shieldGeo = new THREE.SphereGeometry(2.35, 36, 36);
    const shieldMesh = new THREE.Mesh(shieldGeo, shieldMat);
    shieldMesh.position.set(0.8, 1.45, -0.5);
    shieldMesh.renderOrder = 2;
    scene.add(shieldMesh);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Raycaster on dedicated interactables array
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const onPointerDown = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(interactables, true);
      if (hits.length > 0) {
        let obj: THREE.Object3D | null = hits[0].object;
        while (obj && !obj.userData?.name && obj.parent) obj = obj.parent;
        if (obj?.userData?.name && onSelectRef.current) {
          onSelectRef.current(obj.userData as any);
        }
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);

    // WebGL context loss safety handler
    const onContextLost = (e: Event) => {
      e.preventDefault();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    // Software-WebGL fenceSync pacing so headless Chromium never stalls
    let frameId = 0;
    let disposed = false;
    const startTimeMs = performance.now();
    let lastTimeMs = startTimeMs;

    const afterDraw = (cb: () => void) => {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const st = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
          if (st === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 8);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 90);
          }
        };
        frameId = window.setTimeout(poll, 8);
      } else {
        frameId = window.setTimeout(cb, 100);
      }
    };

    const tick = () => {
      if (disposed) return;
      if (suspendedRef.current) {
        lastTimeMs = performance.now();
        frameId = window.setTimeout(tick, 220);
        return;
      }

      const nowMs = performance.now();
      const dt = Math.min(Math.max((nowMs - lastTimeMs) / 1000, 0.001), 0.1);
      lastTimeMs = nowMs;
      const elapsed = (nowMs - startTimeMs) / 1000;
      const sim = simulationEngine.getState();

      shieldUniforms.uTime.value = elapsed;
      shieldUniforms.uThreat.value = THREE.MathUtils.damp(
        shieldUniforms.uThreat.value,
        sim.threatLevel,
        6,
        dt
      );

      const targetScale = sim.isSimulatingOverspend ? 0.68 : 1.0;
      const nextScale = THREE.MathUtils.damp(shieldMesh.scale.x, targetScale, 6, dt);
      shieldMesh.scale.setScalar(nextScale);

      // Update spline color on breach or estop
      tubeMat.color.setHex(sim.isSimulatingOverspend || sim.estopActive ? 0xef4444 : 0x34d399);

      // Smoothly move agent orb along the route curve
      const progress = sim.estopActive
        ? 0.48
        : sim.isSimulatingOverspend
        ? 0.5
        : (elapsed * 0.22) % 1;
      routeCurve.getPointAt(progress, _tmpVec);
      agentGroup.position.lerp(_tmpVec, Math.min(1, dt * 8));

      agentRingA.rotation.x = elapsed * 1.8;
      agentRingA.rotation.y = elapsed * 1.2;
      agentRingB.rotation.z = -elapsed * 1.4;
      mCore.rotation.y = elapsed * 1.1;
      mCore.rotation.x = elapsed * 0.6;

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    const resizeObs = new ResizeObserver(() => {
      if (disposed || !container) return;
      const w = Math.max(240, container.clientWidth);
      const h = Math.max(180, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObs.observe(container);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObs.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      controls.dispose();
      envTex.dispose();
      shadowTex.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      shieldGeo.dispose();
      shieldMat.dispose();
      const gl = renderer.getContext();
      renderer.dispose();
      // Blueprint §3.2: Explicitly release WebGL context to prevent 8-16 browser cap exhaustion
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
    };
  }, [fullStage]);

  if (webglError) {
    return (
      <div className={`w-full ${heightClass} flex items-center justify-center bg-black/40 text-xs text-slate-400 font-mono`}>
        3D Perimeter Fallback — Law 0 Gate Active (ΔC ≡ 0)
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      data-testid="sovereign-perimeter-canvas"
      className={`w-full ${heightClass} relative overflow-hidden cursor-grab active:cursor-grabbing`}
    />
  );
};
