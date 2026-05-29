import React, { useState } from 'react'
import { Handle, Position } from '@xyflow/react'
import { useDiagram } from '../store.jsx'
import { ServiceIcon } from '../icons/azure.jsx'

export const KINDS = {
  default: { bg: '#ffffff', border: '#d1d9e0', label: 'Step' },
  truth: { bg: '#fffbeb', border: '#d97706', label: 'Source of truth' },
  derived: { bg: '#f6f3fe', border: '#7c3aed', label: 'Derived' },
  agent: { bg: '#eff6fc', border: '#0969da', label: 'Compute / agent' },
  store: { bg: '#ffffff', border: '#94a3b8', label: 'Store' },
  decision: { bg: '#eff6fc', border: '#0969da', label: 'Decision' },
  success: { bg: '#ecfdf5', border: '#0f766e', label: 'Success' },
  danger: { bg: '#fef2f2', border: '#cf222e', label: 'Danger' },
  terminal: { bg: '#f6f8fa', border: '#aeb6c0', label: 'Start / end' }
}

const SIDES = [
  ['top', Position.Top],
  ['right', Position.Right],
  ['bottom', Position.Bottom],
  ['left', Position.Left]
]

export default function CardNode ({ id, data, selected }) {
  const { updateNode } = useDiagram()
  const [editing, setEditing] = useState(false)
  const k = KINDS[data.kind] || KINDS.default
  const radius = data.kind === 'terminal' ? 22 : 9

  return (
    <div
      className={`node card ${selected ? 'sel' : ''}`}
      style={{ background: k.bg, borderColor: k.border, borderRadius: radius }}
      onDoubleClick={() => setEditing(true)}
    >
      {SIDES.map(([name, pos]) => (
        <React.Fragment key={name}>
          <Handle id={`t-${name}`} type="target" position={pos} className="h" />
          <Handle id={`s-${name}`} type="source" position={pos} className="h" />
        </React.Fragment>
      ))}

      {editing ? (
        <div className="edit nodrag">
          <input
            autoFocus
            className="nodrag"
            value={data.title}
            placeholder="Title"
            onChange={(e) => updateNode(id, { title: e.target.value })}
            onKeyDown={(e) => e.key === 'Enter' && setEditing(false)}
          />
          <input
            className="nodrag"
            value={data.subtitle || ''}
            placeholder="Subtitle (optional)"
            onChange={(e) => updateNode(id, { subtitle: e.target.value })}
            onKeyDown={(e) => e.key === 'Enter' && setEditing(false)}
            onBlur={() => setEditing(false)}
          />
        </div>
      ) : (
        <>
          <div className="chead">
            {data.icon ? <ServiceIcon id={data.icon} size={22} /> : null}
            <div className="title">{data.title}</div>
          </div>
          {data.subtitle ? <div className="sub">{data.subtitle}</div> : null}
        </>
      )}
    </div>
  )
}
