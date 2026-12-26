"use client";

import React, { Component, ErrorInfo, ReactNode, Suspense, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { ContactShadows, Environment, OrbitControls } from "@react-three/drei";
import { Rotate3D, Sparkles as SparkleIcon } from "lucide-react";
import { Book3DMesh, BookMeshData } from "./Book3DMesh";
import { BookCssFallback } from "./BookCssFallback";
import { useThreeCapabilities } from "./webgl-utils";

class ViewerErrorBoundary extends Component<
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
  componentDidCatch(_err: Error, _info: ErrorInfo) {}
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

export function BookDetail3DViewer({ book }: { book: BookMeshData }) {
  const { mounted, webglSupported, reducedMotion, isMobile } =
    useThreeCapabilities();
  const [pose, setPose] = useState<"showcase" | "front" | "spine">("showcase");

  const poseRotation: [number, number, number] =
    pose === "front"
      ? [0, 0, 0]
      : pose === "spine"
        ? [0.05, 1.25, 0]
        : [0.08, -0.45, 0.04];

  const fallback = (
    <div className="py-8">
      <BookCssFallback
        title={book.title}
        subtitle={book.subtitle}
        author={book.author}
        accentColor={book.accentColor}
        secondaryColor={book.secondaryColor}
        badge="Interactive"
      />
    </div>
  );

  return (
    <div className="glass-panel relative overflow-hidden rounded-3xl p-4">
      <div className="pointer-events-none absolute -top-24 left-1/2 h-56 w-56 -translate-x-1/2 rounded-full bg-blue-600/25 blur-3xl" />

      {!mounted || !webglSupported ? (
        fallback
      ) : (
        <div className="h-[370px] w-full sm:h-[430px]">
          <ViewerErrorBoundary fallback={fallback}>
            <Canvas
              shadows={!isMobile}
              dpr={isMobile ? [1, 1.4] : [1, 2]}
              camera={{ position: [0, 0.15, 4.7], fov: 38 }}
              gl={{ antialias: true, alpha: true }}
            >
              <Suspense fallback={null}>
                <ambientLight intensity={0.75} />
                <directionalLight position={[4, 5, 5]} intensity={1.8} color="#f0f9ff" />
                <pointLight position={[-4, 1, 3]} intensity={2.0} color="#3b82f6" />
                <pointLight position={[4, -2, 2]} intensity={1.8} color="#8b5cf6" />

                <Book3DMesh
                  book={book}
                  position={[0, 0.05, 0]}
                  rotation={poseRotation}
                  scale={1.1}
                  reducedMotion={reducedMotion}
                  interactiveHover={false}
                />

                <OrbitControls
                  enablePan={false}
                  enableZoom={false}
                  minPolarAngle={Math.PI / 3}
                  maxPolarAngle={(Math.PI * 2) / 3}
                  autoRotate={!reducedMotion && pose === "showcase"}
                  autoRotateSpeed={0.9}
                />

                <ContactShadows
                  position={[0, -1.7, 0]}
                  opacity={0.5}
                  scale={7}
                  blur={2.4}
                  far={3.5}
                />
                <Environment preset="night" />
              </Suspense>
            </Canvas>
          </ViewerErrorBoundary>
        </div>
      )}

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3">
        <span className="inline-flex items-center gap-1.5 text-xs text-slate-300">
          <Rotate3D className="h-3.5 w-3.5 text-sky-400" />
          Drag to rotate 360°
        </span>
        <div className="flex gap-1.5">
          {(["showcase", "front", "spine"] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setPose(mode)}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium capitalize transition ${
                pose === mode
                  ? "bg-blue-600 text-white"
                  : "bg-white/5 text-slate-300 hover:bg-white/10"
              }`}
            >
              {mode === "showcase" ? (
                <span className="inline-flex items-center gap-1">
                  <SparkleIcon className="h-3 w-3" /> 3D Tilt
                </span>
              ) : (
                mode
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
