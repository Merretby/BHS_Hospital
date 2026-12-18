import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'
import { CheckCircle2, Info, X } from 'lucide-react'

type Tone = 'success' | 'info'
interface Toast { id: number; message: string; tone: Tone }
const ToastContext = createContext<(message: string, tone?: Tone) => void>(() => {})

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const dismiss = (id: number) => setToasts((ts) => ts.filter((t) => t.id !== id))
  const push = useCallback((message: string, tone: Tone = 'success') => {
    const id = Date.now() + Math.random()
    setToasts((ts) => [...ts.slice(-2), { id, message, tone }])
    window.setTimeout(() => dismiss(id), 3800)
  }, [])
  return (
    <ToastContext.Provider value={push}>
      {children}
      <div aria-live="polite" className="no-print pointer-events-none fixed inset-x-0 bottom-4 z-[80] flex flex-col items-center gap-2 px-4">
        {toasts.map((t) => (
          <div key={t.id} role="status" className="animate-fade-in pointer-events-auto flex items-center gap-3 rounded-xl bg-brand-950 px-4 py-3 text-sm text-white shadow-lift">
            {t.tone === 'success' ? <CheckCircle2 className="size-5 shrink-0 text-leaf-500" /> : <Info className="size-5 shrink-0 text-brand-300" />}
            <span>{t.message}</span>
            <button onClick={() => dismiss(t.id)} className="ms-2 rounded p-1 text-white/70 hover:text-white" aria-label="×">
              <X className="size-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export const useToast = () => useContext(ToastContext)
