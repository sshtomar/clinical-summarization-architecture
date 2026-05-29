// Seed content: the three architecture diagrams as editable ReactFlow graphs.
// Edited copies live in localStorage; "Reset" restores from here.

const card = (id, x, y, title, subtitle = '', kind = 'default', icon = '') => ({
  id, type: 'card', position: { x, y }, data: { title, subtitle, kind, icon }
})

const entity = (id, x, y, title, rows = []) => ({
  id, type: 'entity', position: { x, y }, data: { title, rows }
})

const edge = (source, target, label = '', opts = {}) => ({
  id: `${source}__${target}`,
  source,
  target,
  sourceHandle: opts.sh || 's-bottom',
  targetHandle: opts.th || 't-top',
  label,
  type: 'smoothstep',
  markerEnd: { type: 'arrowclosed', width: 16, height: 16, color: '#8c959f' },
  style: { stroke: '#8c959f', strokeWidth: 1.6, ...(opts.dashed ? { strokeDasharray: '6 4' } : {}) },
  labelStyle: { fill: '#57606a', fontSize: 11, fontFamily: 'ui-monospace, SF Mono, monospace' },
  labelBgStyle: { fill: '#f6f8fa' },
  labelBgPadding: [5, 3],
  labelBgBorderRadius: 4,
  data: { dashed: !!opts.dashed }
})

const r = (sh, th) => ({ sh, th })

function architecture () {
  const nodes = [
    card('ehr', 0, 0, 'EHR / EMR systems', '', 'default', 'source'),
    card('notes', 0, 90, 'Clinician notes', '', 'default', 'source'),
    card('labs', 0, 180, 'Labs & observations', '', 'default', 'source'),
    card('fhir', 0, 270, 'FHIR / HL7 feeds', '', 'default', 'source'),
    card('log', 290, 110, 'Immutable Clinical Event Log', 'Azure Event Hubs (Kafka API)', 'truth', 'eventhub'),
    card('agent', 620, 40, 'Summarization Agent', 'Container Apps / AKS + Azure OpenAI', 'agent', 'openai'),
    card('oltp', 270, 380, 'Patient Store · OLTP', 'Cosmos DB / Azure SQL', 'store', 'database'),
    card('olap', 500, 380, 'Eval Store · OLAP', 'Synapse / Fabric / Delta', 'store', 'analytics'),
    card('summary', 760, 380, 'Summary Store', 'ADLS + serving store', 'derived', 'blob'),
    card('ui', 980, 110, 'Clinical UI', 'App Service / APIM', 'terminal', 'appservice'),
    card('regen', 720, 560, 'Model / prompt change', 'trigger re-derivation', 'decision', 'workflow')
  ]
  const edges = [
    edge('ehr', 'log', '', r('s-right', 't-left')),
    edge('notes', 'log', 'ingest', r('s-right', 't-left')),
    edge('labs', 'log', '', r('s-right', 't-left')),
    edge('fhir', 'log', '', r('s-right', 't-left')),
    edge('log', 'agent', 'stream of new visits', r('s-right', 't-left')),
    edge('log', 'oltp', 'CDC', r('s-bottom', 't-top')),
    edge('log', 'olap', 'CDC', r('s-bottom', 't-top')),
    edge('oltp', 'agent', 'prior visits', r('s-right', 't-bottom')),
    edge('agent', 'summary', 'writes', r('s-bottom', 't-top')),
    edge('summary', 'ui', 'serve', r('s-right', 't-bottom')),
    edge('agent', 'ui', '', r('s-right', 't-left')),
    edge('regen', 'log', 'replay', { dashed: true, sh: 's-left', th: 't-bottom' })
  ]
  return { id: 'architecture', name: 'System Architecture', nodes, edges }
}

function summarization () {
  const nodes = [
    card('a', 120, 0, 'New visit event', 'on the log', 'terminal'),
    card('b', 120, 110, 'Idempotency check', '', 'decision'),
    card('z', 380, 110, 'Skip', '', 'terminal'),
    card('c', 120, 220, 'Assemble context', 'prior visits from OLTP', 'default'),
    card('d', 120, 330, 'Build prompt', 'pinned template version', 'default'),
    card('e', 120, 440, 'LLM call', 'Azure OpenAI', 'default', 'openai'),
    card('f', 120, 550, 'Validate & guardrails', '', 'decision'),
    card('g', -160, 660, 'Quarantine + flag', 'for review', 'danger'),
    card('h', 120, 660, 'Tag provenance', 'source events, versions', 'default'),
    card('i', 120, 770, 'Write to derived store', '', 'derived', 'blob'),
    card('j', 120, 880, 'Index for serving API', '', 'default'),
    card('k', -160, 780, 'Eval / OLAP store', '', 'store', 'analytics')
  ]
  const edges = [
    edge('a', 'b'),
    edge('b', 'z', 'already done', r('s-right', 't-left')),
    edge('b', 'c', 'new'),
    edge('c', 'd'),
    edge('d', 'e'),
    edge('e', 'f'),
    edge('f', 'g', 'fails', r('s-left', 't-right')),
    edge('f', 'h', 'passes'),
    edge('h', 'i'),
    edge('i', 'j'),
    edge('g', 'k'),
    edge('f', 'k', 'sample', { dashed: true, sh: 's-left', th: 't-right' })
  ]
  return { id: 'summarization', name: 'Summarization Pipeline', nodes, edges }
}

function regeneration () {
  const nodes = [
    card('v', 100, 0, 'New model or prompt', 'version published', 'default'),
    card('s', 100, 110, 'Select scope', 'all patients / cohort / one', 'default'),
    card('rr', 100, 220, 'Replay event log', 'up to each visit boundary', 'default'),
    card('ar', 100, 330, 'Re-run agent', 'at new version', 'default', 'openai'),
    card('n', 100, 440, 'Write NEW summary rows', 'old rows untouched', 'default', 'blob'),
    card('eg', 100, 550, 'Eval gate', 'compare vs current on golden set', 'decision'),
    card('p', 100, 680, 'Atomic pointer swap', 'serving reads new version', 'success'),
    card('hold', 440, 550, 'Hold + alert', 'keep old version live', 'danger')
  ]
  const edges = [
    edge('v', 's'),
    edge('s', 'rr'),
    edge('rr', 'ar'),
    edge('ar', 'n'),
    edge('n', 'eg'),
    edge('eg', 'p', 'passes'),
    edge('eg', 'hold', 'regression', r('s-right', 't-left'))
  ]
  return { id: 'regeneration', name: 'Regeneration Pipeline', nodes, edges }
}

function dataModel () {
  const nodes = [
    entity('patient', 0, 40, 'PATIENT', [
      { name: 'patient_id', tag: 'PK' },
      { name: 'mrn', tag: 'string' },
      { name: 'demographics', tag: 'json' }
    ]),
    entity('provider', 380, 40, 'PROVIDER', []),
    entity('facility', 620, 40, 'FACILITY', []),
    entity('visit', 340, 260, 'VISIT', [
      { name: 'visit_id', tag: 'PK' },
      { name: 'patient_id', tag: 'FK' },
      { name: 'provider_id', tag: 'FK' },
      { name: 'facility_id', tag: 'FK' },
      { name: 'occurred_at', tag: 'datetime' },
      { name: 'note', tag: 'json' }
    ]),
    entity('summary', 700, 500, 'SUMMARY', [
      { name: 'summary_id', tag: 'PK' },
      { name: 'visit_id', tag: 'FK' },
      { name: 'as_of_event_offset', tag: 'int' },
      { name: 'model_version', tag: 'string' },
      { name: 'prompt_version', tag: 'string' }
    ]),
    entity('observation', 0, 520, 'OBSERVATION', []),
    entity('medication', 200, 520, 'MEDICATION', [])
  ]
  const edges = [
    edge('patient', 'visit', 'has many · 1:N', r('s-bottom', 't-left')),
    edge('provider', 'visit', 'attends · 1:N', r('s-bottom', 't-top')),
    edge('facility', 'visit', 'hosts · 1:N', r('s-bottom', 't-right')),
    edge('patient', 'provider', 'care team · M:N', r('s-right', 't-left')),
    edge('visit', 'observation', 'contains · 1:N', r('s-bottom', 't-top')),
    edge('visit', 'medication', 'records · 1:N', r('s-bottom', 't-top')),
    edge('visit', 'summary', 'derives · 1:1 / ver', r('s-right', 't-top'))
  ].map(e => ({ ...e, markerEnd: undefined })) // ER lines: no arrowheads
  return { id: 'dataModel', name: 'Data Model (ER)', nodes, edges }
}

export function createSeed () {
  const list = [architecture(), summarization(), regeneration(), dataModel()]
  const diagrams = {}
  for (const d of list) diagrams[d.id] = d
  return diagrams
}

export const SEED_ORDER = ['architecture', 'summarization', 'regeneration', 'dataModel']
