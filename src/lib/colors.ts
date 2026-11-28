/** Colour helpers used to validate admin-editable theme colours (WCAG). */

export const HEX_COLOR = /^#[0-9a-fA-F]{6}$/

export function isHexColor(v: string): boolean {
  return HEX_COLOR.test(v)
}

function channel(c: number) {
  const s = c / 255
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
}

export function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16)
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255)
}

export function contrastRatio(a: string, b: string): number {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number]
  return (l1 + 0.05) / (l2 + 0.05)
}

/** Picks black or white text for a background colour. */
export function readableOn(bg: string): '#ffffff' | '#04111f' {
  return contrastRatio(bg, '#ffffff') >= contrastRatio(bg, '#04111f') ? '#ffffff' : '#04111f'
}

/**
 * Buttons and navy surfaces always render WHITE text in this theme, so an
 * admin-chosen colour must reach WCAG AA (4.5:1) against white.
 */
export function isAccessibleButtonColor(bg: string): boolean {
  return isHexColor(bg) && contrastRatio(bg, '#ffffff') >= 4.5
}
