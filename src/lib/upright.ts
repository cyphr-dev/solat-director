/** How far the solat screen is turned on its side, for what stands in it. */
export const turnOf = (e: Element | null) => (e?.closest<HTMLElement>('[data-rot]')?.dataset.rot ?? '0') as '0' | '90' | '270'

/** A place on the display as the reader sees it, with a turned screen stood upright: its left is the reader's left. Only for comparing places with each other. */
export const upright = (r: DOMRect, rot = '0') => rot === '90' ? new DOMRect(r.top, -r.right, r.height, r.width) : rot === '270' ? new DOMRect(-r.bottom, r.left, r.height, r.width) : r
