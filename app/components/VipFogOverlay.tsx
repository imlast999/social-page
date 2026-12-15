'use client'

import React, { useEffect, useRef } from 'react'

/**
 * Mist Background Component (21st.dev GLSL FBM shader)
 * Scoped to the VIP card with responsive sizing and cursor highlight.
 */
export function VipFogOverlay() {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const container = containerRef.current
    const canvas = canvasRef.current
    if (!container || !canvas) return

    const gl = canvas.getContext('webgl')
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
      uniform float u_hover;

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
          q.x = fbm(uv + 0.14 * u_time);
          q.y = fbm(uv + vec2(1.0, 1.0) - 0.06 * u_time);

          vec2 r = vec2(0.0);
          r.x = fbm(uv + 1.0 * q + vec2(1.7, 9.2) + 0.24 * u_time);
          r.y = fbm(uv + 1.0 * q + vec2(8.3, 2.8) + 0.19 * u_time);

          float f = fbm(uv + r);

          // Deep zinc palette with misty highlights
          vec3 baseColor = vec3(0.03, 0.03, 0.05);
          vec3 mistColor = vec3(0.18, 0.20, 0.25);
          vec3 accentColor = vec3(0.3, 0.35, 0.45);

          vec3 color = mix(baseColor, mistColor, f);
          color = mix(color, accentColor, dot(q, r) * 0.5);

          // Interactive cursor highlight on hover
          float mouseGlow = smoothstep(0.42, 0.0, dist) * u_hover;
          color += mouseGlow * 0.18 * vec3(0.6, 0.75, 1.0);

          // Post-processing
          color = pow(color, vec3(1.1)) * 1.4;
          gl_FragColor = vec4(color, 1.0);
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
    const hoverLoc = gl.getUniformLocation(program, 'u_hover')

    const syncSize = () => {
      const w = Math.max(1, container.clientWidth)
      const h = Math.max(1, container.clientHeight)
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
        gl.viewport(0, 0, w, h)
      }
    }
    syncSize()

    const mouse = { x: canvas.width * 0.5, y: canvas.height * 0.5 }
    let hoverTarget = 0
    let hoverCurrent = 0

    const handlePointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect()
      const inside =
        e.clientX >= rect.left &&
        e.clientX <= rect.right &&
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom
      hoverTarget = inside ? 1 : 0
      if (inside) {
        mouse.x = e.clientX - rect.left
        mouse.y = rect.bottom - e.clientY
      }
    }

    window.addEventListener('pointermove', handlePointerMove, { passive: true })

    let animationFrameId = 0
    const render = (time: number) => {
      syncSize()
      hoverCurrent += (hoverTarget - hoverCurrent) * 0.12

      gl.uniform1f(timeLoc, time * 0.001)
      gl.uniform2f(resLoc, canvas.width, canvas.height)
      gl.uniform2f(mouseLoc, mouse.x, mouse.y)
      gl.uniform1f(hoverLoc, hoverCurrent)

      gl.drawArrays(gl.TRIANGLES, 0, 6)
      animationFrameId = requestAnimationFrame(render)
    }

    animationFrameId = requestAnimationFrame(render)

    return () => {
      window.removeEventListener('pointermove', handlePointerMove)
      cancelAnimationFrame(animationFrameId)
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
        className="absolute inset-0 w-full h-full pointer-events-none opacity-[0.88]"
        style={{ background: '#09090b' }}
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
