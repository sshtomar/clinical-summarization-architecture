import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react'
import { addEdge, applyNodeChanges, applyEdgeChanges } from '@xyflow/react'
import { createSeed } from './diagrams/seed.js'
import { DOC_FOR } from './docs/content.jsx'

const KEY = 'clinical-diagrams-v1'
const Ctx = createContext(null)
export const useDiagram = () => useContext(Ctx)

function loadState () {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (parsed && parsed.diagrams && Object.keys(parsed.diagrams).length) return parsed
    }
  } catch (err) {
    console.warn('Could not parse saved diagrams, falling back to seed:', err)
  }
  const diagrams = createSeed()
  return { diagrams, activeId: Object.keys(diagrams)[0] }
}

let edgeSeq = 0
const newEdgeId = (s, t) => `e-${s}-${t}-${Date.now()}-${edgeSeq++}`
const newNodeId = (k) => `${k}-${Date.now()}-${Math.floor(Math.random() * 1e4)}`

export function DiagramProvider ({ children }) {
  const initial = useMemo(loadState, [])
  const [diagrams, setDiagrams] = useState(initial.diagrams)
  const [activeId, setActiveId] = useState(
    initial.diagrams[initial.activeId] ? initial.activeId : Object.keys(initial.diagrams)[0]
  )
  const [selNodeId, setSelNodeId] = useState(null)
  const [selEdgeId, setSelEdgeId] = useState(null)
  const [readingOpen, setReadingOpen] = useState(false)
  const [readingDoc, setReadingDoc] = useState('architecture')

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify({ diagrams, activeId }))
    } catch (err) {
      console.warn('Could not persist diagrams:', err)
    }
  }, [diagrams, activeId])

  const active = diagrams[activeId]

  const patchActive = useCallback((fn) => {
    setDiagrams((d) => {
      const cur = d[activeId]
      return { ...d, [activeId]: fn(cur) }
    })
  }, [activeId])

  const onNodesChange = useCallback((changes) => {
    patchActive((cur) => ({ ...cur, nodes: applyNodeChanges(changes, cur.nodes) }))
  }, [patchActive])

  const onEdgesChange = useCallback((changes) => {
    patchActive((cur) => ({ ...cur, edges: applyEdgeChanges(changes, cur.edges) }))
  }, [patchActive])

  const onConnect = useCallback((conn) => {
    const e = {
      ...conn,
      id: newEdgeId(conn.source, conn.target),
      type: 'smoothstep',
      markerEnd: { type: 'arrowclosed', width: 16, height: 16, color: '#8c959f' },
      style: { stroke: '#8c959f', strokeWidth: 1.6 },
      labelStyle: { fill: '#57606a', fontSize: 11, fontFamily: 'ui-monospace, SF Mono, monospace' },
      labelBgStyle: { fill: '#f6f8fa' },
      labelBgPadding: [5, 3],
      labelBgBorderRadius: 4,
      data: { dashed: false }
    }
    patchActive((cur) => ({ ...cur, edges: addEdge(e, cur.edges) }))
  }, [patchActive])

  const onSelectionChange = useCallback(({ nodes, edges }) => {
    setSelNodeId(nodes && nodes.length === 1 ? nodes[0].id : null)
    setSelEdgeId(edges && edges.length === 1 && (!nodes || !nodes.length) ? edges[0].id : null)
  }, [])

  const updateNode = useCallback((id, patch) => {
    patchActive((cur) => ({
      ...cur,
      nodes: cur.nodes.map((n) => (n.id === id ? { ...n, data: { ...n.data, ...patch } } : n))
    }))
  }, [patchActive])

  const updateEdge = useCallback((id, patch) => {
    patchActive((cur) => ({
      ...cur,
      edges: cur.edges.map((e) => {
        if (e.id !== id) return e
        const next = { ...e }
        if ('label' in patch) next.label = patch.label
        if ('dashed' in patch) {
          next.data = { ...next.data, dashed: patch.dashed }
          next.style = { ...next.style, ...(patch.dashed ? { strokeDasharray: '6 4' } : { strokeDasharray: undefined }) }
        }
        if ('arrow' in patch) {
          next.markerEnd = patch.arrow ? { type: 'arrowclosed', width: 16, height: 16, color: '#8c959f' } : undefined
        }
        return next
      })
    }))
  }, [patchActive])

  const addNode = useCallback((kind) => {
    const isEntity = kind === 'entity'
    const id = newNodeId(isEntity ? 'entity' : kind)
    const pos = { x: 80 + Math.random() * 160, y: 80 + Math.random() * 160 }
    const node = isEntity
      ? { id, type: 'entity', position: pos, data: { title: 'NEW_ENTITY', rows: [{ name: 'id', tag: 'PK' }] } }
      : { id, type: 'card', position: pos, data: { title: 'New node', subtitle: '', kind } }
    patchActive((cur) => ({ ...cur, nodes: [...cur.nodes, node] }))
    setSelNodeId(id)
    setSelEdgeId(null)
  }, [patchActive])

  const deleteNode = useCallback((id) => {
    patchActive((cur) => ({
      ...cur,
      nodes: cur.nodes.filter((n) => n.id !== id),
      edges: cur.edges.filter((e) => e.source !== id && e.target !== id)
    }))
    setSelNodeId(null)
  }, [patchActive])

  const deleteEdge = useCallback((id) => {
    patchActive((cur) => ({ ...cur, edges: cur.edges.filter((e) => e.id !== id) }))
    setSelEdgeId(null)
  }, [patchActive])

  const renameDiagram = useCallback((id, name) => {
    setDiagrams((d) => ({ ...d, [id]: { ...d[id], name } }))
  }, [])

  const newDiagram = useCallback((name) => {
    const id = newNodeId('diagram')
    setDiagrams((d) => ({ ...d, [id]: { id, name: name || 'Untitled', nodes: [], edges: [] } }))
    setActiveId(id)
  }, [])

  const deleteDiagram = useCallback((id) => {
    setDiagrams((d) => {
      const keys = Object.keys(d)
      if (keys.length <= 1) return d
      const { [id]: _, ...rest } = d
      const nextActive = Object.keys(rest)[0]
      setActiveId((a) => (a === id ? nextActive : a))
      return rest
    })
  }, [])

  const resetAll = useCallback(() => {
    const seed = createSeed()
    setDiagrams(seed)
    setActiveId(Object.keys(seed)[0])
    setSelNodeId(null)
    setSelEdgeId(null)
  }, [])

  const exportJSON = useCallback(() => {
    const blob = new Blob([JSON.stringify({ version: 1, diagrams, activeId }, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'clinical-diagrams.json'
    a.click()
    URL.revokeObjectURL(url)
  }, [diagrams, activeId])

  const importJSON = useCallback((file) => {
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result))
        if (!parsed || !parsed.diagrams || !Object.keys(parsed.diagrams).length) {
          throw new Error('No "diagrams" object found in file')
        }
        setDiagrams(parsed.diagrams)
        setActiveId(parsed.activeId && parsed.diagrams[parsed.activeId] ? parsed.activeId : Object.keys(parsed.diagrams)[0])
        setSelNodeId(null)
        setSelEdgeId(null)
      } catch (err) {
        alert('Import failed: ' + err.message)
      }
    }
    reader.readAsText(file)
  }, [])

  const openReading = useCallback(() => {
    setReadingDoc(DOC_FOR[activeId] || 'architecture')
    setReadingOpen(true)
  }, [activeId])

  const selectedNode = active.nodes.find((n) => n.id === selNodeId) || null
  const selectedEdge = active.edges.find((e) => e.id === selEdgeId) || null

  const value = {
    diagrams,
    activeId,
    active,
    setActive: setActiveId,
    nodes: active.nodes,
    edges: active.edges,
    onNodesChange,
    onEdgesChange,
    onConnect,
    onSelectionChange,
    selectedNode,
    selectedEdge,
    updateNode,
    updateEdge,
    addNode,
    deleteNode,
    deleteEdge,
    renameDiagram,
    newDiagram,
    deleteDiagram,
    resetAll,
    exportJSON,
    importJSON,
    readingOpen,
    setReadingOpen,
    readingDoc,
    setReadingDoc,
    openReading
  }

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
