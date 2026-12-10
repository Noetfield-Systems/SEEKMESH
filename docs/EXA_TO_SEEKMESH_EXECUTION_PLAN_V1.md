# SEEKMESH — Exa-Class AI Search Infrastructure: Execution Plan v1

**Prepared:** 2026-12-10  
**Status:** Strategy and implementation contract; implementation work is tracked separately.  
**Benchmark:** Exa (AI-native search and information retrieval), not a feature-for-feature clone.

## 1. Executive decision

Evolve SEEKMESH from a Web3 discovery realm with a source catalogue and Agent Atlas into an **AI-native search and discovery infrastructure product**. The first commercial product is a reliable, provenance-aware search API for AI agents and research workflows. The existing Web3/AI resource graph remains the first domain corpus and the community/Guild layer becomes a contributor, correction, and reputation network around the search index.

The strategic shift is from "a game-like directory with MCP tools" to:

> **SEEKMESH — search infrastructure for agents that need current, attributable, structured information.**

The product must own a differentiated data and quality loop. A chat UI that forwards queries to a third-party search API is not the product.

### Non-goals
- Do not clone Exa's entire web-scale crawler/index in one release.
- Do not claim an independent full-web index, semantic ranking, or AI answer quality until measured.
- Do not discard the existing Realm, Guild, Atlas, MCP, autonomy, and evidence/receipt systems.
- Do not make token issuance, emissions, or speculative airdrops a prerequisite for product-market fit.
- Do not merge SEEKMESH legal ownership, treasury, billing, or public identity into Noetfield. The current canonical SSOT says SEEKMESH is an independent venture and the legal operator/treasury beneficiary is not evidenced. Preserve that boundary until separately documented.
- Do not represent registry presence, endpoint reachability, or an EVM wallet signature as a security audit or verified identity beyond the exact proof.

## 2. Evidence-based repository baseline

Repository inspected: `Noetfield-Systems/SEEKMESH`, default branch `main`, observed HEAD `9e0e004d58949ebc7e26f300e96843554bbecf09`. GitHub reports last push 2026-11-18. No pull requests were returned by the repository PR listing during this audit. The production URL recorded in project documentation is `https://seekmesh-web-production.up.railway.app/`; a current live HTTP check was not completed in this audit, so do not describe production as currently healthy based only on the stored URL.

### Existing assets worth retaining
- Node.js 22 + built-in SQLite; one-replica Railway deployment and persistent volume model.
- Existing resources table and keyword/category search endpoint.
- Source-gathering Autonomy OS, safe-fetch logic, durable queue, leases, receipts, budget controls, and operator console.
- Agent Atlas with official MCP Registry ingestion, self-reported records, bounded HTTP observations, and onchain ERC-8004 ownership checks.
- Stateless read-only MCP server with `search_sources`, `search_agent_atlas`, `get_live_expeditions`, `get_guilds`, and market/proof status tools.
- Existing graph summary/feed, Realm OS, community submissions, moderation, source reports, and public OpenAPI file.
- Existing tests and production-smoke workflow.

### Critical gaps against an Exa-class AI search product
1. **Search is not yet a search engine.** The existing `search_sources` MCP tool delegates to the current `this.search(query, category)` function over the local resource catalogue. The public OpenAPI describes name/tag/description/category search. The current data model is resource-directory shaped, not a page/document index.
2. **No demonstrated crawl-to-index pipeline at web-document scale.** Existing Autonomy and Atlas source discovery are useful foundations, but do not establish canonical URL processing, document extraction, duplicate clustering, incremental recrawls, or a durable search index.
3. **No proven hybrid retrieval.** No evidence in the inspected implementation establishes BM25 + vector retrieval, learned reranking, query expansion, or benchmarked semantic relevance.
4. **No AI-native content retrieval contract.** Search results need clean extracted content/highlights, citations, publish/fetch timestamps, and per-result provenance in stable JSON.
5. **No search-quality evaluation harness.** Existing tests validate product flows and safety gates, not relevance, recall, NDCG, freshness, answer citation correctness, or cost per successful retrieval.
6. **No commercial metering/tenant product for search API.** Existing MCP usage counts calls but explicitly does not prove paid requests. x402 code exists, but the README and SSOT state the independent receiver/treasury and real settlement are not verified.
7. **Insufficient verified corpus breadth and freshness.** The historical 16 editorial seed records and the Atlas registry subset are not evidence of a comprehensive or fresh search corpus.

### Important factual boundary
The 2026-12-09 Fortune report says Exa raised a $500M Series D at a $7B valuation led by Menlo Ventures; it reports more than 7,000 customers and names AWS, Cognition, Firefox, Legora, Vercel and Mercor among them. TechCrunch reports over $100M ARR and 8,000 companies / one million developers, while Exa's own blog describes its goal as search for agents and a mission to organize information beyond the web. These are attributed company/media claims, not SEEKMESH targets or verified market guarantees. Sources: Fortune (2026-12-09), TechCrunch (2026-12-09), Exa official blog and product documentation.

## 3. Product architecture

Build one vertical slice end-to-end before widening the corpus.

### A. Query and retrieval plane
1. Query normalization and intent classification (keyword, semantic, entity, temporal, domain-restricted, structured).
2. Candidate retrieval from:
   - SQLite FTS5/BM25 for lexical precision and low-cost baseline.
   - Embedding/vector retrieval behind a provider-neutral interface.
   - Structured filters over domain, type, date, source class, and verification state.
3. Reciprocal-rank fusion or equivalent deterministic fusion of candidate sets.
4. Optional cross-encoder/LLM reranking only when it improves measured quality enough to justify latency and cost.
5. Result shaping: title, canonical URL, excerpt/highlights, content type, source class, author/publisher when available, published/modified/fetched/indexed timestamps, freshness, evidence/provenance, and stable result ID.
6. Answer synthesis is a separate layer. It must cite returned result IDs and exact passages; retrieval must work even when no LLM provider is configured.

### B. Acquisition and index plane
1. Source registry: official domains, sitemaps, RSS/Atom, public APIs, GitHub repositories, MCP Registry, and explicitly submitted URLs.
2. Queue-driven fetch with per-host limits, robots policy, SSRF/private-network protection, redirect validation, content-size and MIME limits, timeouts, and retry budgets.
3. Canonicalization, boilerplate removal, language detection, document hashing, duplicate/near-duplicate handling, and structured metadata extraction.
4. Versioned documents with `first_seen_at`, `last_seen_at`, `last_fetched_at`, `content_hash`, `http_status`, `source_id`, and fetch receipt.
5. Incremental recrawl scheduler prioritizing changed pages, high-value sources, and stale documents.
6. Index adapters: FTS5 first; vector store second; no mandatory external search API dependency in the critical path.
7. Deletion/takedown and source opt-out path with auditable removal receipts.

### C. Evidence and trust plane
- Keep separate evidence dimensions: publisher/domain identity, source provenance, crawl observation, document freshness, owner claim, endpoint reachability, and onchain ownership.
- Never collapse these into one unexplained "trust score".
- Store passage-level provenance so answer citations can be reconstructed.
- User corrections and Guild curation create reviewable evidence events, not silent overwrites.
- Search ranking must not be purchasable. Sponsored results, if ever offered, are isolated, labeled, and excluded from organic relevance scores.

### D. API and developer product
Initial endpoints:
- `POST /api/v1/search`: query, filters, limit, retrieval mode, freshness policy, optional highlights.
- `POST /api/v1/contents`: URLs → clean Markdown / highlights / schema-shaped extraction, with per-URL status.
- `GET /api/v1/documents/:id`: indexed document and provenance metadata.
- `GET /api/v1/sources/:id`: source record, crawl policy, and latest observations.
- `GET /api/v1/usage`: authenticated tenant usage and quota.
- MCP tools: `search_web`, `get_contents`, `search_entities`, `get_source_evidence`; preserve current Realm/Atlas tools during migration.

Versioning, OpenAPI, idempotency, request IDs, structured errors, rate limits, quotas, and per-tenant API keys are required. Public unauthenticated discovery can remain rate-limited; commercial API access must use separately scoped credentials.

### E. Developer experience
- A usable API playground with copyable curl, JavaScript and Python examples.
- Clear quickstart, latency/freshness controls, result schema, pricing, quotas, and status page.
- MCP setup guide and one working agent integration example.
- No fake request counts, customer logos, or benchmarks.

## 4. Delivery sequence and acceptance gates

### Phase 0 — Audit and product truth (this PR)
- Freeze the current repository baseline and document what is implemented versus absent.
- Preserve independent venture/treasury boundaries.
- Establish a search-specific acceptance ledger and benchmark protocol.

**Exit:** a reviewed execution plan and scoped engineering issues exist.

### Phase 1 — Search Engine MVP (first code release)
- Add versioned document/source schema and migrations without breaking existing SQLite data.
- Add FTS5 index, canonical URL normalization, content extraction for HTML/PDF, metadata, and per-document provenance.
- Build a safe, budgeted fetch/index queue using existing Autonomy leases and receipts; do not create a second scheduler.
- Implement `POST /api/v1/search` with lexical retrieval, structured filters, deterministic ranking, snippets, pagination, and stable IDs.
- Add golden query set and relevance evaluation scripts.

**Exit criteria:** 1,000 real, source-attributed documents across a narrow set of AI-agent/MCP/Web3 developer domains; all indexed documents have fetch provenance; 100 golden queries; reproducible precision@10 / recall@50 / NDCG@10 baseline; zero SSRF/private-network escapes in adversarial tests; deletion and recrawl tests pass. The 1,000-document figure is an engineering milestone, not a public claim of web-scale coverage.

### Phase 2 — Semantic and hybrid retrieval
- Add embedding adapter through the existing centrally managed model gateway; no per-app long-lived provider tokens.
- Generate embeddings asynchronously and version model/dimension metadata.
- Fuse FTS5 and vector candidates; evaluate reranking against the lexical baseline.
- Add query-level evaluation slices: exact fact, semantic discovery, freshness, entity, multilingual, and adversarial/no-result.
- Add a cost/latency budget per successful retrieval.

**Exit:** hybrid retrieval beats lexical baseline on held-out relevance set without unacceptable p95 latency or cost regression. Publish methodology and measured results, not self-awarded claims.

### Phase 3 — Contents and agent research API
- Add URL-based contents extraction, highlights, and JSON-schema output.
- Add passage-level source citations, live-fetch/cache freshness controls, and per-URL status.
- Ship MCP tools backed by the same API/service layer (no duplicate retrieval implementation).
- Integrate with at least one external agent and capture successful, attributable usage.

**Exit:** end-to-end agent task returns useful sourced content with valid citations and reproducible receipts.

### Phase 4 — Commercial launch
- Tenant/API-key lifecycle, usage metering, quotas, abuse controls, billing/settlement and customer support.
- Keep public Web3 realm economics separate from API commercial billing and legal operator/treasury.
- Start with a narrow developer offer: free sandbox quota, usage-based API, and an enterprise/contact path. Publish prices only after unit-cost measurements.
- x402 is an optional native payment adapter only after a separately controlled receiver, facilitator compatibility, Base USDC verification, reconciliation, refunds and a real paid request receipt are independently tested.

**Exit:** first external developer uses API in a real workflow; first collected payment or verified x402 settlement; delivered value and margin evidenced by receipt. Do not claim revenue before settlement.

### Phase 5 — Expand corpus and network effects
- Add more official sources and domains based on observed query demand.
- Contributor/Guild workflows for corrections, source maintenance, and evidence-backed enrichment.
- Monitors/change feeds and entity graph expansion.
- Expand beyond the initial AI/Web3 developer corpus only when source quality, crawl economics, and customer demand justify it.

## 5. Data model (initial logical schema)

- `sources`: id, canonical_domain, source_type, crawl_policy, robots_policy, trust_evidence_json, created_at, updated_at.
- `documents`: id, source_id, canonical_url, title, language, mime_type, author, published_at, modified_at, first_seen_at, last_fetched_at, content_hash, content_text, status, current_version_id.
- `document_versions`: id, document_id, content_hash, extracted_text_ref, metadata_json, fetched_at, fetch_status, fetch_receipt_id.
- `passages`: id, document_version_id, ordinal, text, token_count, content_hash.
- `document_fts`: FTS5 virtual table over title, description, body and selected metadata.
- `embeddings`: passage_id, model_id, dimensions, vector_ref, created_at (vector bytes may live in a compatible vector store; never mix model versions).
- `crawl_jobs`: reuse existing durable job/lease infrastructure; typed job payload and receipts.
- `search_requests`: request_id, tenant_id, normalized_query_hash, filters_hash, latency_ms, candidate_count, result_count, model_cost, created_at.
- `api_tenants`, `api_keys`, `usage_events`: only in commercial phase, with hashed secrets and scoped permissions.

Migration requirement: existing `resources`, `atlas_agents`, Realm, community, and ledger tables remain intact. Resource and Atlas records can be projected into the document/entity index with explicit source labels; never silently reclassify them as independently verified pages.

## 6. Search API result contract

Each result must contain:
- `id`, `title`, `url`, `snippet` or `highlights[]`
- `published_at`, `modified_at`, `fetched_at`, `indexed_at`
- `source`: source_id, publisher/domain, source_type, evidence_refs
- `retrieval`: lexical_score, semantic_score (nullable), fused_rank, reranker (nullable)
- `content`: optional text/highlights only when requested
- `warnings[]`: stale, extraction_partial, publisher_unverified, robots_limited, etc.

Raw internal scores must not be marketed as probabilities or trust ratings. Missing dates remain null, never fabricated.

## 7. Benchmark and evaluation protocol

Create a versioned, human-reviewed golden dataset with query, intent, relevant document IDs, relevance grades (0–3), expected freshness constraints, and language. Split train/dev/test; do not tune on test.

Report:
- Precision@5 and @10
- Recall@20 and @50
- NDCG@10
- MRR for navigational queries
- citation/passages correctness for generated answers
- freshness lag by source class
- extraction success and duplicate rate
- p50/p95 latency
- provider and infrastructure cost per 1,000 queries and per successful task

Compare SEEKMESH against: lexical-only baseline, configured upstream provider baseline (as a comparator, not the product dependency), and hybrid retrieval. Use the same query set and record date. Exa claims and external benchmarks are not directly comparable unless methodology and corpus match.

## 8. Reliability, security, and operations

- Reuse the existing Autonomy queue, leases, heartbeat, per-host throttling, egress budgets, and receipts; no second scheduler.
- Enforce robots policy, SSRF defenses, DNS/IP revalidation after redirects, blocked ports, MIME/size limits, request deadlines, and decompression limits.
- Keep crawl identity, user-agent/contact, opt-out, and source takedown process explicit.
- Isolate fetch workers from API request latency; bounded concurrency and dead-letter handling.
- Preserve one-replica SQLite constraint until storage/locking/backup and migration tests justify a different database. Do not add multi-replica writes to SQLite.
- Backup/restore test, schema migration rollback, health/readiness split, and alerting on stale queue, fetch failure, index lag, disk growth, and p95 latency.
- Store secrets only in deployment secret manager; never commit API keys. Route model calls through the centrally managed HF Station/model gateway and existing cost-routing policy where configured.
- Keep operator actions authenticated and auditable; do not let remote workers auto-publish low-confidence content.

## 9. Commercial model and value proof

Primary buyer: teams building AI agents, research agents, coding agents, and vertical AI products that need current web information with source attribution.

Initial paid value:
1. reliable search results with clean snippets/highlights;
2. URL content extraction and structured output;
3. monitored sources and change notifications;
4. later, domain-specific verified corpora and enterprise controls.

Monetization order:
- developer free tier to drive integration;
- usage-based Search and Contents API after cost measurement;
- paid monitoring / source collections;
- enterprise corpus and SLA only after reliability evidence;
- optional x402 payment for agent-native pay-per-request.

Do not charge for a ranking position or sell an editorial trust label. Measure gross margin after model, crawl, storage, egress, payment and support costs. Never use XP/Credits/SEEK token as a substitute for customer payment or revenue.

## 10. Immediate engineering work packets

1. **SM-SEARCH-001 — Document Index & FTS5**: migrations, canonical URL, document versions, FTS5, indexing tests.
2. **SM-CRAWL-002 — Safe Acquisition Pipeline**: source registry, robots-aware fetch, SSRF/redirect controls, extraction, leases, receipts, recrawl.
3. **SM-API-003 — Search API v1**: query/filter schema, deterministic lexical ranking, snippets, pagination, provenance, OpenAPI.
4. **SM-EVAL-004 — Search Quality Harness**: golden set, relevance judgments, metrics, baseline report, regression gate.
5. **SM-SEM-005 — Hybrid Retrieval**: embedding adapter, vector index, fusion, reranking experiment, cost/latency gates.
6. **SM-CONTENT-006 — Contents API**: HTML/PDF extraction, highlights, JSON schema, passage citations.
7. **SM-MCP-007 — Agent Search Tools**: new MCP tools mapped to shared service, backward-compatible old tools.
8. **SM-COMM-008 — API Commercialization**: tenant keys, metering, quotas, pricing, payment/settlement receipts, refund/reconciliation.
9. **SM-OPS-009 — Production Operations**: migrations, backups, observability, stale-index alerts, security tests, runbooks.

Each work packet must have one accountable owner, test evidence, artifact/commit, deploy reference, independent verification, and durable receipt. Completion is measured by working retrieval and external use, not number of roles, agents, shards, or dashboard tiles.

## 11. First 30-day execution targets (targets, not achieved results)

- Week 1: FTS5 document index, safe fetch-to-index slice, Search API v1, 100-query benchmark.
- Week 2: 1,000 source-attributed documents in the initial domain corpus; freshness and extraction quality reports.
- Week 3: semantic retrieval experiment and contents API; external agent integration.
- Week 4: developer docs, API key/metering pilot, 3 design-partner workflows, first paid pilot attempt with real settlement proof.

At the end of 30 days, decide whether to expand the corpus, optimize relevance, or narrow the buyer/use case using observed demand and unit economics. These are operating targets, not promises.

## 12. Decision record

- Adopt AI-native search infrastructure as the product direction.
- Retain Web3/AI discovery, Atlas, Guilds, missions, and proof/reputation as the initial vertical and contributor network.
- Own acquisition, provenance, document versioning, ranking evaluation, and API contracts.
- Use external model providers as replaceable components, not the search product itself.
- Keep the independent SEEKMESH identity and treasury boundary from Noetfield.
- No web-scale, revenue, customer, paid-settlement, or search-quality claims without corresponding evidence.
