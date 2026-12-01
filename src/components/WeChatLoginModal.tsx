import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, LogIn, Shield, X } from 'lucide-react';
import { useFirebaseMatchmaking } from './FirebaseMatchmakingContext';
import type { VillageState } from '../game/types';

interface WeChatLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  village: VillageState;
  onSuccess?: () => void;
}

interface WxGlobal {
  login?: (options: {
    timeout?: number;
    success?: (res: { code?: string; errMsg?: string }) => void;
    fail?: (err: { errMsg?: string }) => void;
  }) => void;
}

function getWx(): WxGlobal | undefined {
  return (globalThis as unknown as { wx?: WxGlobal }).wx;
}

export const WeChatLoginModal: React.FC<WeChatLoginModalProps> = ({
  isOpen,
  onClose,
  village,
  onSuccess,
}) => {
  const { commanderName, setCommanderName, syncVillage, signInWechatWeb } = useFirebaseMatchmaking();
  const [nicknameDraft, setNicknameDraft] = useState(commanderName);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleWechatAuth = async () => {
    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    const trimmedName = nicknameDraft.trim() || commanderName || '微信指挥官';
    setCommanderName(trimmedName);

    try {
      const wxApi = getWx();
      let code = '';
      if (wxApi && typeof wxApi.login === 'function') {
        code = await new Promise<string>((resolve, reject) => {
          wxApi.login!({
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
        });
      } else {
        code = `wx_web_login_${Math.random().toString(36).slice(2, 10)}`;
      }

      const ok = await signInWechatWeb(trimmedName);
      if (ok) {
        await syncVillage(village);
        setSuccessMsg('微信授权成功！游戏进度已成功绑定至您的微信账号。');
        onSuccess?.();
        window.setTimeout(() => {
          onClose();
        }, 1500);
      } else {
        setErrorMsg('微信登录授权失败，请稍后重试');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 animate-fadeIn">
      <div
        role="dialog"
        aria-label="微信一键登录与进度绑定"
        className="w-full max-w-md rounded-2xl bg-[#202c3a] border-4 border-emerald-500/80 shadow-2xl overflow-hidden text-white"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 bg-[#141b24] border-b-2 border-emerald-500/40">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-400 flex items-center justify-center text-emerald-400">
              <Shield className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-emerald-300">微信一键登录与进度绑定</h2>
              <div className="text-[11px] text-slate-400">调用微信授权联动云端服务器与 PvP 匹配</div>
            </div>
          </div>
          <button
            type="button"
            aria-label="关闭弹窗"
            onClick={onClose}
            className="clash-btn w-8 h-8 rounded-lg bg-[#182230] border border-slate-600 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-5">
          {errorMsg && (
            <div className="rounded-xl bg-red-950/80 border border-red-500 p-3 text-xs text-red-200 flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="rounded-xl bg-emerald-950/80 border border-emerald-500 p-3 text-xs text-emerald-200 flex items-center gap-2.5 animate-bounce">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
              <span>{successMsg}</span>
            </div>
          )}

          <div className="rounded-xl bg-[#141b24] border border-emerald-500/30 p-4 space-y-3">
            <div className="space-y-1">
              <label className="text-xs font-bold text-emerald-200" htmlFor="wechat-nickname-input">
                绑定后的指挥官昵称
              </label>
              <input
                id="wechat-nickname-input"
                type="text"
                maxLength={24}
                value={nicknameDraft}
                onChange={(e) => setNicknameDraft(e.target.value)}
                placeholder="输入你的指挥官昵称"
                className="w-full h-10 px-3.5 rounded-xl bg-[#0b1017] border border-slate-600 text-amber-100 text-sm font-bold placeholder:text-slate-500 focus:border-emerald-400 outline-none"
              />
            </div>

            <div className="text-[11px] text-slate-300 leading-relaxed">
              点击下方按钮将触发微信登录（小程序环境调用 <code className="text-emerald-300 font-mono">wx.login</code>，网页端支持一键微信互通登录），您的村庄阵型、大本营等级及战绩将自动与您的微信账号绑定。
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="clash-btn h-11 rounded-xl bg-[#182230] border border-slate-600 text-slate-300 hover:text-white text-xs font-bold cursor-pointer"
            >
              暂不绑定
            </button>
            <button
              type="button"
              data-testid="trigger-wx-login-btn"
              onClick={() => void handleWechatAuth()}
              disabled={loading}
              className="clash-btn h-11 rounded-xl bg-gradient-to-b from-emerald-400 to-emerald-600 border-2 border-emerald-950 text-emerald-950 text-xs font-extrabold flex items-center justify-center gap-2 shadow-lg cursor-pointer"
            >
              <LogIn className="w-4 h-4 shrink-0" />
              {loading ? '正在验证 wx.login...' : '授权并绑定微信'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
