# Devpost Submission — FlightRights (Open Agentic Web Challenge)

## Inspiration
Every December holiday season, millions of travelers face flight delays, cancellations, overbookings, and delayed baggage—and airlines routinely push restrictive travel vouchers instead of statutory cash compensation or automatic cash refunds. Existing claim agencies take 25%–35% commissions and require uploading boarding passes and personal data to centralized servers. **FlightRights** brings deterministic passenger-rights evaluation, formal EN/ZH demand-letter drafting, and cross-site voucher fine-print auditing directly into the traveler's browser as a zero-server-cost **Open Agentic Web MVP Profile 0.3** website.

## What It Does
- **Deterministic Multi-Jurisdiction Statutory Engine:** Runs 100% client-side with zero runtime dependencies across **EU EC 261/2004** (`€250/€400/€600`), **UK261** (`£220/£350/£520`), **US DOT 14 CFR Parts 260 & 250** (`>=3h` domestic / `>=6h` international automatic cash refunds + `$1,075/$2,150` IDB caps), **Montreal Convention** (`1,519 SDR` ICAO 2024 cap + exact 7d/21d deadlines), and **China CAAC** (`《航班正常管理规定》`).
- **1-Click EN/ZH Demand Letter Generator:** Produces formal airline claim and cash-refund emails citing exact regulation articles and statutory deadlines.
- **Open Agentic Web MVP Profile 0.3 Architecture:**
  - Full static discovery bundle (`docs/flightrights.network.json`, `docs/agent-manifest.json`, `docs/.well-known/{agent-manifest.json,agent-card.json,nsdeploy.json}`, `docs/links.json`, `docs/bridge/{action-bridge.html,agent-manifest.json}`).
  - Read-only origin-validated Action Bridge exposing `evaluate_disruption`, `generate_claim_letter`, and `list_jurisdictions` (mutating/unknown actions fail closed).
  - Zero-key deterministic browser agent runtime + optional BYOK LLM configurator (OpenAI / Anthropic / Gemini / OpenRouter / Ollama; keys stored strictly in browser memory/`sessionStorage`; host pays `$0`).
- **Live Cross-Origin Consent-Card Federation with `ContractLens`:**
  - Travelers can click **"Check Airline Voucher Fine Print via ContractLens"**, approve a transparent **Visitor Consent Card** (showing target origin, action name, and first-140-char sanitized preview with zero passenger PII), and invoke `https://zoupeng-ai.github.io/contractlens/bridge/action-bridge.html` live over `postMessage` to detect arbitration waivers, unilateral modification traps, and AI-training clauses before signing an airline voucher!

## Official Open Agentic Web Directory Approval (Triple-Merged Triad)
- **FlightRights Directory Listing (APPROVED & MERGED):** https://github.com/cognizant-ai-labs/agentic-web/pull/239 — independently reviewed, **APPROVED**, and **MERGED** by maintainer **`ofrancon`** on **`2026-12-16`** (merge commit `6b341e3499ef17f37aac5b4e4e17bab3042df972`) into `cognizant-ai-labs/agentic-web/docs/agentic_websites.md`.

| Peer Site | Role in Federated Triad | Official Directory PR | Status | Merge Evidence |
| :--- | :--- | :--- | :---: | :--- |
| **AgenticMesh** | Release Coordinator + MVP 0.3 Validator Studio | `cognizant-ai-labs/agentic-web#237` | **MERGED** | Listed in `docs/agentic_websites.md` (`validation.gen.mjs` 0 errors) |
| **ContractLens** | Bilingual Contract & Voucher Fine-Print Auditor | `cognizant-ai-labs/agentic-web#238` | **MERGED** | Listed in `docs/agentic_websites.md` (`check_partner.mjs` OK) |
| **FlightRights** | Multi-Jurisdiction Passenger Rights & Cash Refund Advisor | `cognizant-ai-labs/agentic-web#239` | **MERGED** | Approved & merged by `ofrancon` (`2026-12-16`, commit `6b341e3499ef17f37aac5b4e4e17bab3042df972`) |

## Judge Verification & Architecture
- **1-Command Judge Verification:** Run `npm run judge:verify` to execute the full automated unit test suite, OAW MVP Profile 0.3 discovery & manifest conformance checks (`.well-known/*`, `agent-manifest.json`, `flightrights.network.json`, `links.json`, `bridge/*`), `docs/.nojekyll` + `docs/architecture.svg` checks, and zero-CDN / zero-workflow hygiene checks.
- **Zero-External-Asset Architecture Diagram:** `docs/architecture.svg` (`https://zoupeng-ai.github.io/flightrights/architecture.svg`) illustrates `.well-known/*` discovery, Visitor Consent Card ActionBridge federation to `ContractLens`, and the zero-key deterministic browser runtime.

## Links
- **Official Open Agentic Web Directory PR (MERGED):** https://github.com/cognizant-ai-labs/agentic-web/pull/239 (`6b341e3499ef17f37aac5b4e4e17bab3042df972`)
- **Live Agentic Website:** https://zoupeng-ai.github.io/flightrights/
- **Architecture Diagram (SVG):** https://zoupeng-ai.github.io/flightrights/architecture.svg
- **GitHub Repository (MIT):** https://github.com/zoupeng-ai/flightrights
- **Federated Peer (`ContractLens` — PR #238 MERGED):** https://zoupeng-ai.github.io/contractlens/
- **Federated Peer (`AgenticMesh` — PR #237 MERGED):** https://zoupeng-ai.github.io/agentic-mesh/
