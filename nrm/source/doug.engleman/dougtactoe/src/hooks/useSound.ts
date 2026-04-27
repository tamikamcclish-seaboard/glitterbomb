import { useRef, useCallback } from 'react'

export function useSound() {
  const ctxRef = useRef<AudioContext | null>(null)

  const getCtx = useCallback((): AudioContext => {
    if (!ctxRef.current) {
      ctxRef.current = new AudioContext()
    }
    if (ctxRef.current.state === 'suspended') {
      void ctxRef.current.resume()
    }
    return ctxRef.current
  }, [])

  // Short oink sweep: low → high → mid
  const playOink = useCallback(() => {
    try {
      const ac = getCtx()
      const t = ac.currentTime
      const osc = ac.createOscillator()
      const gain = ac.createGain()
      osc.connect(gain)
      gain.connect(ac.destination)
      osc.type = 'sine'
      osc.frequency.setValueAtTime(220, t)
      osc.frequency.linearRampToValueAtTime(460, t + 0.09)
      osc.frequency.linearRampToValueAtTime(300, t + 0.22)
      gain.gain.setValueAtTime(0.25, t)
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25)
      osc.start(t)
      osc.stop(t + 0.26)
    } catch {
      // AudioContext unavailable (e.g. SSR / tests)
    }
  }, [getCtx])

  // Ascending fanfare: C E G C
  const playWin = useCallback(() => {
    try {
      const ac = getCtx()
      const t = ac.currentTime
      const notes = [523.25, 659.25, 783.99, 1046.5]
      notes.forEach((freq, i) => {
        const osc = ac.createOscillator()
        const gain = ac.createGain()
        osc.connect(gain)
        gain.connect(ac.destination)
        const start = t + i * 0.13
        osc.type = 'sine'
        osc.frequency.value = freq
        gain.gain.setValueAtTime(0.25, start)
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.28)
        osc.start(start)
        osc.stop(start + 0.29)
      })
    } catch {
      // AudioContext unavailable
    }
  }, [getCtx])

  // Descending sad tones
  const playDraw = useCallback(() => {
    try {
      const ac = getCtx()
      const t = ac.currentTime
      const notes = [330, 277, 233]
      notes.forEach((freq, i) => {
        const osc = ac.createOscillator()
        const gain = ac.createGain()
        osc.connect(gain)
        gain.connect(ac.destination)
        const start = t + i * 0.2
        osc.type = 'sawtooth'
        osc.frequency.value = freq
        gain.gain.setValueAtTime(0.15, start)
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.22)
        osc.start(start)
        osc.stop(start + 0.23)
      })
    } catch {
      // AudioContext unavailable
    }
  }, [getCtx])

  return { playOink, playWin, playDraw }
}
