export const WIDGET_IDS = [
  'clock',
  'weather',
  'calendar',
  'links',
  'reading',
  'markets',
  'companion',
  'network',
  'notes',
] as const
export type WidgetId = (typeof WIDGET_IDS)[number]

export const GRID_COLS = 12
export const MAX_ROWS = 24
export const ROW_UNIT = 64
export const GRID_GAP = 14

export interface Rect {
  x: number
  y: number
  w: number
  h: number
}

export interface WidgetPlacement extends Rect {
  visible: boolean
}

export interface LayoutState {
  version: 1
  widgets: Record<WidgetId, WidgetPlacement>
}

export interface WidgetLimits {
  minW: number
  minH: number
  maxW: number
  maxH: number
  defaultRect: Rect
}

export const WIDGET_LIMITS: Record<WidgetId, WidgetLimits> = {
  clock: { minW: 3, minH: 2, maxW: 12, maxH: 4, defaultRect: { x: 0, y: 0, w: 4, h: 3 } },
  weather: { minW: 3, minH: 2, maxW: 8, maxH: 4, defaultRect: { x: 4, y: 0, w: 4, h: 3 } },
  calendar: { minW: 3, minH: 5, maxW: 6, maxH: 8, defaultRect: { x: 4, y: 3, w: 4, h: 5 } },
  links: { minW: 3, minH: 2, maxW: 12, maxH: 5, defaultRect: { x: 0, y: 3, w: 4, h: 3 } },
  reading: { minW: 3, minH: 4, maxW: 12, maxH: 10, defaultRect: { x: 8, y: 0, w: 4, h: 4 } },
  markets: { minW: 3, minH: 3, maxW: 8, maxH: 6, defaultRect: { x: 0, y: 6, w: 4, h: 4 } },
  companion: { minW: 3, minH: 3, maxW: 8, maxH: 5, defaultRect: { x: 8, y: 4, w: 4, h: 3 } },
  network: { minW: 3, minH: 2, maxW: 8, maxH: 4, defaultRect: { x: 4, y: 8, w: 4, h: 2 } },
  notes: { minW: 3, minH: 3, maxW: 8, maxH: 6, defaultRect: { x: 8, y: 7, w: 4, h: 3 } },
}

export type ResolveResult =
  | { ok: true; widgets: Record<WidgetId, WidgetPlacement> }
  | { ok: false; reason: 'invalid' | 'bounds' | 'rows' }

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function cloneWidgets(
  widgets: Record<WidgetId, WidgetPlacement>,
): Record<WidgetId, WidgetPlacement> {
  const out = {} as Record<WidgetId, WidgetPlacement>
  for (const id of WIDGET_IDS) out[id] = { ...widgets[id] }
  return out
}

export function defaultLayout(): LayoutState {
  const widgets = {} as Record<WidgetId, WidgetPlacement>
  for (const id of WIDGET_IDS) {
    widgets[id] = { ...WIDGET_LIMITS[id].defaultRect, visible: true }
  }
  return { version: 1, widgets }
}

export function rectsOverlap(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y
}

export function rectBottom(rect: Rect): number {
  return rect.y + rect.h
}

export function isValidRect(id: WidgetId, rect: Rect): boolean {
  const limits = WIDGET_LIMITS[id]
  if (!rect || ![rect.x, rect.y, rect.w, rect.h].every((n) => Number.isInteger(n))) return false
  if (rect.x < 0 || rect.y < 0) return false
  if (rect.w < limits.minW || rect.w > limits.maxW) return false
  if (rect.h < limits.minH || rect.h > limits.maxH) return false
  if (rect.x + rect.w > GRID_COLS) return false
  if (rect.y + rect.h > MAX_ROWS) return false
  return true
}

export function resolveLayout(
  state: LayoutState,
  activeId: WidgetId,
  candidate: Rect,
): ResolveResult {
  if (!state.widgets[activeId]) return { ok: false, reason: 'invalid' }
  if (!isValidRect(activeId, candidate)) return { ok: false, reason: 'bounds' }

  const widgets = cloneWidgets(state.widgets)
  const activeRect: Rect = {
    x: candidate.x,
    y: candidate.y,
    w: candidate.w,
    h: candidate.h,
  }
  widgets[activeId] = { ...activeRect, visible: true }

  const placed: Array<{ id: WidgetId; rect: Rect }> = [{ id: activeId, rect: activeRect }]
  const orderIndex = new Map<WidgetId, number>(WIDGET_IDS.map((id, index) => [id, index]))
  const others = WIDGET_IDS.filter((id) => id !== activeId && widgets[id].visible).sort((a, b) => {
    const ra = state.widgets[a]
    const rb = state.widgets[b]
    return ra.y - rb.y || ra.x - rb.x || (orderIndex.get(a) ?? 0) - (orderIndex.get(b) ?? 0)
  })

  for (const id of others) {
    const original = state.widgets[id]
    let rect: Rect = { x: original.x, y: original.y, w: original.w, h: original.h }
    let guard = 0
    for (;;) {
      const colliders = placed.filter((entry) => rectsOverlap(rect, entry.rect))
      if (colliders.length === 0) break
      const nextY = Math.max(...colliders.map((entry) => rectBottom(entry.rect)))
      rect = { ...rect, y: nextY }
      guard += 1
      if (rectBottom(rect) > MAX_ROWS || guard > WIDGET_IDS.length + MAX_ROWS) {
        return { ok: false, reason: 'rows' }
      }
    }
    widgets[id] = { ...widgets[id], ...rect }
    placed.push({ id, rect })
  }

  return { ok: true, widgets }
}

export function moveWidget(state: LayoutState, id: WidgetId, x: number, y: number): ResolveResult {
  const rect = state.widgets[id]
  return resolveLayout(state, id, { ...rect, x, y })
}

export function resizeWidget(
  state: LayoutState,
  id: WidgetId,
  w: number,
  h: number,
): ResolveResult {
  const rect = state.widgets[id]
  return resolveLayout(state, id, { ...rect, w, h })
}

export function hideWidget(state: LayoutState, id: WidgetId): LayoutState {
  const widgets = cloneWidgets(state.widgets)
  widgets[id] = { ...widgets[id], visible: false }
  return { ...state, widgets }
}

export function findSpot(
  state: LayoutState,
  id: WidgetId,
  size?: { w: number; h: number },
): Rect | null {
  const limits = WIDGET_LIMITS[id]
  const w = Math.min(limits.maxW, Math.max(limits.minW, size?.w ?? state.widgets[id].w))
  const h = Math.min(limits.maxH, Math.max(limits.minH, size?.h ?? state.widgets[id].h))
  const occupied = WIDGET_IDS.filter((other) => other !== id && state.widgets[other].visible).map(
    (other) => state.widgets[other],
  )
  for (let y = 0; y + h <= MAX_ROWS; y += 1) {
    for (let x = 0; x + w <= GRID_COLS; x += 1) {
      const candidate: Rect = { x, y, w, h }
      if (!occupied.some((other) => rectsOverlap(candidate, other))) return candidate
    }
  }
  return null
}

export function showWidget(state: LayoutState, id: WidgetId): LayoutState | null {
  if (state.widgets[id].visible) return state
  const current = state.widgets[id]
  const occupied = WIDGET_IDS.filter((other) => other !== id && state.widgets[other].visible).map(
    (other) => state.widgets[other],
  )
  const preferred: Rect = { x: current.x, y: current.y, w: current.w, h: current.h }
  if (isValidRect(id, preferred) && !occupied.some((other) => rectsOverlap(preferred, other))) {
    const widgets = cloneWidgets(state.widgets)
    widgets[id] = { ...preferred, visible: true }
    return { ...state, widgets }
  }
  const spot = findSpot(state, id)
  if (!spot) return null
  const resolved = resolveLayout(state, id, spot)
  if (!resolved.ok) return null
  return { ...state, widgets: resolved.widgets }
}

export function visibleBottom(state: LayoutState): number {
  let bottom = 0
  for (const id of WIDGET_IDS) {
    const placement = state.widgets[id]
    if (placement.visible) bottom = Math.max(bottom, rectBottom(placement))
  }
  return bottom
}

function sanitizeNumber(value: unknown, fallback: number): number {
  const parsed = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(parsed) ? Math.round(parsed) : fallback
}

function sanitizePlacement(id: WidgetId, raw: unknown): WidgetPlacement {
  const limits = WIDGET_LIMITS[id]
  const fallback: WidgetPlacement = { ...limits.defaultRect, visible: true }
  if (!isRecord(raw)) return fallback
  const w = Math.min(limits.maxW, Math.max(limits.minW, sanitizeNumber(raw.w, fallback.w)))
  const h = Math.min(limits.maxH, Math.max(limits.minH, sanitizeNumber(raw.h, fallback.h)))
  const x = Math.min(GRID_COLS - w, Math.max(0, sanitizeNumber(raw.x, fallback.x)))
  const y = Math.min(MAX_ROWS - h, Math.max(0, sanitizeNumber(raw.y, fallback.y)))
  const visible = typeof raw.visible === 'boolean' ? raw.visible : fallback.visible
  return { x, y, w, h, visible }
}

export function normalizeLayout(raw: unknown): LayoutState {
  if (!isRecord(raw)) return defaultLayout()
  const source = isRecord(raw.widgets) ? raw.widgets : raw
  const placements = {} as Record<WidgetId, WidgetPlacement>
  let sawAny = false
  for (const id of WIDGET_IDS) {
    if (isRecord(source) && id in source) sawAny = true
    placements[id] = sanitizePlacement(id, isRecord(source) ? source[id] : undefined)
  }
  if (!sawAny) return defaultLayout()

  const orderIndex = new Map<WidgetId, number>(WIDGET_IDS.map((id, index) => [id, index]))
  const visibleIds = WIDGET_IDS.filter((id) => placements[id].visible).sort((a, b) => {
    const ra = placements[a]
    const rb = placements[b]
    return ra.y - rb.y || ra.x - rb.x || (orderIndex.get(a) ?? 0) - (orderIndex.get(b) ?? 0)
  })
  const placed: Rect[] = []
  for (const id of visibleIds) {
    let rect: Rect = { ...placements[id] }
    let guard = 0
    for (;;) {
      const colliders = placed.filter((other) => rectsOverlap(rect, other))
      if (colliders.length === 0) break
      rect = { ...rect, y: Math.max(...colliders.map((other) => rectBottom(other))) }
      guard += 1
      if (rectBottom(rect) > MAX_ROWS || guard > WIDGET_IDS.length + MAX_ROWS) {
        return defaultLayout()
      }
    }
    placements[id] = { ...placements[id], ...rect }
    placed.push(rect)
  }
  return { version: 1, widgets: placements }
}
