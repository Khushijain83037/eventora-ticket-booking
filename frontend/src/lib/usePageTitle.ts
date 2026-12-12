import { useEffect } from 'react';

const SITE = 'Eventora';

/** Sets the browser tab title, so tabs, history and screen readers name the page. */
export function usePageTitle(title?: string) {
  useEffect(() => {
    document.title = title ? `${title} · ${SITE}` : `${SITE} · Find and book events`;
  }, [title]);
}
