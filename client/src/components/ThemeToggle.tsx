import { useEffect, useState } from 'react'

function ThemeToggle() {
  const [dark, setDark] = useState(() => localStorage.getItem('nova-theme') === 'dark')

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    localStorage.setItem('nova-theme', dark ? 'dark' : 'light')
  }, [dark])

  return (
    <button
      type="button"
      aria-pressed={dark}
      aria-label="Dark mode"
      onClick={() => setDark((current) => !current)}
      className="button-secondary min-w-10 px-3"
      title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
    >
      <span aria-hidden="true" className="text-base leading-none">{dark ? '☀' : '☾'}</span>
    </button>
  )
}

export default ThemeToggle
