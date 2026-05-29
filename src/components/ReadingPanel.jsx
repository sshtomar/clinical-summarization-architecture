import React, { useEffect } from 'react'
import { useDiagram } from '../store.jsx'
import { DOCS, DOC_LIST, DocView } from '../docs/content.jsx'

export default function ReadingPanel () {
  const { readingOpen, setReadingOpen, readingDoc, setReadingDoc } = useDiagram()

  useEffect(() => {
    if (!readingOpen) return
    const onKey = (e) => { if (e.key === 'Escape') setReadingOpen(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [readingOpen, setReadingOpen])

  if (!readingOpen) return null

  return (
    <div className="reading-scrim" onClick={() => setReadingOpen(false)}>
      <aside className="reading" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Architecture notes">
        <div className="reading-top">
          <div className="rnav">
            {DOC_LIST.map((d) => (
              <button
                key={d.id}
                className={`rtab ${d.id === readingDoc ? 'active' : ''}`}
                onClick={() => setReadingDoc(d.id)}
              >
                {d.short}
              </button>
            ))}
          </div>
          <button className="rclose" title="Close (Esc)" onClick={() => setReadingOpen(false)}>×</button>
        </div>
        <div className="reading-body">
          <DocView doc={DOCS[readingDoc]} />
        </div>
      </aside>
    </div>
  )
}
