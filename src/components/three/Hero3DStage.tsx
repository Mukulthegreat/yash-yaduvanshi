"use client";

import React, { Component, ErrorInfo, ReactNode, Suspense, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, Environment, Sparkles } from "@react-three/drei";
import * as THREE from "three";
import Link from "next/link";
import { Book3DMesh } from "./Book3DMesh";
import { BookCssFallback } from "./BookCssFallback";
import { useThreeCapabilities } from "./webgl-utils";
import { formatProductPrice, SupportedCurrency } from "@/lib/currency";

export type HeroBookItem = {
  id: string;
  title: string;
  slug: string;
  subtitle?: string | null;
  author: string;
  categoryName?: string | null;
  priceInr: number;
  priceUsdCents: number;
  pagesCount?: number;
  coverAccentColor?: string;
  coverSecondaryColor?: string;
};

class WebGLErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { hasError: boolean }
> {
  constructor(props: { fallback: ReactNode; children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Gracefully downgrade to CSS 3D fallback
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

function CameraParallax({ reducedMotion }: { reducedMotion: boolean }) {
  useFrame((state, delta) => {
    if (reducedMotion) return;
    const targetX = state.pointer.x * 0.45;
    const targetY = 0.25 + state.pointer.y * 0.22;
    state.camera.position.x = THREE.MathUtils.lerp(
      state.camera.position.x,
      targetX,
      Math.min(1, delta * 2.5)
    );
    state.camera.position.y = THREE.MathUtils.lerp(
      state.camera.position.y,
      targetY,
      Math.min(1, delta * 2.5)
    );
    state.camera.lookAt(0, 0, 0);
  });
  return null;
}

export function Hero3DStage({
  books,
  currency = "INR",
}: {
  books: HeroBookItem[];
  currency?: SupportedCurrency;
}) {
  const { mounted, webglSupported, reducedMotion, isMobile } =
    useThreeCapabilities();
  const [activeIndex, setActiveIndex] = useState(0);

  const showcaseBooks = useMemo(() => books.slice(0, 3), [books]);
  const activeBook = showcaseBooks[activeIndex] ?? showcaseBooks[0];

  const fallbackView = (
    <div className="relative flex flex-col items-center justify-center py-6">
      <div className="absolute -inset-6 rounded-full bg-gradient-to-tr from-blue-600/20 via-purple-600/15 to-cyan-400/10 blur-3xl" />
      {activeBook && (
        <BookCssFallback
          title={activeBook.title}
          subtitle={activeBook.subtitle}
          author={activeBook.author}
          accentColor={activeBook.coverAccentColor}
          secondaryColor={activeBook.coverSecondaryColor}
          badge="3D Edition"
        />
      )}
    </div>
  );

  if (!mounted || !webglSupported) {
    return (
      <div className="relative">
        {fallbackView}
        {activeBook && (
          <div className="mt-6 flex items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#0b1124]/80 px-4 py-3 backdrop-blur-xl">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">
                {activeBook.title}
              </p>
              <p className="text-xs text-sky-300">
                {formatProductPrice(activeBook, currency)}
              </p>
            </div>
            <Link
              href={`/books/${activeBook.slug}`}
              className="shrink-0 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-500"
            >
              Inspect
            </Link>
          </div>
        )}
      </div>
    );
  }

  const positions: Array<[number, number, number]> = isMobile
    ? [
        [0, 0.1, 0.5],
        [-1.85, -0.25, -1.2],
        [1.85, -0.2, -1.2],
      ]
    : [
        [0, 0.15, 0.7],
        [-2.3, -0.2, -0.8],
        [2.3, -0.15, -0.9],
      ];

  const rotations: Array<[number, number, number]> = [
    [0.08, -0.35, 0.04],
    [0.12, 0.42, -0.06],
    [0.05, -0.58, 0.05],
  ];

  return (
    <div className="relative h-[420px] w-full sm:h-[500px]">
      <div className="pointer-events-none absolute inset-4 rounded-full bg-gradient-to-tr from-blue-600/20 via-purple-600/15 to-cyan-400/15 blur-3xl" />

      <WebGLErrorBoundary fallback={fallbackView}>
        <Canvas
          shadows={!isMobile}
          dpr={isMobile ? [1, 1.35] : [1, 1.8]}
          camera={{ position: [0, 0.25, 6.2], fov: 40 }}
          gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        >
          <Suspense fallback={null}>
            <ambientLight intensity={0.65} />
            <directionalLight
              position={[4, 6, 5]}
              intensity={1.7}
              color="#e0f2fe"
              castShadow={!isMobile}
            />
            <pointLight position={[-5, 2, 3]} intensity={2.2} color="#3b82f6" />
            <pointLight position={[5, -2, 2]} intensity={2.0} color="#9333ea" />

            <CameraParallax reducedMotion={reducedMotion} />

            {!reducedMotion && (
              <Sparkles
                count={isMobile ? 24 : 50}
                scale={8}
                size={2}
                speed={0.35}
                color="#60a5fa"
                opacity={0.45}
              />
            )}

            {showcaseBooks.map((book, idx) => (
              <Book3DMesh
                key={book.id}
                book={book}
                position={positions[idx] ?? [0, 0, 0]}
                rotation={rotations[idx] ?? [0, -0.3, 0]}
                scale={idx === activeIndex ? 1.05 : 0.86}
                floatOffset={idx * 1.9}
                reducedMotion={reducedMotion}
                onClick={() => setActiveIndex(idx)}
              />
            ))}

            <ContactShadows
              position={[0, -2.05, 0]}
              opacity={0.45}
              scale={10}
              blur={2.4}
              far={4}
              color="#020617"
            />
            <Environment preset="night" />
          </Suspense>
        </Canvas>
      </WebGLErrorBoundary>

      {activeBook && (
        <div className="glass-panel absolute inset-x-3 bottom-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3 sm:inset-x-6">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="inline-block h-2 w-2 rounded-full bg-sky-400 shadow-[0_0_8px_#38bdf8]" />
              <span className="text-[11px] font-medium uppercase tracking-wider text-sky-300">
                Interactive 3D Showcase • Click any book
              </span>
            </div>
            <p className="mt-0.5 truncate text-sm font-semibold text-white">
              {activeBook.title}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex gap-1">
              {showcaseBooks.map((b, i) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setActiveIndex(i)}
                  aria-label={`Focus ${b.title}`}
                  className={`h-2 rounded-full transition-all ${
                    i === activeIndex
                      ? "w-6 bg-sky-400"
                      : "w-2 bg-white/25 hover:bg-white/45"
                  }`}
                />
              ))}
            </div>
            <Link
              href={`/books/${activeBook.slug}`}
              className="rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-lg shadow-blue-600/25 transition hover:brightness-110"
            >
              View Book ({formatProductPrice(activeBook, currency)})
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
