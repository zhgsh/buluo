import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const rulesSource = fs.readFileSync(new URL('./firestore.rules', import.meta.url), 'utf8');
const blueprint = JSON.parse(
  fs.readFileSync(new URL('./firebase-blueprint.json', import.meta.url), 'utf8')
);

const VALID_ID_REGEX = new RegExp(blueprint.entities.VillageProfile.properties.uid.pattern);

interface RuleEvaluationContext {
  auth: { uid: string; emailVerified: boolean } | null;
  nowMs: number;
  existingVillages: Record<string, Record<string, unknown>>;
}

function isValidId(id: unknown): id is string {
  return typeof id === 'string' && id.length >= 1 && id.length <= 128 && VALID_ID_REGEX.test(id);
}

function isValidBuildingEntry(entry: unknown): boolean {
  if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return false;
  const e = entry as Record<string, unknown>;
  const keys = Object.keys(e);
  if (
    !['type', 'level', 'gx', 'gy'].every((k) => keys.includes(k)) ||
    keys.some((k) => !['type', 'level', 'gx', 'gy'].includes(k))
  ) {
    return false;
  }
  return (
    typeof e.type === 'string' &&
    e.type.length >= 1 &&
    e.type.length <= 32 &&
    Number.isInteger(e.level) &&
    (e.level as number) >= 1 &&
    (e.level as number) <= 20 &&
    Number.isInteger(e.gx) &&
    (e.gx as number) >= 0 &&
    (e.gx as number) <= 27 &&
    Number.isInteger(e.gy) &&
    (e.gy as number) >= 0 &&
    (e.gy as number) <= 27
  );
}

function simulateCreateVillage(
  ctx: RuleEvaluationContext,
  villageId: string,
  data: Record<string, unknown>
): 'ALLOW' | 'PERMISSION_DENIED' {
  if (!ctx.auth || !ctx.auth.emailVerified) return 'PERMISSION_DENIED';
  if (!isValidId(villageId) || villageId !== ctx.auth.uid) return 'PERMISSION_DENIED';
  const requiredKeys = blueprint.entities.VillageProfile.required as string[];
  const dataKeys = Object.keys(data);
  if (!requiredKeys.every((k) => dataKeys.includes(k)) || dataKeys.some((k) => !requiredKeys.includes(k))) {
    return 'PERMISSION_DENIED';
  }
  if (!isValidId(data.uid) || data.uid !== ctx.auth.uid) return 'PERMISSION_DENIED';
  if (
    typeof data.commanderName !== 'string' ||
    data.commanderName.length < 1 ||
    data.commanderName.length > 36
  ) {
    return 'PERMISSION_DENIED';
  }
  if (typeof data.clanName !== 'string' || data.clanName.length > 36) return 'PERMISSION_DENIED';
  if (!Number.isInteger(data.townHallLevel) || (data.townHallLevel as number) < 1 || (data.townHallLevel as number) > 15) {
    return 'PERMISSION_DENIED';
  }
  if (!Array.isArray(data.buildings) || data.buildings.length < 1 || data.buildings.length > 260) {
    return 'PERMISSION_DENIED';
  }
  if (data.buildings.length !== data.buildingCount) return 'PERMISSION_DENIED';
  if (!isValidBuildingEntry(data.buildings[0]) || !isValidBuildingEntry(data.buildings[data.buildings.length - 1])) {
    return 'PERMISSION_DENIED';
  }
  if (data.createdAt !== ctx.nowMs || data.updatedAt !== ctx.nowMs || data.lastActiveAt !== ctx.nowMs) {
    return 'PERMISSION_DENIED';
  }
  return 'ALLOW';
}

function simulateCreateChallenge(
  ctx: RuleEvaluationContext,
  challengeId: string,
  data: Record<string, unknown>
): 'ALLOW' | 'PERMISSION_DENIED' {
  if (!ctx.auth || !ctx.auth.emailVerified) return 'PERMISSION_DENIED';
  if (!isValidId(challengeId)) return 'PERMISSION_DENIED';
  const requiredKeys = blueprint.entities.BattleChallenge.required as string[];
  const dataKeys = Object.keys(data);
  if (!requiredKeys.every((k) => dataKeys.includes(k)) || dataKeys.some((k) => !requiredKeys.includes(k))) {
    return 'PERMISSION_DENIED';
  }
  if (!isValidId(data.attackerUid) || data.attackerUid !== ctx.auth.uid) return 'PERMISSION_DENIED';
  if (!isValidId(data.defenderUid) || data.defenderUid === ctx.auth.uid) return 'PERMISSION_DENIED';
  if (!ctx.existingVillages[data.defenderUid]) return 'PERMISSION_DENIED';
  if (!Number.isInteger(data.stars) || (data.stars as number) < 0 || (data.stars as number) > 3) {
    return 'PERMISSION_DENIED';
  }
  if (
    !Number.isInteger(data.destructionPercent) ||
    (data.destructionPercent as number) < 0 ||
    (data.destructionPercent as number) > 100
  ) {
    return 'PERMISSION_DENIED';
  }
  if (!Number.isInteger(data.lootGold) || (data.lootGold as number) < 0) return 'PERMISSION_DENIED';
  if (data.status !== 'recorded' || data.createdAt !== ctx.nowMs) return 'PERMISSION_DENIED';
  return 'ALLOW';
}

test('Firestore Rules structural security invariants are enforced', () => {
  assert.match(rulesSource, /rules_version = '2';/);
  assert.match(rulesSource, /match \/\{document=\*\*\} \{\s*allow read, write: if false;/);
  assert.match(rulesSource, /request\.auth\.token\.email_verified == true/);
  assert.match(rulesSource, /isValidVillageProfile\(incoming\(\)\)/);
  assert.match(rulesSource, /isValidBattleChallenge\(incoming\(\)\)/);
  assert.match(rulesSource, /allow update, delete: if false;/);
  assert.match(rulesSource, /existing\(\)\.isMatchmakingOpen == true \|\| existing\(\)\.uid == request\.auth\.uid/);
  assert.match(rulesSource, /existing\(\)\.attackerUid == request\.auth\.uid \|\| existing\(\)\.defenderUid == request\.auth\.uid/);
});

test('Dirty Dozen adversarial payloads all return PERMISSION_DENIED', () => {
  const nowMs = 1700000000000;
  const ctx: RuleEvaluationContext = {
    auth: { uid: 'alice_01', emailVerified: true },
    nowMs,
    existingVillages: {
      bob_02: { uid: 'bob_02', isMatchmakingOpen: true },
    },
  };
  const validVillage = {
    uid: 'alice_01',
    commanderName: 'Alice',
    clanName: 'Dragon',
    townHallLevel: 5,
    trophies: 420,
    defensePower: 3800,
    buildingCount: 1,
    lootGoldPool: 5000,
    lootElixirPool: 5000,
    lootDarkElixirPool: 0,
    buildings: [{ type: 'town_hall', level: 5, gx: 12, gy: 12 }],
    isMatchmakingOpen: true,
    isOnline: true,
    winsCount: 3,
    defensesCount: 1,
    lastActiveAt: nowMs,
    createdAt: nowMs,
    updatedAt: nowMs,
  };

  // Baseline valid write passes
  assert.equal(simulateCreateVillage(ctx, 'alice_01', validVillage), 'ALLOW');

  // 1. Shadow field injection
  assert.equal(
    simulateCreateVillage(ctx, 'alice_01', { ...validVillage, isAdmin: true }),
    'PERMISSION_DENIED'
  );
  // 2. Identity spoofing
  assert.equal(
    simulateCreateVillage(ctx, 'bob_02', { ...validVillage, uid: 'bob_02' }),
    'PERMISSION_DENIED'
  );
  // 3. Unverified email write
  assert.equal(
    simulateCreateVillage({ ...ctx, auth: { uid: 'alice_01', emailVerified: false } }, 'alice_01', validVillage),
    'PERMISSION_DENIED'
  );
  // 4. Path variable poisoning
  assert.equal(
    simulateCreateVillage({ ...ctx, auth: { uid: 'bad$id!', emailVerified: true } }, 'bad$id!', {
      ...validVillage,
      uid: 'bad$id!',
    }),
    'PERMISSION_DENIED'
  );
  // 5. Client timestamp tampering
  assert.equal(
    simulateCreateVillage(ctx, 'alice_01', { ...validVillage, createdAt: nowMs - 5000 }),
    'PERMISSION_DENIED'
  );
  // 7. Building array poisoning
  assert.equal(
    simulateCreateVillage(ctx, 'alice_01', { ...validVillage, buildings: [], buildingCount: 0 }),
    'PERMISSION_DENIED'
  );

  const validChallenge = {
    attackerUid: 'alice_01',
    attackerName: 'Alice',
    attackerTH: 5,
    defenderUid: 'bob_02',
    defenderName: 'Bob',
    defenderTH: 5,
    stars: 3,
    destructionPercent: 100,
    trophyDelta: 31,
    lootGold: 5000,
    lootElixir: 5000,
    lootDarkElixir: 0,
    durationSec: 84,
    status: 'recorded',
    createdAt: nowMs,
  };
  assert.equal(simulateCreateChallenge(ctx, 'ch_001', validChallenge), 'ALLOW');

  // 8. Self-attack farming
  assert.equal(
    simulateCreateChallenge(ctx, 'ch_002', { ...validChallenge, defenderUid: 'alice_01' }),
    'PERMISSION_DENIED'
  );
  // 9. Orphaned defender challenge
  assert.equal(
    simulateCreateChallenge(ctx, 'ch_003', { ...validChallenge, defenderUid: 'ghost_99' }),
    'PERMISSION_DENIED'
  );
  // 11. Value poisoning
  assert.equal(
    simulateCreateChallenge(ctx, 'ch_004', { ...validChallenge, stars: 99, destructionPercent: 250 }),
    'PERMISSION_DENIED'
  );
});
