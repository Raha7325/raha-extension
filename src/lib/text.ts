export function stripControlChars(input: string): string {
  let out = ''
  for (const char of input) {
    const code = char.codePointAt(0) ?? 0
    if (code < 32 || code === 127) continue
    out += char
  }
  return out
}

export function cleanText(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return ''
  return stripControlChars(value).trim().slice(0, maxLength)
}
