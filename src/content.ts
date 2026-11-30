export const profile = {
  name: 'ttf',
  bio: "I design hardware that works, and software that can leverage it",
  email: 'adh.ishaan10@gmail.com',
}

const categories = ['Hardware', 'Software'] as const

type Project = {
  id: string
  title: string
  category: (typeof categories)[number]
  year: string
  summary: string
  description: string
  cover?: { src: string; alt: string; width: number; height: number }
  model?: { src: string; alt: string; preview: string; orientation?: string }
  repository?: string
}

const imageDirectory = `${import.meta.env.BASE_URL}images/`
const modelDirectory = `${import.meta.env.BASE_URL}models/`

export const projects: Project[] = [
  {
    id: 'uecg',
    title: 'uECG',
    category: 'Hardware',
    year: '2026',
    summary: 'A tiny four-layer board for wireless ECG capture.',
    description: 'An 18.92 x 18.60 mm four-layer board for wireless ECG capture and transmission, combining an nRF52840-based HJ-840 module, AD8232 analog front end, and LSM6DSR motion sensor.',
    model: { src: `${modelDirectory}uecg.glb`, alt: '3D model of the uECG circuit board', preview: `${imageDirectory}uecg-preview.png`, orientation: '180deg 0deg 0deg' },
    repository: 'https://github.com/TTF-fog/uECG',
  },
  {
    id: 'field-notes',
    title: 'Field Notes',
    category: 'Software',
    year: '2026',
    summary: 'A desktop logger for live readings from the bench.',
    description: 'A small desktop app that reads measurements from a serial port, plots them live, and saves a session for later. I built it to compare runs without copying data between tools.',
    cover: { src: `${imageDirectory}field-notes.svg`, alt: 'Mockup of a desktop logger charting live voltage readings', width: 750, height: 600 },
  },
  {
    id: 'pico2probe',
    title: 'Pico2Probe',
    category: 'Hardware',
    year: '2026',
    summary: 'An RP2354A USB-C debug probe for SWD and UART.',
    description: 'An RP2354A-based debug probe with USB-C, SWD, UART, and an addressable LED. It runs a modified version of the Raspberry Pi debugprobe firmware.',
    model: { src: `${modelDirectory}pico2probe.glb`, alt: '3D model of the Pico2Probe circuit board', preview: `${imageDirectory}pico2probe-preview.png` },
    repository: 'https://github.com/TTF-fog/Pico2Probe',
  },
  {
    id: 'fixture-kit',
    title: 'Fixture Kit',
    category: 'Hardware',
    year: '2024',
    summary: 'A set of fixtures for testing boards before assembly.',
    description: 'A collection of 3D-printed holders and replaceable probe plates that keep small boards steady while I test them.',
  },
  {
    id: 'trace-diff',
    title: 'Trace Diff',
    category: 'Software',
    year: '2025',
    summary: 'A command-line tool for comparing serial captures.',
    description: 'Trace Diff aligns two captures on a known event and prints the lines that differ so I can see what changed after a firmware update.',
  },
  {
    id: 'parts-index',
    title: 'Parts Index',
    category: 'Software',
    year: '2024',
    summary: 'A searchable inventory of parts and their datasheets.',
    description: 'A local inventory that links each component to its storage bin and datasheet. It grew out of buying the same parts twice.',
  },
]

export const projectGroups = categories.map((category) => ({
  category,
  projects: projects.filter((project) => project.category === category),
}))
