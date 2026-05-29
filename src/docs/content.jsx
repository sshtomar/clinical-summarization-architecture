import React from 'react'

// Written content from the architecture docs, transcribed so the app is
// self-contained. Inline html in `html` fields is authored here (trusted).

export const DOC_LIST = [
  { id: 'architecture', short: 'Architecture' },
  { id: 'agentDesign', short: 'Agent Design' },
  { id: 'dataModel', short: 'Data Model' },
  { id: 'consistency', short: 'Consistency' }
]

// Which doc pairs with which diagram tab (so "Read" opens the relevant page).
export const DOC_FOR = {
  architecture: 'architecture',
  summarization: 'agentDesign',
  regeneration: 'agentDesign',
  dataModel: 'dataModel'
}

export const DOCS = {
  architecture: {
    eyebrow: 'System Architecture',
    title: 'Longitudinal clinical summarization, built as a derived-data system',
    lede: `Treat the clinical event stream as the immutable source of truth. Treat every LLM summary as regenerable derived data. Use Kleppmann's failure-mode catalog to decide exactly which guarantees we owe a clinician, and which we can relax to stay fast and cheap.`,
    blocks: [
      { t: 'callout', label: 'The frame to hold', html: `<strong>Events are truth; summaries are derived.</strong> The source of truth is the stream of clinical events: visits, notes, observations. The summaries the LLM produces are derived data: always recomputable from source events, never authoritative clinical records, and regenerable when the model or prompt changes. Almost every hard decision below is a derived-data decision.` },
      { t: 'h2', text: 'Why this shape: the three load-bearing decisions' },
      { t: 'cards', items: [
        { pill: 'DDIA Ch 11', pillKind: 'tier1', title: 'Event sourcing is the audit story', html: `HIPAA wants an immutable, reconstructable record of what happened. Store the log of clinical events as truth and derive everything else, and you can reconstruct <em>"what the system knew and showed at time T"</em> for an audit weeks later, for free.` },
        { pill: 'DDIA Ch 3', pillKind: 'tier1', title: 'Two stores, not one', html: `Live retrieval of a patient's prior visits is OLTP-shaped (low-latency point lookups). Eval and cohort analysis is OLAP-shaped (batch scans). Forcing both onto one engine compromises both, so we split: a transactional store for context, an analytical store for evals.` },
        { pill: 'DDIA Ch 12', pillKind: 'tier1', title: 'Derived data must be cheap to rebuild', html: `We will change the model and prompt repeatedly. Because summaries are derived, evolving them is a <em>replay</em>, not a migration: re-run the agent over the event log and overwrite the summary store. The architecture's whole job is to make that replay cheap and safe.` }
      ] },
      { t: 'h2', text: 'The data flow, narrated' },
      { t: 'ol', items: [
        `<strong>Ingest.</strong> Clinical sources (EHR, notes, labs, FHIR/HL7 feeds) are normalized into discrete clinical events and appended to the event log. The log is append-only, ordered, and partitioned by patient ID.`,
        `<strong>Fan out via change data capture.</strong> The log feeds two materialized stores: the transactional patient store (for serving prior-visit context) and the analytical store (for evals and quality metrics).`,
        `<strong>Summarize.</strong> When a new visit event arrives, the agent assembles the patient's prior-visit context from the OLTP store, prompts the LLM, validates the output, and writes a <em>provenance-tagged</em> summary to the derived store.`,
        `<strong>Serve.</strong> The clinical UI reads summaries from the derived store and renders the patient timeline. Summaries are clearly marked as derived, never as authoritative records.`,
        `<strong>Regenerate.</strong> When a better model or prompt ships, replay the event log to re-derive every affected summary and overwrite the derived store. History stays intact because the events never change.`
      ] },
      { t: 'h2', text: 'How the concepts map to our Azure stack' },
      { t: 'table', head: ['DDIA concept', 'Chapter', 'Azure service'], rows: [
        ['Source-of-truth event log', 'Ch 11', '<code>Azure Event Hubs (Kafka API) / Service Bus</code>'],
        ['Event sourcing + CDC', 'Ch 11', '<code>Cosmos DB change feed / Azure SQL CDC</code>'],
        ['Transactional patient store (OLTP)', 'Ch 3, 5', '<code>Azure SQL / Cosmos DB</code>'],
        ['Analytical / eval store (OLAP)', 'Ch 3', '<code>Synapse / Microsoft Fabric / Delta on ADLS</code>'],
        ['Derived data (summaries)', 'Ch 11, 12', '<code>Blob/ADLS + serving store, regenerable</code>'],
        ['Tunable consistency for the UI', 'Ch 5, 9', '<code>Cosmos DB consistency levels (session / bounded staleness)</code>'],
        ['Re-derivation / reprocessing pipeline', 'Ch 10, 11', '<code>Azure Batch / Spark on Fabric / ADF</code>'],
        ['Schema evolution at the FHIR/HL7 boundary', 'Ch 4', 'design discipline, not a service']
      ] },
      { t: 'h2', text: 'Open questions for the team' },
      { t: 'ul', items: [
        `What is the acceptable <strong>staleness window</strong> between a clinician saving a visit and its summary appearing? This sets our Cosmos consistency level (see Consistency).`,
        `Do we summarize <strong>synchronously on write</strong> or asynchronously off the stream? Affects perceived latency vs. cost.`,
        `Where is the <strong>human-in-the-loop</strong> checkpoint before a summary is shown as clinical context?`,
        `What is our <strong>retention &amp; consent</strong> posture for PHI flowing through an LLM (Ch 12, Privacy)?`
      ] }
    ]
  },

  agentDesign: {
    eyebrow: 'Agent / LLM Design',
    title: 'The summarization agent',
    lede: `The agent is a pure function of the event log: given a patient's events up to time T and a pinned <code>(model, prompt)</code> version, it produces a summary. Make it idempotent, provenance-tagged, and replayable, and most of the hard problems disappear.`,
    blocks: [
      { t: 'callout', kind: 'derived', label: 'Design invariant', html: `Every summary is <strong>derived</strong> rather than authored. Same inputs + same version &rArr; same output. That single property is what makes regeneration safe, audits truthful, and retries harmless.` },
      { t: 'h2', text: 'Exactly-once, by construction' },
      { t: 'p', html: `DDIA Ch 11 is blunt: in a stream system you get at-least-once delivery, so a visit can be delivered twice or a worker can crash mid-summary. We don't want a visit double-summarized or silently dropped. Rather than chase distributed exactly-once <em>delivery</em>, we make the <em>effect</em> idempotent.` },
      { t: 'h3', text: 'The idempotency key' },
      { t: 'p', html: `Each summary write is keyed by a deterministic tuple. A retry recomputes the same key and overwrites the same row, a no-op in effect.` },
      { t: 'code', text: `summary_id = hash(\n    patient_id,\n    visit_event_offset,   // position in the log = "events up to T"\n    model_version,        // e.g. "gpt-4o-2025-11"\n    prompt_version        // e.g. "summ-v7"\n)` },
      { t: 'p', html: `Because the key includes the log offset and both versions, the same visit at the same model/prompt always lands in the same place. Reprocessing for a <em>new</em> version writes new rows without touching the old ones, which is exactly what the audit trail needs.` },
      { t: 'h2', text: 'Provenance: what every summary carries' },
      { t: 'p', html: `A clinician (or an auditor) must be able to ask "where did this come from?" and get an exact answer. Each derived summary stores the inputs that produced it:` },
      { t: 'code', text: `{\n  "summary_id": "a91f…",\n  "patient_id": "P-00482",\n  "as_of_event_offset": 10427,        // reconstructs "what we knew at T"\n  "source_event_ids": ["E-9981", "E-9990", "E-10012"],\n  "model_version": "gpt-4o-2025-11",\n  "prompt_version": "summ-v7",\n  "generated_at": "2026-05-29T14:03:22Z",\n  "validation": { "schema_ok": true, "grounding_score": 0.94, "human_reviewed": false },\n  "status": "derived"                 // never "authoritative"\n}` },
      { t: 'callout', label: 'Why this matters', html: `With <code>as_of_event_offset</code> + <code>source_event_ids</code>, "reconstruct what the system showed on the morning of the 12th" becomes a query, not an archaeology project.` },
      { t: 'h2', text: 'The regeneration pipeline' },
      { t: 'p', html: `This is the payoff of the derived-data posture (DDIA Ch 11, <em>"Reprocessing data for application evolution"</em>). Shipping a better model or prompt is a replay, not a risky migration.` },
      { t: 'h2', text: 'Guardrails: the threat model is human, not hardware' },
      { t: 'p', html: `DDIA Ch 1 names the dominant fault class for systems like ours: <strong>human errors and bad inputs</strong>, not disk failure. For us the failure that matters is <em>a clinician acting on a hallucinated or stale summary.</em> The validate step is built around that.` },
      { t: 'cards', items: [
        { title: 'Grounding & faithfulness', html: `Every claim in a summary must trace to a source event. We score grounding (claim-to-source attribution) and reject or flag summaries that assert facts not present in the input events.` },
        { title: 'Schema & safety validation', html: `Output is validated against the summary schema before it can be written. Structural failures are quarantined, never served. No free-text field bypasses validation.` },
        { title: 'Staleness guard', html: `A summary is stamped with <code>as_of_event_offset</code>. The UI refuses to present a summary as current if newer visit events exist than the summary was derived from. (Ties to Ch 5; see Consistency.)` },
        { title: 'Human-in-the-loop checkpoint', html: `For defined high-risk content, a summary is marked <code>human_reviewed: false</code> until a clinician confirms. The derived/authoritative distinction is enforced in the UI, not just the data.` }
      ] },
      { t: 'h2', text: 'The eval loop' },
      { t: 'p', html: `The OLAP store doubles as the agent's regression harness. We maintain a golden set of visits with known-good summaries and run every candidate <code>(model, prompt)</code> against it before promotion. Production summaries are also sampled into the eval store for drift monitoring.` },
      { t: 'table', head: ['Eval dimension', 'What it catches', 'Gate'], rows: [
        ['Grounding / faithfulness', 'Hallucinated clinical facts', 'Hard block'],
        ['Completeness', 'Dropped material events (e.g. a med change)', 'Hard block'],
        ['Schema validity', 'Malformed output', 'Hard block'],
        ['Consistency vs current', 'Regressions vs the live version', 'Review'],
        ['Latency / cost (p95)', 'SLA &amp; budget regressions', 'Review']
      ] },
      { t: 'callout', kind: 'danger', label: 'Non-negotiable', html: `A new version reaches a clinician only after passing the eval gate. The replay produces the candidate; the gate decides whether to flip the serving pointer. Never the other way around.` }
    ]
  },

  dataModel: {
    eyebrow: 'Data Model & Schema',
    title: 'Modeling visits and patients',
    lede: `A visit is a self-contained document. A patient is a many-to-many web of providers, facilities, and visits. We model each to its natural shape rather than forcing one model on both, and we treat schema change as a first-class, versioned operation.`,
    blocks: [
      { t: 'callout', label: 'The core tension (DDIA Ch 2)', html: `A <strong>visit</strong> reads and writes as a unit (note + observations + meds) &rarr; document model. A <strong>patient</strong> is a graph of relationships across providers, facilities, and time &rarr; relational/graph model. The chapter's rule, "document models lead to worse joins when data is highly interconnected," is our decision tool.` },
      { t: 'h2', text: 'The split that follows' },
      { t: 'cards', items: [
        { pill: 'Cosmos DB (document)', pillKind: 'azure', title: 'Visits as documents', html: `A visit is read and written whole, partitioned by <code>patient_id</code>. Self-contained, no joins on the hot path, and it maps cleanly onto the OLTP "fetch this patient's prior visits" access pattern that feeds the agent.` },
        { pill: 'Azure SQL / graph (relational)', pillKind: 'azure', title: 'Patient ↔ care-team web as relations', html: `Provider, facility, and patient-relationship data lives where many-to-many joins are cheap and consistent. Keep the interconnected graph out of the document so the document stays simple.` }
      ] },
      { t: 'kicker', html: `Ch 2 also notes a graph model (e.g. provider ↔ patient ↔ facility ↔ referral chains) becomes worth it only if those relationships get genuinely complex. Know it exists; don't over-invest early.` },
      { t: 'h2', text: 'The visit document' },
      { t: 'p', html: `The shape we'd store in Cosmos, partitioned by <code>patient_id</code>:` },
      { t: 'code', text: `{\n  "visit_id": "V-2026-0512-0033",\n  "patient_id": "P-00482",          // partition key\n  "provider_id": "PR-118",          // reference, not embedded\n  "facility_id": "F-07",\n  "occurred_at": "2026-05-12T09:15:00Z",\n  "schema_version": "visit.v3",     // explicit, for evolution\n  "note": { "chief_complaint": "...", "assessment": "...", "plan": "..." },\n  "observations": [\n    { "code": "8480-6", "system": "LOINC", "value": 138, "unit": "mmHg" }\n  ],\n  "medications": [\n    { "rxnorm": "860975", "name": "metformin", "action": "continued" }\n  ],\n  "source": { "feed": "HL7v2-ADT", "ingested_at": "2026-05-12T09:16:11Z" }\n}` },
      { t: 'p', html: `References (<code>provider_id</code>, <code>facility_id</code>) point out to the relational store rather than embedding mutable provider data, so a provider's details changing doesn't require rewriting every historical visit.` },
      { t: 'h2', text: 'The FHIR / HL7 boundary' },
      { t: 'p', html: `Our sources speak FHIR and HL7v2; those standards version and vary by sender. DDIA Ch 4 is the mental model for the boundary: translate external formats into our internal event schema at ingestion, and never let an upstream format change ripple uncontrolled into storage.` },
      { t: 'ul', items: [
        `<strong>Translate at the edge.</strong> An ingestion adapter maps FHIR/HL7 &rarr; internal clinical event. The internal schema is ours to control and version.`,
        `<strong>Preserve the raw payload.</strong> Keep the original FHIR/HL7 message alongside the derived event (in the log) so we can re-translate if our mapping improves.`,
        `<strong>Version the mapping.</strong> The translation logic is versioned like the prompt: a mapping fix is a replay, consistent with the derived-data posture.`
      ] },
      { t: 'h2', text: 'Schema evolution: backward & forward compatibility' },
      { t: 'p', html: `We plan to store events forever and re-derive. That only works if old readers tolerate new fields and new readers tolerate old data (DDIA Ch 4). The discipline:` },
      { t: 'table', head: ['Rule', 'Why'], rows: [
        ['Every record carries an explicit <code>schema_version</code>', 'Readers branch on it; no guessing'],
        ['Add fields as optional; never repurpose a field\'s meaning', 'Backward compatibility for old data'],
        ['New readers handle missing fields gracefully', 'Forward compatibility for old readers in flight'],
        ['Deprecate by adding, migrate by replay; never mutate history', 'Audit integrity; events are immutable truth']
      ] },
      { t: 'callout', kind: 'truth', label: 'The summary schema evolves too', html: `Our own derived summary schema will change as the product matures. Because summaries are regenerable, a summary-schema change is handled the same way as a model change: bump the version, replay, re-derive. History is never rewritten; new versions are written alongside.` },
      { t: 'h2', text: 'Partitioning' },
      { t: 'p', html: `Mostly handled by Cosmos partition keys (DDIA Ch 6), but the choice is deliberate, not default:` },
      { t: 'cards', items: [
        { title: '✓ Partition by patient_id (hash)', html: `Our access pattern is "all of one patient's visits." Hashing by patient keeps a patient's data co-located and spreads load evenly across partitions.` },
        { title: '✗ Partition by time (range)', html: `A trap for us: range-by-time creates hot partitions on "today" and scatters a single patient's history across every partition, the opposite of our read pattern.` }
      ] }
    ]
  },

  consistency: {
    eyebrow: 'Consistency & Correctness',
    title: 'Which guarantees we owe a clinician',
    lede: `We don't implement replication or consensus; Azure does. Our job is to know the failure modes well enough to pick the right consistency level, and to separate the guarantees that are clinically non-negotiable from the ones we can relax to stay fast and cheap.`,
    blocks: [
      { t: 'callout', kind: 'danger', label: 'The anomaly that defines our bar', html: `A clinician saves a visit, navigates to the patient timeline, and <strong>does not see the visit they just entered</strong>, or sees visits out of order. In most apps that's a refresh. In a clinical app it's a decision made on incomplete information. This is what we are designing against.` },
      { t: 'h2', text: 'Replication-lag anomalies (DDIA Ch 5)' },
      { t: 'p', html: `Managed stores replicate asynchronously by default. Three lag anomalies map directly to clinical failure modes:` },
      { t: 'table', head: ['Anomaly', 'What the clinician experiences', 'Guarantee we need'], rows: [
        ['<strong>Read-your-own-writes</strong>', "Enters a visit, then it's missing from the timeline", 'Session consistency, at minimum'],
        ['<strong>Monotonic reads</strong>', 'Sees a visit, refreshes, it vanishes (read hit a lagging replica)', 'Monotonic reads'],
        ['<strong>Consistent prefix reads</strong>', 'Sees the follow-up note before the visit it follows', 'Consistent prefix (causal order)']
      ] },
      { t: 'h2', text: 'Mapping to Cosmos DB consistency levels' },
      { t: 'p', html: `Cosmos exposes these as tunable levels. We choose deliberately rather than accepting a default and getting bitten (DDIA Ch 5 &amp; Ch 9):` },
      { t: 'cards', items: [
        { pill: 'Strong', title: 'Linearizable', html: `Most expensive (Ch 9, "The Cost of Linearizability"): higher latency, single-region write penalty. Reserve for anything we deem a true point of clinical truth, not the whole UI.` },
        { pill: 'Bounded staleness', pillKind: 'azure', title: 'Lag with a ceiling', html: `Reads lag writes by at most <em>K</em> versions or <em>T</em> seconds. Good fit for cross-region reads where we can state and bound the staleness window to the team.` },
        { pill: 'Session', pillKind: 'azure', title: 'Read-your-own-writes', html: `Our likely default for the clinician's own session: guarantees they see their own writes and reads stay monotonic, at low cost. The anomaly in the banner above is exactly what this prevents.` }
      ] },
      { t: 'callout', label: 'Proposed default', html: `<strong>Session consistency</strong> for the clinician's interactive timeline (kills the read-your-own-writes and monotonic-read anomalies); <strong>bounded staleness</strong> for cross-region/secondary reads with a stated window. Escalate specific operations to strong only where we can name why.` },
      { t: 'h2', text: 'Isolation & write skew (DDIA Ch 7)' },
      { t: 'p', html: `For clinical-grade correctness we need to know what guarantee we're actually getting under concurrency. Weak isolation hides subtle bugs that are unacceptable when the data is medical.` },
      { t: 'h3', text: 'A write-skew example that matters here' },
      { t: 'p', html: `Two clinicians concurrently review the same patient and each decides "someone else will follow up on this critical lab, so I won't." Each reads a state where a follow-up appears covered; both skip it. Under snapshot isolation this <em>write skew</em> passes silently. The premise each acted on was invalidated by the other's concurrent action.` },
      { t: 'p', html: `The lesson from Ch 7 is to identify which clinical invariants ("a critical result must have exactly one owner") need serializable isolation or an explicit constraint, and not to assume read-committed/snapshot is enough just because it's the default. Skim the serializability internals; <em>understand the guarantee.</em>` },
      { t: 'h2', text: 'Timeliness vs. integrity (DDIA Ch 12)' },
      { t: 'p', html: `Kleppmann's most useful distinction for us. They are different guarantees and we owe them differently:` },
      { t: 'cards', items: [
        { title: 'Timeliness: is it current?', html: `Whether the reader sees the latest state. A summary lagging the newest visit by seconds is a <em>timeliness</em> gap. <strong>We can sometimes relax this</strong> (bounded, disclosed, and guarded by the staleness check) to stay fast and cheap.` },
        { title: 'Integrity: is it correct & not lost?', html: `Whether data is corrupted, duplicated, or dropped. A double-summarized visit or a lost event is an <em>integrity</em> violation. <strong>This we never relax.</strong> The idempotent, append-only, provenance-tagged design exists to guarantee integrity even when timeliness slips.` }
      ] },
      { t: 'callout', kind: 'truth', label: 'The end-to-end argument', html: `Integrity is enforced end-to-end, not by trusting any single hop. The idempotency key (Agent Design) and the immutable event log are the end-to-end checks: even with at-least-once delivery and lagging replicas, the <em>effect</em> stays correct.` },
      { t: 'h2', text: 'HIPAA, audit & privacy (DDIA Ch 12)' },
      { t: 'cards', items: [
        { title: 'Reconstructable audit trail', html: `Event sourcing gives HIPAA what it wants for free: an immutable record of what happened. Combined with <code>as_of_event_offset</code> on each summary, we can answer "what did the system show clinician X at time T" precisely.` },
        { title: 'PHI through an LLM', html: `Ch 12's "Privacy and Tracking" is our pre-build checklist: data residency for the model endpoint, retention of prompts/outputs, consent scope, and de-identification boundaries. Raise these with the health system <em>before</em> building, not after.` }
      ] },
      { t: 'h2', text: 'Distributed-systems humility (DDIA Ch 8)' },
      { t: 'p', html: `One careful read of "Unreliable Clocks" earns its keep: <strong>never order clinical events by wall-clock timestamps across services.</strong> Clock skew means a later event can carry an earlier timestamp. This is precisely why ordering lives in the <em>event log offset</em>, not in <code>occurred_at</code>. The log's position is the authoritative order.` },
      { t: 'h2', text: 'Summary: the guarantees, ranked' },
      { t: 'table', head: ['Concern', 'Posture', 'Mechanism'], rows: [
        ['Integrity (no loss/dup/corruption)', '<strong>Never relax</strong>', 'Append-only log + idempotency key'],
        ['Clinician sees own writes', '<strong>Required</strong>', 'Cosmos session consistency'],
        ['Correct event ordering', '<strong>Required</strong>', 'Log offset, not wall clock'],
        ['Clinical invariants under concurrency', '<strong>Case-by-case</strong>', 'Serializable / explicit constraint where named'],
        ['Summary timeliness (freshness)', 'Relaxable, bounded &amp; disclosed', 'Staleness guard + bounded staleness reads'],
        ['Global linearizability everywhere', 'Avoid paying for it', 'Reserve strong consistency for named points']
      ] }
    ]
  }
}

function Block ({ b }) {
  switch (b.t) {
    case 'h2': return <h2>{b.text}</h2>
    case 'h3': return <h3>{b.text}</h3>
    case 'p': return <p dangerouslySetInnerHTML={{ __html: b.html }} />
    case 'kicker': return <p className="kicker" dangerouslySetInnerHTML={{ __html: b.html }} />
    case 'code': return <pre><code>{b.text}</code></pre>
    case 'callout':
      return (
        <div className={`callout ${b.kind || ''}`}>
          <span className="label">{b.label}</span>
          <span dangerouslySetInnerHTML={{ __html: b.html }} />
        </div>
      )
    case 'ul': return <ul>{b.items.map((it, i) => <li key={i} dangerouslySetInnerHTML={{ __html: it }} />)}</ul>
    case 'ol': return <ol>{b.items.map((it, i) => <li key={i} dangerouslySetInnerHTML={{ __html: it }} />)}</ol>
    case 'table':
      return (
        <table>
          <thead><tr>{b.head.map((h, i) => <th key={i} dangerouslySetInnerHTML={{ __html: h }} />)}</tr></thead>
          <tbody>{b.rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} dangerouslySetInnerHTML={{ __html: c }} />)}</tr>)}</tbody>
        </table>
      )
    case 'cards':
      return (
        <div className="dcards">
          {b.items.map((c, i) => (
            <div className="dcard" key={i}>
              {c.pill ? <span className={`pill ${c.pillKind || ''}`}>{c.pill}</span> : null}
              <h3>{c.title}</h3>
              <p dangerouslySetInnerHTML={{ __html: c.html }} />
            </div>
          ))}
        </div>
      )
    default: return null
  }
}

export function DocView ({ doc }) {
  if (!doc) return null
  return (
    <div className="doc">
      <div className="doc-eyebrow">{doc.eyebrow}</div>
      <h1>{doc.title}</h1>
      <p className="doc-lede" dangerouslySetInnerHTML={{ __html: doc.lede }} />
      {doc.blocks.map((b, i) => <Block key={i} b={b} />)}
    </div>
  )
}
