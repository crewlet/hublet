const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** A day as people read it: 2026-12-30 is "30 Dec 2026". */
export const day = (iso: string): string => { const [year, month, date] = iso.split('-').map(Number); return `${date} ${MONTHS[(month ?? 1) - 1]} ${year}`; };
/** A digest cut for the eye: its first twelve hex digits. The whole one is what gets copied. */
export const shortDigest = (digest: string): string => digest.replace(/^sha256:/, '').slice(0, 12);
