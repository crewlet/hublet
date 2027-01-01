import { useEffect } from 'react';

const SITE = 'Crewlet Hub';
const ABOUT = 'Integrations for Crewlet agents. See what agents can do in the apps your company uses, what each integration needs and which hosts it connects to.';

/** What a page's head says: the window's title, and the sentence that search engines show. */
export interface Head { title: string; about: string }
let head: Head = { title: SITE, about: ABOUT };
/** While the pages are built: the head of the one that was just drawn. */
export const headOf = (): Head => head;

/** The page's own name, then the site's. Home has the site's alone. */
export const useTitle = (title?: string, about: string = ABOUT): void => {
  const whole = title ? `${title} · ${SITE}` : SITE;
  if (import.meta.env.SSR) head = { title: whole, about };
  useEffect(() => { document.title = whole; }, [whole]);
};
