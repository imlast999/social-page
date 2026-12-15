'use client'

import React, { useEffect, useRef } from 'react'

/**
 * Volumetric WebGL FBM Mist Overlay scoped to the locked VIP card,
 * with offscreen pause (IntersectionObserver) and reduced-motion support.
 */
export function VipFogOverlay() {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const container = containerRef.current
    const canvas = canvasRef.current
    if (!container || !canvas) return

    const gl = canvas.getContext('webgl', { alpha: true, antialias: false })
    if (!gl) return

    const vsSource = `
      attribute vec2 position;
      void main() {
        gl_Position = vec4(position, 0.0, 1.0);
      }
    `

    const fsSource = `
      precision highp float;
      uniform float u_time;
      uniform vec2 u_resolution;
      uniform vec2 u_mouse;

      float hash(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
      }

      float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          float a = hash(i);
          float b = hash(i + vec2(1.0, 0.0));
          float c = hash(i + vec2(0.0, 1.0));
          float d = hash(i + vec2(1.0, 1.0));
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(a, b, u.x) + (c - a) * u.y * (1.0 - u.x) + (d - b) * u.x * u.y;
      }

      float fbm(vec2 p) {
          float v = 0.0;
          float a = 0.5;
          for (int i = 0; i < 6; i++) {
              v += a * noise(p);
              p *= 2.0;
              a *= 0.5;
          }
          return v;
      }

      void main() {
          vec2 uv = gl_FragCoord.xy / u_resolution.xy;
          uv.x *= u_resolution.x / u_resolution.y;

          vec2 mPos = u_mouse / u_resolution.xy;
          mPos.x *= u_resolution.x / u_resolution.y;
          float dist = distance(uv, mPos);

          vec2 q = vec2(0.0);
          q.x = fbm(uv + 0.07 * u_time);
          q.y = fbm(uv + vec2(1.0, 1.0));

          vec2 r = vec2(0.0);
          r.x = fbm(uv + 1.0 * q + vec2(1.7, 9.2) + 0.15 * u_time);
          r.y = fbm(uv + 1.0 * q + vec2(8.3, 2.8) + 0.126 * u_time);

          float f = fbm(uv + r);

          // Deep zinc palette with misty highlights
          vec3 baseColor = vec3(0.03, 0.03, 0.05);
          vec3 mistColor = vec3(0.18, 0.20, 0.25);
          vec3 accentColor = vec3(0.30, 0.35, 0.45);

          vec3 color = mix(baseColor, mistColor, f);
          color = mix(color, accentColor, dot(q, r) * 0.5);

          // Subtle mouse glow
          float mouseGlow = smoothstep(0.35, 0.0, dist);
          color += mouseGlow * 0.05 * vec3(0.6, 0.7, 1.0);

          // Post-processing with slight translucency so the blurred VIP menu shows beneath
          color = pow(color, vec3(1.1)) * 1.4;
          float alpha = clamp(0.68 + f * 0.28, 0.68, 0.94);
          gl_FragColor = vec4(color, alpha);
      }
    `

    const compileShader = (type: number, source: string) => {
      const shader = gl.createShader(type)
      if (!shader) return null
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      return shader
    }

    const vs = compileShader(gl.VERTEX_SHADER, vsSource)
    const fs = compileShader(gl.FRAGMENT_SHADER, fsSource)
    const program = gl.createProgram()
    if (!vs || !fs || !program) return

    gl.attachShader(program, vs)
    gl.attachShader(program, fs)
    gl.linkProgram(program)
    gl.useProgram(program)

    const vertices = new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1])
    const buffer = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW)

    const posAttrib = gl.getAttribLocation(program, 'position')
    gl.enableVertexAttribArray(posAttrib)
    gl.vertexAttribPointer(posAttrib, 2, gl.FLOAT, false, 0, 0)

    const timeLoc = gl.getUniformLocation(program, 'u_time')
    const resLoc = gl.getUniformLocation(program, 'u_resolution')
    const mouseLoc = gl.getUniformLocation(program, 'u_mouse')

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
    const syncSize = () => {
      const w = Math.max(1, Math.floor(container.clientWidth * dpr))
      const h = Math.max(1, Math.floor(container.clientHeight * dpr))
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
        gl.viewport(0, 0, w, h)
      }
    }
    syncSize()

    const mouse = { x: canvas.width * 0.5, y: canvas.height * 0.5 }
    const handleMouseMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect()
      mouse.x = (e.clientX - rect.left) * dpr
      mouse.y = (rect.bottom - e.clientY) * dpr
    }
    window.addEventListener('mousemove', handleMouseMove, { passive: true })

    const resizeObs =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(syncSize) : null
    resizeObs?.observe(container)

    const reducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    let inView = true
    let animationFrameId = 0

    const drawFrame = (timeMs: number) => {
      syncSize()
      gl.uniform1f(timeLoc, timeMs * 0.001)
      gl.uniform2f(resLoc, canvas.width, canvas.height)
      gl.uniform2f(mouseLoc, mouse.x, mouse.y)
      gl.drawArrays(gl.TRIANGLES, 0, 6)
    }

    const render = (timeMs: number) => {
      if (!inView || reducedMotion) return
      drawFrame(timeMs)
      animationFrameId = requestAnimationFrame(render)
    }

    const intObs =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            ([entry]) => {
              inView = entry.isIntersecting
              if (inView && !reducedMotion && !animationFrameId) {
                animationFrameId = requestAnimationFrame(render)
              } else if (!inView && animationFrameId) {
                cancelAnimationFrame(animationFrameId)
                animationFrameId = 0
              }
            },
            { threshold: 0.05 }
          )
        : null
    intObs?.observe(container)

    if (reducedMotion) {
      drawFrame(1200)
    } else {
      animationFrameId = requestAnimationFrame(render)
    }

    return () => {
      window.removeEventListener('mousemove', handleMouseMove)
      resizeObs?.disconnect()
      intObs?.disconnect()
      if (animationFrameId) cancelAnimationFrame(animationFrameId)
      gl.deleteBuffer(buffer)
      gl.deleteProgram(program)
      gl.deleteShader(vs)
      gl.deleteShader(fs)
    }
  }, [])

  return (
    <div ref={containerRef} className="absolute inset-0 z-10 overflow-hidden select-none">
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full pointer-events-none backdrop-blur-[2px]"
        style={{ background: 'rgba(9, 9, 11, 0.65)' }}
      />

      {/* Edge vignette so mist blends smoothly into the card border */}
      <div
        className="absolute inset-0 pointer-events-none"
        aria-hidden="true"
        style={{
          boxShadow: 'inset 0 0 42px 14px rgba(8, 8, 12, 0.85)',
        }}
      />

      {/* Foreground message floating above the mist */}
      <div className="relative z-20 h-full min-h-[240px] flex flex-col items-center justify-center text-center px-6 py-10">
        <span className="mb-3 px-3 py-1 rounded-full bg-zinc-950/80 border border-zinc-700/80 shadow-lg font-mono text-[11px] uppercase tracking-[0.2em] text-amber-300 backdrop-blur-sm">
          Locked · Validation Pending
        </span>
        <p className="text-base sm:text-lg font-mono font-medium text-white max-w-md drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)]">
          The VIP Signals channel is not available yet...
        </p>
        <p className="mt-2 text-xs text-zinc-300/90 max-w-md drop-shadow-[0_1px_8px_rgba(0,0,0,0.95)]">
          Access stays closed until at least one strategy passes Six Pillars v2 validation.
        </p>
      </div>
    </div>
  )
}
