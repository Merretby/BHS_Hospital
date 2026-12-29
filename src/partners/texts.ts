import { addTexts } from '../admin/i18n'
import { AR, EN_SHARED, FR } from './texts.data'

/** Loaded with the partner pages only, on both sides. English is written in the components. */
addTexts({ en: EN_SHARED, fr: { ...FR, ': ': '\u00a0: ' }, ar: {
  ...AR,
  ', ': '، ',
  // Isolated, or a range written after a Latin name would show its dates in the wrong order
  '{from} to {to}': '\u2067{from} إلى {to}\u2069',
} })
