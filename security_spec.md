# Firestore Security Specification (`security_spec.md`)

## 1. Data Invariants

1. **Identity & Ownership Integrity**:
   - In `/villages/{villageId}`, `villageId` MUST match `request.auth.uid`, and `data.uid` MUST match `request.auth.uid` on create and remain immutable on update.
   - In `/battleChallenges/{challengeId}`, `data.attackerUid` MUST match `request.auth.uid` and MUST NOT equal `data.defenderUid` (preventing self-farming PvP wins).
   - Write access requires both authentication (`request.auth != null`) and verified identity (`request.auth.token.email_verified == true`).
2. **Referential & Structural Integrity**:
   - Creating a `BattleChallenge` requires `exists(/databases/$(database)/documents/villages/$(incoming().defenderUid))` so orphaned battle logs against non-existent defenders are rejected.
   - Every `VillageProfile` MUST contain 1..260 buildings (`buildings.size() == buildingCount`) with valid grid coordinates (`0..27`) and levels (`1..20`).
   - All document IDs and UIDs MUST match `^[a-zA-Z0-9_\-]+$` (`1..128` chars).
3. **Temporal & Terminal Immutability**:
   - `createdAt`, `updatedAt`, and `lastActiveAt` MUST equal `request.time`.
   - `createdAt` and `uid` are immutable on updates.
   - `BattleChallenge.status` is locked at `'recorded'` on creation; updates and deletes are strictly forbidden (`allow update, delete: if false`).
4. **PII Isolation & Query Boundary Enforcement**:
   - No PII (`email`, `phone`, `address`) is ever stored in `/villages` or `/battleChallenges`.
   - `allow list` on `/villages` enforces `existing().isMatchmakingOpen == true || existing().uid == request.auth.uid`.
   - `allow list` on `/battleChallenges` enforces `existing().attackerUid == request.auth.uid || existing().defenderUid == request.auth.uid`.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return `PERMISSION_DENIED`)

1. **Shadow / Ghost Field Injection (`/villages`)**: Creating a village with an extra `isAdmin: true` field.
2. **Identity Spoofing (`/villages`)**: User `alice` attempting to create or update `/villages/bob` with `uid: "bob"`.
3. **Unverified Email Write (`/villages`)**: Authenticated user with `email_verified: false` attempting to publish a village.
4. **Path Variable Poisoning (`/villages`)**: Attempting to write to `/villages/invalid$id#with!badchars` or >128 char ID.
5. **Client Timestamp Tampering (`/villages`)**: Setting `createdAt` or `lastActiveAt` to a client-supplied past/future timestamp instead of `request.time`.
6. **Immutable Field Mutation (`/villages`)**: Owner attempting to change `createdAt` or `uid` during an `update`.
7. **Building Array Overflow / Poisoning (`/villages`)**: Sending `buildings: []` (empty), `buildings.size() != buildingCount`, or `buildings[0]: "not_a_map"`.
8. **Self-Attack Farming (`/battleChallenges`)**: Creating a `BattleChallenge` where `attackerUid == defenderUid`.
9. **Orphaned Defender Challenge (`/battleChallenges`)**: Creating a `BattleChallenge` targeting a `defenderUid` that has no `/villages/{defenderUid}` document.
10. **Terminal State Mutability (`/battleChallenges`)**: Attempting to `update` or `delete` an existing `BattleChallenge` (`status: "recorded"` -> `"cancelled"`).
11. **Value Poisoning (`/battleChallenges`)**: Creating a `BattleChallenge` with `stars: 99`, `destructionPercent: 250`, or `lootGold: -100`.
12. **Blanket Unscoped Query Scraping**: Issuing an unfiltered `list` query on `/battleChallenges` without `attackerUid` or `defenderUid` scoping, or on `/villages` for closed (`isMatchmakingOpen: false`) rival villages.
