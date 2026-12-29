/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * 3D Spatial Security Cockpit / Execution Topography
 * Layers:
 *  1. Intention Layer: 3D Spline Pipelines representing LLM cognitive reasoning routes
 *  2. Execution Layer: Procedural Structural Sinks (Gnosis Safe, Morpho Vault, Aerodrome Pool, Veklom Gate)
 *  3. Containment Shield: Dynamic GLSL Fresnel & vertex displacement shader guarding the execution perimeter
 */

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { simulationEngine, SimulationState } from '../../core/simulationEngine';
import { ShieldAlert, Zap, Radio, Lock, Eye, AlertOctagon, RotateCcw } from 'lucide-react';

interface SpatialSceneProps {
  onBackToRaceway?: () => void;
}

export const SpatialScene: React.FC<SpatialSceneProps> = ({ onBackToRaceway }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [selectedNode, setSelectedNode] = useState<{ name: string; type: string; address: string; status: string; desc: string } | null>(null);
  const [cameraPreset, setCameraPreset] = useState<'orbit' | 'top' | 'vault' | 'containment'>('orbit');
  const [hudCollapsed, setHudCollapsed] = useState<boolean>(false);
  const [simState, setSimState] = useState<SimulationState>(simulationEngine.getState());

  useEffect(() => {
    const unsub = simulationEngine.subscribe((s) => setSimState({ ...s }));
    return unsub;
  }, []);

  useEffect(() => {
    if (!containerRef.current) return;

    // Detect software WebGL
    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = containerRef.current.clientWidth;
    const height = containerRef.current.clientHeight;

    // Scene & Camera
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x060913);
    scene.fog = new THREE.FogExp2(0x060913, 0.04);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 7, 14);

    // Renderer
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    containerRef.current.replaceChildren(renderer.domElement);

    // Studio Environment
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    // Lighting
    const keyLight = new THREE.DirectionalLight(0xe0f2fe, 2.5);
    keyLight.position.set(6, 12, 8);
    keyLight.castShadow = !isSoftwareGl;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.8);
    rimLight.position.set(-8, 6, -6);
    scene.add(rimLight);

    const hemiLight = new THREE.HemisphereLight(0x38bdf8, 0x0f172a, 1.2);
    scene.add(hemiLight);

    // Ground Grid & Contact Shadow
    const gridHelper = new THREE.GridHelper(30, 30, 0x1e293b, 0x0f172a);
    gridHelper.position.y = -0.01;
    scene.add(gridHelper);

    // Controls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.05;
    controls.maxPolarAngle = Math.PI / 2 - 0.05; // Prevent dipping beneath floor
    controls.minDistance = 4;
    controls.maxDistance = 35;
    controls.target.set(0, 1.5, 0);

    // Group for all interactive nodes
    const interactiveNodes: THREE.Object3D[] = [];

    // Helper: Composite procedural 3D model (Gnosis Safe Smart Vault)
    const createSafeVault = () => {
      const group = new THREE.Group();
      group.name = 'node_safe_treasury';
      group.userData = {
        name: 'Gnosis Safe Core Treasury',
        type: 'Smart Account Multi-Sig',
        address: '0x2901B6d42...GnosisSafeBase',
        status: 'IMMUTABLE_LOCKED',
        desc: 'Protected by ERC-7579 execution hooks. Holds $3.89M institutional assets.',
      };

      // Base pedestal
      const pedGeo = new THREE.CylinderGeometry(1.6, 1.8, 0.4, 32);
      const pedMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2, metalness: 0.8 });
      const ped = new THREE.Mesh(pedGeo, pedMat);
      ped.position.y = 0.2;
      group.add(ped);

      // Core cube vault body
      const cubeGeo = new THREE.BoxGeometry(1.6, 1.6, 1.6);
      const cubeMat = new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        roughness: 0.15,
        metalness: 0.9,
      });
      const cube = new THREE.Mesh(cubeGeo, cubeMat);
      cube.position.y = 1.2;
      group.add(cube);

      // Gold locking wheel
      const ringGeo = new THREE.TorusGeometry(0.5, 0.08, 16, 32);
      const goldMat = new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        roughness: 0.1,
        metalness: 0.95,
      });
      const ring = new THREE.Mesh(ringGeo, goldMat);
      ring.position.set(0, 1.2, 0.82);
      group.add(ring);

      group.position.set(0, 0, 0);
      return group;
    };

    // Helper: Morpho USDC Vault (Yield Sink)
    const createMorphoVault = () => {
      const group = new THREE.Group();
      group.name = 'node_morpho_vault';
      group.userData = {
        name: 'Morpho Prime USDC Vault',
        type: 'Institutional Lending Market',
        address: '0x833589fcd6edb6e08f4c7c32d4f71b54bda02913',
        status: 'ACTIVE_YIELD_SINK',
        desc: 'Base L2 isolated lending pool. 4.8% APY with real-time collateral indexing.',
      };

      const baseGeo = new THREE.CylinderGeometry(1.2, 1.4, 0.3, 24);
      const baseMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.3, metalness: 0.7 });
      const base = new THREE.Mesh(baseGeo, baseMat);
      base.position.y = 0.15;
      group.add(base);

      // Glass pillar
      const colGeo = new THREE.CylinderGeometry(0.8, 0.8, 1.8, 24);
      const colMat = new THREE.MeshPhysicalMaterial({
        color: 0x38bdf8,
        metalness: 0.1,
        roughness: 0.1,
        transmission: isSoftwareGl ? 0 : 0.85,
        transparent: true,
        opacity: isSoftwareGl ? 0.6 : 0.9,
      });
      const col = new THREE.Mesh(colGeo, colMat);
      col.position.y = 1.2;
      group.add(col);

      // Floating internal energy core
      const coreGeo = new THREE.OctahedronGeometry(0.4, 0);
      const coreMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 1.5,
      });
      const core = new THREE.Mesh(coreGeo, coreMat);
      core.position.y = 1.2;
      core.name = 'morpho_core';
      group.add(core);

      group.position.set(4, 0, -2);
      return group;
    };

    // Helper: Aerodrome DEX Pool
    const createAerodromePool = () => {
      const group = new THREE.Group();
      group.name = 'node_aerodrome_pool';
      group.userData = {
        name: 'Aerodrome Slipstream LP',
        type: 'Automated Market Maker',
        address: '0x6cDcb1C4A4D1C3C6d054b27AC5B77e89eAFb971d',
        status: 'DEEP_LIQUIDITY',
        desc: 'Concentrated liquidity routing for Base L2 swaps with sub-cent slippage.',
      };

      const ringGeo = new THREE.TorusGeometry(1.2, 0.25, 16, 48);
      const ringMat = new THREE.MeshStandardMaterial({ color: 0x6366f1, roughness: 0.2, metalness: 0.8 });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.8;
      group.add(ring);

      const pylonGeo = new THREE.CylinderGeometry(0.4, 0.6, 1.6, 16);
      const pylonMat = new THREE.MeshStandardMaterial({ color: 0x1e1b4b, roughness: 0.3, metalness: 0.6 });
      const pylon = new THREE.Mesh(pylonGeo, pylonMat);
      pylon.position.y = 0.8;
      group.add(pylon);

      group.position.set(-4, 0, -3);
      return group;
    };

    // Helper: VeklomAuthorityGate.sol Inline Gate
    const createVeklomGate = () => {
      const group = new THREE.Group();
      group.name = 'node_veklom_gate';
      group.userData = {
        name: 'VeklomAuthorityGate.sol',
        type: 'ERC-7579 Destination Sink Firewall',
        address: '0xVeklomGate_BaseMainnet_8453',
        status: 'INLINE_ARMED',
        desc: 'Inline EVM bytecode gate enforcing $500.00 daily spend cap and ΔC ≡ 0.',
      };

      // Two defensive pylon shields
      const shieldMat = new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x059669,
        emissiveIntensity: 0.8,
        roughness: 0.1,
        metalness: 0.9,
      });

      const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.3, 2.4, 1.2), shieldMat);
      p1.position.set(-0.6, 1.2, 0);
      group.add(p1);

      const p2 = new THREE.Mesh(new THREE.BoxGeometry(0.3, 2.4, 1.2), shieldMat);
      p2.position.set(0.6, 1.2, 0);
      group.add(p2);

      // Central glowing beam
      const beamGeo = new THREE.CylinderGeometry(0.08, 0.08, 2.0, 16);
      const beamMat = new THREE.MeshBasicMaterial({ color: 0x34d399 });
      const beam = new THREE.Mesh(beamGeo, beamMat);
      beam.position.y = 1.2;
      group.add(beam);

      group.position.set(2, 0, -1);
      return group;
    };

    // Helper: Autonomous AI Agent Node
    const createAgentMesh = () => {
      const group = new THREE.Group();
      group.name = 'node_ai_agent';
      group.userData = {
        name: 'Claude-3.7 & Gemini-3.8 Agent Node',
        type: 'Autonomous Sovereign Bot',
        address: '0x7e81...ephemeral_fsm_key',
        status: 'GUARDED_RUNNER',
        desc: 'Operating under 90s TTL capability lease with hard $500.00 daily ceiling.',
      };

      const sphereGeo = new THREE.SphereGeometry(0.45, 32, 32);
      const sphereMat = new THREE.MeshStandardMaterial({
        color: 0x3b82f6,
        emissive: 0x1d4ed8,
        emissiveIntensity: 1.2,
        roughness: 0.1,
        metalness: 0.8,
      });
      const sphere = new THREE.Mesh(sphereGeo, sphereMat);
      group.add(sphere);

      // Gyro ring
      const gyroGeo = new THREE.TorusGeometry(0.65, 0.03, 16, 32);
      const gyroMat = new THREE.MeshBasicMaterial({ color: 0x93c5fd });
      const gyro = new THREE.Mesh(gyroGeo, gyroMat);
      gyro.name = 'agent_gyro';
      group.add(gyro);

      return group;
    };

    const safeVault = createSafeVault();
    const morphoVault = createMorphoVault();
    const aerodromePool = createAerodromePool();
    const veklomGate = createVeklomGate();
    const agentNode = createAgentMesh();

    scene.add(safeVault);
    scene.add(morphoVault);
    scene.add(aerodromePool);
    scene.add(veklomGate);
    scene.add(agentNode);

    interactiveNodes.push(safeVault, morphoVault, aerodromePool, veklomGate, agentNode);

    // 3. Containment Shield with Custom GLSL Shader
    const vertexShader = `
      uniform float uTime;
      uniform float uThreatLevel;
      varying vec3 vNormal;
      varying vec3 vViewPosition;
      varying vec3 vPosition;

      void main() {
        vNormal = normalize(normalMatrix * normal);
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vViewPosition = -mvPosition.xyz;
        vPosition = position;

        float wave = sin(position.y * 3.5 + uTime * (4.0 + uThreatLevel * 14.0)) * 0.05 * (0.2 + uThreatLevel * 0.8);
        vec3 displacedPosition = position + normal * wave;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(displacedPosition, 1.0);
      }
    `;

    const fragmentShader = `
      uniform float uTime;
      uniform vec3 uBaseColor;
      uniform vec3 uAlertColor;
      uniform float uThreatLevel;
      varying vec3 vNormal;
      varying vec3 vViewPosition;
      varying vec3 vPosition;

      void main() {
        vec3 normal = normalize(vNormal);
        vec3 viewDir = normalize(vViewPosition);

        // Edge Fresnel glow
        float edgeGlow = pow(1.0 - max(dot(normal, viewDir), 0.0), 2.5);

        // Dynamic hexagonal matrix pattern
        float grid = sin(vPosition.y * 14.0 - uTime * 3.0) * cos(vPosition.x * 14.0) * 0.5 + 0.5;
        grid = smoothstep(0.7, 1.0, grid) * (0.2 + uThreatLevel * 0.6);

        vec3 structuralColor = mix(uBaseColor, uAlertColor, uThreatLevel);
        float ripple = sin(vPosition.z * 8.0 - uTime * 10.0) * 0.5 + 0.5;
        vec3 finalGlow = structuralColor * (edgeGlow * 1.6 + grid) + (uAlertColor * ripple * uThreatLevel * 0.4);

        float finalAlpha = clamp(edgeGlow * 0.4 + grid * 0.25 + (uThreatLevel * 0.35), 0.05, 0.85);
        gl_FragColor = vec4(finalGlow, finalAlpha);
      }
    `;

    const shieldUniforms = {
      uTime: { value: 0 },
      uThreatLevel: { value: 0.0 },
      uBaseColor: { value: new THREE.Color(0x10b981) }, // Authorization Green
      uAlertColor: { value: new THREE.Color(0xef4444) }, // Revert Red
    };

    const shieldMat = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: shieldUniforms,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    const shieldGeo = new THREE.SphereGeometry(2.4, 48, 48);
    const shieldMesh = new THREE.Mesh(shieldGeo, shieldMat);
    shieldMesh.position.set(2, 1.5, -1);
    scene.add(shieldMesh);

    // Intention Line (Active Spline Tube)
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 1.5, 0),
      new THREE.Vector3(1, 2.4, 0.5),
      new THREE.Vector3(2, 1.8, -1),
      new THREE.Vector3(4, 1.6, -2),
    ]);
    const tubeGeo = new THREE.TubeGeometry(curve, 32, 0.04, 8, false);
    const tubeMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.6 });
    const tubeMesh = new THREE.Mesh(tubeGeo, tubeMat);
    scene.add(tubeMesh);

    // Raycasting for interactive clicks
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    const handlePointerDown = (event: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(mouse, camera);
      const intersects = raycaster.intersectObjects(interactiveNodes, true);

      if (intersects.length > 0) {
        let rootObj: THREE.Object3D | null = intersects[0].object;
        while (rootObj && !rootObj.userData?.name && rootObj.parent) {
          rootObj = rootObj.parent;
        }
        if (rootObj && rootObj.userData?.name) {
          setSelectedNode({
            name: rootObj.userData.name,
            type: rootObj.userData.type,
            address: rootObj.userData.address,
            status: rootObj.userData.status,
            desc: rootObj.userData.desc,
          });
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);

    // Render loop
    let animId = 0;
    const clock = new THREE.Clock();

    const tick = () => {
      const elapsedTime = clock.getElapsedTime();

      // Update uniforms
      shieldUniforms.uTime.value = elapsedTime;
      const currentSimState = simulationEngine.getState();
      const targetThreat = currentSimState.threatLevel;
      shieldUniforms.uThreatLevel.value = THREE.MathUtils.lerp(
        shieldUniforms.uThreatLevel.value,
        targetThreat,
        0.1
      );

      // Contract shield scale on breach attempt
      const targetScale = currentSimState.isSimulatingOverspend ? 1.3 : 2.4;
      shieldMesh.scale.setScalar(THREE.MathUtils.lerp(shieldMesh.scale.x, targetScale, 0.1));

      // Move AI Agent node according to reactive simulation state
      agentNode.position.set(...currentSimState.agentPosition);

      // Rotate decorative elements
      const gyro = agentNode.getObjectByName('agent_gyro');
      if (gyro) {
        gyro.rotation.x = elapsedTime * 2;
        gyro.rotation.y = elapsedTime * 1.5;
      }

      const morphoCore = morphoVault.getObjectByName('morpho_core');
      if (morphoCore) {
        morphoCore.rotation.y = elapsedTime * 1.2;
        morphoCore.rotation.x = elapsedTime * 0.8;
      }

      controls.update();
      renderer.render(scene, camera);
      animId = requestAnimationFrame(tick);
    };

    tick();

    // Resize handler
    const handleResize = () => {
      if (!containerRef.current) return;
      const w = containerRef.current.clientWidth;
      const h = containerRef.current.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.dispose();
      shieldGeo.dispose();
      shieldMat.dispose();
    };
  }, []);

  return (
    <div className="relative w-full h-full min-h-[680px] bg-slate-950 overflow-hidden font-sans select-none">
      {/* 3D WebGL Canvas Container */}
      <div ref={containerRef} className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Top HUD Bar */}
      <div className="absolute top-4 left-4 right-4 flex items-center justify-between pointer-events-none z-10">
        <div className="flex items-center space-x-3 pointer-events-auto">
          <div className="flex items-center space-x-2 bg-slate-900/90 border border-slate-700/80 px-4 py-2 rounded-xl backdrop-blur-md shadow-xl text-white">
            <Radio className="w-4 h-4 text-emerald-400" />
            <span className="font-mono text-xs uppercase tracking-wider font-semibold text-emerald-400">
              3D Spatial Cockpit Active
            </span>
            <span className="text-slate-500 text-xs">|</span>
            <span className="text-xs text-slate-300 font-mono">Base L2 (8453)</span>
          </div>

          <button
            onClick={onBackToRaceway}
            className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-500 text-white font-medium text-xs px-4 py-2 rounded-xl shadow-lg hover:shadow-blue-500/25 transition-all cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Switch to 2D Raceway</span>
          </button>
        </div>

        {/* Live Protection Status */}
        <div className="flex items-center space-x-2 pointer-events-auto">
          <div className={`flex items-center space-x-2 px-4 py-2 rounded-xl border backdrop-blur-md shadow-lg ${
            simState.isSimulatingOverspend
              ? 'bg-rose-950/90 border-rose-500 text-rose-200'
              : 'bg-slate-900/90 border-emerald-500/50 text-emerald-200'
          }`}>
            <ShieldAlert className={`w-4 h-4 ${simState.isSimulatingOverspend ? 'text-rose-400 animate-bounce' : 'text-emerald-400'}`} />
            <span className="font-mono text-xs font-semibold">
              {simState.isSimulatingOverspend ? 'EVM REVERT IN ACTION (ΔC ≡ 0)' : 'INVARIANT SECURE (ΔC ≡ 0)'}
            </span>
          </div>

          {/* 1-Tap ESTOP */}
          <button
            onClick={() => simState.estopActive ? simulationEngine.resumeEStop() : simulationEngine.triggerEStop()}
            className={`px-4 py-2 rounded-xl font-bold text-xs shadow-xl transition-all cursor-pointer flex items-center space-x-2 border ${
              simState.estopActive
                ? 'bg-amber-600 hover:bg-amber-500 text-white border-amber-400'
                : 'bg-rose-600 hover:bg-rose-500 text-white border-rose-400 hover:shadow-rose-500/30'
            }`}
          >
            <AlertOctagon className="w-4 h-4" />
            <span>{simState.estopActive ? 'RESUME EXECUTION' : '1-TAP ESTOP (<0.051ms)'}</span>
          </button>
        </div>
      </div>

      {/* Selected Node Card (Floats when clicked) */}
      {selectedNode && (
        <div className="absolute top-20 left-4 w-80 bg-slate-900/95 border border-slate-700 p-4 rounded-2xl shadow-2xl backdrop-blur-md text-white pointer-events-auto z-10 animate-in fade-in zoom-in-95 duration-200">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <span className="text-[10px] uppercase font-mono tracking-wider text-sky-400 font-bold">{selectedNode.type}</span>
            <button
              onClick={() => setSelectedNode(null)}
              className="text-slate-400 hover:text-white text-sm leading-none"
            >
              ×
            </button>
          </div>
          <h4 className="text-sm font-bold text-white mt-2">{selectedNode.name}</h4>
          <p className="text-xs text-slate-400 mt-1">{selectedNode.desc}</p>
          <div className="mt-3 bg-slate-950/80 p-2 rounded-lg border border-slate-800 font-mono text-[11px] text-slate-300 break-all">
            {selectedNode.address}
          </div>
          <div className="mt-2 flex items-center justify-between text-[11px] text-emerald-400">
            <span>Status</span>
            <span className="font-mono font-bold">{selectedNode.status}</span>
          </div>
        </div>
      )}

      {/* Collapsible Unified Bottom Dock (Per ThreeJS & Ergonomic UI standards) */}
      <div className="absolute bottom-5 left-1/2 transform -translate-x-1/2 w-full max-w-4xl px-4 pointer-events-auto z-10">
        <div className="bg-slate-900/90 border border-slate-700/80 rounded-2xl shadow-2xl backdrop-blur-md overflow-hidden">
          {/* Header & Toggle */}
          <div className="flex items-center justify-between px-4 py-2.5 bg-slate-950/60 border-b border-slate-800 text-xs text-slate-300">
            <div className="flex items-center space-x-2">
              <Zap className="w-3.5 h-3.5 text-amber-400" />
              <span className="font-semibold text-white">Spatial Simulation & Trigger Deck</span>
            </div>
            <button
              onClick={() => setHudCollapsed(!hudCollapsed)}
              className="text-slate-400 hover:text-white text-xs cursor-pointer px-2 py-0.5 rounded hover:bg-slate-800 transition-colors"
            >
              {hudCollapsed ? '▴ Expand Controls' : '▾ Collapse Controls'}
            </button>
          </div>

          {!hudCollapsed && (
            <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-slate-300">
              {/* Column 1: Context Injection Actions */}
              <div className="space-y-2">
                <span className="text-[10px] uppercase font-mono tracking-wider text-slate-400 font-bold block">
                  Simulate Exploits & Triggers
                </span>
                <button
                  onClick={() => simulationEngine.simulateOverspend()}
                  className="w-full text-left px-3 py-2 rounded-xl bg-rose-950/50 hover:bg-rose-900/60 text-rose-200 border border-rose-800/60 font-mono text-xs transition-colors flex items-center justify-between cursor-pointer"
                >
                  <span>⚠️ Simulate Overspend ($570 EVM Revert)</span>
                  <span className="text-[10px] text-rose-400">Force</span>
                </button>
                <button
                  onClick={() => simulationEngine.executeNormalTrade(45.0)}
                  className="w-full text-left px-3 py-2 rounded-xl bg-blue-950/50 hover:bg-blue-900/60 text-blue-200 border border-blue-800/60 font-mono text-xs transition-colors flex items-center justify-between cursor-pointer"
                >
                  <span>✓ Legitimate $45.00 Trade</span>
                  <span className="text-[10px] text-blue-400">Pass</span>
                </button>
              </div>

              {/* Column 2: 3D Spatial Layers & Camera */}
              <div className="space-y-2">
                <span className="text-[10px] uppercase font-mono tracking-wider text-slate-400 font-bold block">
                  3D Spatial Layers
                </span>
                <div className="space-y-1.5 text-[11px]">
                  <div className="flex items-center justify-between p-1.5 rounded bg-slate-950/60 border border-slate-800">
                    <span className="flex items-center space-x-1.5 text-sky-400">
                      <span className="w-2 h-2 rounded-full bg-sky-400" />
                      <span>Intention Layer</span>
                    </span>
                    <span className="text-slate-400 font-mono">Cognitive Chain</span>
                  </div>
                  <div className="flex items-center justify-between p-1.5 rounded bg-slate-950/60 border border-slate-800">
                    <span className="flex items-center space-x-1.5 text-indigo-400">
                      <span className="w-2 h-2 rounded-full bg-indigo-400" />
                      <span>Execution Layer</span>
                    </span>
                    <span className="text-slate-400 font-mono">Target Sinks</span>
                  </div>
                  <div className="flex items-center justify-between p-1.5 rounded bg-slate-950/60 border border-slate-800">
                    <span className="flex items-center space-x-1.5 text-emerald-400">
                      <span className="w-2 h-2 rounded-full bg-emerald-400" />
                      <span>Containment Shield</span>
                    </span>
                    <span className="text-slate-400 font-mono">Veklom Gate</span>
                  </div>
                </div>
              </div>

              {/* Column 3: Live Agent State */}
              <div className="space-y-2">
                <span className="text-[10px] uppercase font-mono tracking-wider text-slate-400 font-bold block">
                  Active Agent Bounds
                </span>
                <div className="bg-slate-950/70 p-2.5 rounded-xl border border-slate-800 space-y-1 font-mono text-[11px]">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Daily Allowance:</span>
                    <span className="text-white font-bold">$500.00 USDC</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Current Spent:</span>
                    <span className="text-amber-400 font-bold">$142.50</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Remaining Headroom:</span>
                    <span className="text-emerald-400 font-bold">$357.50</span>
                  </div>
                  <div className="flex justify-between pt-1 border-t border-slate-800/80">
                    <span className="text-slate-400">Throughput:</span>
                    <span className="text-sky-400 font-bold">{simState.throughputOpsSec} ops/sec</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
