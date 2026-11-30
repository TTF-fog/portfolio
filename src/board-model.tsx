import { createElement, useEffect, useRef, useState } from 'react'

export function BoardModel({ src, alt, preview, orientation }: { src: string; alt: string; preview: string; orientation?: string }) {
  const viewer = useRef<HTMLElement>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')

  useEffect(() => {
    const element = viewer.current!
    let mounted = true
    const ready = () => setStatus('ready')
    const failed = () => { if (mounted) setStatus('error') }
    element.addEventListener('load', ready)
    element.addEventListener('error', failed)
    void import('@google/model-viewer').catch(failed)

    return () => {
      mounted = false
      element.removeEventListener('load', ready)
      element.removeEventListener('error', failed)
    }
  }, [])

  return (
    <div className="board-preview" data-status={status} onKeyDown={(event) => event.stopPropagation()}>
      {createElement('model-viewer', {
        ref: viewer,
        src,
        alt,
        orientation,
        'camera-controls': true,
        'disable-zoom': true,
        'disable-pan': true,
        'interaction-prompt': 'none',
        'touch-action': 'pan-y',
        'camera-orbit': '30deg 55deg 110%',
        'orbit-sensitivity': '0.55',
        'shadow-intensity': '0.7',
        'environment-image': 'neutral',
        exposure: '1',
        loading: 'lazy',
      })}
      <img className="model-preview-image" src={preview} alt="" aria-hidden="true" />
      {status === 'error' && <span className="model-status">3D preview unavailable. See the project for design files.</span>}
      {status === 'ready' && <span className="model-hint" aria-hidden="true">Drag to rotate</span>}
    </div>
  )
}
