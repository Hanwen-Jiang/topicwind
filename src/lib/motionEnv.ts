const SOFTWARE_WEBGL_RE =
  /SwiftShader|llvmpipe|Software Rasterizer|Basic Render Driver|Mesa OffScreen/i;

let cachedSoftwareWebGL: boolean | null = null;

export function isReducedMotionPreferred(): boolean {
  if (typeof window === "undefined") return false;
  return (
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export function isSoftwareWebGLRenderer(
  existingGl?: WebGLRenderingContext | null
): boolean {
  if (cachedSoftwareWebGL !== null) return cachedSoftwareWebGL;
  if (typeof document === "undefined") return true;

  let tempGl: WebGLRenderingContext | null = null;
  let gl: WebGLRenderingContext | null = existingGl ?? null;

  try {
    if (!gl) {
      const probeCanvas = document.createElement("canvas");
      probeCanvas.width = 1;
      probeCanvas.height = 1;
      tempGl = probeCanvas.getContext("webgl", {
        antialias: false,
        failIfMajorPerformanceCaveat: true,
      });
      gl = tempGl;
    }

    if (!gl) {
      cachedSoftwareWebGL = true;
      return true;
    }

    const debugExt = gl.getExtension("WEBGL_debug_renderer_info");
    const unmasked = debugExt
      ? String(gl.getParameter(debugExt.UNMASKED_RENDERER_WEBGL) || "")
      : "";
    const renderer = String(gl.getParameter(gl.RENDERER) || "");
    cachedSoftwareWebGL =
      SOFTWARE_WEBGL_RE.test(unmasked) || SOFTWARE_WEBGL_RE.test(renderer);
    return cachedSoftwareWebGL;
  } catch {
    cachedSoftwareWebGL = true;
    return true;
  } finally {
    if (tempGl) {
      try {
        tempGl.getExtension("WEBGL_lose_context")?.loseContext();
      } catch {
        // Ignore cleanup failures
      }
    }
  }
}
