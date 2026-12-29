import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { EMPTY_ENQUIRY, makeReference, type Enquiry } from '../utils/enquiry'
import { addRequest } from '../utils/requests'
import { cleanDate } from '../utils/dates'

interface State {
  step: 1 | 2
  draft: Enquiry
  sent: { reference: string; data: Enquiry } | null
}
const KEY = 'bhs.enquiry'
const INITIAL: State = { step: 1, draft: EMPTY_ENQUIRY, sent: null }

/** The draft uses sessionStorage only: it survives reloads and language changes but not the tab. */
function load(): State {
  try {
    const raw = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as State | null
    if (!raw) return INITIAL
    const draft = { ...EMPTY_ENQUIRY, ...raw.draft }
    draft.checkIn = cleanDate(draft.checkIn)
    if (!draft.checkIn) draft.checkOut = ''
    return { step: raw.step === 2 && draft.checkIn ? 2 : 1, draft, sent: raw.sent ?? null }
  } catch {
    return INITIAL
  }
}

interface Value extends State {
  update: (patch: Partial<Enquiry> | ((d: Enquiry) => Enquiry)) => void
  goTo: (step: 1 | 2) => void
  /** Sends the draft, or `data` from a form of its own such as the extended stays page */
  complete: (data?: Enquiry) => void
  restart: () => void
}
const Ctx = createContext<Value | null>(null)

export function EnquiryProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(load)
  const latest = useRef(state)
  useEffect(() => {
    latest.current = state
    try {
      sessionStorage.setItem(KEY, JSON.stringify(state))
    } catch {
      /* storage unavailable: the form still works in memory */
    }
  }, [state])
  const update = useCallback<Value['update']>((patch) => setState((s) => ({ ...s, draft: typeof patch === 'function' ? patch(s.draft) : { ...s.draft, ...patch } })), [])
  const goTo = useCallback((step: 1 | 2) => setState((s) => ({ ...s, step })), [])
  // Clearing the draft on success means going back can never submit the same request twice
  const complete = useCallback((data?: Enquiry) => {
    if (latest.current.sent && !data) return
    const sent = { reference: makeReference(), data: data ?? latest.current.draft }
    addRequest(sent.reference, sent.data)
    setState((s) => ({ step: 1, draft: data ? s.draft : EMPTY_ENQUIRY, sent }))
  }, [])
  const restart = useCallback(() => setState((s) => ({ ...s, step: 1, sent: null })), [])
  const value = useMemo(() => ({ ...state, update, goTo, complete, restart }), [state, update, goTo, complete, restart])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useEnquiry() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useEnquiry must be used inside EnquiryProvider')
  return v
}
