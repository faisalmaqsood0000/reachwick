import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const _dummy = new THREE.Object3D();

function detectSoftwareWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

interface FuturisticHeroCanvasProps {
  variant?: 'home' | 'subpage';
}

export function FuturisticHeroCanvas({ variant = 'home' }: FuturisticHeroCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const pointerRef = useRef({ x: 0, y: 0 });
  const isSubpage = variant === 'subpage';

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let disposed = false;
    let cleanupScene: (() => void) | null = null;

    const initScene = () => {
      if (disposed || !container) return;

      const isSoftwareGl = detectSoftwareWebGL();
      let cachedRect = container.getBoundingClientRect();
      const width = Math.max(1, container.clientWidth || window.innerWidth);
      const height = Math.max(1, container.clientHeight || (isSubpage ? 420 : 680));

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x07080c);
      scene.fog = new THREE.FogExp2(0x07080c, 0.068);

      const camera = new THREE.PerspectiveCamera(isSubpage ? 40 : 42, width / height, 0.1, 80);
      camera.position.set(0, 0.35, isSubpage ? 9.8 : 9.2);

      const rawDpr = window.devicePixelRatio || 1;
      const renderer = new THREE.WebGLRenderer({
        // Skip MSAA on software WebGL or HiDPI screens to cut GPU fragment cost significantly
        antialias: !isSoftwareGl && rawDpr <= 1,
        powerPreference: 'high-performance',
        alpha: false,
        stencil: false,
        depth: true,
      });
      renderer.setSize(width, height);
      // Cap pixel ratio at 1.25 max on GPUs (1.0 on software WebGL) so 4K/Retina heroes never hang
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(rawDpr, 1.25));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.15;
      renderer.shadowMap.enabled = false;
      renderer.domElement.style.display = 'block';

      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      // Procedural studio environment map (properly disposed immediately after PMREM bake)
      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
      scene.environment = envTarget.texture;
      roomEnv.dispose();
      pmremGenerator.dispose();

      // Lightweight 3-point lighting
      const hemiLight = new THREE.HemisphereLight(0xdbe8ff, 0x161822, 0.9);
      scene.add(hemiLight);

      const keyLight = new THREE.DirectionalLight(0xfff5e8, 2.2);
      keyLight.position.set(6, 7, 6);
      scene.add(keyLight);

      const crimsonRimLight = new THREE.PointLight(0xff1935, 18, 22, 1.4);
      crimsonRimLight.position.set(-4.5, -1.5, 4.5);
      scene.add(crimsonRimLight);

      // Fast MeshStandardMaterial PBR
      const carbonMat = new THREE.MeshStandardMaterial({
        color: 0x161a24,
        metalness: 0.88,
        roughness: 0.22,
      });

      const brushedTitaniumMat = new THREE.MeshStandardMaterial({
        color: 0x909bb0,
        metalness: 0.94,
        roughness: 0.16,
      });

      const matteObsidianMat = new THREE.MeshStandardMaterial({
        color: 0x0c0e14,
        metalness: 0.35,
        roughness: 0.62,
      });

      const crimsonLacquerMat = new THREE.MeshStandardMaterial({
        color: 0xff1935,
        emissive: 0x7a0414,
        emissiveIntensity: 0.6,
        metalness: 0.58,
        roughness: 0.14,
      });

      const wireMat = new THREE.MeshBasicMaterial({
        color: 0xff1935,
        wireframe: true,
        transparent: true,
        opacity: 0.2,
      });

      const heroRig = new THREE.Group();
      const isWide = width >= 960;
      heroRig.position.set(
        isWide ? (isSubpage ? 3.4 : 2.6) : 0,
        isWide ? (isSubpage ? 0.05 : 0.1) : -0.3,
        0
      );
      if (isSubpage) {
        heroRig.scale.setScalar(0.86);
      }
      scene.add(heroRig);

      const geometriesToDispose: THREE.BufferGeometry[] = [];
      const materialsToDispose: THREE.Material[] = [
        carbonMat,
        brushedTitaniumMat,
        matteObsidianMat,
        crimsonLacquerMat,
        wireMat,
      ];

      // 1. Primary Sculpted Aerodynamic Beveled Wing Monolith
      const wingShape = new THREE.Shape();
      wingShape.moveTo(-1.45, -0.45);
      wingShape.quadraticCurveTo(-0.3, 0.95, 1.55, 0.52);
      wingShape.quadraticCurveTo(0.85, -0.35, -0.45, -0.78);
      wingShape.closePath();

      const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
        depth: 0.52,
        bevelEnabled: true,
        bevelThickness: 0.11,
        bevelSize: 0.09,
        bevelSegments: 2,
        curveSegments: 10,
      });
      wingGeo.center();
      geometriesToDispose.push(wingGeo);

      const coreMonolith = new THREE.Mesh(wingGeo, carbonMat);
      coreMonolith.rotation.set(0.22, -0.38, 0.15);
      heroRig.add(coreMonolith);

      // 2. Precision Lathe Core Hub
      const lathePoints = [
        new THREE.Vector2(0.05, -0.75),
        new THREE.Vector2(0.55, -0.62),
        new THREE.Vector2(0.72, -0.2),
        new THREE.Vector2(0.58, 0.0),
        new THREE.Vector2(0.72, 0.2),
        new THREE.Vector2(0.55, 0.62),
        new THREE.Vector2(0.05, 0.75),
      ];
      const hubGeo = new THREE.LatheGeometry(lathePoints, 16);
      geometriesToDispose.push(hubGeo);
      const coreHub = new THREE.Mesh(hubGeo, brushedTitaniumMat);
      coreHub.rotation.set(Math.PI / 2.6, 0.4, 0);
      heroRig.add(coreHub);

      // 3. Crimson Accent Fin Blades
      const finGroup = new THREE.Group();
      const finGeo = new THREE.BoxGeometry(2.4, 0.08, 0.28);
      geometriesToDispose.push(finGeo);
      for (let i = 0; i < 3; i++) {
        const fin = new THREE.Mesh(finGeo, i === 1 ? crimsonLacquerMat : matteObsidianMat);
        fin.position.set(0, (i - 1) * 0.42, (i - 1) * 0.22);
        fin.rotation.set(0.18 * i, -0.25, 0.28);
        finGroup.add(fin);
      }
      heroRig.add(finGroup);

      // 4. Outer Orbital Caliper Rings (lean segment counts)
      const outerRingGeo = new THREE.TorusGeometry(2.35, 0.045, 10, 44);
      const innerRingGeo = new THREE.TorusGeometry(1.75, 0.032, 8, 36);
      const crimsonArcGeo = new THREE.TorusGeometry(2.05, 0.052, 10, 36, Math.PI * 1.15);
      geometriesToDispose.push(outerRingGeo, innerRingGeo, crimsonArcGeo);

      const outerRing = new THREE.Mesh(outerRingGeo, brushedTitaniumMat);
      outerRing.rotation.set(1.18, 0.35, 0);
      heroRig.add(outerRing);

      const innerRing = new THREE.Mesh(innerRingGeo, matteObsidianMat);
      innerRing.rotation.set(-0.92, 0.65, 0.4);
      heroRig.add(innerRing);

      const crimsonArc = new THREE.Mesh(crimsonArcGeo, crimsonLacquerMat);
      crimsonArc.rotation.set(0.75, -0.5, 0.3);
      heroRig.add(crimsonArc);

      // 5. Aerodynamic Sweeping Light Ribbon
      const ribbonCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-3.1, -1.2, -0.8),
        new THREE.Vector3(-1.2, 1.35, 1.15),
        new THREE.Vector3(1.15, 0.65, 1.45),
        new THREE.Vector3(2.85, -0.85, -0.4),
        new THREE.Vector3(1.4, -1.85, -1.4),
      ]);
      const ribbonGeo = new THREE.TubeGeometry(ribbonCurve, 28, 0.036, 6, false);
      geometriesToDispose.push(ribbonGeo);
      const ribbonMesh = new THREE.Mesh(ribbonGeo, crimsonLacquerMat);
      heroRig.add(ribbonMesh);

      // 6. Wireframe Architectural Cage Halo
      const haloGeo = new THREE.IcosahedronGeometry(2.65, 1);
      geometriesToDispose.push(haloGeo);
      const haloWire = new THREE.Mesh(haloGeo, wireMat);
      heroRig.add(haloWire);

      // 7. Instanced Spatial Field (56 nodes rotated as a single group)
      const nodeCount = 56;
      const nodeGeo = new THREE.OctahedronGeometry(0.06, 0);
      geometriesToDispose.push(nodeGeo);
      const nodeMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        metalness: 0.75,
        roughness: 0.25,
      });
      materialsToDispose.push(nodeMat);

      const instancedNodes = new THREE.InstancedMesh(nodeGeo, nodeMat, nodeCount);
      const colorWhite = new THREE.Color(0xdbe3f5);
      const colorRed = new THREE.Color(0xff1935);

      for (let i = 0; i < nodeCount; i++) {
        const radius = 2.7 + (i % 12) * 0.52;
        const angle = (i / nodeCount) * Math.PI * 2 * 3.1;
        const y = ((i % 15) - 7) * 0.42;
        const scale = 0.65 + (i % 4) * 0.28;

        _dummy.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius - 1.5);
        _dummy.rotation.set(i * 0.4, i * 0.7, 0);
        _dummy.scale.setScalar(scale);
        _dummy.updateMatrix();
        instancedNodes.setMatrixAt(i, _dummy.matrix);
        instancedNodes.setColorAt(i, i % 4 === 0 ? colorRed : colorWhite);
      }
      instancedNodes.instanceMatrix.needsUpdate = true;
      if (instancedNodes.instanceColor) instancedNodes.instanceColor.needsUpdate = true;
      instancedNodes.computeBoundingSphere();
      scene.add(instancedNodes);

      // Subtle floor architectural grid plane
      const gridHelper = new THREE.GridHelper(30, 24, 0xff1935, 0x1a1f2e);
      gridHelper.position.set(0, -3.2, -1);
      const gridMaterials = Array.isArray(gridHelper.material)
        ? gridHelper.material
        : [gridHelper.material];
      gridMaterials.forEach((m) => {
        m.transparent = true;
        m.opacity = 0.24;
        materialsToDispose.push(m);
      });
      geometriesToDispose.push(gridHelper.geometry);
      scene.add(gridHelper);

      // Pre-warm shaders once on GPU so first render never stutters
      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }

      const clock = new THREE.Clock();
      let frameId = 0;
      let scrollResumeTimer = 0;
      let isVisible = true;
      let isScrolling = false;
      let isRunning = false;
      let lastRenderTime = 0;

      const onPointerMove = (e: PointerEvent) => {
        if (!isVisible || isScrolling) return;
        const nx = ((e.clientX - cachedRect.left) / Math.max(1, cachedRect.width)) * 2 - 1;
        const ny = -(((e.clientY - cachedRect.top) / Math.max(1, cachedRect.height)) * 2 - 1);
        pointerRef.current.x = Math.max(-1, Math.min(1, nx));
        pointerRef.current.y = Math.max(-1, Math.min(1, ny));
      };

      const onResize = () => {
        if (!container || disposed) return;
        cachedRect = container.getBoundingClientRect();
        const w = Math.max(1, container.clientWidth || window.innerWidth);
        const h = Math.max(1, container.clientHeight || (isSubpage ? 420 : 680));
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        heroRig.position.x = w >= 960 ? (isSubpage ? 3.4 : 2.6) : 0;
      };

      // Yield 100% GPU bandwidth to smooth scrolling whenever the user scrolls/wheels
      const onScrollActivity = () => {
        if (disposed) return;
        isScrolling = true;
        if (scrollResumeTimer) window.clearTimeout(scrollResumeTimer);
        scrollResumeTimer = window.setTimeout(() => {
          isScrolling = false;
          scrollResumeTimer = 0;
          if (isVisible && !isRunning && !disposed) {
            clock.getDelta();
            startLoop();
          }
        }, 160);
      };

      window.addEventListener('pointermove', onPointerMove, { passive: true });
      window.addEventListener('resize', onResize, { passive: true });
      window.addEventListener('scroll', onScrollActivity, { passive: true });
      window.addEventListener('wheel', onScrollActivity, { passive: true });
      window.addEventListener('touchmove', onScrollActivity, { passive: true });

      const observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          const nextVisible = Boolean(entry && entry.isIntersecting && !document.hidden);
          isVisible = nextVisible;
          if (isVisible && !isScrolling && !isRunning && !disposed) {
            clock.getDelta();
            startLoop();
          }
        },
        { threshold: 0.02 }
      );
      observer.observe(container);

      const onVisibilityChange = () => {
        if (document.hidden) {
          isVisible = false;
        } else {
          const rect = container.getBoundingClientRect();
          isVisible = rect.bottom > 0 && rect.top < window.innerHeight;
          if (isVisible && !isScrolling && !isRunning && !disposed) {
            clock.getDelta();
            startLoop();
          }
        }
      };
      document.addEventListener('visibilitychange', onVisibilityChange);

      function afterDraw(cb: () => void) {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed || !isVisible || isScrolling) {
            if (sync) gl.deleteSync(sync);
            isRunning = false;
            return;
          }
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 10);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 100);
          }
        };
        frameId = window.setTimeout(poll, 10);
      }

      function tick(now = performance.now()) {
        if (disposed || !isVisible || isScrolling) {
          isRunning = false;
          return;
        }

        // Smooth 30fps ceiling on GPU leaves huge headroom for UI & smooth scrolling
        if (!isSoftwareGl && now - lastRenderTime < 32) {
          frameId = requestAnimationFrame(tick);
          return;
        }
        lastRenderTime = now;

        const delta = Math.min(clock.getDelta(), 0.1);
        const elapsed = clock.getElapsedTime();

        const targetRotY = pointerRef.current.x * 0.36;
        const targetRotX = pointerRef.current.y * 0.2;
        heroRig.rotation.y = THREE.MathUtils.damp(heroRig.rotation.y, targetRotY, 3.0, delta);
        heroRig.rotation.x = THREE.MathUtils.damp(heroRig.rotation.x, targetRotX, 3.0, delta);

        coreMonolith.rotation.y = -0.38 + Math.sin(elapsed * 0.55) * 0.25;
        coreMonolith.position.y = Math.sin(elapsed * 0.85) * 0.1;
        coreHub.rotation.z = elapsed * 0.38;
        outerRing.rotation.z = elapsed * 0.24;
        innerRing.rotation.x = -0.92 + elapsed * 0.32;
        crimsonArc.rotation.z = -elapsed * 0.42;
        haloWire.rotation.y = -elapsed * 0.12;
        ribbonMesh.rotation.y = Math.sin(elapsed * 0.4) * 0.16;

        instancedNodes.rotation.y = elapsed * 0.08;
        instancedNodes.rotation.x = Math.sin(elapsed * 0.2) * 0.06;

        renderer.render(scene, camera);

        if (isSoftwareGl) {
          afterDraw(() => tick(performance.now()));
        } else {
          frameId = requestAnimationFrame(tick);
        }
      }

      function startLoop() {
        isRunning = true;
        tick(performance.now());
      }

      // Render one immediate crisp frame, then animate
      renderer.render(scene, camera);
      startLoop();

      cleanupScene = () => {
        isVisible = false;
        isRunning = false;
        if (scrollResumeTimer) window.clearTimeout(scrollResumeTimer);
        observer.disconnect();
        document.removeEventListener('visibilitychange', onVisibilityChange);
        cancelAnimationFrame(frameId);
        window.clearTimeout(frameId);
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('resize', onResize);
        window.removeEventListener('scroll', onScrollActivity);
        window.removeEventListener('wheel', onScrollActivity);
        window.removeEventListener('touchmove', onScrollActivity);

        geometriesToDispose.forEach((g) => g.dispose());
        materialsToDispose.forEach((m) => m.dispose());
        envTarget.dispose();
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      };
    };

    // Defer WebGL initialization slightly so initial hero paint & typography happen with zero freeze
    const deferTimer = window.setTimeout(() => {
      if (!disposed) initScene();
    }, 90);

    return () => {
      disposed = true;
      window.clearTimeout(deferTimer);
      cleanupScene?.();
    };
  }, [isSubpage]);

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 w-full h-full pointer-events-none"
      style={{
        contain: 'strict',
        background:
          'radial-gradient(60% 60% at 72% 45%, rgba(255,25,53,0.14) 0%, rgba(16,20,32,0.75) 48%, #07080C 100%)',
      }}
      aria-hidden="true"
    />
  );
}
