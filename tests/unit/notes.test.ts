import { describe, expect, it } from 'vitest'
import {
  cleanNoteText,
  cleanTodoText,
  defaultNotes,
  MAX_NOTE_LENGTH,
  MAX_TODO_TEXT_LENGTH,
  MAX_TODOS,
  makeTodo,
  normalizeNotes,
} from '@/features/notes/notes-store'

describe('notes store', () => {
  it('returns defaults for missing or malformed input', () => {
    expect(normalizeNotes(undefined)).toEqual(defaultNotes())
    expect(normalizeNotes('nope')).toEqual(defaultNotes())
    expect(normalizeNotes({ activeTab: 'chat', note: 42, todos: 'nope' })).toEqual(defaultNotes())
  })

  it('keeps multiline notes, normalizes line endings and strips control chars', () => {
    const raw = '  line one\r\nline two\tindented\u0000\u0007 end  '
    const expected = '  line one\nline two\tindented end  '
    expect(cleanNoteText(raw)).toBe(expected)
    expect(normalizeNotes({ note: raw }).note).toBe(expected)
    expect(cleanNoteText('x'.repeat(MAX_NOTE_LENGTH + 50)).length).toBe(MAX_NOTE_LENGTH)
  })

  it('accepts known tabs and falls back to notes', () => {
    expect(normalizeNotes({ activeTab: 'todos' }).activeTab).toBe('todos')
    expect(normalizeNotes({ activeTab: 'other' }).activeTab).toBe('notes')
  })

  it('cleans todos, drops invalid entries, dedupes ids and caps the list', () => {
    const state = normalizeNotes({
      todos: [
        { id: 'a', text: '  Buy   milk  ', done: true },
        { id: 'a', text: 'Duplicate id', done: 'yes' },
        { id: 'blank', text: ' \n\t ' },
        'bad',
        { text: 'No id' },
        { id: 'x', text: 'y'.repeat(MAX_TODO_TEXT_LENGTH + 20), done: false },
      ],
    })
    expect(state.todos).toHaveLength(4)
    expect(state.todos[0]).toEqual({ id: 'a', text: 'Buy milk', done: true })
    expect(state.todos[1]?.text).toBe('Duplicate id')
    expect(state.todos[1]?.id).not.toBe('a')
    expect(state.todos[1]?.done).toBe(false)
    expect(state.todos[2]?.text).toBe('No id')
    expect(state.todos[2]?.id).toMatch(/^todo_/)
    expect(state.todos[3]?.text.length).toBe(MAX_TODO_TEXT_LENGTH)
    expect(state.todos[3]?.done).toBe(false)

    const many = Array.from({ length: MAX_TODOS + 5 }, (_, index) => ({
      id: `id-${index}`,
      text: `Task ${index}`,
    }))
    expect(normalizeNotes({ todos: many }).todos).toHaveLength(MAX_TODOS)
  })

  it('makeTodo validates text and builds unchecked items', () => {
    const todo = makeTodo('  Call   the bank  ')
    expect(todo).toMatchObject({ text: 'Call the bank', done: false })
    expect(todo?.id).toMatch(/^todo_/)
    expect(makeTodo('   ')).toBeNull()
    expect(makeTodo('\u0000')).toBeNull()
    expect(cleanTodoText('a\nb')).toBe('a b')
  })

  it('round-trips a valid state', () => {
    const state = {
      version: 1 as const,
      activeTab: 'todos' as const,
      note: 'Remember this\nline',
      todos: [{ id: 'one', text: 'Task one', done: true }],
    }
    expect(normalizeNotes(JSON.parse(JSON.stringify(state)))).toEqual(state)
  })
})
