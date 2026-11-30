import { cleanup } from '@testing-library/react'
import { afterEach, vi } from 'vitest'

vi.mock('@google/model-viewer', () => ({}))

declare global {
  var __UI_SDK_STRICT__: boolean | undefined
}

globalThis.__UI_SDK_STRICT__ = true
Element.prototype.getAnimations = () => []
Element.prototype.scrollIntoView = function () {}

afterEach(() => {
  cleanup()
  localStorage.clear()
  delete document.documentElement.dataset.theme
})
