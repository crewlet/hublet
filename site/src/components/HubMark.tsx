// The shapes are in pixels of the mark at its one size.
/** The outline around the whole character, the body inside it, and the visor. Every gap is cut out of them, so the ground shows through. */
const CHARACTER = [
  'M24.05 0.34L25.14 1.32L27.77 3.76V9.2L26.49 10.48L31.15 13.28L29.19 16.54L25 14.02V22H20V19.67H20.46V21.54H24.54V13.2L26.65 14.47L29.04 15.91L30.52 13.44L26.14 10.8L25.75 10.57L26.23 10.09L27.31 9.01V3.96L24.83 1.66L23.88 0.8H8.12L7.17 1.66L4.69 3.96V9.01L5.83 10.15L6.25 10.57L1.48 13.44L2.96 15.91L7.46 13.2V21.54H11.54V19.67H12V22H7V14.02L2.81 16.54L0.85 13.28L5.51 10.48L4.23 9.2V3.76L6.86 1.32L7.95 0.34Z',
  'M14.99 1.2L15 1.21L15.73 1.91L15.96 2.07L16.9 1.21L16.91 1.2H23.72L24.56 1.96L26.91 4.13V8.84L25.88 9.87L25.1 10.65L29.97 13.57L28.9 15.36L24.14 12.5V21.14H20.86V19.67H21.28L23.47 17.47L23.67 17.28V13.72L23.47 13.53L21.47 11.53L21.28 11.33H10.72L9.38 12.67L8.33 13.72V17.28L10.53 19.47L10.72 19.67H11.14V21.14H7.86V12.5L3.1 15.36L2.03 13.57L6.9 10.65L5.09 8.84V4.13L7.44 1.96L8.28 1.2ZM22.62 3.23L8.95 3.24L8.93 10.53H22.64Z',
  'M9.43 3.6L22.23 3.62L22.25 10.14L9.42 10.11ZM11.01 5V9.06H13.13L13.11 5.02ZM19 5.02L19.02 9.06H21.09L21.08 5.02Z',
];
const PLUG = 'M13 12V13H16V15H13V16H16V18H13V19H11L9 17V16H3.7L5.36 15H9V14L11 12Z';
const SOCKET = 'M21 12L23 14V15H26.64L28.3 16H23V17L21 19H18V12ZM19 13V15H21V13ZM19 16V18H21V16Z';

/**
 * The Hub's mark: Crewlet's character with its arms open and its hands down, and in its hands a plug and a socket about to meet. The head
 * and the visor are the kit's; the kit has no pose with the arms down, so the character is drawn here for now.
 */
export function HubMark() {
  return (
    <svg className="hub-mark" width={32} height={22} viewBox="0 0 32 22" aria-hidden="true">
      <g fill="#7c56ff">{CHARACTER.map((shape) => <path key={shape} d={shape} />)}</g>
      <path fill="#f7f7f4" d={PLUG} />
      <path fill="#c4b0ff" d={SOCKET} />
    </svg>
  );
}
