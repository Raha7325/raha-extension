import { EyeOff, GripVertical } from 'lucide-react'
import {
  type ComponentType,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  useEffect,
  useRef,
  useState,
} from 'react'
import { CalendarCard } from '@/features/calendar/CalendarCard'
import { ClockCard } from '@/features/clock/ClockCard'
import { CompanionCard } from '@/features/companion/CompanionCard'
import { LinksCard } from '@/features/links/LinksCard'
import { MarketsCard } from '@/features/markets/MarketsCard'
import { NetworkCard } from '@/features/network/NetworkCard'
import { NotesCard } from '@/features/notes/NotesCard'
import { ReadingCard } from '@/features/reading/ReadingCard'
import { WeatherCard } from '@/features/weather/WeatherCard'
import { type MessageKey, useI18n } from '@/lib/i18n'
import {
  GRID_COLS,
  GRID_GAP,
  hideWidget,
  type LayoutState,
  MAX_ROWS,
  moveWidget,
  type Rect,
  ROW_UNIT,
  resizeWidget,
  resolveLayout,
  visibleBottom,
  WIDGET_IDS,
  WIDGET_LIMITS,
  type WidgetId,
  type WidgetPlacement,
} from './grid-engine'
import { moveColumnFromPointer, type PointerGeometry, resizeWidthFromPointer } from './pointer-math'

const WIDGET_COMPONENTS: Record<WidgetId, ComponentType> = {
  clock: ClockCard,
  weather: WeatherCard,
  calendar: CalendarCard,
  links: LinksCard,
  reading: ReadingCard,
  markets: MarketsCard,
  companion: CompanionCard,
  network: NetworkCard,
  notes: NotesCard,
}

type Geometry = PointerGeometry

interface DragState {
  id: WidgetId
  mode: 'move' | 'resize'
  pointerId: number
  captureEl: Element
  layout: LayoutState
  base: Rect
  candidate: Rect
  geometry: Geometry
  grabDX: number
  grabDY: number
  resolved: Record<WidgetId, WidgetPlacement> | null
}

function measureGrid(element: HTMLDivElement | null, rtl: boolean): Geometry | null {
  if (!element) return null
  const rect = element.getBoundingClientRect()
  const colWidth = (rect.width - (GRID_COLS - 1) * GRID_GAP) / GRID_COLS
  if (!(colWidth > 0)) return null
  return {
    left: rect.left,
    top: rect.top,
    colStep: colWidth + GRID_GAP,
    rowStep: ROW_UNIT + GRID_GAP,
    rtl,
  }
}

const GUIDE_COLUMNS = [
  'col-1',
  'col-2',
  'col-3',
  'col-4',
  'col-5',
  'col-6',
  'col-7',
  'col-8',
  'col-9',
  'col-10',
  'col-11',
  'col-12',
] as const

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

export function BentoGrid({
  layout,
  onLayoutChange,
  editing,
  onExitEditing,
  helperId,
}: {
  layout: LayoutState
  onLayoutChange: (next: LayoutState) => void
  editing: boolean
  onExitEditing: () => void
  helperId?: string
}) {
  const { t, dir } = useI18n()
  const gridRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef<DragState | null>(null)
  const [previewWidgets, setPreviewWidgets] = useState<Record<WidgetId, WidgetPlacement> | null>(
    null,
  )
  const [draggingId, setDraggingId] = useState<WidgetId | null>(null)

  useEffect(() => {
    if (!editing) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || dragRef.current) return
      const target = event.target as HTMLElement | null
      const typing =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      if (typing || document.querySelector('dialog[open]')) return
      event.preventDefault()
      onExitEditing()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [editing, onExitEditing])

  const widgets = previewWidgets ?? layout.widgets
  const visibleIds = WIDGET_IDS.filter((id) => widgets[id].visible)
  const orderIndex = new Map(WIDGET_IDS.map((id, index) => [id, index]))
  const orderedIds = editing
    ? visibleIds
    : [...visibleIds].sort((a, b) => {
        const ra = widgets[a]
        const rb = widgets[b]
        return ra.y - rb.y || ra.x - rb.x || (orderIndex.get(a) ?? 0) - (orderIndex.get(b) ?? 0)
      })

  const applyHidden = (id: WidgetId) => {
    if (dragRef.current) return
    onLayoutChange(hideWidget(layout, id))
  }

  const startMove = (event: ReactPointerEvent<HTMLDivElement>, id: WidgetId) => {
    if (!editing || event.button !== 0 || dragRef.current) return
    const target = event.target as HTMLElement
    if (target.closest('[data-edit-action]')) return
    const geometry = measureGrid(gridRef.current, dir === 'rtl')
    if (!geometry) return
    const element = event.currentTarget
    const elementRect = element.getBoundingClientRect()
    const placement = layout.widgets[id]
    const base: Rect = { x: placement.x, y: placement.y, w: placement.w, h: placement.h }
    dragRef.current = {
      id,
      mode: 'move',
      pointerId: event.pointerId,
      captureEl: element,
      layout,
      base,
      candidate: { ...base },
      geometry,
      grabDX: event.clientX - elementRect.left,
      grabDY: event.clientY - elementRect.top,
      resolved: null,
    }
    setDraggingId(id)
    try {
      element.setPointerCapture(event.pointerId)
    } catch {
      // ignore
    }
    event.preventDefault()
  }

  const startResize = (event: ReactPointerEvent<HTMLButtonElement>, id: WidgetId) => {
    if (!editing || event.button !== 0 || dragRef.current) return
    const geometry = measureGrid(gridRef.current, dir === 'rtl')
    if (!geometry) return
    event.stopPropagation()
    event.preventDefault()
    const placement = layout.widgets[id]
    const base: Rect = { x: placement.x, y: placement.y, w: placement.w, h: placement.h }
    dragRef.current = {
      id,
      mode: 'resize',
      pointerId: event.pointerId,
      captureEl: event.currentTarget,
      layout,
      base,
      candidate: { ...base },
      geometry,
      grabDX: 0,
      grabDY: 0,
      resolved: null,
    }
    setDraggingId(id)
    try {
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch {
      // ignore
    }
  }

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    const { geometry, base } = drag

    if (drag.mode === 'move') {
      const rawY = event.clientY - drag.grabDY - geometry.top
      const x = moveColumnFromPointer({
        clientX: event.clientX,
        grabDX: drag.grabDX,
        geometry,
        width: base.w,
      })
      const y = clamp(Math.round(rawY / geometry.rowStep), 0, MAX_ROWS - base.h)
      if (x === drag.candidate.x && y === drag.candidate.y) return
      const candidate = { ...drag.candidate, x, y }
      const result = resolveLayout(drag.layout, drag.id, candidate)
      if (!result.ok) return
      drag.candidate = candidate
      drag.resolved = result.widgets
      setPreviewWidgets(result.widgets)
      return
    }

    const limits = WIDGET_LIMITS[drag.id]
    const top = geometry.top + base.y * geometry.rowStep
    const w = clamp(
      resizeWidthFromPointer({ clientX: event.clientX, geometry, base }),
      limits.minW,
      Math.min(limits.maxW, GRID_COLS - base.x),
    )
    const h = clamp(
      Math.round((event.clientY - top + GRID_GAP) / geometry.rowStep),
      limits.minH,
      Math.min(limits.maxH, MAX_ROWS - base.y),
    )
    if (w === drag.candidate.w && h === drag.candidate.h) return
    const candidate = { ...drag.candidate, w, h }
    const result = resolveLayout(drag.layout, drag.id, candidate)
    if (!result.ok) return
    drag.candidate = candidate
    drag.resolved = result.widgets
    setPreviewWidgets(result.widgets)
  }

  const finishPointer = (event: ReactPointerEvent<HTMLDivElement>, commit: boolean) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    try {
      if (drag.captureEl.hasPointerCapture?.(event.pointerId)) {
        drag.captureEl.releasePointerCapture(event.pointerId)
      }
    } catch {
      // ignore
    }
    dragRef.current = null
    setDraggingId(null)
    setPreviewWidgets(null)
    if (!commit || !drag.resolved) return
    const resolved = drag.resolved
    const changed = WIDGET_IDS.some((id) => {
      const next = resolved[id]
      const current = drag.layout.widgets[id]
      return (
        next.x !== current.x || next.y !== current.y || next.w !== current.w || next.h !== current.h
      )
    })
    if (changed) onLayoutChange({ ...drag.layout, widgets: resolved })
  }

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>, id: WidgetId) => {
    if (!editing || dragRef.current) return
    if (event.key === 'Escape') {
      event.preventDefault()
      onExitEditing()
      return
    }
    if (event.key === 'h' || event.key === 'H') {
      event.preventDefault()
      applyHidden(id)
      return
    }
    const arrows = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']
    if (!arrows.includes(event.key)) return
    event.preventDefault()
    const placement = layout.widgets[id]
    if (event.shiftKey) {
      const dw = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
      const dh = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0
      const result = resizeWidget(layout, id, placement.w + dw, placement.h + dh)
      if (result.ok) onLayoutChange({ ...layout, widgets: result.widgets })
      return
    }
    const dx =
      event.key === 'ArrowLeft'
        ? dir === 'rtl'
          ? 1
          : -1
        : event.key === 'ArrowRight'
          ? dir === 'rtl'
            ? -1
            : 1
          : 0
    const dy = event.key === 'ArrowUp' ? -1 : event.key === 'ArrowDown' ? 1 : 0
    const result = moveWidget(layout, id, placement.x + dx, placement.y + dy)
    if (result.ok) onLayoutChange({ ...layout, widgets: result.widgets })
  }

  if (orderedIds.length === 0) {
    return <div className="empty-widgets">{t('page.emptyWidgets')}</div>
  }

  return (
    <div className="bento-wrap">
      {editing ? (
        <div className="grid-guide" aria-hidden="true">
          {GUIDE_COLUMNS.slice(0, GRID_COLS).map((column) => (
            <span key={column} />
          ))}
        </div>
      ) : null}
      <div
        ref={gridRef}
        className={`bento-grid ${editing ? 'is-editing' : ''}`.trim()}
        style={
          { '--bento-rows': Math.max(1, visibleBottom({ ...layout, widgets })) } as CSSProperties
        }
      >
        {orderedIds.map((id) => {
          const placement = widgets[id]
          const Component = WIDGET_COMPONENTS[id]
          const title = t(`widget.${id}.title` as MessageKey)
          const style = {
            gridColumn: `${placement.x + 1} / span ${placement.w}`,
            gridRow: `${placement.y + 1} / span ${placement.h}`,
            '--h': placement.h,
          } as CSSProperties
          return (
            <div
              key={id}
              className={`widget-shell ${editing ? 'is-editing' : ''} ${
                draggingId === id ? 'is-dragging' : ''
              }`.trim()}
              data-widget={id}
              data-editing={editing ? 'true' : undefined}
              style={style}
              tabIndex={editing ? 0 : undefined}
              role={editing ? 'group' : undefined}
              aria-label={editing ? `${t('page.editLayoutAria')}: ${title}` : undefined}
              aria-describedby={editing ? helperId : undefined}
              onPointerDown={editing ? (event) => startMove(event, id) : undefined}
              onPointerMove={editing ? handlePointerMove : undefined}
              onPointerUp={editing ? (event) => finishPointer(event, true) : undefined}
              onPointerCancel={editing ? (event) => finishPointer(event, false) : undefined}
              onKeyDown={editing ? (event) => handleKeyDown(event, id) : undefined}
            >
              <Component />
              {editing ? (
                <>
                  <span className="edit-chip edit-chip-move" aria-hidden="true">
                    <GripVertical size={13} strokeWidth={2} />
                    {t('page.moveHandle')}
                  </span>
                  <button
                    type="button"
                    data-edit-action
                    className="edit-hide"
                    aria-label={`${t('page.hideWidget')}: ${title}`}
                    title={t('page.hideWidget')}
                    onClick={(event) => {
                      event.stopPropagation()
                      applyHidden(id)
                    }}
                  >
                    <EyeOff size={15} strokeWidth={1.9} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    data-edit-action
                    className="resize-handle"
                    aria-label={`${t('page.resizeHandle')}: ${title}`}
                    title={t('page.resizeHandle')}
                    onPointerDown={(event) => startResize(event, id)}
                  >
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                      <path
                        d="M3 11 11 3M7 12l5-5M11 12l1-1"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                      />
                    </svg>
                  </button>
                </>
              ) : null}
            </div>
          )
        })}
      </div>
    </div>
  )
}
