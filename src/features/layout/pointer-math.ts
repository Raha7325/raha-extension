import { GRID_COLS, GRID_GAP } from './grid-engine'

export interface PointerGeometry {
  left: number
  top: number
  colStep: number
  rowStep: number
  rtl: boolean
}

export function moveColumnFromPointer({
  clientX,
  grabDX,
  geometry,
  width,
  cols = GRID_COLS,
}: {
  clientX: number
  grabDX: number
  geometry: PointerGeometry
  width: number
  cols?: number
}): number {
  const maxLeftCol = Math.max(0, cols - width)
  const visualLeft = clientX - grabDX - geometry.left
  const leftCol = Math.min(maxLeftCol, Math.max(0, Math.round(visualLeft / geometry.colStep)))
  return geometry.rtl ? cols - width - leftCol : leftCol
}

export function resizeWidthFromPointer({
  clientX,
  geometry,
  base,
  cols = GRID_COLS,
}: {
  clientX: number
  geometry: PointerGeometry
  base: { x: number; w: number }
  cols?: number
}): number {
  const visualLeft =
    geometry.left + (geometry.rtl ? cols - base.x - base.w : base.x) * geometry.colStep
  const inlineStart = geometry.rtl
    ? visualLeft + base.w * geometry.colStep - GRID_GAP
    : geometry.left + base.x * geometry.colStep
  const distance = geometry.rtl ? inlineStart - clientX : clientX - inlineStart
  return Math.round((distance + GRID_GAP) / geometry.colStep)
}
