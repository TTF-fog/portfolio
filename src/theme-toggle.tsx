import { Toggle } from '@ui-sdk/react/toggle'

export function ThemeToggle() {
  function changeTheme(pressed: boolean) {
    const theme = pressed ? 'dark' : 'light'
    document.documentElement.dataset.theme = theme
    try {
      localStorage.setItem('theme', theme)
    } catch {
      // The active theme still works when the browser blocks storage.
    }
  }

  return (
    <Toggle className="theme-toggle" aria-label="Dark mode" defaultPressed={document.documentElement.dataset.theme === 'dark'} onPressedChange={changeTheme}>
      <svg className="theme-moon" aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="M20.5 14A9 9 0 0 1 10 3.5 9 9 0 1 0 20.5 14Z" />
      </svg>
      <svg className="theme-sun" aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
      </svg>
      <span>Dark mode</span>
      <span className="theme-indicator" aria-hidden="true" />
    </Toggle>
  )
}
