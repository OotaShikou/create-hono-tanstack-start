import type { KeyboardEvent } from 'react'

const IME_KEY_CODE = 229

export const pressed = (event: KeyboardEvent, key: 'Enter' | 'Escape') =>
  event.key === key && !event.nativeEvent.isComposing && event.keyCode !== IME_KEY_CODE
