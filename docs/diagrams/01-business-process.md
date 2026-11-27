# 01 — Business process (As-Is / To-Be)

ai-sentiment-analyzer-web ("Tone Lab") คือเว็บอ่านโทนข้อความด้วยรายการคำที่กำหนดน้ำหนักเอง (heuristic ไม่ใช่โมเดล) ผู้ใช้พิมพ์ข้อความแล้วเห็น positive/negative/neutral พร้อมทุกคำที่ถูกนับ ข้อความไม่ออกจากเบราว์เซอร์ และมี `/api/mcp` ให้ agent ถามข้อมูลแอป

Last reviewed: 2026-11-28 · commit `53d03a9`

## As-Is (จากโค้ดวันนี้)

```mermaid
flowchart TD
  DEV["push or PR to main"] --> CI["CI: ci-node (lint, typecheck, test, build) + security scan"]
  DEV --> DEPLOY["deploy to host: no workflow in repo deploys, path unknown (Vercel Git or CLI) [ต้องยืนยัน]"]
  VISITOR["visitor"] --> PAGE["/ server page: intro and rules"]
  PAGE --> BENCH["ToneBench (client component)"]
  BENCH --> INPUT["type text, or Try a sample (only when field is empty)"]
  INPUT -->|"Read tone"| ANALYZE["analyze(text) in the browser"]
  INPUT -.->|"editing clears the old result"| BENCH
  ANALYZE -->|"no word tokens"| EMPTY["label empty"]
  ANALYZE --> SCORE["lexicon weight -3..+3, negator within 3 words flips, intensifier scales, contrast word x0.5 before / x1.5 after"]
  SCORE --> LABEL["label by score per word: positive, negative or neutral band 0.05"]
  LABEL --> RESULT["reading: label, score, every matched word with its note"]
  VISITOR --> OLD["/more-projects"] -->|"308"| HUB["bookchaowalit.com"]
  AGENT["MCP client"] -->|"POST /api/mcp (edge)"| RPC["handleRpc"]
  RPC -->|"body not JSON"| E400["400 parse error"]
  RPC -->|"notification"| R202["202 no body"]
  RPC -->|"tools/call get_app_info"| INFO["app name, description, SITE_URL"]
  RPC -->|"other tool or method"| EOTHER["error -32602 or -32601"]
```

Sources: `app/page.tsx`, `components/tone-bench.tsx`, `lib/sentiment.ts`, `lib/mcp.ts`, `app/api/mcp/route.ts`, `lib/site.ts`, `app/robots.ts`, `app/sitemap.ts`, `next.config.ts`, `.github/workflows/ci.yml`, `README.md`, `docs/UPGRADE-PLAN.md`

ข้อเท็จจริงสำคัญจากโค้ด:

- ไม่มี network call สำหรับข้อความ: `analyze` เป็นฟังก์ชันล้วนในเบราว์เซอร์; ไม่มี database ไม่มี analytics ไม่มี Sentry ใน repo
- lexicon เล็ก (ภาษาอังกฤษเท่านั้น; token แยกด้วยตัวอักษร a-z0-9) ข้อความไทยจึงไม่มีคำที่ตรงและอ่านเป็น neutral [ต้องยืนยัน] พฤติกรรมในหน้าจอจริง
- ไม่แสดง confidence เพราะไม่ใช่โมเดล (ตาม README และข้อความในหน้า)
- `SITE_URL` มาจาก `NEXT_PUBLIC_SITE_URL` หรือ default `https://sentiment-analyzer.bookchaowalit.com`; README ยังบอก default เป็น `*.vercel.app` (เอกสารตกค้าง)
- ที่ deploy จริงไม่อยู่ใน repo [ต้องยืนยัน]

## To-Be (จาก docs/UPGRADE-PLAN.md)

```mermaid
flowchart TD
  VISITOR["visitor"] --> BENCH["ToneBench"]
  BENCH --> INPUT["type text"]
  INPUT --> ANALYZE["analyze(text) in the browser"]
  ANALYZE --> SCORE["larger lexicon (licence noted), emoji and emoticons, per-sentence contrast, optional Thai lexicon"]
  SCORE --> RESULT["reading with every matched word and sentence-level breakdown"]
  BENCH --> OG["social card (OG image)"]
```

Sources: `docs/UPGRADE-PLAN.md` (Backlog P1, P2)

## Gap

| ID | As-Is → To-Be | Status | Owner | Evidence |
|---|---|---|---|---|
| G1 | small hand-made lexicon, no emoji → larger lexicon (licence noted) and emoji/emoticon handling | todo | claude | `docs/UPGRADE-PLAN.md` P1 |
| G2 | contrast weighting over the whole sample → sentence-level breakdown | todo | claude | `docs/UPGRADE-PLAN.md` P1 |
| G3 | English-only lexicon → optional Thai lexicon | todo | claude | `docs/UPGRADE-PLAN.md` P2 |
| G4 | no OG image → social card | todo | claude | `docs/UPGRADE-PLAN.md` P2 |

## Open questions

- README บรรทัด Configuration ระบุ default URL เก่า (`*.vercel.app`) ไม่ตรงกับ `lib/site.ts`
