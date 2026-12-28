# WasteVerse Backend Integration Contract

Switch between mock and live API in `.env.local`:
- `VITE_USE_MOCK=true` -> `src/services/mockApi.ts`
- `VITE_USE_MOCK=false` -> `src/services/httpApi.ts` (uses `VITE_API_BASE_URL`)

Exact TypeScript request/response types: `src/types/contracts.ts`

## Endpoints to Implement
1. `GET    /profile` -> `UserProfile` (includes `trees`, `riverLevel`, `solarPanels`, `compostPit`, `windmill`, `streakFreezes`, `verifiedCount`)
2. `GET    /bins` -> `BinRegistryItem[]` (includes `scope: 'home' | 'campus'`, `rotationVersion`)
3. `POST   /bins` -> `CreateBinRequest` -> `BinRegistryItem` (teacher/admin only)
4. `PATCH  /bins/:binId/toggle` -> `BinRegistryItem` (teacher/admin only)
5. `POST   /bins/:binId/rotate-qr` -> `BinRegistryItem` (teacher/admin only)
6. `GET    /leaderboard` -> `ClassStanding[]`
7. `GET    /disposals` -> `DisposalRecord[]`
8. `GET    /audits` -> `ContaminationAudit[]`
9. `POST   /audits` -> `ContaminationAudit` (captain/teacher only — updates class `contaminationRate`)
10. `POST  /classify-waste` -> `ClassifyWasteRequest` -> `ClassifyWasteResponse`
    - Keep AI Vision API key strictly server-side; ignore `hintCategory`; compute real perceptual `imageHash`.
11. `POST  /disposals/verify` -> `VerifyDisposalRequest` -> `VerifyDisposalResponse`
    - Validate HMAC QR (`WV1:<binId>:<expiryUnix>:<sig>`), active status, cooldown (15 min/bin), daily cap (5/day), duplicate `imageHash`, bin-category match.
    - Atomically update XP/coins/streak + class total inside a DB transaction.
12. `POST  /captain/disposals` -> quick verified class disposal log (captain only)
13. `PATCH /disposals/:id/review` -> `{ decision: 'verified' | 'rejected', reviewer }` -> `DisposalRecord`
14. `POST  /feedback` -> `{ itemName, predicted, corrected }` -> `204`

## Role-Based Access Control (Replaces `/portal` Demo Auth)
- `student`: Play, Search, Scan, Biome, Journey, Leaderboard (read-only)
- `captain`: Student read views + `/captain` (quick class log, audits, floor spot-check)
- `teacher` / `admin`: `/dashboard` (analytics, bin CRUD, QR rotation, final review, CSV export)

## Auth & Privacy (DPDP Act 2023)
- Attach Bearer token inside `request()` in `src/services/httpApi.ts`.
- Never store raw student photos/faces; process ephemerally for classification only.
- Never allow client-side writes directly to `xp`, `coins`, `streak`, or `classes.totalPoints`.
