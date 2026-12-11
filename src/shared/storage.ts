export function readStoredValue(key: string): unknown {
  try {
    const value = globalThis.localStorage?.getItem(key)
    return value == null ? undefined : JSON.parse(value)
  } catch {
    return undefined
  }
}

export function writeStoredValue(key: string, value: unknown) {
  try {
    const storage = globalThis.localStorage
    if (!storage) return false
    storage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}
