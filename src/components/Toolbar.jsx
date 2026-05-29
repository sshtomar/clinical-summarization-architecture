import React, { useRef } from 'react'
import { useDiagram } from '../store.jsx'

export default function Toolbar () {
  const {
    diagrams, activeId, setActive, addNode,
    exportJSON, importJSON, resetAll, newDiagram, deleteDiagram, openReading
  } = useDiagram()
  const fileRef = useRef(null)

  const onPickFile = (e) => {
    const f = e.target.files && e.target.files[0]
    if (f) importJSON(f)
    e.target.value = ''
  }

  return (
    <div className="toolbar">
      <div className="tbrand"><span className="dot" /> Architecture Diagrams</div>

      <div className="tabs">
        {Object.values(diagrams).map((d) => (
          <button
            key={d.id}
            className={`tab ${d.id === activeId ? 'active' : ''}`}
            onClick={() => setActive(d.id)}
            title={d.name}
          >
            {d.name}
          </button>
        ))}
        <button className="tab add" title="New diagram" onClick={() => {
          const name = window.prompt('Name for the new diagram:')
          if (name) newDiagram(name)
        }}>+</button>
      </div>

      <div className="spacer" />

      <div className="group">
        <button className="read" onClick={openReading} title="Read the written design notes for this diagram">Notes</button>
      </div>

      <div className="group">
        <span className="glabel">Add</span>
        <button onClick={() => addNode('default')}>Step</button>
        <button onClick={() => addNode('decision')}>Decision</button>
        <button onClick={() => addNode('store')}>Store</button>
        <button onClick={() => addNode('entity')}>Entity</button>
      </div>

      <div className="group">
        <button onClick={exportJSON} title="Download all diagrams as JSON">Export</button>
        <button onClick={() => fileRef.current && fileRef.current.click()} title="Load diagrams from a JSON file">Import</button>
        <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={onPickFile} />
        <button className="danger" onClick={() => {
          if (window.confirm('Delete this diagram? (Export first if you want to keep it.)')) deleteDiagram(activeId)
        }}>Delete tab</button>
        <button className="danger" onClick={() => {
          if (window.confirm('Reset ALL diagrams to the seeded originals? This discards local edits.')) resetAll()
        }}>Reset</button>
      </div>
    </div>
  )
}
