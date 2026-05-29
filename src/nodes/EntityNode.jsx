import React, { useState } from 'react'
import { Handle, Position } from '@xyflow/react'
import { useDiagram } from '../store.jsx'

const SIDES = [
  ['top', Position.Top],
  ['right', Position.Right],
  ['bottom', Position.Bottom],
  ['left', Position.Left]
]

export default function EntityNode ({ id, data, selected }) {
  const { updateNode } = useDiagram()
  const [editing, setEditing] = useState(false)
  const rows = data.rows || []

  return (
    <div className={`node entity ${selected ? 'sel' : ''}`}>
      {SIDES.map(([name, pos]) => (
        <React.Fragment key={name}>
          <Handle id={`t-${name}`} type="target" position={pos} className="h" />
          <Handle id={`s-${name}`} type="source" position={pos} className="h" />
        </React.Fragment>
      ))}

      <div className="ehead" onDoubleClick={() => setEditing(true)}>
        {editing ? (
          <input
            autoFocus
            className="nodrag"
            value={data.title}
            onChange={(e) => updateNode(id, { title: e.target.value })}
            onKeyDown={(e) => e.key === 'Enter' && setEditing(false)}
            onBlur={() => setEditing(false)}
          />
        ) : (
          data.title
        )}
      </div>

      {rows.length === 0 ? (
        <div className="erow empty">no attributes</div>
      ) : (
        rows.map((row, i) => (
          <div className="erow" key={i}>
            <span className="ename">{row.name}</span>
            <span className={`etag ${row.tag === 'PK' || row.tag === 'FK' ? 'key' : ''}`}>{row.tag}</span>
          </div>
        ))
      )}
    </div>
  )
}
