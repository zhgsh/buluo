import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  CloudUpload,
  Globe,
  LogIn,
  LogOut,
  Mail,
  RefreshCw,
  Search,
  Shield,
  Shuffle,
  Swords,
  Trophy,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  filterAndSortOnlineVillages,
  formatLastActiveLabel,
  VILLAGE_PROFILE_LIMITS,
} from '../game/onlineMatchmakingLogic';
import { DarkElixirIcon, ElixirIcon, GoldIcon, StarIcon } from '../game/svgIcons';
import type {
  BuildingType,
  MatchmakingSortMode,
  OnlineVillageProfile,
  VillageState,
} from '../game/types';
import { useFirebaseMatchmaking } from './FirebaseMatchmakingContext';
import { WeChatLoginModal } from './WeChatLoginModal';

export interface MultiplayerLaunchPayload {
  name: string;
  thLevel: number;
  rewardGold: number;
  rewardElixir: number;
  rewardDarkElixir?: number;
  buildings: Array<{ type: BuildingType; level: number; gx: number; gy: number }>;
  isOnlinePvp?: boolean;
  onlineTargetUid?: string;
}

interface OnlineMatchmakingPanelProps {
  village: VillageState;
  hasArmy: boolean;
  offlineFallbackOpponent: {
    name: string;
    thLevel: number;
    rewardGold: number;
    rewardElixir: number;
    rewardDarkElixir: number;
    buildings: Array<{ type: BuildingType; level: number; gx: number; gy: number }>;
  };
  onRefreshOfflineFallback: () => void;
  selectedOnlineUid: string | null;
  onSelectOnlineRival: (rival: OnlineVillageProfile | null) => void;
  onLaunchBattle: (payload: MultiplayerLaunchPayload) => void;
}

export const OnlineMatchmakingPanel: React.FC<OnlineMatchmakingPanelProps> = ({
  village,
  hasArmy,
  offlineFallbackOpponent,
  onRefreshOfflineFallback,
  selectedOnlineUid,
  onSelectOnlineRival,
  onLaunchBattle,
}) => {
  const {
    authReady,
    authChannel,
    authProviderLabel,
    needsEmailVerification,
    isSignedIn,
    uid,
    commanderName,
    setCommanderName,
    isMatchmakingOpen,
    ownProfile,
    onlineVillages,
    defenses,
    attacks,
    unreadDefenseCount,
    markDefensesRead,
    isSyncing,
    isSigningIn,
    lastError,
    clearError,
    signIn,
    signInWithEmail,
    registerWithEmail,
    resendEmailVerification,
    refreshEmailVerification,
    signInDomestic,
    registerDomestic,
    signInDomesticAsGuest,
    signInWechatWeb,
    refreshDomesticDirectory,
    signOut,
    syncVillage,
    fetchRivalByUid,
  } = useFirebaseMatchmaking();

  const [loginRegionTab, setLoginRegionTab] = useState<'domestic' | 'firebase'>('domestic');
  const [domesticAuthMode, setDomesticAuthMode] = useState<'login' | 'register'>('login');
  const [domesticUsername, setDomesticUsername] = useState('');
  const [domesticPassword, setDomesticPassword] = useState('');
  const [domesticNickname, setDomesticNickname] = useState('');

  const [firebaseEmailMode, setFirebaseEmailMode] = useState<'login' | 'register'>('login');
  const [firebaseEmail, setFirebaseEmail] = useState('');
  const [firebasePassword, setFirebasePassword] = useState('');
  const [verificationFeedback, setVerificationFeedback] = useState<string | null>(null);

  const [isWeChatLoginModalOpen, setIsWeChatLoginModalOpen] = useState(false);
  const [subView, setSubView] = useState<'directory' | 'leaderboard' | 'logs'>('directory');
  const [queryText, setQueryText] = useState('');
  const [onlineOnly, setOnlineOnly] = useState(false);
  const [thFilter, setThFilter] = useState<'all' | 'similar' | number>('all');
  const [sortBy, setSortBy] = useState<MatchmakingSortMode>('online_first');
  const [nameDraft, setNameDraft] = useState(commanderName);
  const [revengeLoadingId, setRevengeLoadingId] = useState<string | null>(null);
  const [revengeFeedback, setRevengeFeedback] = useState<string | null>(null);
  const autoSyncedUidRef = useRef<string | null>(null);

  useEffect(() => {
    setNameDraft(commanderName);
  }, [commanderName]);

  // Automatically publish/refresh player village once after signing in
  useEffect(() => {
    if (isSignedIn && uid && autoSyncedUidRef.current !== uid) {
      autoSyncedUidRef.current = uid;
      void syncVillage(village);
    }
    if (!isSignedIn) {
      autoSyncedUidRef.current = null;
    }
  }, [isSignedIn, uid, syncVillage, village]);

  const filteredRivals = useMemo(
    () =>
      filterAndSortOnlineVillages(
        onlineVillages,
        {
          queryText,
          onlineOnly,
          thFilter,
          playerTH: village.townHallLevel,
          sortBy,
        },
        uid
      ),
    [onlineVillages, queryText, onlineOnly, thFilter, village.townHallLevel, sortBy, uid]
  );

  const leaderboardEntries = useMemo(() => {
    const map = new Map<string, OnlineVillageProfile>();
    for (const v of onlineVillages) {
      map.set(v.uid, v);
    }
    if (ownProfile) {
      map.set(ownProfile.uid, ownProfile);
    }
    return Array.from(map.values()).sort(
      (a, b) => b.trophies - a.trophies || b.winsCount - a.winsCount
    );
  }, [onlineVillages, ownProfile]);

  // Keep selected rival synced with incoming updates
  useEffect(() => {
    if (!isSignedIn) {
      if (selectedOnlineUid !== null) onSelectOnlineRival(null);
      return;
    }
    if (selectedOnlineUid) {
      const updated = filteredRivals.find((r) => r.uid === selectedOnlineUid) ?? null;
      if (updated) {
        onSelectOnlineRival(updated);
      } else if (filteredRivals.length > 0) {
        onSelectOnlineRival(filteredRivals[0]);
      } else {
        onSelectOnlineRival(null);
      }
    } else if (filteredRivals.length > 0) {
      onSelectOnlineRival(filteredRivals[0]);
    }
  }, [isSignedIn, selectedOnlineUid, filteredRivals, onSelectOnlineRival]);

  const handleLaunchRival = (rival: OnlineVillageProfile) => {
    onLaunchBattle({
      name: `${rival.commanderName}（${rival.clanName}）`,
      thLevel: rival.townHallLevel,
      rewardGold: rival.lootGoldPool,
      rewardElixir: rival.lootElixirPool,
      rewardDarkElixir: rival.lootDarkElixirPool,
      buildings: rival.buildings,
      isOnlinePvp: true,
      onlineTargetUid: rival.uid,
    });
  };

  const handleQuickMatch = () => {
    if (filteredRivals.length === 0) return;
    const similar = filteredRivals.filter(
      (r) => Math.abs(r.townHallLevel - village.townHallLevel) <= 1
    );
    const pool = similar.length > 0 ? similar : filteredRivals;
    const pickIdx = Math.floor(Math.random() * Math.min(pool.length, 5));
    const chosen = pool[pickIdx];
    onSelectOnlineRival(chosen);
  };

  const handleRevenge = async (challengeId: string, attackerUid: string) => {
    setRevengeLoadingId(challengeId);
    setRevengeFeedback(null);
    const rival = await fetchRivalByUid(attackerUid);
    setRevengeLoadingId(null);
    if (!rival) {
      setRevengeFeedback('该玩家当前未开放联机匹配或村庄已下线');
      return;
    }
    handleLaunchRival(rival);
  };

  const handleSaveNameAndSync = async () => {
    setCommanderName(nameDraft);
    await syncVillage(village);
  };

  const handleDomesticSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (domesticAuthMode === 'register') {
      await registerDomestic(domesticUsername, domesticPassword, domesticNickname || undefined);
    } else {
      await signInDomestic(domesticUsername, domesticPassword);
    }
  };

  const handleFirebaseEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setVerificationFeedback(null);
    if (firebaseEmailMode === 'register') {
      const ok = await registerWithEmail(firebaseEmail, firebasePassword, commanderName);
      if (ok) {
        setVerificationFeedback('注册成功！验证邮件已发送至你的邮箱，请点击链接后再刷新状态。');
      }
    } else {
      await signInWithEmail(firebaseEmail, firebasePassword);
    }
  };

  return (
    <div className="space-y-4">
      {lastError && (
        <div className="rounded-xl bg-red-950/85 border border-red-500/70 px-4 py-2.5 flex items-center justify-between gap-3 text-xs font-bold text-red-100">
          <div className="flex items-center gap-2 min-w-0">
            <AlertCircle className="w-4 h-4 text-red-300 shrink-0" />
            <span className="break-words">{lastError}</span>
          </div>
          <button
            type="button"
            onClick={clearError}
            className="text-red-200 hover:text-white underline shrink-0 cursor-pointer"
          >
            关闭
          </button>
        </div>
      )}

      {!authReady ? (
        <div className="rounded-2xl bg-[#3a2717] border-2 border-[#6e4723] p-6 text-center text-sm font-bold text-amber-200">
          正在连接云端匹配服务...
        </div>
      ) : needsEmailVerification ? (
        <div
          data-testid="firebase-email-verify-gate"
          className="rounded-2xl bg-[#241b12] border-2 border-amber-500/75 p-5 space-y-4"
        >
          <div className="space-y-1.5">
            <div className="text-xs font-extrabold text-amber-300">
              Firebase 邮箱验证未完成
            </div>
            <h3 className="text-lg font-extrabold text-amber-100">
              请先打开邮箱点击验证链接后再进入云端匹配
            </h3>
            <p className="text-xs text-amber-200/80 leading-relaxed">
              云端安全规则要求邮箱完成验证后才能同步村庄与记录战报。若国内收不到验证邮件，可退出后改用「国内直连账号」立即开战。
            </p>
            {verificationFeedback && (
              <div className="rounded-lg bg-emerald-950/70 border border-emerald-500/60 px-3 py-2 text-xs text-emerald-200 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{verificationFeedback}</span>
              </div>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={async () => {
                const verified = await refreshEmailVerification();
                if (!verified) {
                  setVerificationFeedback('尚未检测到验证完成，请检查邮箱收件箱或垃圾邮件箱。');
                }
              }}
              className="clash-btn h-10 px-4 rounded-xl bg-emerald-500 border-2 border-emerald-950 text-emerald-950 text-xs font-extrabold cursor-pointer"
            >
              我已验证，刷新状态
            </button>
            <button
              type="button"
              onClick={async () => {
                const sent = await resendEmailVerification();
                if (sent) setVerificationFeedback('已重新发送验证邮件，请查收。');
              }}
              className="clash-btn h-10 px-4 rounded-xl bg-amber-500 border-2 border-amber-950 text-amber-950 text-xs font-extrabold cursor-pointer"
            >
              重新发送验证邮件
            </button>
            <button
              type="button"
              onClick={() => void signOut()}
              className="h-10 px-4 rounded-xl bg-[#2a1d12] border border-[#6e4723] text-amber-200 text-xs font-bold cursor-pointer"
            >
              返回切换国内登录
            </button>
          </div>
        </div>
      ) : !isSignedIn ? (
        <div className="space-y-4">
          {/* Multi-Region Auth Gate: Mainland China Domestic + WeChat Bridge / Firebase Global */}
          <div
            data-testid="online-auth-gate"
            className="rounded-2xl bg-[#182230] border-2 border-sky-500/75 p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sky-500/30 pb-3">
              <div>
                <div className="text-xs font-extrabold text-sky-300 tracking-wide">
                  实时联网 PvP 竞技匹配 · 支持国内直连与微信小游戏同服
                </div>
                <h3 className="text-base sm:text-lg font-extrabold text-white mt-0.5">
                  选择登录方式进入在线村庄搜索与对抗
                </h3>
              </div>
              <div className="flex items-center gap-1.5 bg-[#0f1620] p-1 rounded-xl border border-slate-700">
                <button
                  type="button"
                  data-testid="auth-tab-domestic"
                  onClick={() => setLoginRegionTab('domestic')}
                  className={`h-8 px-3 rounded-lg text-xs font-extrabold whitespace-nowrap cursor-pointer transition-colors ${
                    loginRegionTab === 'domestic'
                      ? 'bg-emerald-500 text-emerald-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  国内直连 / 微信同服
                </button>
                <button
                  type="button"
                  data-testid="auth-tab-firebase"
                  onClick={() => setLoginRegionTab('firebase')}
                  className={`h-8 px-3 rounded-lg text-xs font-extrabold whitespace-nowrap cursor-pointer transition-colors ${
                    loginRegionTab === 'firebase'
                      ? 'bg-sky-500 text-sky-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Firebase 云端 (Google/邮箱)
                </button>
              </div>
            </div>

            {loginRegionTab === 'domestic' ? (
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
                <form
                  onSubmit={(e) => void handleDomesticSubmit(e)}
                  className="md:col-span-8 rounded-xl bg-[#101823] border border-emerald-500/40 p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-emerald-300">
                      {domesticAuthMode === 'login'
                        ? '国内账号密码登录（无需 Google）'
                        : '注册国内联机账号'}
                    </span>
                    <div className="flex items-center gap-1 text-xs">
                      <button
                        type="button"
                        data-testid="domestic-mode-login"
                        onClick={() => setDomesticAuthMode('login')}
                        className={`px-2.5 py-1 rounded-md font-bold cursor-pointer ${
                          domesticAuthMode === 'login'
                            ? 'bg-emerald-600 text-white'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        已有账号登录
                      </button>
                      <button
                        type="button"
                        data-testid="domestic-mode-register"
                        onClick={() => setDomesticAuthMode('register')}
                        className={`px-2.5 py-1 rounded-md font-bold cursor-pointer ${
                          domesticAuthMode === 'register'
                            ? 'bg-emerald-600 text-white'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        免费注册
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      required
                      minLength={2}
                      maxLength={24}
                      data-testid="domestic-username-input"
                      value={domesticUsername}
                      onChange={(e) => setDomesticUsername(e.target.value)}
                      placeholder="账号名（2-24位中英文/数字）"
                      className="h-9 px-3 rounded-lg bg-[#0b1119] border border-slate-600 text-amber-100 text-xs font-bold placeholder:text-slate-400"
                    />
                    <input
                      type="password"
                      required
                      minLength={6}
                      maxLength={64}
                      data-testid="domestic-password-input"
                      value={domesticPassword}
                      onChange={(e) => setDomesticPassword(e.target.value)}
                      placeholder="密码（6-64位）"
                      className="h-9 px-3 rounded-lg bg-[#0b1119] border border-slate-600 text-amber-100 text-xs font-bold placeholder:text-slate-400"
                    />
                  </div>

                  {domesticAuthMode === 'register' && (
                    <input
                      type="text"
                      maxLength={VILLAGE_PROFILE_LIMITS.commanderNameMaxLen}
                      data-testid="domestic-nickname-input"
                      value={domesticNickname}
                      onChange={(e) => setDomesticNickname(e.target.value)}
                      placeholder="游戏内指挥官昵称（可选，默认与账号名相同）"
                      className="w-full h-9 px-3 rounded-lg bg-[#0b1119] border border-slate-600 text-amber-100 text-xs font-bold placeholder:text-slate-400"
                    />
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <span className="text-[11px] text-slate-300">
                      国内节点直连低延迟，与微信小游戏端共享在线玩家池与排行榜
                    </span>
                    <button
                      type="submit"
                      data-testid="domestic-submit-btn"
                      disabled={isSigningIn}
                      className="clash-btn h-9 px-4 rounded-xl bg-gradient-to-b from-emerald-400 to-emerald-600 border-2 border-emerald-950 text-emerald-950 text-xs font-extrabold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      {domesticAuthMode === 'register' ? (
                        <UserPlus className="w-3.5 h-3.5" />
                      ) : (
                        <LogIn className="w-3.5 h-3.5" />
                      )}
                      {isSigningIn
                        ? '连接中...'
                        : domesticAuthMode === 'register'
                          ? '注册并进入联机'
                          : '立即登录匹配'}
                    </button>
                  </div>
                </form>

                <div className="md:col-span-4 space-y-3 flex flex-col justify-between">
                  <div className="rounded-xl bg-[#101823] border border-amber-500/40 p-4 space-y-2 flex-1 flex flex-col justify-between">
                    <div className="space-y-1">
                      <div className="text-xs font-extrabold text-amber-300">
                        免注册极速体验 / 微信同服
                      </div>
                      <p className="text-[11px] text-slate-300 leading-relaxed">
                        一键生成临时国服指挥官身份即可搜索在线玩家与挑战其他村庄。
                      </p>
                    </div>
                    <button
                      type="button"
                      data-testid="domestic-guest-signin-btn"
                      disabled={isSigningIn}
                      onClick={() => void signInDomesticAsGuest()}
                      className="clash-btn h-9 px-4 rounded-xl bg-gradient-to-b from-amber-400 to-amber-600 border-2 border-amber-950 text-amber-950 text-xs font-extrabold flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      <LogIn className="w-3.5 h-3.5 shrink-0" />
                      {isSigningIn ? '连接中...' : '一键国服游客登录'}
                    </button>
                  </div>

                  <div className="rounded-xl bg-[#101823] border border-emerald-500/50 p-4 space-y-2 flex-1 flex flex-col justify-between">
                    <div className="space-y-1">
                      <div className="text-xs font-extrabold text-emerald-300">
                        微信用户一键登录
                      </div>
                      <p className="text-[11px] text-slate-300 leading-relaxed">
                        支持网页端微信用户一键授权登录，与微信小游戏端数据完美互通。
                      </p>
                    </div>
                    <button
                      type="button"
                      data-testid="wechat-web-signin-btn"
                      disabled={isSigningIn}
                      onClick={() => setIsWeChatLoginModalOpen(true)}
                      className="clash-btn h-9 px-4 rounded-xl bg-gradient-to-b from-emerald-400 to-emerald-600 border-2 border-emerald-950 text-emerald-950 text-xs font-extrabold flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      <LogIn className="w-3.5 h-3.5 shrink-0" />
                      {isSigningIn ? '登录中...' : '微信用户一键登录'}
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
                <form
                  onSubmit={(e) => void handleFirebaseEmailSubmit(e)}
                  className="md:col-span-7 rounded-xl bg-[#101823] border border-sky-500/40 p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-sky-300 inline-flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5" />
                      Firebase 邮箱账号
                    </span>
                    <div className="flex items-center gap-1 text-xs">
                      <button
                        type="button"
                        onClick={() => setFirebaseEmailMode('login')}
                        className={`px-2 py-0.5 rounded font-bold cursor-pointer ${
                          firebaseEmailMode === 'login'
                            ? 'bg-sky-600 text-white'
                            : 'text-slate-300'
                        }`}
                      >
                        登录
                      </button>
                      <button
                        type="button"
                        onClick={() => setFirebaseEmailMode('register')}
                        className={`px-2 py-0.5 rounded font-bold cursor-pointer ${
                          firebaseEmailMode === 'register'
                            ? 'bg-sky-600 text-white'
                            : 'text-slate-300'
                        }`}
                      >
                        注册
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="email"
                      required
                      value={firebaseEmail}
                      onChange={(e) => setFirebaseEmail(e.target.value)}
                      placeholder="邮箱地址 (example@qq.com)"
                      className="h-9 px-3 rounded-lg bg-[#0b1119] border border-slate-600 text-amber-100 text-xs font-bold placeholder:text-slate-400"
                    />
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={firebasePassword}
                      onChange={(e) => setFirebasePassword(e.target.value)}
                      placeholder="密码（至少 6 位）"
                      className="h-9 px-3 rounded-lg bg-[#0b1119] border border-slate-600 text-amber-100 text-xs font-bold placeholder:text-slate-400"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] text-slate-400">
                      需在 Firebase 控制台启用 Email/Password 并验证邮箱
                    </span>
                    <button
                      type="submit"
                      disabled={isSigningIn}
                      className="clash-btn h-9 px-4 rounded-xl bg-sky-500 border-2 border-sky-950 text-sky-950 text-xs font-extrabold whitespace-nowrap cursor-pointer"
                    >
                      {firebaseEmailMode === 'register' ? '注册并发验证信' : '邮箱登录'}
                    </button>
                  </div>
                </form>

                <div className="md:col-span-5 rounded-xl bg-[#101823] border border-sky-500/40 p-4 flex flex-col justify-between gap-3">
                  <div className="space-y-1">
                    <div className="text-xs font-extrabold text-sky-300 inline-flex items-center gap-1.5">
                      <Globe className="w-3.5 h-3.5" />
                      Google 全球云端匹配
                    </div>
                    <p className="text-[11px] text-slate-300 leading-relaxed">
                      适合可正常访问 Google 服务的海外/国际网络玩家接入 Firestore 全球联机池。
                    </p>
                  </div>
                  <button
                    type="button"
                    data-testid="google-signin-matchmaking-btn"
                    disabled={isSigningIn}
                    onClick={() => void signIn()}
                    className="clash-btn h-10 px-4 rounded-xl bg-gradient-to-b from-sky-400 to-sky-600 border-2 border-sky-950 text-sky-950 text-xs font-extrabold flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
                  >
                    <LogIn className="w-4 h-4 shrink-0" />
                    {isSigningIn ? '登录中...' : 'Google 登录联网对战'}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Offline Practice Opponent Fallback */}
          <div className="rounded-2xl bg-[#3a2717] border-2 border-[#6e4723] p-5 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-xs font-bold text-amber-300/80">
                  单机演练对手（未登录离线模式）
                </div>
                <h3 className="text-xl font-extrabold text-amber-100 mt-1">
                  {offlineFallbackOpponent.name}
                </h3>
                <div className="text-sm text-amber-200/80 mt-1 tabular-nums">
                  敌方大本营 Lv.{offlineFallbackOpponent.thLevel} · 建筑总数{' '}
                  {offlineFallbackOpponent.buildings.length}
                </div>
              </div>
              <button
                type="button"
                onClick={onRefreshOfflineFallback}
                className="clash-btn h-10 px-4 rounded-xl bg-amber-500 border-2 border-amber-950 text-amber-950 text-xs font-extrabold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                下一个演练对手
              </button>
            </div>

            <div
              className={`grid gap-3 ${
                offlineFallbackOpponent.rewardDarkElixir > 0 ? 'grid-cols-3' : 'grid-cols-2'
              }`}
            >
              <div className="rounded-xl bg-[#24170d] border border-[#5c3a1d] p-3 flex items-center gap-3">
                <GoldIcon className="w-6 h-6 shrink-0" />
                <div>
                  <div className="text-xs text-amber-300/80">可掠夺金币</div>
                  <div className="text-base font-extrabold text-amber-200 tabular-nums">
                    {offlineFallbackOpponent.rewardGold}
                  </div>
                </div>
              </div>
              <div className="rounded-xl bg-[#24170d] border border-[#5c3a1d] p-3 flex items-center gap-3">
                <ElixirIcon className="w-6 h-6 shrink-0" />
                <div>
                  <div className="text-xs text-fuchsia-300/80">可掠夺圣水</div>
                  <div className="text-base font-extrabold text-fuchsia-200 tabular-nums">
                    {offlineFallbackOpponent.rewardElixir}
                  </div>
                </div>
              </div>
              {offlineFallbackOpponent.rewardDarkElixir > 0 && (
                <div className="rounded-xl bg-[#24170d] border border-[#5c3a1d] p-3 flex items-center gap-3">
                  <DarkElixirIcon className="w-6 h-6 shrink-0" />
                  <div>
                    <div className="text-xs text-purple-300/80">可掠夺黑油</div>
                    <div className="text-base font-extrabold text-purple-200 tabular-nums">
                      {offlineFallbackOpponent.rewardDarkElixir}
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                disabled={!hasArmy}
                onClick={() => onLaunchBattle(offlineFallbackOpponent)}
                className={`clash-btn px-6 py-2.5 rounded-xl text-sm font-extrabold border-2 flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                  hasArmy
                    ? 'bg-gradient-to-b from-red-500 to-red-700 border-red-950 text-white'
                    : 'bg-[#26190f] border-[#422a15] text-amber-500/50 cursor-not-allowed'
                }`}
              >
                <Swords className="w-4 h-4" />
                演练开战
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* My Cloud Village Status & Sync Controls */}
          <div
            data-testid="online-self-profile-card"
            className="rounded-2xl bg-[#1a222d] border-2 border-[#4d6b8a] p-4 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold">
                <span className="inline-flex items-center gap-1.5 text-emerald-300">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block" />
                  {authProviderLabel || '已连接匹配池'}
                </span>
                <span className="text-slate-400">·</span>
                <span className="text-amber-200 tabular-nums">
                  {village.townHallLevel} 本 · {Math.round(village.trophies)} 奖杯
                </span>
                {ownProfile && (
                  <>
                    <span className="text-slate-400">·</span>
                    <span className="text-sky-200 tabular-nums">
                      防力 {ownProfile.defensePower} · 胜场 {ownProfile.winsCount}
                    </span>
                  </>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {authChannel === 'domestic' && (
                  <button
                    type="button"
                    data-testid="refresh-domestic-directory-btn"
                    onClick={() => void refreshDomesticDirectory()}
                    className="px-2.5 py-1 rounded-lg bg-[#283342] hover:bg-[#354356] border border-slate-600 text-sky-200 text-xs font-bold flex items-center gap-1 whitespace-nowrap cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    刷新列表
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void signOut()}
                  className="px-2.5 py-1 rounded-lg bg-[#283342] hover:bg-[#354356] border border-slate-600 text-slate-200 text-xs font-bold flex items-center gap-1 whitespace-nowrap cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  退出联机
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="text-xs font-bold text-slate-300 shrink-0" htmlFor="commander-name-input">
                指挥官名
              </label>
              <input
                id="commander-name-input"
                type="text"
                maxLength={VILLAGE_PROFILE_LIMITS.commanderNameMaxLen}
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                className="h-9 px-3 rounded-lg bg-[#10161e] border border-[#4d6b8a] text-amber-100 text-xs font-bold min-w-[140px] flex-1"
                placeholder="输入你的指挥官称号"
              />
              <button
                type="button"
                onClick={() => void syncVillage(village, !isMatchmakingOpen)}
                disabled={isSyncing}
                className={`h-9 px-3 rounded-lg border text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer ${
                  isMatchmakingOpen
                    ? 'bg-emerald-950/70 border-emerald-500/70 text-emerald-200'
                    : 'bg-slate-800 border-slate-600 text-slate-300'
                }`}
              >
                {isMatchmakingOpen ? '状态：公开可匹配' : '状态：隐身休战'}
              </button>
              <button
                type="button"
                data-testid="sync-village-cloud-btn"
                onClick={() => void handleSaveNameAndSync()}
                disabled={isSyncing}
                className="clash-btn h-9 px-3.5 rounded-lg bg-sky-500 border border-sky-950 text-sky-950 text-xs font-extrabold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <CloudUpload className="w-3.5 h-3.5" />
                {isSyncing ? '同步中...' : '同步最新阵型'}
              </button>
            </div>
          </div>

          {/* Sub-tabs: Search Directory / Leaderboard / PvP Logs */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#5c3a1d] pb-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                data-testid="online-subtab-directory"
                onClick={() => setSubView('directory')}
                className={`h-9 px-3.5 rounded-lg text-xs font-extrabold flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                  subView === 'directory'
                    ? 'bg-amber-500 text-amber-950'
                    : 'bg-[#1c120a] text-amber-200 hover:bg-[#2f1e10]'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                在线对手 ({filteredRivals.length})
              </button>
              <button
                type="button"
                data-testid="online-subtab-leaderboard"
                onClick={() => setSubView('leaderboard')}
                className={`h-9 px-3.5 rounded-lg text-xs font-extrabold flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                  subView === 'leaderboard'
                    ? 'bg-amber-500 text-amber-950'
                    : 'bg-[#1c120a] text-amber-200 hover:bg-[#2f1e10]'
                }`}
              >
                <Trophy className="w-3.5 h-3.5" />
                奖杯排行榜 ({leaderboardEntries.length})
              </button>
              <button
                type="button"
                data-testid="online-subtab-logs"
                onClick={() => {
                  setSubView('logs');
                  markDefensesRead();
                }}
                className={`h-9 px-3.5 rounded-lg text-xs font-extrabold flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                  subView === 'logs'
                    ? 'bg-amber-500 text-amber-950'
                    : 'bg-[#1c120a] text-amber-200 hover:bg-[#2f1e10]'
                }`}
              >
                <Shield className="w-3.5 h-3.5" />
                攻防战报 ({defenses.length + attacks.length})
                {unreadDefenseCount > 0 && (
                  <span className="ml-1 text-red-400 font-black tabular-nums">
                    +{unreadDefenseCount} 新警报
                  </span>
                )}
              </button>
            </div>

            {subView === 'directory' && filteredRivals.length > 0 && (
              <button
                type="button"
                onClick={handleQuickMatch}
                className="clash-btn h-9 px-3 rounded-lg bg-[#3a2717] border border-amber-500/70 text-amber-200 text-xs font-extrabold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Shuffle className="w-3.5 h-3.5" />
                随机快配对手
              </button>
            )}
          </div>

          {subView === 'directory' && (
            <div className="space-y-3">
              {/* Search & Filters */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <div className="sm:col-span-5 relative">
                  <Search className="w-4 h-4 text-amber-300/60 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    data-testid="online-search-input"
                    value={queryText}
                    onChange={(e) => setQueryText(e.target.value)}
                    placeholder="搜索指挥官名或部落名..."
                    className="w-full h-9 pl-9 pr-3 rounded-lg bg-[#160f09] border border-[#5c3a1d] text-amber-100 text-xs font-bold placeholder:text-amber-300/40"
                  />
                </div>
                <select
                  aria-label="筛选大本营等级"
                  value={String(thFilter)}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === 'all' || val === 'similar') setThFilter(val);
                    else setThFilter(Number(val));
                  }}
                  className="sm:col-span-3 h-9 px-2.5 rounded-lg bg-[#160f09] border border-[#5c3a1d] text-amber-100 text-xs font-bold"
                >
                  <option value="all">全部大本营</option>
                  <option value="similar">同本匹配 (±1 本)</option>
                  {Array.from({ length: 15 }, (_, idx) => idx + 1).map((lv) => (
                    <option key={lv} value={lv}>
                      仅看 {lv} 级大本营
                    </option>
                  ))}
                </select>
                <select
                  aria-label="排序方式"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as MatchmakingSortMode)}
                  className="sm:col-span-2 h-9 px-2.5 rounded-lg bg-[#160f09] border border-[#5c3a1d] text-amber-100 text-xs font-bold"
                >
                  <option value="online_first">在线优先</option>
                  <option value="trophies_desc">奖杯最高</option>
                  <option value="loot_desc">掠夺最多</option>
                  <option value="power_asc">战力由低到高</option>
                </select>
                <button
                  type="button"
                  onClick={() => setOnlineOnly((v) => !v)}
                  className={`sm:col-span-2 h-9 px-2.5 rounded-lg border text-xs font-extrabold whitespace-nowrap cursor-pointer ${
                    onlineOnly
                      ? 'bg-emerald-950/80 border-emerald-500 text-emerald-200'
                      : 'bg-[#160f09] border-[#5c3a1d] text-amber-200/80'
                  }`}
                >
                  {onlineOnly ? '● 仅看在线' : '全部活跃'}
                </button>
              </div>

              {/* Online Rivals List */}
              {filteredRivals.length === 0 ? (
                <div className="rounded-xl bg-[#1c120a] border border-[#5c3a1d] p-6 text-center space-y-2">
                  <div className="text-sm font-extrabold text-amber-100">
                    暂无符合条件的其他在线玩家村庄
                  </div>
                  <p className="text-xs text-amber-200/70">
                    你可以调整搜索筛选条件，或使用其他账号登录并同步村庄参与实时对战；也可以先进行下方演练。
                  </p>
                  <div className="pt-2 flex justify-center">
                    <button
                      type="button"
                      disabled={!hasArmy}
                      onClick={() => onLaunchBattle(offlineFallbackOpponent)}
                      className={`clash-btn px-4 py-2 rounded-xl text-xs font-extrabold border-2 flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                        hasArmy
                          ? 'bg-amber-500 border-amber-950 text-amber-950'
                          : 'bg-[#26190f] border-[#422a15] text-amber-500/50 cursor-not-allowed'
                      }`}
                    >
                      <Swords className="w-3.5 h-3.5" />
                      先挑战单机靶场对手 ({offlineFallbackOpponent.name})
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {filteredRivals.map((rival) => {
                    const isSelected = selectedOnlineUid === rival.uid;
                    const statusLabel = formatLastActiveLabel(
                      rival.lastActiveAtMs,
                      rival.isOnlineNow
                    );
                    return (
                      <div
                        key={rival.uid}
                        data-testid={`online-rival-${rival.uid}`}
                        onClick={() => onSelectOnlineRival(rival)}
                        className={`rounded-xl border-2 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-[#462f1c] border-amber-400'
                            : 'bg-[#352315] border-[#6e4723] hover:border-amber-600/80'
                        }`}
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`text-[11px] font-extrabold inline-flex items-center gap-1 ${
                                rival.isOnlineNow ? 'text-emerald-300' : 'text-amber-300/70'
                              }`}
                            >
                              <span
                                className={`w-2 h-2 rounded-full inline-block ${
                                  rival.isOnlineNow ? 'bg-emerald-400' : 'bg-amber-500/50'
                                }`}
                              />
                              {statusLabel}
                            </span>
                            <span className="text-amber-500/50">·</span>
                            <h4 className="text-base font-extrabold text-amber-100 truncate">
                              {rival.commanderName}
                            </h4>
                            <span className="text-xs font-bold text-amber-300/80 truncate">
                              {rival.clanName}
                            </span>
                          </div>

                          <div className="text-xs font-bold text-amber-200/80 tabular-nums">
                            {rival.townHallLevel} 级大本营 · {rival.trophies} 奖杯 · 防御战力{' '}
                            {rival.defensePower} · 建筑 {rival.buildingCount} 座
                          </div>

                          <div className="flex flex-wrap items-center gap-4 pt-0.5 text-xs font-extrabold tabular-nums">
                            <span className="flex items-center gap-1 text-amber-300">
                              <GoldIcon className="w-4 h-4" />
                              {rival.lootGoldPool}
                            </span>
                            <span className="flex items-center gap-1 text-fuchsia-300">
                              <ElixirIcon className="w-4 h-4" />
                              {rival.lootElixirPool}
                            </span>
                            {rival.lootDarkElixirPool > 0 && (
                              <span className="flex items-center gap-1 text-purple-300">
                                <DarkElixirIcon className="w-4 h-4" />
                                {rival.lootDarkElixirPool}
                              </span>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={!hasArmy}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleLaunchRival(rival);
                          }}
                          className={`clash-btn h-10 px-4 rounded-xl text-sm font-extrabold border-2 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                            hasArmy
                              ? 'bg-gradient-to-b from-red-500 to-red-700 border-red-950 text-white'
                              : 'bg-[#26190f] border-[#422a15] text-amber-500/50 cursor-not-allowed'
                          }`}
                        >
                          <Swords className="w-4 h-4" />
                          挑战村庄
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {subView === 'leaderboard' && (
            <div className="space-y-2">
              {leaderboardEntries.length === 0 ? (
                <div className="rounded-xl bg-[#1c120a] border border-[#5c3a1d] p-6 text-center text-xs text-amber-200/75">
                  排行榜暂无记录，点击上方「同步最新阵型」成为首位登榜指挥官！
                </div>
              ) : (
                leaderboardEntries.map((entry, idx) => {
                  const isSelf = entry.uid === uid;
                  return (
                    <div
                      key={entry.uid}
                      className={`rounded-xl border p-3.5 flex items-center justify-between gap-3 tabular-nums ${
                        isSelf
                          ? 'bg-[#263529] border-emerald-500/75'
                          : 'bg-[#24170d] border-[#5c3a1d]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-8 text-center font-extrabold text-sm text-amber-300 shrink-0">
                          #{idx + 1}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-sm font-extrabold text-amber-100 truncate">
                            <span>{entry.commanderName}</span>
                            {isSelf && <span className="text-emerald-300 text-xs">（我方）</span>}
                            <span className="text-xs font-bold text-amber-300/70">
                              · {entry.clanName}
                            </span>
                          </div>
                          <div className="text-xs text-amber-200/75">
                            {entry.townHallLevel} 本 · 防力 {entry.defensePower} · 胜场{' '}
                            {entry.winsCount} ·{' '}
                            {entry.isOnlineNow ? '实时在线' : '离线'}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <div className="flex items-center gap-1 text-sm font-extrabold text-amber-300">
                          <Trophy className="w-4 h-4" />
                          {entry.trophies}
                        </div>
                        {!isSelf && (
                          <button
                            type="button"
                            disabled={!hasArmy}
                            onClick={() => handleLaunchRival(entry)}
                            className={`clash-btn h-8 px-3 rounded-lg text-xs font-extrabold border whitespace-nowrap cursor-pointer ${
                              hasArmy
                                ? 'bg-red-600 border-red-950 text-white'
                                : 'bg-[#1c120a] border-[#422a15] text-amber-500/50 cursor-not-allowed'
                            }`}
                          >
                            挑战
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {subView === 'logs' && (
            <div className="space-y-4">
              {revengeFeedback && (
                <div className="rounded-lg bg-amber-950/80 border border-amber-500/70 px-3 py-2 text-xs font-bold text-amber-200">
                  {revengeFeedback}
                </div>
              )}

              <div className="space-y-2">
                <h4 className="text-xs font-extrabold text-amber-300 tracking-wide">
                  防守警报 · 来犯记录 ({defenses.length})
                </h4>
                {defenses.length === 0 ? (
                  <div className="rounded-xl bg-[#1c120a] border border-[#5c3a1d] p-4 text-xs text-amber-200/70">
                    暂无其他玩家攻打你的村庄记录。
                  </div>
                ) : (
                  defenses.map((rec) => (
                    <div
                      key={rec.id}
                      className="rounded-xl bg-[#2a1914] border border-red-700/60 p-3.5 flex flex-wrap items-center justify-between gap-3 tabular-nums"
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2 text-sm font-extrabold text-amber-100">
                          <span>{rec.attackerName}</span>
                          <span className="text-xs text-amber-300/80">
                            ({rec.attackerTH} 本) 袭击了你的村庄
                          </span>
                        </div>
                        <div className="flex items-center gap-3 text-xs text-amber-200/80">
                          <span className="inline-flex items-center gap-0.5">
                            {[1, 2, 3].map((s) => (
                              <StarIcon key={s} filled={rec.stars >= s} className="w-3.5 h-3.5" />
                            ))}
                          </span>
                          <span>摧毁 {rec.destructionPercent}%</span>
                          <span>
                            失守金币 {rec.lootGold} · 圣水 {rec.lootElixir}
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!hasArmy || revengeLoadingId === rec.id}
                        onClick={() => void handleRevenge(rec.id, rec.attackerUid)}
                        className={`clash-btn h-8 px-3 rounded-lg text-xs font-extrabold border flex items-center gap-1 whitespace-nowrap cursor-pointer ${
                          hasArmy
                            ? 'bg-red-600 border-red-950 text-white'
                            : 'bg-[#1c120a] border-[#422a15] text-amber-500/50 cursor-not-allowed'
                        }`}
                      >
                        <Swords className="w-3.5 h-3.5" />
                        {revengeLoadingId === rec.id ? '载入中...' : '复仇反击'}
                      </button>
                    </div>
                  ))
                )}
              </div>

              <div className="space-y-2">
                <h4 className="text-xs font-extrabold text-amber-300 tracking-wide">
                  我的联机出征记录 ({attacks.length})
                </h4>
                {attacks.length === 0 ? (
                  <div className="rounded-xl bg-[#1c120a] border border-[#5c3a1d] p-4 text-xs text-amber-200/70">
                    你尚未发起过联机真人村庄对战。
                  </div>
                ) : (
                  attacks.map((rec) => (
                    <div
                      key={rec.id}
                      className="rounded-xl bg-[#1c120a] border border-[#5c3a1d] p-3.5 flex flex-wrap items-center justify-between gap-3 tabular-nums"
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2 text-sm font-extrabold text-amber-100">
                          <span>攻打 {rec.defenderName}</span>
                          <span className="text-xs text-amber-300/80">
                            ({rec.defenderTH} 本)
                          </span>
                        </div>
                        <div className="flex items-center gap-3 text-xs text-amber-200/80">
                          <span className="inline-flex items-center gap-0.5">
                            {[1, 2, 3].map((s) => (
                              <StarIcon key={s} filled={rec.stars >= s} className="w-3.5 h-3.5" />
                            ))}
                          </span>
                          <span>摧毁 {rec.destructionPercent}%</span>
                          <span>
                            掠夺金币 {rec.lootGold} · 圣水 {rec.lootElixir}
                          </span>
                        </div>
                      </div>
                      <div
                        className={`text-xs font-extrabold ${
                          rec.trophyDelta >= 0 ? 'text-emerald-300' : 'text-red-300'
                        }`}
                      >
                        {rec.trophyDelta >= 0 ? `+${rec.trophyDelta}` : rec.trophyDelta} 奖杯
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      )}

      <WeChatLoginModal
        isOpen={isWeChatLoginModalOpen}
        onClose={() => setIsWeChatLoginModalOpen(false)}
        village={village}
      />
    </div>
  );
};
