# DDIA Reading Guide for the Clinical Summarization Architecture

A targeted reading plan for *Designing Data-Intensive Applications* (Martin
Kleppmann, O'Reilly, 1st ed. 2017), oriented to what we're actually building:
**longitudinal, multi-visit clinical summarization for the health system** —
HIPAA-bound, clinical-grade correctness, hosted primarily on **Azure**.

This is not a "read the whole book" plan. DDIA is ~550 pages and a chunk of it
(leaderless quorums, consensus internals, MapReduce mechanics) is more relevant
to people *building* a database than people *composing* one out of managed
services. The point of this guide is to tell you which sections directly shape
decisions you're about to make, and which you can skim or skip.

How to use it: read the **Tier 1** sections before you draw a single box on the
architecture diagram. Read **Tier 2** while you're sketching. Treat **Tier 3**
as reference — read the specific subsection when the corresponding decision
comes up.

A note on the Azure decision: DDIA is deliberately vendor-neutral and predates
most of the current managed-service landscape. Its value to us is the
*vocabulary and failure-mode catalog*, not the implementations. Throughout, I've
mapped the concepts to the Azure service you'd most likely reach for, so the
book stays grounded in what we'll deploy.

---

## The shape of the system, in DDIA's terms

Before the reading list, the framing that makes the book legible for us. Our
system is, in Kleppmann's language, a **derived-data system** (Part III). The
*source of truth* is the stream of clinical events — visits, notes, observations.
The *summaries the LLM produces are derived data*: they can always be
recomputed from the source events, they must never be treated as authoritative
clinical records, and they need to be regenerable when the model or prompt
changes. Almost every hard decision we face is a derived-data decision:

- How do we keep summaries consistent with the underlying visit record as new
  visits arrive? (Ch 11, Ch 12)
- How do we reconstruct "what the system knew and showed at time T" for an audit
  three weeks later? (Ch 11 — event sourcing / change data capture)
- How do we evolve the summary schema and re-derive without corrupting history?
  (Ch 4, Ch 12)

Hold that frame — "events are truth, summaries are derived" — while you read.
It's the spine of the whole design.

---

## Tier 1 — Read before designing anything

### Chapter 1 — Reliable, Scalable, and Maintainable Applications
The whole chapter, ~30 pages, non-negotiable. It's the shared vocabulary for
every trade-off conversation we'll have with the client.

- **"Reliability" → "Human Errors."** For a clinical system the dominant fault
  class is not hardware, it's humans and bad inputs. Read this with our threat
  model in mind: a clinician acting on a hallucinated or stale summary is the
  failure that matters.
- **"Scalability" → "Describing Performance" → percentiles, p95/p99, and "tail
  latencies."** This is where you get the language to set SLAs with the health system. Don't
  let anyone specify "average latency" — the section on why averages lie and why
  you target tail percentiles is the one to internalize.
- **"Maintainability" → "Evolvability."** Directly justifies the derived-data
  posture: we will change the model and the prompt repeatedly; the architecture
  has to make re-derivation cheap.

### Chapter 3 — Storage and Retrieval
Skip the deep internals (hash indexes, LSM-trees vs B-trees) on a first pass —
that's database-builder territory. **The section that matters is "Transaction
Processing or Analytics? (OLTP vs OLAP)" and "Data Warehousing."**

Our system straddles both: live retrieval of a patient's prior visits to feed
the summarizer (OLTP-shaped: low-latency, point lookups by patient) *and*
batch/analytical work over the corpus (eval datasets, cohort analysis, quality
metrics — OLAP-shaped). This chapter is why you'll likely end up with **two
stores, not one**: a transactional store for live patient context (Azure SQL /
Cosmos DB) and an analytical store for evals and reporting (Azure Synapse /
Fabric / Delta on ADLS). Read it so you can defend that split.

### Chapter 11 — Stream Processing
The most important chapter for this project, and the one people skip. Read these
sections closely:

- **"Databases and Streams" → "Change Data Capture" and "Event Sourcing."** This
  is the architectural heart of the audit story. HIPAA wants an immutable,
  reconstructable record of what happened. Event sourcing — store the log of
  clinical events as the source of truth, derive everything else — gives you
  that for free. This is the single biggest idea to take from the book for us.
- **"Philosophy of batch and stream processing" → "Maintaining derived state"
  and "Reprocessing data for application evolution."** This is literally our
  re-summarization problem: when the model improves, replay the event log to
  regenerate summaries. Read it as the blueprint for our regeneration pipeline.
- **"Processing Streams" → "Fault Tolerance" → exactly-once / effects.** Matters
  because we don't want a visit to be double-summarized or silently dropped on a
  retry.

Azure mapping: the partitioned-log abstraction in this chapter is **Azure Event
Hubs** (Kafka-compatible) or **Service Bus**; CDC sources map to Azure SQL /
Cosmos DB change feeds.

### Chapter 12 — The Future of Data Systems
Read two parts now (the rest is good but less urgent):

- **"Aiming for Correctness."** Read "The end-to-end argument," "Enforcing
  constraints," and "Timeliness and Integrity." This is the rigor we owe a
  clinical system — the distinction between *timeliness* (is the data current?)
  and *integrity* (is the data not corrupted/lost?) is exactly the lens for
  deciding what guarantees the summary pipeline must give.
- **"Doing the Right Thing" → "Privacy and Tracking."** Directly relevant to
  HIPAA and to handling PHI through an LLM. Read it as a checklist of the ethical
  and consent questions we should raise with the health system *before* building, not after.

---

## Tier 2 — Read while sketching the architecture

### Chapter 2 — Data Models and Query Languages
- **"Relational Model Versus Document Model"** and **"Many-to-One and
  Many-to-Many Relationships."** This is the call we have to make for the visit
  record: a visit is naturally a self-contained document (note + observations +
  meds), which argues for a document store (Cosmos DB) — but a *patient* is a
  many-to-many web of providers, facilities, and visits, which argues
  relational. The chapter's framing of "when document models lead to worse
  joins" is the decision tool.
- **"Graph-Like Data Models"** — skim. Worth knowing it exists if patient ↔
  provider ↔ facility relationships get complex, but don't over-invest early.

### Chapter 4 — Encoding and Evolution
- **"Schema Evolution" and "backward/forward compatibility."** Clinical schemas
  (and our own summary schema) *will* change. This chapter is the discipline for
  doing that without breaking historical records — essential given we plan to
  store events forever and re-derive.
- **"Modes of Dataflow"** — read "Dataflow Through Databases" and "Message-
  Passing Dataflow." Relevant when we wire the ingestion → summarizer → store
  path together.
- If we touch **FHIR/HL7**, this chapter is the mental model for why schema
  versioning and compatibility matter at the boundary.

### Chapter 5 — Replication
You won't implement replication (Azure managed services do), but **"Problems
with Replication Lag"** is required reading for a clinical UI:

- **"Reading Your Own Writes," "Monotonic Reads," "Consistent Prefix Reads."**
  These are the exact anomalies that would let a clinician add a visit and then
  *not see it* in the patient timeline, or see visits out of order. Read this so
  you can specify the consistency level we demand from Cosmos DB (which exposes
  these as tunable consistency levels — bounded staleness, session, etc.) rather
  than accepting a default and getting bitten.

### Chapter 7 — Transactions
- **"The Meaning of ACID"** and **"Weak Isolation Levels"** (read-committed,
  snapshot isolation, and especially **"Write Skew and Phantoms"**). For
  clinical-grade correctness you need to know what guarantee you're actually
  getting. The write-skew examples are precisely the kind of subtle concurrency
  bug that's unacceptable when the data is medical. Skim the serializability
  internals; understand the isolation-level guarantees.

---

## Tier 3 — Reference; read the subsection when the decision arrives

### Chapter 6 — Partitioning (Sharding)
Read **"Partitioning by Key" (range vs hash)** and **"Request Routing"** *if and
when* patient volume forces us to think about sharding the patient store.
Partitioning by patient ID (hash) is the obvious default; range partitioning by
time is a trap for our access pattern. Otherwise this is mostly handled by
Cosmos DB partition keys — just choose the partition key deliberately.

### Chapter 8 — The Trouble with Distributed Systems
**"Unreliable Networks"** and **"Unreliable Clocks"** are worth one careful read
for general humility about distributed failure — particularly the clock section
if we ever order clinical events across services by timestamp (don't trust wall
clocks for ordering; this is why event-log ordering matters). The rest is
reference.

### Chapter 9 — Consistency and Consensus
**"Linearizability"** (read "What Makes a System Linearizable?" and "The Cost of
Linearizability") tells you the price of the strongest consistency guarantee, so
you know when *not* to pay it. Skip the consensus algorithm internals (2PC, Raft,
ZooKeeper mechanics) — Azure handles that; you only need to know it exists and
is expensive.

### Chapter 10 — Batch Processing
The MapReduce mechanics are dated. Read **"The Output of Batch Workflows"** and
the **batch-vs-stream comparison at the start of Ch 11** for the conceptual model
of our offline re-summarization and eval pipelines. Map to Azure Batch / Spark on
Fabric / ADF as the execution layer.

---

## Suggested reading order (the fast path)

If you have limited time before the architecture session, read in this order:

1. **Ch 1** — whole chapter (the vocabulary).
2. **Ch 11**, the CDC / event-sourcing / reprocessing sections (the spine).
3. **Ch 12**, "Aiming for Correctness" + "Privacy and Tracking" (the clinical/HIPAA rigor).
4. **Ch 3**, OLTP vs OLAP (justifies the two-store split).
5. **Ch 5**, "Problems with Replication Lag" (the consistency level we demand).
6. **Ch 2** + **Ch 4** (data model + schema evolution) while drafting the schema.

That's roughly 120–140 pages of focused reading and it covers ~90% of the
decisions in front of us.

---

## How the book maps to our Azure stack

| DDIA concept | Chapter | Likely Azure service |
|---|---|---|
| Source-of-truth event log | Ch 11 | Azure Event Hubs (Kafka API) / Service Bus |
| Event sourcing + CDC | Ch 11 | Cosmos DB change feed / Azure SQL CDC |
| Transactional patient store (OLTP) | Ch 3, Ch 5 | Azure SQL or Cosmos DB |
| Analytical / eval store (OLAP) | Ch 3 | Synapse / Microsoft Fabric / Delta on ADLS |
| Derived data (summaries) | Ch 11, Ch 12 | Blob/ADLS + serving store, regenerable |
| Tunable consistency for the UI | Ch 5, Ch 9 | Cosmos DB consistency levels (session / bounded staleness) |
| Re-derivation / reprocessing pipeline | Ch 10, Ch 11 | Azure Batch / Spark on Fabric / ADF |
| Schema evolution at the FHIR/HL7 boundary | Ch 4 | (design discipline, not a service) |

---

## What to take from the book, in one line

Treat the clinical event stream as the immutable source of truth, treat every
LLM summary as regenerable derived data, and use Kleppmann's failure-mode
catalog (replication lag, weak isolation, timeliness vs integrity) to decide
exactly which guarantees we owe a clinician — and which we can relax to stay
fast and cheap.
