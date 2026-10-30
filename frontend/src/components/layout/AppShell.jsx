import { useEffect, useRef, useState } from 'react'
import { Outlet } from 'react-router'
import styles from './AppShell.module.css'
import { Header } from './Header.jsx'
import { Sidebar } from './Sidebar.jsx'

const NAV_ID = 'primary-navigation'

/**
 * Application frame: sidebar + header + routed page content (<Outlet />).
 * Owns one piece of UI state: whether the mobile navigation drawer is open.
 * Refs give direct access to DOM nodes for focus management (a11y), not for rendering.
 */
export function AppShell() {
  const [isNavOpen, setIsNavOpen] = useState(false)
  const sidebarRef = useRef(null)
  const menuButtonRef = useRef(null)
  const mainRef = useRef(null)

  // Dismissed (Escape / backdrop): focus goes back to the control that opened the drawer.
  const dismissNav = () => {
    setIsNavOpen(false)
    menuButtonRef.current?.focus()
  }

  // Navigated from the drawer: the focused link is about to be hidden, so move focus to the new page.
  const handleNavigate = () => {
    if (!isNavOpen) return
    setIsNavOpen(false)
    mainRef.current?.focus()
  }

  // While open: move focus into the drawer and close it with Escape.
  // Focus and `document` listeners are outside React's rendering, so an effect fits.
  useEffect(() => {
    if (!isNavOpen) return undefined
    sidebarRef.current?.querySelector('a')?.focus()
    const onKeyDown = (event) => {
      if (event.key !== 'Escape') return
      setIsNavOpen(false)
      menuButtonRef.current?.focus()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [isNavOpen])

  return (
    <div className={styles.shell}>
      <a href="#main-content" className={styles.skipLink}>
        Skip to main content
      </a>
      <Sidebar ref={sidebarRef} id={NAV_ID} isOpen={isNavOpen} onNavigate={handleNavigate} />
      {isNavOpen && (
        <button
          type="button"
          className={styles.backdrop}
          aria-label="Close navigation"
          onClick={dismissNav}
        />
      )}
      <div className={styles.main}>
        <Header
          menuButtonRef={menuButtonRef}
          isNavOpen={isNavOpen}
          navId={NAV_ID}
          onToggleNav={() => setIsNavOpen((open) => !open)}
        />
        <main id="main-content" ref={mainRef} className={styles.content} tabIndex={-1}>
          <Outlet />
        </main>
      </div>
    </div>
  )
}
