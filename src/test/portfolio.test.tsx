import { createAgent } from '@ui-sdk/react/agent'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test } from 'vitest'
import { Archive } from '../archive'
import { BoardModel } from '../board-model'
import { Home } from '../home'

const agent = createAgent()

async function actAsAgent(request: Parameters<typeof agent.act>[0]) {
  await act(async () => {
    const result = await agent.act(request)
    expect(result.ok, result.error?.message).toBe(true)
  })
}

test('featured projects link to their entries in the full archive', () => {
  render(<Home />)
  expect(screen.getByRole('link', { name: 'About' }).getAttribute('aria-current')).toBe('page')
  const showcase = within(screen.getByRole('region', { name: 'Selected work' }))
  expect(showcase.getByRole('link', { name: 'All projects' }).getAttribute('href')).toBe('/portfolio/projects/')
  expect(showcase.getByRole('link', { name: 'View uECG' }).getAttribute('href')).toBe('/portfolio/projects/#uecg')
  expect(showcase.getByRole('link', { name: 'View Pico2Probe' }).getAttribute('href')).toBe('/portfolio/projects/#pico2probe')
  const models = Array.from(document.querySelectorAll('model-viewer'))
  expect(models.map((model) => model.getAttribute('src'))).toEqual(['/portfolio/models/uecg.glb', '/portfolio/models/pico2probe.glb'])
})

test('the hardware carousel exposes paging and lets an agent pause rotation', async () => {
  render(<Home />)
  const user = userEvent.setup()
  const controls = within(screen.getByRole('region', { name: 'Selected work' }))
  expect(controls.getByRole('button', { name: 'Previous project' })).toBeTruthy()
  expect(controls.getByRole('button', { name: 'Next project' })).toBeTruthy()
  expect(controls.getByRole('button', { name: 'Pause rotation' })).toBeTruthy()
  await actAsAgent({ steps: [{ ref: 'Selected work', action: 'pause' }] })
  expect(controls.getByRole('button', { name: 'Start rotation' })).toBeTruthy()

  await user.click(controls.getByRole('button', { name: 'Start rotation' }))
  expect(controls.getByRole('button', { name: 'Pause rotation' })).toBeTruthy()
})

test('a loaded board model shows its rotation hint', () => {
  const { container } = render(<BoardModel src="/models/uecg.glb" alt="uECG board" preview="/images/uecg-preview.png" />)
  fireEvent.load(container.querySelector('model-viewer')!)
  expect(screen.getByText('Drag to rotate')).toBeTruthy()
})

test('a failed board model keeps its preview and explains the failure', () => {
  const { container } = render(<BoardModel src="/models/uecg.glb" alt="uECG board" preview="/images/uecg-preview.png" />)
  fireEvent.error(container.querySelector('model-viewer')!)
  expect(screen.getByText('3D preview unavailable. See the project for design files.')).toBeTruthy()
  expect(container.querySelector('.model-preview-image')?.getAttribute('src')).toBe('/images/uecg-preview.png')
})

test('a project deep link opens its details and puts the trigger in the keyboard flow', async () => {
  render(<Archive initialProjectId="field-notes" />)
  const user = userEvent.setup()
  expect(screen.getByRole('link', { name: 'Projects' }).getAttribute('aria-current')).toBe('page')
  const software = within(screen.getByRole('region', { name: 'Software' }))
  const fieldNotes = software.getByRole('button', { name: 'Field Notes' })
  expect(document.activeElement).toBe(fieldNotes)
  expect(software.getByRole('region', { name: 'Field Notes' })).toBeTruthy()

  await user.tab()
  const traceDiff = software.getByRole('button', { name: 'Trace Diff' })
  expect(document.activeElement).toBe(traceDiff)
  await user.keyboard('{Enter}')
  expect(software.getByRole('region', { name: 'Trace Diff' })).toBeTruthy()
  expect(fieldNotes.getAttribute('aria-expanded')).toBe('false')
  await user.keyboard(' ')
  expect(traceDiff.getAttribute('aria-expanded')).toBe('false')
})

test('the archive starts at its navigation for a non-project fragment', async () => {
  render(<Archive initialProjectId="main" />)
  const user = userEvent.setup()

  await user.tab()
  expect(document.activeElement).toBe(screen.getByRole('link', { name: 'Skip to content' }))
})

test('an agent can find and open a project in each archive section', async () => {
  render(<Archive />)
  const components = agent.snapshot()

  await actAsAgent({ steps: [{ ref: 'Dark mode', action: 'setPressed', args: [true] }] })
  expect(document.documentElement.dataset.theme).toBe('dark')

  for (const { group, id, title } of [
    { group: 'Hardware projects', id: 'uecg', title: 'uECG' },
    { group: 'Software projects', id: 'field-notes', title: 'Field Notes' },
  ]) {
    expect(components.find((entry) => entry.label === group)?.items).toContainEqual(
      expect.objectContaining({ value: id, label: expect.stringContaining(title) }),
    )
    await actAsAgent({ steps: [{ ref: group, action: 'open', args: [id] }] })
    expect(screen.getByRole('region', { name: title })).toBeTruthy()
    if (id === 'uecg') expect(screen.getByRole('link', { name: 'View uECG on GitHub' }).getAttribute('href')).toBe('https://github.com/TTF-fog/uECG')
  }
})

test('dark mode works with the keyboard and carries over between pages', async () => {
  const user = userEvent.setup()
  const home = render(<Home />)
  const toggle = screen.getByRole('button', { name: 'Dark mode' })
  toggle.focus()
  await user.keyboard(' ')
  expect(toggle.getAttribute('aria-pressed')).toBe('true')
  expect(document.documentElement.dataset.theme).toBe('dark')
  expect(localStorage.getItem('theme')).toBe('dark')

  home.unmount()
  render(<Archive />)
  const archiveToggle = screen.getByRole('button', { name: 'Dark mode' })
  expect(archiveToggle.getAttribute('aria-pressed')).toBe('true')
  await user.click(archiveToggle)
  expect(document.documentElement.dataset.theme).toBe('light')
  expect(localStorage.getItem('theme')).toBe('light')
})
