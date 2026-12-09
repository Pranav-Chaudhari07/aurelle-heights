"use client";
import { useEffect, useRef } from "react";
import * as THREE from "three";

export type Room = "living" | "bedroom" | "balcony";

/** Procedural equirectangular room texture (no external asset / licence needed). */
function roomTexture(room: Room) {
  const c = document.createElement("canvas");
  c.width = 2048; c.height = 1024;
  const g = c.getContext("2d")!;
  const palettes: Record<Room, { wall: string; floor: string; accent: string; label: string }> = {
    living: { wall: "#e9e1d3", floor: "#9a7b58", accent: "#b08a45", label: "Living + Kitchen" },
    bedroom: { wall: "#dfe3e6", floor: "#7d6a55", accent: "#5d7484", label: "Primary Bedroom" },
    balcony: { wall: "#bcd6e6", floor: "#8b8f8a", accent: "#3f7a45", label: "Sky Balcony" },
  };
  const p = palettes[room];
  g.fillStyle = p.wall; g.fillRect(0, 0, 2048, 680);
  g.fillStyle = p.floor; g.fillRect(0, 680, 2048, 344);
  g.fillStyle = "rgba(255,255,255,.75)"; g.fillRect(0, 0, 2048, 90); // ceiling band

  for (let seg = 0; seg < 4; seg++) {
    const x = seg * 512;
    // tall windows with skyline
    const grad = g.createLinearGradient(0, 120, 0, 620);
    grad.addColorStop(0, "#a9cfe6"); grad.addColorStop(1, "#e8ddc4");
    g.fillStyle = grad; g.fillRect(x + 40, 120, 300, 500);
    g.fillStyle = "rgba(70,95,115,.55)";
    for (let b = 0; b < 6; b++) g.fillRect(x + 55 + b * 48, 380 - (b % 3) * 70, 34, 240);
    g.strokeStyle = "#4a4238"; g.lineWidth = 8; g.strokeRect(x + 40, 120, 300, 500);
    g.beginPath(); g.moveTo(x + 190, 120); g.lineTo(x + 190, 620); g.stroke();

    if (room === "living") {
      // sofa + kitchen counter alternate segments
      if (seg % 2 === 0) {
        g.fillStyle = "#6d7f72"; g.fillRect(x + 60, 560, 330, 90);
        g.fillStyle = "#81958a"; g.fillRect(x + 60, 500, 330, 70);
        g.fillStyle = p.accent; g.fillRect(x + 110, 520, 70, 55); g.fillRect(x + 260, 520, 70, 55);
      } else {
        g.fillStyle = "#3d3a36"; g.fillRect(x + 50, 520, 380, 130);
        g.fillStyle = "#d8cfbc"; g.fillRect(x + 50, 500, 380, 24);
        g.fillStyle = p.accent; g.fillRect(x + 90, 400, 300, 14);
        for (let s = 0; s < 3; s++) { g.fillStyle = "#2e2b28"; g.fillRect(x + 110 + s * 110, 600, 54, 70); }
      }
    } else if (room === "bedroom") {
      if (seg % 2 === 0) {
        g.fillStyle = "#f4efe6"; g.fillRect(x + 50, 540, 390, 110);
        g.fillStyle = p.accent; g.fillRect(x + 50, 600, 390, 50);
        g.fillStyle = "#ffffff"; g.fillRect(x + 75, 500, 120, 55); g.fillRect(x + 285, 500, 120, 55);
        g.fillStyle = "#8a6f4d"; g.fillRect(x + 40, 430, 410, 80);
      } else {
        g.fillStyle = "#7a6a55"; g.fillRect(x + 80, 220, 320, 430); // wardrobe
        g.strokeStyle = "#5d5040"; g.lineWidth = 5;
        for (let d = 1; d < 4; d++) { g.beginPath(); g.moveTo(x + 80 + d * 80, 220); g.lineTo(x + 80 + d * 80, 650); g.stroke(); }
      }
    } else {
      // balcony railing + planters
      g.fillStyle = "rgba(40,50,55,.85)"; g.fillRect(x, 560, 512, 10);
      for (let r = 0; r < 12; r++) g.fillRect(x + 14 + r * 42, 560, 6, 120);
      g.fillStyle = "#5a4632"; g.fillRect(x + 70, 620, 150, 60);
      g.fillStyle = p.accent;
      for (let leaf = 0; leaf < 7; leaf++) { g.beginPath(); g.arc(x + 90 + leaf * 20, 600 - (leaf % 3) * 18, 24, 0, 7); g.fill(); }
      g.fillStyle = "#e8e0d2"; g.fillRect(x + 300, 590, 130, 70); // lounger
    }
    // wall art
    g.fillStyle = "#f7f3ea"; g.fillRect(x + 385, 190, 95, 130);
    g.fillStyle = p.accent; g.beginPath(); g.arc(x + 432, 255, 34, 0, 7); g.fill();
  }
  g.fillStyle = "rgba(30,26,20,.72)";
  g.font = "600 34px Georgia, serif"; g.textAlign = "center";
  g.fillText(p.label, 1024, 965);

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.mapping = THREE.EquirectangularReflectionMapping;
  return t;
}

export default function Panorama({ room }: { room: Room }) {
  const mount = useRef<HTMLDivElement>(null);
  const roomRef = useRef(room);
  roomRef.current = room;

  useEffect(() => {
    const el = mount.current!;
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    el.appendChild(renderer.domElement);
    renderer.domElement.style.cssText = "width:100%;height:100%;display:block;touch-action:none;cursor:grab";
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(72, 1, 0.1, 100);
    const textures: Record<Room, THREE.Texture> = {
      living: roomTexture("living"), bedroom: roomTexture("bedroom"), balcony: roomTexture("balcony"),
    };
    const mat = new THREE.MeshBasicMaterial({ map: textures.living, side: THREE.BackSide });
    scene.add(new THREE.Mesh(new THREE.SphereGeometry(40, 48, 32), mat));

    let yaw = 0.4, pitch = 0, dragging = false, px = 0, py = 0, idle = 0;
    const dom = renderer.domElement;
    const down = (e: PointerEvent) => { dragging = true; px = e.clientX; py = e.clientY; dom.setPointerCapture(e.pointerId); };
    const move = (e: PointerEvent) => {
      if (!dragging) return;
      yaw -= (e.clientX - px) * 0.004;
      pitch = THREE.MathUtils.clamp(pitch - (e.clientY - py) * 0.003, -0.9, 0.9);
      px = e.clientX; py = e.clientY; idle = 0;
    };
    const up = () => { dragging = false; };
    dom.addEventListener("pointerdown", down);
    dom.addEventListener("pointermove", move);
    dom.addEventListener("pointerup", up);

    const resize = () => {
      const w = el.clientWidth || 800, h = el.clientHeight || 450;
      renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize); ro.observe(el);
    let raf = 0, lastRoom: Room = "living";
    const tick = () => {
      raf = requestAnimationFrame(tick);
      if (roomRef.current !== lastRoom) { lastRoom = roomRef.current; mat.map = textures[lastRoom]; mat.needsUpdate = true; }
      if (!dragging && ++idle > 180) yaw += 0.0009; // gentle drift after idle
      camera.lookAt(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
      renderer.render(scene, camera);
    };
    tick();
    return () => {
      cancelAnimationFrame(raf); ro.disconnect();
      dom.removeEventListener("pointerdown", down);
      dom.removeEventListener("pointermove", move);
      dom.removeEventListener("pointerup", up);
      Object.values(textures).forEach((t) => t.dispose());
      renderer.dispose(); el.removeChild(dom);
    };
  }, []);

  return <div ref={mount} className="panoMount" aria-label="360 degree room tour. Drag to look around." />;
}
