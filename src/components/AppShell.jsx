import { lazy, Suspense, useRef } from 'react'
import PageHeader from './PageHeader'
import PrimaryNav from './PrimaryNav'
import styles from './AppShell.module.css'
import { useTheme } from '../theme/ThemeProvider'
import { getPreset } from '../theme/theme'

const CommandPalette = lazy(() => import('./CommandPalette'))

function QuickNoteIcon() {
  return (
    <svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 5v14M5 12h14" />
    </svg>
  )
}

export default function AppShell({ activeView, onNavigate, children }) {
  const paletteRef = useRef(null)
  const { theme } = useTheme()
  const forestColors = getPreset('forest').colors
  const isDefaultTheme = theme.presetId === 'forest' && Object.keys(forestColors).every(key => theme.colors[key] === forestColors[key])
  const themeStyle = {
    '--theme-accent': theme.colors.accent,
    '--theme-background': theme.colors.background,
    '--theme-foreground': theme.colors.foreground,
  }

  return (
    <div className={styles.shell} style={themeStyle} data-theme={theme.presetId} data-default-theme={isDefaultTheme}>
      <a className={styles.skipLink} href="#main-content">Skip to main content</a>
      <PageHeader activeView={activeView} onNavigate={onNavigate} />
      <div className={styles.frame}>
        <PrimaryNav activeView={activeView} onNavigate={onNavigate} />
        <div className={styles.workspace}>
          <main id="main-content" className={styles.main} tabIndex="-1">
            {children}
          </main>
        </div>
      </div>
      <button
        type="button"
        className={styles.quickNoteWidget}
        onClick={() => paletteRef.current?.open()}
        aria-label="Open command palette"
        data-tooltip="Command palette"
      >
        <QuickNoteIcon />
      </button>
      <Suspense fallback={null}>
        <CommandPalette ref={paletteRef} onNavigate={onNavigate} />
      </Suspense>
    </div>
  )
}
