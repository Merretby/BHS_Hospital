import { useState } from 'react'
import { tx } from '../i18n'
import { Area, Btn, Panel, time } from '../ui'
import { addNote, may, staffDb } from '../../partners/access'
import { useDone } from './kit'

export function NotesPanel({ partnerId, propertyId }: { partnerId: string; propertyId?: string }) {
  const done = useDone()
  const [text, setText] = useState('')
  if (!may('notes')) return null
  const notes = staffDb().notes.filter((n) => n.partnerId === partnerId && (!propertyId || n.propertyId === propertyId || !n.propertyId))
  return (
    <Panel title="Internal notes" note="Only the BHS team sees these. The partner never does.">
      <Area label="New note" value={text} maxLength={1000} onValue={setText} />
      <Btn className="mt-3" disabled={!text.trim()} onClick={() => { if (done(addNote(partnerId, text, propertyId), 'Note added.')) setText('') }}>{tx('Add note')}</Btn>
      {notes.length > 0 && <ul className="mt-4">{notes.map((n) => <li key={n.id} className="border-t border-line py-3"><p dir="auto" className="whitespace-pre-line break-words text-[0.95rem] text-navy">{n.text}</p><p className="text-sm text-muted">{n.by}, {time(n.at)}</p></li>)}</ul>}
    </Panel>
  )
}
