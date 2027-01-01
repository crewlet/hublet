import { LINKS } from '../data/links';

const OUT = [['Crewlet', LINKS.crewlet], ['Docs', LINKS.docs], ['GitHub', LINKS.github], ['Security', LINKS.security], ['Rules', LINKS.rules], ['License', LINKS.licence]] as const;

/** The foot of every page: where Crewlet's other places are, and whose site this is. */
export function Foot() {
  return (
    <footer className="ft">
      <div className="col ft-in">
        <nav className="ft-nav" aria-label="Crewlet">{OUT.map(([label, to]) => <a key={label} href={to} target="_blank" rel="noreferrer">{label}</a>)}</nav>
        <span className="ft-own">© 2026 Crewlet</span>
      </div>
    </footer>
  );
}
