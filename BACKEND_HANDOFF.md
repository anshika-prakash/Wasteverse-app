# WasteVerse Backend Integration Contract

Switch between mock and live API in `.env.local`:
- `VITE_USE_MOCK=true` -> `src/services/mockApi.ts`
- `VITE_USE_MOCK=false` -> `src/services/httpApi.ts` (uses `VITE_API_BASE_URL`)

Exact TypeScript request/response types: `src/types/contracts.ts`

## Endpoints to Implement
1. `GET   /profile` -> `UserProfile` (includes `trees`, `riverLevel`, `solarPanels`, `compostPit`, `windmill`, `streakFreezes`, `verifiedCount`)
2. `GET   /bins` -> `BinRegistryItem[]`
3. `GET   /leaderboard` -> `ClassStanding[]`
4. `GET   /disposals` -> `DisposalRecord[]`
5. `POST  /classify-waste` -> `ClassifyWasteRequest` -> `ClassifyWasteResponse`
   - Keep AI Vision API key strictly server-side; ignore `hintCategory`; compute real perceptual `imageHash`.
   - Enforce `isWasteItem` and `isScreenOrPhotoSpoof` checks.
6. `POST  /disposals/verify` -> `VerifyDisposalRequest` -> `VerifyDisposalResponse`
   - Validate HMAC QR (`WV1:<binId>:<expiryUnix>:<sig>`), cooldown (15 min/bin), daily cap (5/day), duplicate `imageHash`, bin-category match.
   - Atomically update XP/coins/streak + class total inside a DB transaction.
7. `PATCH /disposals/:id/review` -> `{ decision: 'verified' | 'rejected' }` -> `DisposalRecord`
8. `POST  /feedback` -> `{ itemName, predicted, corrected }` -> `204`

## Auth & Privacy (DPDP Act 2023)
- Attach Bearer token inside `request()` in `src/services/httpApi.ts`.
- Never store raw student photos/faces; process ephemerally for classification only.
- Never allow client-side writes directly to `xp`, `coins`, `streak`, or `classes.totalPoints`.
