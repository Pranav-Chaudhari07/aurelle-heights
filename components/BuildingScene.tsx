"use client";
import { useEffect, useRef } from "react";
import * as THREE from "three";

export type LightMode = "day" | "sunset" | "night";

const SKY: Record<LightMode, { bg: number; fog: number; sun: number; sunI: number; amb: number; win: string }> = {
  day: { bg: 0xbfd9e8, fog: 0xcfe2ee, sun: 0xffffff, sunI: 2.6, amb: 0.85, win: "#9fc6d8" },
  sunset: { bg: 0xf2b183, fog: 0xeec39f, sun: 0xffb36b, sunI: 2.2, amb: 0.55, win: "#ffd9a0" },
  night: { bg: 0x0b1626, fog: 0x0e1c30, sun: 0x8fb4ff, sunI: 0.55, amb: 0.32, win: "#ffd98a" },
};

function facadeTexture(win: string, litRatio: number) {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 128;
  const g = c.getContext("2d")!;
  g.fillStyle = "#e8e0d2"; g.fillRect(0, 0, 256, 128);
  g.fillStyle = "#d8cbb4"; g.fillRect(0, 112, 256, 16);
  for (let x = 0; x < 8; x++) {
    const lit = Math.random() < litRatio;
    g.fillStyle = lit ? win : "#5d7484";
    g.fillRect(12 + x * 30, 18, 20, 82);
    g.fillStyle = "rgba(255,255,255,.35)";
    g.fillRect(12 + x * 30, 18, 20, 10);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export default function BuildingScene({
  selectedFloor, mode, onSelectFloor,
}: { selectedFloor: number; mode: LightMode; onSelectFloor: (f: number) => void }) {
  const mount = useRef<HTMLDivElement>(null);
  const state = useRef({ selectedFloor, mode });
  state.current = { selectedFloor, mode };
  const selectRef = useRef(onSelectFloor);
  selectRef.current = onSelectFloor;

  useEffect(() => {
    const el = mount.current!;
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    el.appendChild(renderer.domElement);
    renderer.domElement.style.cssText = "width:100%;height:100%;display:block;touch-action:none;cursor:grab";

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 300);

    const amb = new THREE.AmbientLight(0xffffff, 0.8); scene.add(amb);
    const sun = new THREE.DirectionalLight(0xffffff, 2.5);
    sun.position.set(30, 42, 18); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -35; sun.shadow.camera.right = 35;
    sun.shadow.camera.top = 35; sun.shadow.camera.bottom = -35;
    scene.add(sun);

    // ground / landscaping
    const ground = new THREE.Mesh(
      new THREE.CircleGeometry(34, 64),
      new THREE.MeshStandardMaterial({ color: 0x7fa36b, roughness: 1 })
    );
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

    const plaza = new THREE.Mesh(
      new THREE.BoxGeometry(30, 0.25, 20),
      new THREE.MeshStandardMaterial({ color: 0xcfc4ae, roughness: 0.9 })
    );
    plaza.position.y = 0.12; plaza.receiveShadow = true; scene.add(plaza);

    const pool = new THREE.Mesh(
      new THREE.BoxGeometry(10, 0.35, 4.4),
      new THREE.MeshStandardMaterial({ color: 0x2e8fb8, roughness: 0.15, metalness: 0.1 })
    );
    pool.position.set(0, 0.32, 7.6); scene.add(pool);

    // podium / clubhouse
    const podium = new THREE.Mesh(
      new THREE.BoxGeometry(24, 2.2, 11),
      new THREE.MeshStandardMaterial({ color: 0xbfae92, roughness: 0.8 })
    );
    podium.position.set(0, 1.1, -1); podium.castShadow = podium.receiveShadow = true; scene.add(podium);

    const floorMeshes: THREE.Mesh[] = [];
    const highlights: THREE.Mesh[] = [];

    function tower(cx: number, cz: number, floors: number, w: number, d: number) {
      const group = new THREE.Group();
      for (let f = 1; f <= floors; f++) {
        const tex = facadeTexture("#ffd98a", 0.45);
        const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0.08 });
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, 1.55, d), mat);
        m.position.set(cx, 2.2 + f * 1.62 - 0.8, cz);
        m.castShadow = m.receiveShadow = true;
        m.userData.floor = f;
        group.add(m); floorMeshes.push(m);
      }
      // crown
      const crown = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.72, 1.6, d * 0.72),
        new THREE.MeshStandardMaterial({ color: 0x8a6f3f, roughness: 0.35, metalness: 0.55 })
      );
      crown.position.set(cx, 2.2 + floors * 1.62 + 0.55, cz);
      crown.castShadow = true; group.add(crown);
      // highlight band (moved to selected floor each frame)
      const hl = new THREE.Mesh(
        new THREE.BoxGeometry(w + 0.45, 1.72, d + 0.45),
        new THREE.MeshBasicMaterial({ color: 0xffc24d, transparent: true, opacity: 0.38, depthWrite: false })
      );
      hl.position.set(cx, 0, cz); hl.userData.maxFloor = floors;
      group.add(hl); highlights.push(hl);
      scene.add(group);
    }
    tower(-6.2, -1.5, 18, 8.4, 8.4); // Aurelle West
    tower(6.4, -2.2, 14, 7.4, 7.4);  // Aurelle East

    // trees
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4a2f });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x3f7a45, roughness: 1 });
    for (let i = 0; i < 46; i++) {
      const a = (i / 46) * Math.PI * 2 + (i % 5) * 0.13;
      const r = 16 + (i % 7) * 2.1;
      const x = Math.cos(a) * r, z = Math.sin(a) * r * 0.78 + 2;
      if (Math.abs(x) < 13 && z > 3 && z < 11) continue;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 1.1), trunkMat);
      trunk.position.set(x, 0.55, z); scene.add(trunk);
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.85 + (i % 3) * 0.22, 10, 8), leafMat);
      leaf.position.set(x, 1.7, z); leaf.castShadow = true; scene.add(leaf);
    }

    // orbit state (custom, dependency-free): drag rotate, wheel/pinch zoom
    let az = 0.65, pol = 1.08, dist = 46, auto = true;
    let dragging = false, px = 0, py = 0, moved = 0;
    const dom = renderer.domElement;
    const down = (e: PointerEvent) => { dragging = true; auto = false; px = e.clientX; py = e.clientY; moved = 0; dom.setPointerCapture(e.pointerId); };
    const move = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - px, dy = e.clientY - py; px = e.clientX; py = e.clientY;
      moved += Math.abs(dx) + Math.abs(dy);
      az -= dx * 0.005; pol = THREE.MathUtils.clamp(pol - dy * 0.004, 0.55, 1.42);
    };
    const up = (e: PointerEvent) => {
      dragging = false;
      if (moved < 6) {
        // click = pick a floor
        const r = dom.getBoundingClientRect();
        const mouse = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
        const ray = new THREE.Raycaster(); ray.setFromCamera(mouse, camera);
        const hit = ray.intersectObjects(floorMeshes)[0];
        if (hit && hit.object.userData.floor >= 3) selectRef.current(hit.object.userData.floor);
      }
    };
    const wheel = (e: WheelEvent) => { e.preventDefault(); auto = false; dist = THREE.MathUtils.clamp(dist + e.deltaY * 0.03, 26, 70); };
    dom.addEventListener("pointerdown", down);
    dom.addEventListener("pointermove", move);
    dom.addEventListener("pointerup", up);
    dom.addEventListener("wheel", wheel, { passive: false });

    const resize = () => {
      const w = el.clientWidth || 800, h = el.clientHeight || 600;
      renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize); ro.observe(el);

    let raf = 0; const clock = new THREE.Clock();
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const t = clock.getElapsedTime();
      if (auto) az += 0.0016;
      const cfg = SKY[state.current.mode];
      scene.background = new THREE.Color(cfg.bg);
      scene.fog = new THREE.Fog(cfg.fog, 70, 150);
      sun.color.set(cfg.sun); sun.intensity = cfg.sunI; amb.intensity = cfg.amb;
      const f = state.current.selectedFloor;
      highlights.forEach((hl) => {
        const visible = f <= hl.userData.maxFloor;
        hl.visible = visible;
        hl.position.y = 2.2 + f * 1.62 - 0.8;
        (hl.material as THREE.MeshBasicMaterial).opacity = 0.3 + Math.sin(t * 3) * 0.12;
      });
      camera.position.set(
        Math.sin(pol) * Math.sin(az) * dist,
        Math.cos(pol) * dist + 9,
        Math.sin(pol) * Math.cos(az) * dist
      );
      camera.lookAt(0, 11, 0);
      renderer.render(scene, camera);
    };
    tick();

    return () => {
      cancelAnimationFrame(raf); ro.disconnect();
      dom.removeEventListener("pointerdown", down);
      dom.removeEventListener("pointermove", move);
      dom.removeEventListener("pointerup", up);
      dom.removeEventListener("wheel", wheel);
      renderer.dispose(); el.removeChild(dom);
    };
  }, []);

  return <div ref={mount} className="sceneMount" aria-label="Interactive 3D model of Aurelle Heights. Drag to rotate, scroll to zoom, click a floor to select it." />;
}
