import type {
  OnlineBattleChallengeRecord,
  OnlineVillageProfile,
  VillageState,
} from '../game/types';
import type { WxMiniGameGlobal } from './wxTypes';

declare const __WECHAT_SERVER_URL__: string | undefined;

const SERVER_URL_STORAGE_KEY = 'clash_wechat_server_url_v1';
const COMMANDER_NAME_STORAGE_KEY = 'clash_wechat_commander_name_v1';
const SANDBOX_DEVICE_ID_KEY = 'clash_wechat_sandbox_device_v1';

export interface WechatOnlineUser {
  uid: string;
  commanderName: string;
  provider: 'wechat' | 'domestic_password' | 'domestic_guest';
  wechatMode?: 'official' | 'sandbox';
}

export interface WechatOnlineSnapshot {
  status: 'signed_out' | 'signing_in' | 'signed_in';
  user: WechatOnlineUser | null;
  serverBaseUrl: string;
  commanderName: string;
  ownProfile: OnlineVillageProfile | null;
  villages: OnlineVillageProfile[];
  defenses: OnlineBattleChallengeRecord[];
  attacks: OnlineBattleChallengeRecord[];
  lastError: string | null;
  isSyncing: boolean;
}

function getWx(): WxMiniGameGlobal | undefined {
  return (globalThis as unknown as { wx?: WxMiniGameGlobal }).wx;
}

export function normalizeWechatServerUrl(raw: string): string | null {
  const trimmed = raw.trim().replace(/\/+$/, '');
  if (!trimmed) return null;
  if (!/^https?:\/\/[a-zA-Z0-9.-]+(:\d{1,5})?(\/[a-zA-Z0-9_./-]*)?$/.test(trimmed)) {
    return null;
  }
  return trimmed;
}

export function resolveDefaultWechatServerUrl(): string {
  const wxApi = getWx();
  try {
    const stored = wxApi?.getStorageSync?.(SERVER_URL_STORAGE_KEY);
    if (typeof stored === 'string') {
      const normalized = normalizeWechatServerUrl(stored);
      if (normalized) return normalized;
    }
  } catch {
    // Ignore storage error
  }
  const baked =
    typeof __WECHAT_SERVER_URL__ === 'string'
      ? normalizeWechatServerUrl(__WECHAT_SERVER_URL__)
      : null;
  if (baked) return baked;
  return 'http://localhost:3000';
}

function loadStoredCommanderName(): string {
  const wxApi = getWx();
  try {
    const raw = wxApi?.getStorageSync?.(COMMANDER_NAME_STORAGE_KEY);
    if (typeof raw === 'string' && raw.trim()) {
      return raw.trim().slice(0, 36);
    }
  } catch {
    // Ignore
  }
  return '微信指挥官';
}

function getOrCreateSandboxDeviceId(): string {
  const wxApi = getWx();
  try {
    const existing = wxApi?.getStorageSync?.(SANDBOX_DEVICE_ID_KEY);
    if (typeof existing === 'string' && /^[a-zA-Z0-9_-]{6,64}$/.test(existing)) {
      return existing;
    }
    const created = `wxsim_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    wxApi?.setStorageSync?.(SANDBOX_DEVICE_ID_KEY, created);
    return created;
  } catch {
    return `wxsim_${Math.random().toString(36).slice(2, 10)}`;
  }
}

export interface WechatRequestTransport {
  wxLogin: () => Promise<string>;
  requestJson: <T>(params: {
    url: string;
    method: 'GET' | 'POST';
    data?: Record<string, unknown>;
    token?: string | null;
  }) => Promise<T>;
}

function createDefaultTransport(): WechatRequestTransport {
  return {
    wxLogin: () =>
      new Promise<string>((resolve, reject) => {
        const wxApi = getWx();
        if (!wxApi || typeof wxApi.login !== 'function') {
          reject(new Error('当前环境不支持 wx.login()'));
          return;
        }
        wxApi.login({
          timeout: 8000,
          success: (res) => {
            if (res.code && res.code.trim()) {
              resolve(res.code.trim());
            } else {
              reject(new Error(res.errMsg || 'wx.login 未返回登录凭证 code'));
            }
          },
          fail: (err) => {
            reject(new Error(err?.errMsg || 'wx.login 调用失败'));
          },
        });
      }),
    requestJson: async <T>({
      url,
      method,
      data,
      token,
    }: {
      url: string;
      method: 'GET' | 'POST';
      data?: Record<string, unknown>;
      token?: string | null;
    }): Promise<T> => {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
      const wxApi = getWx();
      if (wxApi && typeof wxApi.request === 'function') {
        return new Promise<T>((resolve, reject) => {
          wxApi.request!({
            url,
            method,
            data,
            header: headers,
            timeout: 8000,
            success: (res) => {
              const payload = (
                typeof res.data === 'string'
                  ? JSON.parse(res.data || '{}')
                  : res.data ?? {}
              ) as { ok?: boolean; message?: string } & T;
              if (res.statusCode >= 200 && res.statusCode < 300 && payload.ok !== false) {
                resolve(payload);
              } else {
                reject(new Error(payload.message || `请求失败 (${res.statusCode})`));
              }
            },
            fail: (err) => {
              reject(new Error(err?.errMsg || '网络请求失败，请检查服务器域名配置'));
            },
          });
        });
      }
      const resp = await fetch(url, {
        method,
        headers,
        body: data ? JSON.stringify(data) : undefined,
      });
      const json = (await resp.json().catch(() => ({}))) as {
        ok?: boolean;
        message?: string;
      } & T;
      if (!resp.ok || json.ok === false) {
        throw new Error(json.message || `请求失败 (${resp.status})`);
      }
      return json;
    },
  };
}

export class WechatOnlineClient {
  private readonly transport: WechatRequestTransport;
  private authToken: string | null = null;
  private snapshot: WechatOnlineSnapshot;
  private onChange?: () => void;

  constructor(options?: {
    transport?: WechatRequestTransport;
    serverBaseUrl?: string;
    onChange?: () => void;
  }) {
    this.transport = options?.transport ?? createDefaultTransport();
    this.onChange = options?.onChange;
    this.snapshot = {
      status: 'signed_out',
      user: null,
      serverBaseUrl:
        (options?.serverBaseUrl && normalizeWechatServerUrl(options.serverBaseUrl)) ||
        resolveDefaultWechatServerUrl(),
      commanderName: loadStoredCommanderName(),
      ownProfile: null,
      villages: [],
      defenses: [],
      attacks: [],
      lastError: null,
      isSyncing: false,
    };
  }

  public getSnapshot(): WechatOnlineSnapshot {
    return this.snapshot;
  }

  public isSignedIn(): boolean {
    return this.snapshot.status === 'signed_in' && Boolean(this.authToken && this.snapshot.user);
  }

  public setServerBaseUrl(rawUrl: string): boolean {
    const normalized = normalizeWechatServerUrl(rawUrl);
    if (!normalized) {
      this.patch({ lastError: '服务器地址格式无效，须以 http:// 或 https:// 开头' });
      return false;
    }
    try {
      getWx()?.setStorageSync?.(SERVER_URL_STORAGE_KEY, normalized);
    } catch {
      // Ignore storage error
    }
    this.patch({ serverBaseUrl: normalized, lastError: null });
    return true;
  }

  public setCommanderName(rawName: string): void {
    const cleaned = rawName.replace(/[\r\n\t]+/g, ' ').trim().slice(0, 36);
    if (!cleaned) return;
    try {
      getWx()?.setStorageSync?.(COMMANDER_NAME_STORAGE_KEY, cleaned);
    } catch {
      // Ignore
    }
    this.patch({ commanderName: cleaned });
  }

  public clearError(): void {
    this.patch({ lastError: null });
  }

  private patch(partial: Partial<WechatOnlineSnapshot>): void {
    this.snapshot = { ...this.snapshot, ...partial };
    this.onChange?.();
  }

  public async signInWithWechat(village: VillageState): Promise<boolean> {
    if (this.snapshot.status === 'signing_in') return false;
    this.patch({ status: 'signing_in', lastError: null });
    try {
      const code = await this.transport.wxLogin();
      const resp = await this.transport.requestJson<{
        user: WechatOnlineUser;
        token: string;
      }>({
        url: `${this.snapshot.serverBaseUrl}/api/auth/wechat`,
        method: 'POST',
        data: {
          code,
          commanderName: this.snapshot.commanderName,
          sandboxDeviceId: getOrCreateSandboxDeviceId(),
        },
      });
      this.authToken = resp.token;
      this.patch({
        status: 'signed_in',
        user: resp.user,
        commanderName: resp.user.commanderName || this.snapshot.commanderName,
        lastError: null,
      });
      await this.syncVillageAndRefresh(village);
      return true;
    } catch (err) {
      this.authToken = null;
      this.patch({
        status: 'signed_out',
        user: null,
        lastError: err instanceof Error ? err.message : String(err),
      });
      return false;
    }
  }

  public async syncVillageAndRefresh(
    village: VillageState,
    extraWins = 0
  ): Promise<boolean> {
    if (!this.authToken || !this.snapshot.user) return false;
    this.patch({ isSyncing: true, lastError: null });
    try {
      const syncResp = await this.transport.requestJson<{ profile: OnlineVillageProfile }>({
        url: `${this.snapshot.serverBaseUrl}/api/online/villages/sync`,
        method: 'POST',
        token: this.authToken,
        data: {
          commanderName: this.snapshot.commanderName,
          village,
          isMatchmakingOpen: true,
          isOnline: true,
          winsCount: (this.snapshot.ownProfile?.winsCount ?? 0) + extraWins,
          defensesCount: this.snapshot.defenses.length,
        },
      });
      this.patch({ ownProfile: syncResp.profile });
      await this.refreshDirectory();
      return true;
    } catch (err) {
      this.patch({
        lastError: err instanceof Error ? err.message : String(err),
      });
      return false;
    } finally {
      this.patch({ isSyncing: false });
    }
  }

  public async refreshDirectory(): Promise<void> {
    if (!this.authToken || !this.snapshot.user) return;
    try {
      const [villageData, challengeData] = await Promise.all([
        this.transport.requestJson<{
          villages: OnlineVillageProfile[];
          ownProfile: OnlineVillageProfile | null;
        }>({
          url: `${this.snapshot.serverBaseUrl}/api/online/villages`,
          method: 'GET',
          token: this.authToken,
        }),
        this.transport.requestJson<{
          defenses: OnlineBattleChallengeRecord[];
          attacks: OnlineBattleChallengeRecord[];
        }>({
          url: `${this.snapshot.serverBaseUrl}/api/online/challenges/me`,
          method: 'GET',
          token: this.authToken,
        }),
      ]);
      this.patch({
        villages: Array.isArray(villageData.villages) ? villageData.villages : [],
        ownProfile: villageData.ownProfile ?? this.snapshot.ownProfile,
        defenses: Array.isArray(challengeData.defenses) ? challengeData.defenses : [],
        attacks: Array.isArray(challengeData.attacks) ? challengeData.attacks : [],
        lastError: null,
      });
    } catch (err) {
      this.patch({
        lastError: err instanceof Error ? err.message : String(err),
      });
    }
  }

  public async recordPvpResult(params: {
    village: VillageState;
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
    victory: boolean;
  }): Promise<void> {
    if (!this.authToken || !this.snapshot.user) return;
    try {
      await this.transport.requestJson({
        url: `${this.snapshot.serverBaseUrl}/api/online/challenges`,
        method: 'POST',
        token: this.authToken,
        data: {
          attackerName: this.snapshot.commanderName,
          attackerTH: params.village.townHallLevel,
          defenderUid: params.defenderUid,
          defenderName: params.defenderName,
          defenderTH: params.defenderTH,
          stars: params.stars,
          destructionPercent: params.destructionPercent,
          trophyDelta: params.trophyDelta,
          lootGold: params.lootGold,
          lootElixir: params.lootElixir,
          lootDarkElixir: params.lootDarkElixir,
          durationSec: params.durationSec,
        },
      });
      await this.syncVillageAndRefresh(params.village, params.victory ? 1 : 0);
    } catch (err) {
      this.patch({
        lastError: err instanceof Error ? err.message : String(err),
      });
    }
  }

  public async sendHeartbeat(isOnline: boolean): Promise<void> {
    if (!this.authToken || !this.snapshot.ownProfile) return;
    await this.transport
      .requestJson({
        url: `${this.snapshot.serverBaseUrl}/api/online/heartbeat`,
        method: 'POST',
        token: this.authToken,
        data: { isOnline },
      })
      .catch(() => {});
  }

  public async signOut(): Promise<void> {
    const token = this.authToken;
    this.authToken = null;
    if (token) {
      await this.transport
        .requestJson({
          url: `${this.snapshot.serverBaseUrl}/api/auth/logout`,
          method: 'POST',
          token,
        })
        .catch(() => {});
    }
    this.patch({
      status: 'signed_out',
      user: null,
      ownProfile: null,
      villages: [],
      defenses: [],
      attacks: [],
      lastError: null,
    });
  }
}
