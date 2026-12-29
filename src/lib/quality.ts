/** Phones, tablets and small computers get lighter cars, fewer of them and simpler effects. */
export const isWeak = () => {
  if (typeof navigator === 'undefined') return false
  const { deviceMemory = 8, hardwareConcurrency = 8 } = navigator as Navigator & { deviceMemory?: number }
  return matchMedia('(pointer: coarse)').matches || deviceMemory <= 4 || hardwareConcurrency <= 4
}

/** Goes to 1 when the device still cannot keep up after the picture was made less sharp: fewer cars and no extras. */
export const quality = { level: 0 }
