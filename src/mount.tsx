import type { ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { createAgent, registerTools } from '@ui-sdk/react/agent'
import '@fontsource-variable/manrope'
import '@fontsource-variable/geist-mono'
import './styles.css'

export function mount(page: ReactNode) {
  const root = document.getElementById('root')
  if (!root) throw new Error('Missing #root in the page HTML')
  registerTools(createAgent(), { allow: (step) => !step.confirm })
  createRoot(root).render(page)
}
