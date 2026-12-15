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

## Links
- **Live Agentic Website:** https://zoupeng-ai.github.io/flightrights/
- **GitHub Repository (MIT):** https://github.com/zoupeng-ai/flightrights
- **Federated Peer (`ContractLens`):** https://zoupeng-ai.github.io/contractlens/
- **Federated Peer (`AgenticMesh`):** https://zoupeng-ai.github.io/agentic-mesh/
