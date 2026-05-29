# Clinical Summarization · Diagram Editor

Editable versions of the architecture diagrams (system architecture, summarization
and regeneration pipelines, ER model), built on [ReactFlow](https://reactflow.dev)
(`@xyflow/react` v12). Local editing in the browser; share via JSON committed to git.

## Run it

```bash
cd diagram-editor
npm install      # first time only
npm run dev      # http://localhost:5173
```

`npm run build` produces a static bundle in `dist/` you can host anywhere
(Azure Static Web Apps, blob `$web`, etc.) if you want a shared read/edit URL.

## How team editing works

There is no backend. Each person edits in their browser; changes autosave to
`localStorage`. To share:

1. Make your edits.
2. Click **Export** → downloads `clinical-diagrams.json` (all diagrams).
3. Commit that file. A teammate clicks **Import** and selects it.

Git is the collaboration and history layer. Keep the canonical
`clinical-diagrams.json` in the repo and re-import after pulling. (If you later want
live multiplayer, the swap is the storage layer only: replace localStorage +
export/import with a Yjs doc over a websocket server.)

## Editing

- **Double-click** a node to rename inline.
- **Drag** from a node's edge handle (appears on hover) to another node to connect.
- **Select** a node or connection to edit it in the right-hand inspector (title,
  subtitle, kind/color, **logo**, entity attributes; edge label, dashed, arrowhead).
- **Logos**: card nodes can carry an Azure/service logo (Event Hubs, Azure OpenAI,
  Cosmos DB/SQL, Synapse, Blob/ADLS, App Service, etc.). Set one from the Logo
  dropdown in the inspector. Icons live in `src/icons/azure.jsx`.
- **Delete** / **Backspace** removes the selection.
- Toolbar: add Step / Decision / Store / Entity nodes, switch or add diagrams,
  Export / Import, Reset (restores the seeded originals), Delete tab.
- **Notes** opens a reading drawer with the written design rationale (the prose
  from the architecture docs), tabbed by Architecture / Agent Design / Data Model
  / Consistency. It opens to the page matching the current diagram. Esc closes it.

## Layout

| File | Purpose |
|------|---------|
| `src/diagrams/seed.js` | The four seeded diagrams as nodes/edges |
| `src/store.jsx` | State, persistence, all edit actions |
| `src/nodes/CardNode.jsx` | Card node (title + subtitle + color kind) |
| `src/nodes/EntityNode.jsx` | ER entity node (title + attribute rows) |
| `src/components/Toolbar.jsx` | Tabs, add/export/import/reset, Notes toggle |
| `src/components/Inspector.jsx` | Selection-driven edit panel |
| `src/components/ReadingPanel.jsx` | Slide-over drawer for the written notes |
| `src/docs/content.jsx` | The doc prose + renderer (Architecture, Agent Design, Data Model, Consistency) |
| `src/App.jsx` | ReactFlow canvas wiring |

## Architecture docs

The written design docs are also included as a static, standalone site under
[`docs/`](docs/):

- [`docs/architecture/`](docs/architecture/) — the four-page HTML site (system
  architecture, agent design, data model, consistency) with hand-authored SVG
  diagrams. Open `docs/architecture/index.html` in a browser.
- [`docs/ddia-reading-guide.md`](docs/ddia-reading-guide.md) — a targeted reading
  plan for *Designing Data-Intensive Applications*, mapped to this system.

The same prose is embedded in the app's **Notes** drawer (`src/docs/content.jsx`).
