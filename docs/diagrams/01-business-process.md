# 01 — Business process (As-Is / To-Be)

ai-sentiment-analyzer-web ("Tone Lab") คือเว็บอ่านโทนข้อความด้วยรายการคำที่กำหนดน้ำหนักเอง (heuristic ไม่ใช่โมเดล) ผู้ใช้พิมพ์ข้อความแล้วเห็น positive/negative/neutral พร้อมทุกคำที่ถูกนับ ข้อความไม่ออกจากเบราว์เซอร์ และมี `/api/mcp` ให้ agent ถามข้อมูลแอป

Last reviewed: 2026-11-28 · commit `53d03a9`

## As-Is (จากโค้ดวันนี้)

```mermaid
flowchart TD
  DEV["push or PR to main"] --> CI["CI: ci-node (lint, typecheck, test, build) + security scan"]
  DEPLOY["Vercel project bookchaowalit-sentiment-analyzer-frontend at sentiment-analyzer.bookchaowalit.com (vercel-projects.yaml); no workflow here deploys, what triggers a deploy (Git or CLI) and preview vs production [ต้องยืนยัน]"] --> PAGE
  VISITOR["visitor"] --> PAGE["/ server page: intro and rules"]
  PAGE --> BENCH["ToneBench (client component)"]
  BENCH --> INPUT["type text"]
  BENCH --> SAMPLE["Try a sample (only when field is empty)"]
  INPUT -->|"Read tone"| ANALYZE["analyze(text) in the browser"]
  SAMPLE -->|"analyzes at once, no Read tone press"| ANALYZE
  INPUT -.->|"editing clears the old result"| BENCH
  ANALYZE -->|"no a-z0-9 tokens"| EMPTY["label empty: pure Thai shows No English words to read"]
  ANALYZE --> SCORE["lexicon weight -3..+3, negator within 3 words flips but not across the last contrast word, intensifier scales, last contrast word splits x0.5 before / x1.5 after"]
  SCORE --> LABEL["label by score per word: positive, negative or neutral band 0.05"]
  LABEL --> RESULT["reading: label, score, every matched word with its note"]
  VISITOR --> OLD["/more-projects"] -->|"308"| HUB["bookchaowalit.com"]
  AGENT["MCP client"] -->|"POST /api/mcp (edge)"| RPC["handleRpc"]
  RPC -->|"body not JSON"| E400["400 parse error"]
  RPC -->|"initialize, ping, tools/list"| OKM["success result (server info, empty result, tool list)"]
  RPC -->|"tools/call get_app_info"| INFO["app name, description, SITE_URL"]
  RPC -->|"unknown method without id"| R202["202 no body"]
  RPC -->|"other tool name, or unknown method with id"| EOTHER["error -32602 or -32601"]
```

Sources: `app/page.tsx`, `components/tone-bench.tsx`, `lib/sentiment.ts`, `lib/mcp.ts`, `app/api/mcp/route.ts`, `lib/site.ts`, `app/robots.ts`, `app/sitemap.ts`, `next.config.ts`, `.github/workflows/ci.yml`, `README.md`, `docs/UPGRADE-PLAN.md`, `repository-catalog/registries/vercel-projects.yaml` (bookchaowalit-empire), `tests/home.test.tsx`

ข้อเท็จจริงสำคัญจากโค้ด:

- ไม่มี network call สำหรับข้อความ: `analyze` เป็นฟังก์ชันล้วนในเบราว์เซอร์; ไม่มี database ไม่มี analytics ไม่มี Sentry ใน repo
- lexicon เล็ก (ภาษาอังกฤษเท่านั้น; token แยกด้วยตัวอักษร a-z0-9): ข้อความไทยล้วน เช่น `ดีมาก` ไม่ได้ token จึงได้ label `empty` และหน้าจอขึ้น `No English words to read` (ยืนยันด้วย `tests/home.test.tsx`) ไม่ใช่ neutral; ถ้ามี token แต่ไม่มีคำที่ตรง lexicon เช่น `ดีมาก 123` จึงได้ `neutral` และข้อความ "absence of evidence"
- การถ่วงน้ำหนักใช้คำเชื่อมแสดงความขัดแย้ง **ตัวสุดท้าย** เป็นจุดแบ่ง (คำก่อนหน้า x0.5 คำหลัง x1.5) และคำปฏิเสธไม่ข้ามจุดแบ่งนี้ เช่น `not bad but slow` ได้ -0.5 เพราะ `not` ไม่กลับคะแนนของ `slow` (`lib/sentiment.ts`)
- `/api/mcp` ตอบสำเร็จสำหรับ `initialize`, `ping`, `tools/list` และ `tools/call get_app_info`; 202 เฉพาะเมธอดที่ไม่รู้จักและไม่มี `id` (`lib/mcp.ts`)
- ไม่แสดง confidence เพราะไม่ใช่โมเดล (ตาม README และข้อความในหน้า)
- `SITE_URL` มาจาก `NEXT_PUBLIC_SITE_URL` หรือ default `https://sentiment-analyzer.bookchaowalit.com`; README ยังบอก default เป็น `*.vercel.app` (เอกสารตกค้าง)
- ทะเบียน `bookchaowalit-empire/repository-catalog/registries/vercel-projects.yaml` ระบุ Vercel project `bookchaowalit-sentiment-analyzer-frontend` และ URL `https://sentiment-analyzer.bookchaowalit.com`; ตัวกระตุ้น deploy (Git หรือ CLI) และสถานะ production จริงไม่อยู่ใน repo [ต้องยืนยัน]; CI ไม่ได้ deploy

## To-Be (จาก docs/UPGRADE-PLAN.md)

```mermaid
flowchart TD
  VISITOR["visitor"] --> BENCH["ToneBench"]
  BENCH --> INPUT["type text"]
  INPUT --> ANALYZE["analyze(text) in the browser"]
  ANALYZE --> SCORE["larger lexicon (licence noted), emoji and emoticons, optional Thai lexicon"]
  SCORE --> RESULT["reading with every matched word and sentence-level breakdown (display; per-sentence contrast scoring is not in the plan [ต้องยืนยัน])"]
  BENCH --> OG["social card (OG image)"]
```

Sources: `docs/UPGRADE-PLAN.md` (Backlog P1, P2)

## Gap

| ID | As-Is → To-Be | Status | Owner | Evidence |
|---|---|---|---|---|
| G1 | small hand-made lexicon, no emoji → larger lexicon (licence noted) and emoji/emoticon handling | todo | claude | `docs/UPGRADE-PLAN.md` P1 |
| G2 | contrast weighting over the whole sample → sentence-level breakdown of the reading (the plan does not say the scoring itself changes) | todo | claude | `docs/UPGRADE-PLAN.md` P1 |
| G3 | English-only lexicon → optional Thai lexicon | todo | claude | `docs/UPGRADE-PLAN.md` P2 |
| G4 | no OG image → social card | todo | claude | `docs/UPGRADE-PLAN.md` P2 |

## Open questions

- README บรรทัด Configuration ระบุ default URL เก่า (`*.vercel.app`) ไม่ตรงกับ `lib/site.ts`
