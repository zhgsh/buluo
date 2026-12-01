import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response, type Router } from 'express';
import {
  buildBattleChallengePayload,
  buildVillagePublishPayload,
  isValidFirebaseId,
  ONLINE_ACTIVE_WINDOW_MS,
  parseBattleChallengeDoc,
  parseRemoteVillageDoc,
  sanitizeTextBounded,
  VILLAGE_PROFILE_LIMITS,
} from '../src/game/onlineMatchmakingLogic';
import type {
  OnlineBattleChallengeRecord,
  OnlineVillageProfile,
  VillageState,
} from '../src/game/types';

export type DomesticAuthProvider = 'domestic_password' | 'domestic_guest' | 'wechat';

export interface DomesticAuthUser {
  uid: string;
  username?: string;
  commanderName: string;
  provider: DomesticAuthProvider;
  wechatMode?: 'official' | 'sandbox';
}

interface StoredAccount {
  uid: string;
  provider: DomesticAuthProvider;
  usernameLower?: string;
  username?: string;
  passwordHash?: string;
  wechatOpenIdHash?: string;
  commanderName: string;
  createdAtMs: number;
  lastLoginAtMs: number;
}

interface StoredVillageRecord {
  uid: string;
  commanderName: string;
  clanName: string;
  townHallLevel: number;
  trophies: number;
  defensePower: number;
  buildingCount: number;
  lootGoldPool: number;
  lootElixirPool: number;
  lootDarkElixirPool: number;
  buildings: Array<{ type: string; level: number; gx: number; gy: number }>;
  isMatchmakingOpen: boolean;
  isOnline: boolean;
  winsCount: number;
  defensesCount: number;
  lastActiveAt: number;
  createdAt: number;
  updatedAt: number;
}

interface StoredBattleChallengeRecord {
  id: string;
  attackerUid: string;
  attackerName: string;
  attackerTH: number;
  defenderUid: string;
  defenderName: string;
  defenderTH: number;
  stars: number;
  destructionPercent: number;
  trophyDelta: number;
  lootGold: number;
  lootElixir: number;
  lootDarkElixir: number;
  durationSec: number;
  status: 'recorded';
  createdAt: number;
}

interface PersistedOnlineStore {
  accounts: Record<string, StoredAccount>;
  villages: Record<string, StoredVillageRecord>;
  challenges: StoredBattleChallengeRecord[];
}

export interface DomesticSessionClaims {
  uid: string;
  provider: DomesticAuthProvider;
  commanderName: string;
  username?: string;
  wechatMode?: 'official' | 'sandbox';
  iat: number;
  exp: number;
}

export class DomesticServiceError extends Error {
  readonly status: number;
  readonly code: string;
  constructor(message: string, status: number, code: string) {
    super(message);
    this.name = 'DomesticServiceError';
    this.status = status;
    this.code = code;
  }
}

const USERNAME_REGEX = /^[a-zA-Z0-9_\u4e00-\u9fa5-]{2,24}$/;
const WECHAT_CODE_REGEX = /^[a-zA-Z0-9_.\s:-]{1,128}$/;
const OFFICIAL_WX_APPID_REGEX = /^wx[a-f0-9]{16}$/i;
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_ACCOUNTS = 5000;
const MAX_CHALLENGES = 4000;

export function hashPasswordScrypt(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPasswordScrypt(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function toBase64Url(input: Buffer | string): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

function fromBase64Url(input: string): Buffer {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((input.length + 3) % 4);
  return Buffer.from(padded, 'base64');
}

export function signSessionToken(claims: DomesticSessionClaims, secret: string): string {
  const payload = toBase64Url(JSON.stringify(claims));
  const sig = toBase64Url(crypto.createHmac('sha256', secret).update(payload).digest());
  return `${payload}.${sig}`;
}

export function verifySessionToken(
  token: string,
  secret: string,
  nowMs: number = Date.now()
): DomesticSessionClaims | null {
  if (typeof token !== 'string' || !token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return null;
  const expectedSig = toBase64Url(
    crypto.createHmac('sha256', secret).update(payloadB64).digest()
  );
  const a = Buffer.from(sigB64, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(fromBase64Url(payloadB64).toString('utf8')) as Partial<DomesticSessionClaims>;
    if (
      !parsed ||
      typeof parsed.uid !== 'string' ||
      !isValidFirebaseId(parsed.uid) ||
      typeof parsed.exp !== 'number' ||
      parsed.exp <= nowMs
    ) {
      return null;
    }
    return {
      uid: parsed.uid,
      provider:
        parsed.provider === 'wechat' || parsed.provider === 'domestic_guest'
          ? parsed.provider
          : 'domestic_password',
      commanderName: sanitizeTextBounded(
        String(parsed.commanderName ?? '部落领主'),
        VILLAGE_PROFILE_LIMITS.commanderNameMaxLen,
        '部落领主'
      ),
      username: typeof parsed.username === 'string' ? parsed.username : undefined,
      wechatMode:
        parsed.wechatMode === 'official' || parsed.wechatMode === 'sandbox'
          ? parsed.wechatMode
          : undefined,
      iat: Number(parsed.iat ?? 0),
      exp: parsed.exp,
    };
  } catch {
    return null;
  }
}

export function validateDomesticUsername(raw: unknown): string {
  if (typeof raw !== 'string') {
    throw new DomesticServiceError('请输入 2-24 位账号名', 400, 'INVALID_USERNAME');
  }
  const trimmed = raw.trim();
  if (!USERNAME_REGEX.test(trimmed)) {
    throw new DomesticServiceError(
      '账号名仅支持 2-24 位中文、字母、数字、下划线或连字符',
      400,
      'INVALID_USERNAME'
    );
  }
  return trimmed;
}

export function validateDomesticPassword(raw: unknown): string {
  if (typeof raw !== 'string' || raw.length < 6 || raw.length > 64) {
    throw new DomesticServiceError('密码长度须在 6-64 位之间', 400, 'INVALID_PASSWORD');
  }
  return raw;
}

export function validateWechatCode(raw: unknown): string {
  if (typeof raw !== 'string') {
    throw new DomesticServiceError('缺少微信登录凭证 code', 400, 'INVALID_WECHAT_CODE');
  }
  const trimmed = raw.trim();
  if (!WECHAT_CODE_REGEX.test(trimmed)) {
    throw new DomesticServiceError('微信登录凭证格式无效', 400, 'INVALID_WECHAT_CODE');
  }
  return trimmed;
}

function sha256Short(input: string, len = 20): string {
  return crypto.createHash('sha256').update(input).digest('hex').slice(0, len);
}

export interface DomesticOnlineServiceOptions {
  storeFilePath?: string;
  sessionSecret?: string;
  env?: NodeJS.ProcessEnv;
  fetchFn?: typeof fetch;
  nowMs?: () => number;
}

export function createDomesticOnlineService(options: DomesticOnlineServiceOptions = {}) {
  const env = options.env ?? process.env;
  const fetchFn = options.fetchFn ?? fetch;
  const nowFn = options.nowMs ?? (() => Date.now());
  const sessionSecret =
    (options.sessionSecret ?? env.SESSION_SECRET ?? '').trim() ||
    crypto.randomBytes(32).toString('hex');
  const storeFilePath =
    options.storeFilePath ?? path.join(process.cwd(), '.data', 'online-matchmaking-store.json');

  const store = loadStore(storeFilePath);
  let writePending = false;

  function loadStore(filePath: string): PersistedOnlineStore {
    try {
      if (filePath && fs.existsSync(filePath)) {
        const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8')) as Partial<PersistedOnlineStore>;
        return {
          accounts: parsed.accounts && typeof parsed.accounts === 'object' ? parsed.accounts : {},
          villages: parsed.villages && typeof parsed.villages === 'object' ? parsed.villages : {},
          challenges: Array.isArray(parsed.challenges) ? parsed.challenges : [],
        };
      }
    } catch {
      // Fallback to clean store if corrupted
    }
    return { accounts: {}, villages: {}, challenges: [] };
  }

  function persistStore(): void {
    if (!storeFilePath || writePending) return;
    writePending = true;
    try {
      const dir = path.dirname(storeFilePath);
      fs.mkdirSync(dir, { recursive: true });
      const tmpPath = `${storeFilePath}.${process.pid}.tmp`;
      fs.writeFileSync(tmpPath, JSON.stringify(store), 'utf8');
      fs.renameSync(tmpPath, storeFilePath);
    } catch {
      // Non-fatal persistence error
    } finally {
      writePending = false;
    }
  }

  function issueAuthResponse(account: StoredAccount, wechatMode?: 'official' | 'sandbox') {
    const now = nowFn();
    const claims: DomesticSessionClaims = {
      uid: account.uid,
      provider: account.provider,
      commanderName: account.commanderName,
      username: account.username,
      wechatMode,
      iat: now,
      exp: now + SESSION_TTL_MS,
    };
    const token = signSessionToken(claims, sessionSecret);
    const user: DomesticAuthUser = {
      uid: account.uid,
      username: account.username,
      commanderName: account.commanderName,
      provider: account.provider,
      wechatMode,
    };
    return { user, token };
  }

  function findAccountByUsernameLower(usernameLower: string): StoredAccount | undefined {
    return Object.values(store.accounts).find((acc) => acc.usernameLower === usernameLower);
  }

  function findAccountByWechatOpenIdHash(openIdHash: string): StoredAccount | undefined {
    return Object.values(store.accounts).find((acc) => acc.wechatOpenIdHash === openIdHash);
  }

  async function registerDomesticUser(input: {
    username: unknown;
    password: unknown;
    commanderName?: unknown;
  }) {
    const username = validateDomesticUsername(input.username);
    const password = validateDomesticPassword(input.password);
    const usernameLower = username.toLowerCase();
    if (findAccountByUsernameLower(usernameLower)) {
      throw new DomesticServiceError('该账号名已被注册，请直接登录或更换账号名', 409, 'USERNAME_TAKEN');
    }
    if (Object.keys(store.accounts).length >= MAX_ACCOUNTS) {
      throw new DomesticServiceError('服务器注册人数已达上限', 503, 'STORE_FULL');
    }
    const now = nowFn();
    const uid = `cn_${sha256Short(`${usernameLower}:${now}:${crypto.randomBytes(8).toString('hex')}`, 18)}`;
    const commanderName = sanitizeTextBounded(
      typeof input.commanderName === 'string' && input.commanderName.trim()
        ? input.commanderName
        : username,
      VILLAGE_PROFILE_LIMITS.commanderNameMaxLen,
      username
    );
    const account: StoredAccount = {
      uid,
      provider: 'domestic_password',
      username,
      usernameLower,
      passwordHash: hashPasswordScrypt(password),
      commanderName,
      createdAtMs: now,
      lastLoginAtMs: now,
    };
    store.accounts[uid] = account;
    persistStore();
    return issueAuthResponse(account);
  }

  async function loginDomesticUser(input: { username: unknown; password: unknown }) {
    const username = validateDomesticUsername(input.username);
    const password = validateDomesticPassword(input.password);
    const account = findAccountByUsernameLower(username.toLowerCase());
    if (!account || !account.passwordHash || !verifyPasswordScrypt(password, account.passwordHash)) {
      throw new DomesticServiceError('账号或密码不正确', 401, 'INVALID_CREDENTIALS');
    }
    account.lastLoginAtMs = nowFn();
    persistStore();
    return issueAuthResponse(account);
  }

  async function loginDomesticGuest(input: { commanderName?: unknown; guestUid?: unknown }) {
    const now = nowFn();
    const requestedGuestUid =
      typeof input.guestUid === 'string' && /^cng_[a-zA-Z0-9_-]{8,40}$/.test(input.guestUid)
        ? input.guestUid
        : null;
    if (requestedGuestUid && store.accounts[requestedGuestUid]) {
      const existing = store.accounts[requestedGuestUid];
      existing.lastLoginAtMs = now;
      if (typeof input.commanderName === 'string' && input.commanderName.trim()) {
        existing.commanderName = sanitizeTextBounded(
          input.commanderName,
          VILLAGE_PROFILE_LIMITS.commanderNameMaxLen,
          existing.commanderName
        );
      }
      persistStore();
      return issueAuthResponse(existing);
    }

    const uid = `cng_${crypto.randomBytes(9).toString('hex')}`;
    const suffix = uid.slice(-4).toUpperCase();
    const commanderName = sanitizeTextBounded(
      typeof input.commanderName === 'string' && input.commanderName.trim()
        ? input.commanderName
        : `国服领主_${suffix}`,
      VILLAGE_PROFILE_LIMITS.commanderNameMaxLen,
      `国服领主_${suffix}`
    );
    const account: StoredAccount = {
      uid,
      provider: 'domestic_guest',
      commanderName,
      createdAtMs: now,
      lastLoginAtMs: now,
    };
    store.accounts[uid] = account;
    persistStore();
    return issueAuthResponse(account);
  }

  async function loginWechatMiniGame(input: {
    code: unknown;
    commanderName?: unknown;
    sandboxDeviceId?: unknown;
  }) {
    const code = validateWechatCode(input.code);
    const rawAppId = (env.WECHAT_APPID || '').trim();
    const rawSecret = (env.WECHAT_SECRET || '').trim();
    const allowSandbox =
      (env.WECHAT_DEV_LOGIN ?? 'true').toLowerCase() !== 'false' ||
      !rawAppId ||
      rawAppId === 'touristappid';

    const isMockCode =
      code.startsWith('wx_tourist_') ||
      code.startsWith('tourist_') ||
      code.includes('mock');

    let openIdKey = '';
    let wechatMode: 'official' | 'sandbox' = 'sandbox';

    if (
      !isMockCode &&
      OFFICIAL_WX_APPID_REGEX.test(rawAppId) &&
      rawSecret.length > 0
    ) {
      const url = new URL('https://api.weixin.qq.com/sns/jscode2session');
      url.searchParams.set('appid', rawAppId);
      url.searchParams.set('secret', rawSecret);
      url.searchParams.set('js_code', code);
      url.searchParams.set('grant_type', 'authorization_code');

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 6000);
      let wxData: { openid?: string; errcode?: number; errmsg?: string };
      try {
        const resp = await fetchFn(url.toString(), { method: 'GET', signal: controller.signal });
        if (!resp.ok) {
          throw new DomesticServiceError(
            `微信登录校验接口返回异常 (${resp.status})`,
            502,
            'WECHAT_API_HTTP_ERROR'
          );
        }
        wxData = (await resp.json()) as { openid?: string; errcode?: number; errmsg?: string };
      } catch (err) {
        if (err instanceof DomesticServiceError) throw err;
        throw new DomesticServiceError('连接微信登录服务器超时或失败', 502, 'WECHAT_NETWORK_ERROR');
      } finally {
        clearTimeout(timer);
      }

      if (wxData.errcode && wxData.errcode !== 0) {
        throw new DomesticServiceError(
          `微信登录凭证校验失败 (${wxData.errcode}): ${wxData.errmsg || 'code invalid'}`,
          401,
          'WECHAT_JSCODE_INVALID'
        );
      }
      if (!wxData.openid || typeof wxData.openid !== 'string') {
        throw new DomesticServiceError('微信登录未返回有效的 OpenID', 502, 'WECHAT_MISSING_OPENID');
      }
      openIdKey = `official:${wxData.openid}`;
      wechatMode = 'official';
    } else if (allowSandbox) {
      const deviceSeed =
        typeof input.sandboxDeviceId === 'string' &&
        /^[a-zA-Z0-9_-]{4,64}$/.test(input.sandboxDeviceId)
          ? input.sandboxDeviceId
          : code;
      openIdKey = `sandbox:${deviceSeed}`;
      wechatMode = 'sandbox';
    } else {
      throw new DomesticServiceError(
        '服务端已配置正式 WECHAT_APPID，但尚未配置 WECHAT_SECRET，无法换取微信 OpenID',
        503,
        'WECHAT_SECRET_MISSING'
      );
    }

    const openIdHash = sha256Short(openIdKey, 24);
    const now = nowFn();
    let account = findAccountByWechatOpenIdHash(openIdHash);
    if (!account) {
      const uidPrefix = wechatMode === 'official' ? 'wx_' : 'wxdev_';
      const uid = `${uidPrefix}${openIdHash.slice(0, 18)}`;
      const fallbackName = `微信领主_${openIdHash.slice(0, 4).toUpperCase()}`;
      const commanderName = sanitizeTextBounded(
        typeof input.commanderName === 'string' && input.commanderName.trim()
          ? input.commanderName
          : fallbackName,
        VILLAGE_PROFILE_LIMITS.commanderNameMaxLen,
        fallbackName
      );
      account = {
        uid,
        provider: 'wechat',
        wechatOpenIdHash: openIdHash,
        commanderName,
        createdAtMs: now,
        lastLoginAtMs: now,
      };
      store.accounts[uid] = account;
    } else {
      account.lastLoginAtMs = now;
      if (typeof input.commanderName === 'string' && input.commanderName.trim()) {
        account.commanderName = sanitizeTextBounded(
          input.commanderName,
          VILLAGE_PROFILE_LIMITS.commanderNameMaxLen,
          account.commanderName
        );
      }
    }
    persistStore();
    return issueAuthResponse(account, wechatMode);
  }

  function verifyBearerToken(authHeader?: string): DomesticAuthUser | null {
    if (!authHeader || typeof authHeader !== 'string') return null;
    const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
    if (!match) return null;
    const claims = verifySessionToken(match[1].trim(), sessionSecret, nowFn());
    if (!claims) return null;
    return {
      uid: claims.uid,
      username: claims.username,
      commanderName: claims.commanderName,
      provider: claims.provider,
      wechatMode: claims.wechatMode,
    };
  }

  function logoutUser(uid: string): void {
    const existing = store.villages[uid];
    if (existing) {
      existing.isOnline = false;
      existing.updatedAt = nowFn();
      persistStore();
    }
  }

  function syncVillage(
    uid: string,
    body: {
      commanderName?: unknown;
      village?: unknown;
      isMatchmakingOpen?: unknown;
      isOnline?: unknown;
      winsCount?: unknown;
      defensesCount?: unknown;
    }
  ): OnlineVillageProfile {
    if (!isValidFirebaseId(uid)) {
      throw new DomesticServiceError('无效用户标识', 400, 'INVALID_UID');
    }
    if (!body?.village || typeof body.village !== 'object') {
      throw new DomesticServiceError('缺少村庄阵型数据', 400, 'INVALID_VILLAGE');
    }
    const villageInput = body.village as VillageState;
    if (!Array.isArray(villageInput.buildings)) {
      throw new DomesticServiceError('村庄建筑列表格式错误', 400, 'INVALID_VILLAGE');
    }

    const account = store.accounts[uid];
    const requestedName =
      typeof body.commanderName === 'string' && body.commanderName.trim()
        ? body.commanderName
        : account?.commanderName ?? '国服领主';

    const existing = store.villages[uid];
    const now = nowFn();
    const payload = buildVillagePublishPayload({
      uid,
      commanderName: requestedName,
      village: villageInput,
      isMatchmakingOpen: body.isMatchmakingOpen !== false,
      isOnline: body.isOnline !== false,
      winsCount:
        typeof body.winsCount === 'number' ? body.winsCount : existing?.winsCount ?? 0,
      defensesCount:
        typeof body.defensesCount === 'number'
          ? body.defensesCount
          : existing?.defensesCount ?? 0,
    });

    if (account) {
      account.commanderName = payload.commanderName;
    }

    const stored: StoredVillageRecord = {
      ...payload,
      lastActiveAt: now,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };
    store.villages[uid] = stored;
    persistStore();
    return parseRemoteVillageDoc(uid, stored as unknown as Record<string, unknown>, now)!;
  }

  function sendHeartbeat(uid: string, isOnline: boolean): void {
    const existing = store.villages[uid];
    if (!existing) return;
    const now = nowFn();
    existing.isOnline = Boolean(isOnline);
    existing.lastActiveAt = now;
    existing.updatedAt = now;
    persistStore();
  }

  function listOnlineVillages(requesterUid: string): {
    villages: OnlineVillageProfile[];
    ownProfile: OnlineVillageProfile | null;
  } {
    const now = nowFn();
    const villages: OnlineVillageProfile[] = [];
    for (const [docId, raw] of Object.entries(store.villages)) {
      if (!raw.isMatchmakingOpen && docId !== requesterUid) continue;
      const parsed = parseRemoteVillageDoc(
        docId,
        raw as unknown as Record<string, unknown>,
        now
      );
      if (parsed && parsed.isMatchmakingOpen) {
        villages.push(parsed);
      }
    }
    villages.sort((a, b) => b.lastActiveAtMs - a.lastActiveAtMs);

    const ownRaw = store.villages[requesterUid];
    const ownProfile = ownRaw
      ? parseRemoteVillageDoc(
          requesterUid,
          ownRaw as unknown as Record<string, unknown>,
          now
        )
      : null;

    return { villages: villages.slice(0, 80), ownProfile };
  }

  function getSingleVillage(
    requesterUid: string,
    targetUid: string
  ): OnlineVillageProfile | null {
    if (!isValidFirebaseId(targetUid)) return null;
    const raw = store.villages[targetUid];
    if (!raw) return null;
    if (!raw.isMatchmakingOpen && targetUid !== requesterUid) return null;
    return parseRemoteVillageDoc(
      targetUid,
      raw as unknown as Record<string, unknown>,
      nowFn()
    );
  }

  function recordBattleChallenge(
    requesterUid: string,
    rawBody: {
      attackerName?: unknown;
      attackerTH?: unknown;
      defenderUid?: unknown;
      defenderName?: unknown;
      defenderTH?: unknown;
      stars?: unknown;
      destructionPercent?: unknown;
      trophyDelta?: unknown;
      lootGold?: unknown;
      lootElixir?: unknown;
      lootDarkElixir?: unknown;
      durationSec?: unknown;
    }
  ): OnlineBattleChallengeRecord {
    const defenderUid = typeof rawBody?.defenderUid === 'string' ? rawBody.defenderUid : '';
    if (!isValidFirebaseId(defenderUid)) {
      throw new DomesticServiceError('无效的防守方 ID', 400, 'INVALID_DEFENDER');
    }
    if (!store.villages[defenderUid]) {
      throw new DomesticServiceError('目标村庄不存在或已注销', 404, 'DEFENDER_NOT_FOUND');
    }
    const account = store.accounts[requesterUid];
    const attackerName = sanitizeTextBounded(
      typeof rawBody?.attackerName === 'string' && rawBody.attackerName.trim()
        ? rawBody.attackerName
        : account?.commanderName ?? '无名领主',
      VILLAGE_PROFILE_LIMITS.commanderNameMaxLen,
      '无名领主'
    );
    const payload = buildBattleChallengePayload({
      attackerUid: requesterUid,
      attackerName,
      attackerTH: Number(rawBody?.attackerTH ?? 1),
      defenderUid,
      defenderName: String(rawBody?.defenderName ?? store.villages[defenderUid].commanderName),
      defenderTH: Number(rawBody?.defenderTH ?? store.villages[defenderUid].townHallLevel),
      stars: Number(rawBody?.stars ?? 0),
      destructionPercent: Number(rawBody?.destructionPercent ?? 0),
      trophyDelta: Number(rawBody?.trophyDelta ?? 0),
      lootGold: Number(rawBody?.lootGold ?? 0),
      lootElixir: Number(rawBody?.lootElixir ?? 0),
      lootDarkElixir: Number(rawBody?.lootDarkElixir ?? 0),
      durationSec: Number(rawBody?.durationSec ?? 0),
    });

    const now = nowFn();
    const challengeId = `pvp_${now}_${crypto.randomBytes(4).toString('hex')}`;
    const stored: StoredBattleChallengeRecord = {
      id: challengeId,
      ...payload,
      createdAt: now,
    };
    store.challenges.unshift(stored);
    if (store.challenges.length > MAX_CHALLENGES) {
      store.challenges.length = MAX_CHALLENGES;
    }

    // Also update defender defensesCount if present
    const defenderVillage = store.villages[defenderUid];
    if (defenderVillage) {
      defenderVillage.defensesCount = Math.min(
        VILLAGE_PROFILE_LIMITS.maxCountStat,
        (defenderVillage.defensesCount ?? 0) + 1
      );
    }

    persistStore();
    return parseBattleChallengeDoc(challengeId, stored as unknown as Record<string, unknown>)!;
  }

  function listPlayerChallenges(requesterUid: string): {
    defenses: OnlineBattleChallengeRecord[];
    attacks: OnlineBattleChallengeRecord[];
  } {
    const defenses: OnlineBattleChallengeRecord[] = [];
    const attacks: OnlineBattleChallengeRecord[] = [];
    for (const c of store.challenges) {
      if (c.defenderUid === requesterUid && defenses.length < 30) {
        const parsed = parseBattleChallengeDoc(c.id, c as unknown as Record<string, unknown>);
        if (parsed) defenses.push(parsed);
      } else if (c.attackerUid === requesterUid && attacks.length < 30) {
        const parsed = parseBattleChallengeDoc(c.id, c as unknown as Record<string, unknown>);
        if (parsed) attacks.push(parsed);
      }
      if (defenses.length >= 30 && attacks.length >= 30) break;
    }
    return { defenses, attacks };
  }

  return {
    registerDomesticUser,
    loginDomesticUser,
    loginDomesticGuest,
    loginWechatMiniGame,
    verifyBearerToken,
    logoutUser,
    syncVillage,
    sendHeartbeat,
    listOnlineVillages,
    getSingleVillage,
    recordBattleChallenge,
    listPlayerChallenges,
    getStats: () => ({
      accountCount: Object.keys(store.accounts).length,
      villageCount: Object.keys(store.villages).length,
      onlineNowCount: Object.values(store.villages).filter(
        (v) =>
          v.isMatchmakingOpen &&
          v.isOnline &&
          nowFn() - v.lastActiveAt <= ONLINE_ACTIVE_WINDOW_MS
      ).length,
    }),
  };
}

export type DomesticOnlineService = ReturnType<typeof createDomesticOnlineService>;

interface AuthenticatedRequest extends Request {
  authUser?: DomesticAuthUser;
}

export function createDomesticOnlineRouter(service: DomesticOnlineService): Router {
  const router = express.Router();

  // Lightweight per-IP rate limiting on auth endpoints
  const authBuckets = new Map<string, { count: number; resetAt: number }>();
  const authRateLimit = (req: Request, res: Response, next: NextFunction) => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    const bucket = authBuckets.get(ip);
    if (!bucket || bucket.resetAt <= now) {
      authBuckets.set(ip, { count: 1, resetAt: now + 5 * 60 * 1000 });
      next();
      return;
    }
    if (bucket.count >= 40) {
      res.status(429).json({
        ok: false,
        code: 'RATE_LIMITED',
        message: '登录请求过于频繁，请稍后再试',
      });
      return;
    }
    bucket.count += 1;
    next();
  };

  const requireAuth = (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const user = service.verifyBearerToken(req.headers.authorization);
    if (!user) {
      res.status(401).json({
        ok: false,
        code: 'UNAUTHORIZED',
        message: '登录状态已失效，请重新登录',
      });
      return;
    }
    req.authUser = user;
    next();
  };

  const handleErr = (res: Response, err: unknown) => {
    if (err instanceof DomesticServiceError) {
      res.status(err.status).json({
        ok: false,
        code: err.code,
        message: err.message,
      });
      return;
    }
    res.status(400).json({
      ok: false,
      code: 'BAD_REQUEST',
      message: err instanceof Error ? err.message : String(err),
    });
  };

  router.post('/auth/register', authRateLimit, async (req: Request, res: Response) => {
    try {
      const result = await service.registerDomesticUser(req.body ?? {});
      res.json({ ok: true, ...result });
    } catch (err) {
      handleErr(res, err);
    }
  });

  router.post('/auth/login', authRateLimit, async (req: Request, res: Response) => {
    try {
      const result = await service.loginDomesticUser(req.body ?? {});
      res.json({ ok: true, ...result });
    } catch (err) {
      handleErr(res, err);
    }
  });

  router.post('/auth/guest', authRateLimit, async (req: Request, res: Response) => {
    try {
      const result = await service.loginDomesticGuest(req.body ?? {});
      res.json({ ok: true, ...result });
    } catch (err) {
      handleErr(res, err);
    }
  });

  router.post('/auth/wechat', authRateLimit, async (req: Request, res: Response) => {
    try {
      const result = await service.loginWechatMiniGame(req.body ?? {});
      res.json({ ok: true, ...result });
    } catch (err) {
      handleErr(res, err);
    }
  });

  router.get('/auth/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    res.json({ ok: true, user: req.authUser });
  });

  router.post('/auth/logout', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    if (req.authUser) {
      service.logoutUser(req.authUser.uid);
    }
    res.json({ ok: true });
  });

  router.get('/online/villages', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const data = service.listOnlineVillages(req.authUser!.uid);
    res.json({ ok: true, ...data });
  });

  router.get('/online/villages/:uid', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const targetUid = Array.isArray(req.params.uid) ? req.params.uid[0] : req.params.uid;
    const village = service.getSingleVillage(req.authUser!.uid, targetUid);
    if (!village) {
      res.status(404).json({ ok: false, code: 'NOT_FOUND', message: '目标村庄未开放或不存在' });
      return;
    }
    res.json({ ok: true, village });
  });

  router.post('/online/villages/sync', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    try {
      const profile = service.syncVillage(req.authUser!.uid, req.body ?? {});
      res.json({ ok: true, profile });
    } catch (err) {
      handleErr(res, err);
    }
  });

  router.post('/online/heartbeat', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    service.sendHeartbeat(req.authUser!.uid, req.body?.isOnline !== false);
    res.json({ ok: true });
  });

  router.get('/online/challenges/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const data = service.listPlayerChallenges(req.authUser!.uid);
    res.json({ ok: true, ...data });
  });

  router.post('/online/challenges', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    try {
      const challenge = service.recordBattleChallenge(req.authUser!.uid, req.body ?? {});
      res.json({ ok: true, challenge });
    } catch (err) {
      handleErr(res, err);
    }
  });

  return router;
}
