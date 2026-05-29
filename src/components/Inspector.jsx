import React from 'react'
import { useDiagram } from '../store.jsx'
import { KINDS } from '../nodes/CardNode.jsx'
import { ICON_LIST, ServiceIcon } from '../icons/azure.jsx'

function NodeInspector ({ node }) {
  const { updateNode, deleteNode } = useDiagram()
  const isEntity = node.type === 'entity'
  const rows = node.data.rows || []

  const setRow = (i, patch) => {
    const next = rows.map((r, idx) => (idx === i ? { ...r, ...patch } : r))
    updateNode(node.id, { rows: next })
  }
  const addRow = () => updateNode(node.id, { rows: [...rows, { name: 'field', tag: 'string' }] })
  const removeRow = (i) => updateNode(node.id, { rows: rows.filter((_, idx) => idx !== i) })

  return (
    <div className="insp">
      <div className="insp-title">{isEntity ? 'Entity' : 'Node'}</div>

      <label>Title</label>
      <input value={node.data.title} onChange={(e) => updateNode(node.id, { title: e.target.value })} />

      {!isEntity && (
        <>
          <label>Subtitle</label>
          <input value={node.data.subtitle || ''} onChange={(e) => updateNode(node.id, { subtitle: e.target.value })} />

          <label>Kind</label>
          <select value={node.data.kind} onChange={(e) => updateNode(node.id, { kind: e.target.value })}>
            {Object.entries(KINDS).map(([key, k]) => (
              <option key={key} value={key}>{k.label}</option>
            ))}
          </select>

          <label>Logo</label>
          <div className="iconrow">
            <ServiceIcon id={node.data.icon || ''} size={22} />
            <select value={node.data.icon || ''} onChange={(e) => updateNode(node.id, { icon: e.target.value })}>
              {ICON_LIST.map((ic) => (
                <option key={ic.id} value={ic.id}>{ic.name}</option>
              ))}
            </select>
          </div>
        </>
      )}

      {isEntity && (
        <>
          <label>Attributes</label>
          <div className="rows">
            {rows.map((r, i) => (
              <div className="rowedit" key={i}>
                <input className="rname" value={r.name} onChange={(e) => setRow(i, { name: e.target.value })} placeholder="name" />
                <input className="rtag" value={r.tag} onChange={(e) => setRow(i, { tag: e.target.value })} placeholder="type/PK" />
                <button className="rdel" title="Remove" onClick={() => removeRow(i)}>×</button>
              </div>
            ))}
          </div>
          <button className="block" onClick={addRow}>+ Add attribute</button>
        </>
      )}

      <button className="block danger" onClick={() => deleteNode(node.id)}>Delete node</button>
    </div>
  )
}

function EdgeInspector ({ edge }) {
  const { updateEdge, deleteEdge } = useDiagram()
  return (
    <div className="insp">
      <div className="insp-title">Connection</div>

      <label>Label</label>
      <input value={edge.label || ''} onChange={(e) => updateEdge(edge.id, { label: e.target.value })} placeholder="(none)" />

      <label className="chk">
        <input type="checkbox" checked={!!(edge.data && edge.data.dashed)} onChange={(e) => updateEdge(edge.id, { dashed: e.target.checked })} />
        Dashed line
      </label>
      <label className="chk">
        <input type="checkbox" checked={!!edge.markerEnd} onChange={(e) => updateEdge(edge.id, { arrow: e.target.checked })} />
        Arrowhead
      </label>

      <button className="block danger" onClick={() => deleteEdge(edge.id)}>Delete connection</button>
    </div>
  )
}

export default function Inspector () {
  const { selectedNode, selectedEdge } = useDiagram()

  if (selectedNode) return <NodeInspector node={selectedNode} />
  if (selectedEdge) return <EdgeInspector edge={selectedEdge} />

  return (
    <div className="insp empty">
      <div className="insp-title">Inspector</div>
      <p>Select a node or connection to edit it here.</p>
      <ul className="hints">
        <li><b>Double-click</b> a node to rename inline.</li>
        <li><b>Drag</b> from a node edge to another node to connect.</li>
        <li><b>Delete</b> / <b>Backspace</b> removes the selection.</li>
        <li><b>Add</b> nodes from the toolbar; drag to position.</li>
        <li><b>Export</b> writes one JSON file to commit and share.</li>
      </ul>
    </div>
  )
}
