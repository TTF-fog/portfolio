import { runInNewContext } from 'node:vm'
import { expect, test } from 'vitest'
import themeScript from '../../public/theme.js?raw'

test.each([
  { saved: null, systemDark: false, expected: 'light' },
  { saved: null, systemDark: true, expected: 'dark' },
  { saved: 'light', systemDark: true, expected: 'light' },
  { saved: 'dark', systemDark: false, expected: 'dark' },
  { saved: 'invalid', systemDark: true, expected: 'dark' },
  { saved: new Error('Storage blocked'), systemDark: true, expected: 'dark' },
])('theme starts as $expected with saved=$saved and systemDark=$systemDark', ({ saved, systemDark, expected }) => {
  runInNewContext(themeScript, {
    document,
    matchMedia: () => ({ matches: systemDark }),
    localStorage: {
      getItem() {
        if (saved instanceof Error) throw saved
        return saved
      },
    },
  })

  expect(document.documentElement.dataset.theme).toBe(expected)
})
