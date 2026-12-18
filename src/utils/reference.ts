const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

/** Demo booking reference, e.g. BHS-DEMO-7K2Q-9XHT */
export function makeReference(existing: string[] = []): string {
  for (;;) {
    const bytes = crypto.getRandomValues(new Uint8Array(8))
    const chars = Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join('')
    const ref = `BHS-DEMO-${chars.slice(0, 4)}-${chars.slice(4)}`
    if (!existing.includes(ref)) return ref
  }
}
