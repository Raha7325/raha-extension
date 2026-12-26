import { cleanText } from '@/lib/text'
import { uid } from '@/lib/url'

export const NOTES_KEY = 'raha.notes'
export const NOTES_TABS = ['notes', 'todos'] as const
export type NotesTab = (typeof NOTES_TABS)[number]

export const MAX_NOTE_LENGTH = 20000
export const MAX_TODO_TEXT_LENGTH = 200
export const MAX_TODOS = 200

export interface TodoItem {
  id: string
  text: string
  done: boolean
}

export interface NotesState {
  version: 1
  activeTab: NotesTab
  note: string
  todos: TodoItem[]
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function defaultNotes(): NotesState {
  return { version: 1, activeTab: 'notes', note: '', todos: [] }
}

export function cleanNoteText(value: unknown): string {
  if (typeof value !== 'string') return ''
  let out = ''
  for (const char of value.replace(/\r\n?/g, '\n')) {
    const code = char.codePointAt(0) ?? 0
    if (code === 9 || code === 10 || (code >= 32 && code !== 127)) out += char
  }
  return out.slice(0, MAX_NOTE_LENGTH)
}

export function cleanTodoText(value: unknown): string {
  if (typeof value !== 'string') return ''
  return cleanText(value.replace(/\s+/g, ' '), MAX_TODO_TEXT_LENGTH)
}

export function makeTodo(text: string): TodoItem | null {
  const cleaned = cleanTodoText(text)
  if (!cleaned) return null
  return { id: uid('todo_'), text: cleaned, done: false }
}

export function normalizeNotes(raw: unknown): NotesState {
  if (!isRecord(raw)) return defaultNotes()
  const activeTab =
    typeof raw.activeTab === 'string' && (NOTES_TABS as readonly string[]).includes(raw.activeTab)
      ? (raw.activeTab as NotesTab)
      : 'notes'
  const note = cleanNoteText(raw.note)

  const todos: TodoItem[] = []
  const seenIds = new Set<string>()
  if (Array.isArray(raw.todos)) {
    for (const entry of raw.todos) {
      if (todos.length >= MAX_TODOS) break
      if (!isRecord(entry)) continue
      const text = cleanTodoText(entry.text)
      if (!text) continue
      let id = typeof entry.id === 'string' ? entry.id.trim().slice(0, 80) : ''
      if (!id || seenIds.has(id)) id = uid('todo_')
      seenIds.add(id)
      todos.push({ id, text, done: entry.done === true })
    }
  }

  return { version: 1, activeTab, note, todos }
}
