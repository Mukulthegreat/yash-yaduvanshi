"use client";

import React, { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

export type BookMeshData = {
  title: string;
  subtitle?: string | null;
  author?: string;
  accentColor?: string;
  secondaryColor?: string;
  categoryName?: string | null;
  pagesCount?: number;
};

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines: number
) {
  const words = text.split(/\s+/);
  let line = "";
  let currentY = y;
  let lineCount = 0;

  for (let i = 0; i < words.length; i++) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    const metrics = ctx.measureText(testLine);
    if (metrics.width > maxWidth && line) {
      ctx.fillText(line, x, currentY);
      line = words[i];
      currentY += lineHeight;
      lineCount += 1;
      if (lineCount >= maxLines - 1) {
        const remaining = [line, ...words.slice(i + 1)].join(" ");
        let clipped = remaining;
        while (
          ctx.measureText(clipped + "...").width > maxWidth &&
          clipped.length > 3
        ) {
          clipped = clipped.slice(0, -1);
        }
        ctx.fillText(
          clipped.length < remaining.length ? `${clipped}...` : clipped,
          x,
          currentY
        );
        return currentY + lineHeight;
      }
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, currentY);
  }
  return currentY + lineHeight;
}

function createBookCoverTexture(data: BookMeshData): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 720;
  const ctx = canvas.getContext("2d")!;

  const accent = data.accentColor || "#2563eb";
  const secondary = data.secondaryColor || "#7c3aed";

  // Midnight Luxury Gradient Background
  const bgGrad = ctx.createLinearGradient(0, 0, 512, 720);
  bgGrad.addColorStop(0, "#060914");
  bgGrad.addColorStop(0.55, "#0d1633");
  bgGrad.addColorStop(1, "#090b18");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 512, 720);

  // Glowing Orb Highlight
  const radial = ctx.createRadialGradient(380, 180, 20, 380, 180, 300);
  radial.addColorStop(0, `${accent}77`);
  radial.addColorStop(0.5, `${secondary}33`);
  radial.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = radial;
  ctx.fillRect(0, 0, 512, 720);

  // Subtle geometric orbital ring
  ctx.strokeStyle = "rgba(148, 163, 184, 0.16)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(380, 200, 165, 0, Math.PI * 2);
  ctx.stroke();

  // Outer metallic frame
  const frameGrad = ctx.createLinearGradient(28, 28, 484, 692);
  frameGrad.addColorStop(0, accent);
  frameGrad.addColorStop(1, secondary);
  ctx.strokeStyle = frameGrad;
  ctx.lineWidth = 3;
  ctx.strokeRect(28, 28, 456, 664);

  // Header Badge
  ctx.fillStyle = "#7dd3fc";
  ctx.font = "600 16px sans-serif";
  ctx.fillText(
    (data.categoryName || "YASH YADUVANSHI EDITION").toUpperCase().slice(0, 30),
    54,
    78
  );

  // Accent bar
  ctx.fillStyle = frameGrad;
  ctx.fillRect(54, 150, 88, 5);

  // Book Title
  ctx.fillStyle = "#f8fafc";
  ctx.font = "700 40px sans-serif";
  const nextY = wrapCanvasText(ctx, data.title, 54, 215, 404, 50, 4);

  // Subtitle
  if (data.subtitle) {
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "400 20px sans-serif";
    wrapCanvasText(ctx, data.subtitle, 54, nextY + 18, 404, 28, 3);
  }

  // Footer
  ctx.fillStyle = "rgba(255,255,255,0.14)";
  ctx.fillRect(54, 608, 404, 1.5);

  ctx.fillStyle = "#f1f5f9";
  ctx.font = "600 22px sans-serif";
  ctx.fillText(data.author || "Yash Yaduvanshi", 54, 650);

  ctx.fillStyle = "#94a3b8";
  ctx.font = "500 14px sans-serif";
  ctx.fillText("DIGITAL EDITION", 342, 650);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function createBackCoverTexture(data: BookMeshData): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 720;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#070b18";
  ctx.fillRect(0, 0, 512, 720);

  ctx.strokeStyle = "rgba(56, 189, 248, 0.28)";
  ctx.lineWidth = 2;
  ctx.strokeRect(32, 32, 448, 656);

  ctx.fillStyle = "#60a5fa";
  ctx.font = "700 18px sans-serif";
  ctx.fillText("YASH YADUVANSHI PUBLISHING", 60, 96);

  ctx.fillStyle = "#e2e8f0";
  ctx.font = "600 28px sans-serif";
  wrapCanvasText(ctx, data.title, 60, 160, 392, 36, 3);

  ctx.fillStyle = "#94a3b8";
  ctx.font = "400 18px sans-serif";
  wrapCanvasText(
    ctx,
    data.subtitle ||
      "Watermarked digital edition crafted for deep clarity, instant delivery, and lifetime reference.",
    60,
    300,
    392,
    26,
    5
  );

  ctx.fillStyle = "#38bdf8";
  ctx.font = "600 15px sans-serif";
  ctx.fillText("yashyaduvanshi.com • Protected Digital Release", 60, 646);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createSpineTexture(data: BookMeshData): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 720;
  const ctx = canvas.getContext("2d")!;

  const grad = ctx.createLinearGradient(0, 0, 0, 720);
  grad.addColorStop(0, data.accentColor || "#2563eb");
  grad.addColorStop(1, data.secondaryColor || "#7c3aed");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 720);

  ctx.save();
  ctx.translate(72, 630);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = "#ffffff";
  ctx.font = "700 24px sans-serif";
  ctx.fillText(data.title.slice(0, 32), 0, 0);
  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function Book3DMesh({
  book,
  position = [0, 0, 0],
  rotation = [0, -0.35, 0],
  scale = 1,
  floatSpeed = 1.4,
  floatOffset = 0,
  reducedMotion = false,
  interactiveHover = true,
  onClick,
}: {
  book: BookMeshData;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  floatSpeed?: number;
  floatOffset?: number;
  reducedMotion?: boolean;
  interactiveHover?: boolean;
  onClick?: () => void;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const hoveredRef = useRef(false);

  const textures = useMemo(() => {
    return {
      front: createBookCoverTexture(book),
      back: createBackCoverTexture(book),
      spine: createSpineTexture(book),
    };
  }, [
    book.title,
    book.subtitle,
    book.author,
    book.accentColor,
    book.secondaryColor,
    book.categoryName,
  ]);

  const thickness = useMemo(() => {
    const pages = book.pagesCount || 150;
    return Math.min(0.42, Math.max(0.18, 0.16 + pages / 900));
  }, [book.pagesCount]);

  useFrame((state, delta) => {
    if (!groupRef.current) return;
    const t = state.clock.getElapsedTime();

    if (!reducedMotion) {
      groupRef.current.position.y =
        position[1] + Math.sin(t * floatSpeed + floatOffset) * 0.12;
      const targetRotY = hoveredRef.current
        ? rotation[1] + 0.35
        : rotation[1] + Math.sin(t * 0.55 + floatOffset) * 0.14;
      groupRef.current.rotation.y = THREE.MathUtils.lerp(
        groupRef.current.rotation.y,
        targetRotY,
        Math.min(1, delta * 5)
      );
      const targetScale = hoveredRef.current && interactiveHover ? scale * 1.06 : scale;
      groupRef.current.scale.setScalar(
        THREE.MathUtils.lerp(groupRef.current.scale.x, targetScale, Math.min(1, delta * 7))
      );
    }
  });

  const width = 1.95;
  const height = 2.75;

  return (
    <group
      ref={groupRef}
      position={position}
      rotation={rotation}
      scale={scale}
      onPointerOver={() => {
        if (interactiveHover) {
          hoveredRef.current = true;
          document.body.style.cursor = onClick ? "pointer" : "grab";
        }
      }}
      onPointerOut={() => {
        hoveredRef.current = false;
        document.body.style.cursor = "auto";
      }}
      onClick={onClick}
    >
      {/* Front Hardcover */}
      <mesh position={[0, 0, thickness / 2]} castShadow receiveShadow>
        <boxGeometry args={[width, height, 0.04]} />
        <meshStandardMaterial
          map={textures.front}
          roughness={0.32}
          metalness={0.22}
        />
      </mesh>

      {/* Back Hardcover */}
      <mesh position={[0, 0, -thickness / 2]} castShadow receiveShadow>
        <boxGeometry args={[width, height, 0.04]} />
        <meshStandardMaterial
          map={textures.back}
          roughness={0.45}
          metalness={0.18}
        />
      </mesh>

      {/* Spine */}
      <mesh
        position={[-width / 2 + 0.02, 0, 0]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[0.05, height, thickness + 0.04]} />
        <meshStandardMaterial
          map={textures.spine}
          roughness={0.35}
          metalness={0.25}
        />
      </mesh>

      {/* Inner Pages Block */}
      <mesh position={[0.02, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[width - 0.08, height - 0.1, thickness - 0.03]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.85} metalness={0.02} />
      </mesh>
    </group>
  );
}
