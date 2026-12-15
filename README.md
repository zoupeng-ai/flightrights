# FlightRights — Holiday & Everyday Air-Travel Compensation Advisor

**100% Browser-Local Statutory Passenger Rights Evaluator (EU261 · UK261 · US DOT · Montreal Convention · CAAC) + Formal EN/ZH Demand Letter Generator + Open Agentic Web MVP Profile 0.3 Peer Federation**

[![Live Workbench](https://img.shields.io/badge/Live_Demo-GitHub_Pages-0ea5e9)](https://zoupeng-ai.github.io/flightrights/)
[![Open Agentic Web](https://img.shields.io/badge/Open_Agentic_Web-MVP_Profile_0.3-22c55e)](./docs/agent-manifest.json)
[![License: MIT](https://img.shields.io/badge/License-MIT-6366f1.svg)](./LICENSE)

> **Privacy First:** Zero backend, zero external CDNs, zero telemetry. Your flight details, PNR, and optional BYOK API keys never leave your browser.

---

## Live Workbench

- **Interactive App (EN / 中文, Dark / Light):** https://zoupeng-ai.github.io/flightrights/
- **Open Agentic Web Manifest:** https://zoupeng-ai.github.io/flightrights/.well-known/agent-manifest.json
- **Network Spec:** https://zoupeng-ai.github.io/flightrights/flightrights.network.json
- **Read-Only Action Bridge:** https://zoupeng-ai.github.io/flightrights/bridge/action-bridge.html

---

## Covered Statutory Passenger Rights Regimes

| Regime | Core Entitlements Modeled | Key Citations |
| :--- | :--- | :--- |
| **EU EC 261/2004** | Distance tiers (`€250 / €400 / €600`), 3h+ delay, `<14d` cancellation, involuntary denied boarding, extraordinary-circumstance filter, 50% rerouting reduction, Art. 9 Right to Care & Art. 8 Refund | Reg (EC) No 261/2004 Arts. 4–9; ECJ *Sturgeon* (C-402/07) |
| **UK261** | Distance tiers (`£220 / £350 / £520`), 3h+ delay, `<14d` cancellation, overbooking, 50% reduction, care & refund | Retained EC 261/2004 (UK SI 2019/278) |
| **US DOT** | **Automatic cash refund** on cancelled or significantly changed flights (`>=3h` domestic / `>=6h` international) even for weather; Involuntary Denied Boarding (`200%` up to `$1,075` / `400%` up to `$2,150`) | 14 CFR Part 260 (2024 Final Rule) & 14 CFR § 250.5 |
| **Montreal Convention** | International checked baggage liability cap **`1,519 SDR`** (ICAO 2024 revision) + strict written notice deadlines (**7 days** damaged / **21 days** delayed) | Montreal Convention (1999) Arts. 17, 22(2), 31(2), 35 |
| **China CAAC** | Carrier-caused vs weather/ATC delay meals & hotel obligations, stopover/diversion free care, involuntary free refund/endorsement, indicative carrier-tariff guidance | 《航班正常管理规定》(2016年第56号令) 第29条 & 2021年第3号令 |

---

## Live Cross-Origin Open Agentic Web Federation

Airlines frequently pressure stranded travelers to accept restrictive **travel vouchers** that waive statutory cash compensation or insert mandatory foreign arbitration clauses.

**FlightRights** demonstrates real Open Agentic Web MVP Profile 0.3 site-to-site cooperation:
1. Click **"Check Airline Voucher Fine Print via ContractLens"** in the FlightRights UI.
2. Review the explicit **Visitor Consent Card** (showing target origin `https://zoupeng-ai.github.io/contractlens/`, action `audit_clause_text`, and first-140-char sanitized preview — zero passenger PII/PNR transmitted!).
3. On approval, FlightRights calls `https://zoupeng-ai.github.io/contractlens/bridge/action-bridge.html` over `postMessage` (`nsdeploy-action-call`) and displays ContractLens's deterministic red-flag audit directly inline.

---

## Zero-Dependency CLI Usage

```bash
# Evaluate a 4.5h EU261 long-haul technical delay
node bin/flightrights.mjs evaluate --jurisdiction EU261 --distance 6200 --delay 4.5 --cause technical

# Check US DOT automatic cash refund for a 4h domestic schedule change
node bin/flightrights.mjs evaluate --jurisdiction US_DOT --delay 4 --cause weather --json

# Generate a formal Chinese or English claim demand letter
node bin/flightrights.mjs letter --jurisdiction EU261 --distance 6200 --delay 4.5 --cause technical --flight LH400 --route "FRA -> JFK" --lang zh

# Run all automated tests
npm test
```

## Disclaimer

FlightRights is an informational tool based on published statutory aviation passenger-rights frameworks. It does not constitute licensed legal advice.

## License

MIT — see [LICENSE](./LICENSE).
