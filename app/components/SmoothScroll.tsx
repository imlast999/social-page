'use client'

import { useEffect } from 'react'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

export default function SmoothScroll() {
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (mq.matches) return

    gsap.registerPlugin(ScrollTrigger)

    const lenis = new Lenis({
      autoRaf: true,
      lerp: 0.09,
      smoothWheel: true,
      wheelMultiplier: 1,
      touchMultiplier: 1.5,
      virtualScroll: () => {
        // Never intercept wheel if page has no scrollable overflow yet
        return document.documentElement.scrollHeight > window.innerHeight
      },
    })

    lenis.on('scroll', ScrollTrigger.update)

    const ro = new ResizeObserver(() => {
      lenis.resize()
      ScrollTrigger.refresh()
    })
    ro.observe(document.body)

    return () => {
      ro.disconnect()
      lenis.destroy()
    }
  }, [])

  return null
}
