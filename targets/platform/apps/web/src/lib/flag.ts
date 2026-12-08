const guarded = <T>(storageOf: () => Storage, run: (storage: Storage) => T, fallback: T) => {
  try {
    return run(storageOf())
  } catch {
    return fallback
  }
}

export const flagOf = (
  key: string,
  { storageOf = () => localStorage, maxAgeMs = Infinity } = {},
) => ({
  isSet: () =>
    guarded(
      storageOf,
      (storage) => {
        const raw = storage.getItem(key)
        return raw !== null && Date.now() - Number(raw) < maxAgeMs
      },
      false,
    ),
  set: () => guarded(storageOf, (storage) => storage.setItem(key, String(Date.now())), undefined),
  clear: () => guarded(storageOf, (storage) => storage.removeItem(key), undefined),
})

export const sessionFlagOf = (key: string, maxAgeMs = Infinity) =>
  flagOf(key, { storageOf: () => sessionStorage, maxAgeMs })
