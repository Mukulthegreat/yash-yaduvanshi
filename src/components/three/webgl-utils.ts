"use client";

import { useEffect, useState } from "react";

export function useThreeCapabilities() {
  const [state, setState] = useState({
    mounted: false,
    webglSupported: false,
    reducedMotion: false,
    isMobile: false,
  });

  useEffect(() => {
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    const isMobile =
      typeof window !== "undefined" && window.innerWidth < 768;

    let webglSupported = false;
    try {
      const canvas = document.createElement("canvas");
      const gl =
        canvas.getContext("webgl2", { failIfMajorPerformanceCaveat: false }) ||
        canvas.getContext("webgl", { failIfMajorPerformanceCaveat: false });
      webglSupported = Boolean(gl);
    } catch {
      webglSupported = false;
    }

    setState({
      mounted: true,
      webglSupported,
      reducedMotion: Boolean(reduced),
      isMobile,
    });
  }, []);

  return state;
}
