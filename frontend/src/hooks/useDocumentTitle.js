import { useEffect } from 'react'

const APP_NAME = 'API Monitor'

/**
 * Keeps the browser tab title in sync with the current page.
 * This is a legitimate useEffect: document.title lives outside React.
 */
export function useDocumentTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · ${APP_NAME}` : APP_NAME
  }, [title])
}
