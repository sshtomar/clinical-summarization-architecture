import React, { useMemo, useEffect } from 'react'
import { ReactFlow, Background, Controls, MiniMap, useReactFlow, useNodesInitialized } from '@xyflow/react'
import { useDiagram } from './store.jsx'

// Fit the view once custom nodes have reported their measured size.
// Without this, fitView races node measurement and over-zooms on tab switch.
function FitOnReady ({ trigger }) {
  const rf = useReactFlow()
  const initialized = useNodesInitialized()
  useEffect(() => {
    if (initialized) rf.fitView({ padding: 0.2, duration: 200 })
  }, [initialized, trigger, rf])
  return null
}
import CardNode, { KINDS } from './nodes/CardNode.jsx'
import EntityNode from './nodes/EntityNode.jsx'
import Toolbar from './components/Toolbar.jsx'
import Inspector from './components/Inspector.jsx'
import ReadingPanel from './components/ReadingPanel.jsx'

const nodeTypes = { card: CardNode, entity: EntityNode }

const miniColor = (n) => {
  if (n.type === 'entity') return '#0969da'
  const k = KINDS[n.data?.kind] || KINDS.default
  return k.border
}

export default function App () {
  const { activeId, nodes, edges, onNodesChange, onEdgesChange, onConnect, onSelectionChange } = useDiagram()
  const types = useMemo(() => nodeTypes, [])

  return (
    <div className="app">
      <Toolbar />
      <div className="main">
        <div className="canvas">
          <ReactFlow
            key={activeId}
            nodes={nodes}
            edges={edges}
            nodeTypes={types}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onSelectionChange={onSelectionChange}
            deleteKeyCode={['Backspace', 'Delete']}
            fitView
            fitViewOptions={{ padding: 0.2 }}
            proOptions={{ hideAttribution: true }}
          >
            <FitOnReady trigger={activeId} />
            <Background gap={18} color="#e6eaef" />
            <MiniMap pannable zoomable nodeColor={miniColor} nodeStrokeWidth={2} maskColor="rgba(246,248,250,0.7)" />
            <Controls showInteractive={false} />
          </ReactFlow>
        </div>
        <Inspector />
      </div>
      <ReadingPanel />
    </div>
  )
}
