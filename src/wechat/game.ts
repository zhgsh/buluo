import { WechatMiniGameApp } from './miniGameApp';
import type { WxMiniGameGlobal, WxSystemInfo, WxTouchEvent, WxTouchPoint } from './wxTypes';

function getPointCoords(p: WxTouchPoint): { id: number; x: number; y: number } {
  return {
    id: p.identifier,
    x: p.clientX ?? p.pageX ?? p.x ?? 0,
    y: p.clientY ?? p.pageY ?? p.y ?? 0,
  };
}

function clampInset(value: number, maxLimit: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  return Math.min(value, maxLimit);
}

function readWindowMetrics(wxApi: WxMiniGameGlobal, explicitW?: number, explicitH?: number) {
  const sysInfo: WxSystemInfo =
    typeof wxApi.getWindowInfo === 'function'
      ? wxApi.getWindowInfo()
      : wxApi.getSystemInfoSync();

  const width = explicitW && explicitW > 0 ? explicitW : sysInfo.windowWidth || 667;
  const height = explicitH && explicitH > 0 ? explicitH : sysInfo.windowHeight || 375;
  const dpr = Math.min(Math.max(sysInfo.pixelRatio || 1, 1), 2);
  const safeArea = sysInfo.safeArea;
  const validSafeArea =
    safeArea &&
    safeArea.right > safeArea.left &&
    safeArea.bottom > safeArea.top &&
    safeArea.right <= width + 2 &&
    safeArea.bottom <= height + 2;

  const safeLeft = validSafeArea ? clampInset(safeArea.left, width * 0.22) : 0;
  const safeTop = validSafeArea
    ? clampInset(safeArea.top, height * 0.22)
    : clampInset(sysInfo.statusBarHeight ?? 0, height * 0.15);
  const safeRight = validSafeArea ? clampInset(width - safeArea.right, width * 0.22) : 0;
  const safeBottom = validSafeArea ? clampInset(height - safeArea.bottom, height * 0.18) : 0;

  let menuReserveRight = 0;
  if (typeof wxApi.getMenuButtonBoundingClientRect === 'function') {
    try {
      const rect = wxApi.getMenuButtonBoundingClientRect();
      if (
        rect &&
        rect.width > 0 &&
        rect.height > 0 &&
        rect.left > width * 0.45 &&
        rect.right <= width + 4 &&
        rect.top >= 0 &&
        rect.top < 110
      ) {
        menuReserveRight = Math.max(0, width - rect.left + 10);
      }
    } catch {
      // ignore runtimes without menu rect
    }
  }
  if (menuReserveRight === 0) {
    menuReserveRight = Math.max(safeRight + 10, 108);
  }

  return { width, height, dpr, safeLeft, safeRight, safeTop, safeBottom, menuReserveRight };
}

function bootstrapWechatMiniGame(): void {
  const wxApi = (globalThis as unknown as { wx?: WxMiniGameGlobal }).wx;
  if (!wxApi) {
    throw new Error('WeChat Mini Game runtime (wx) not detected.');
  }

  const canvas = wxApi.createCanvas();
  const initial = readWindowMetrics(wxApi);

  canvas.width = Math.floor(initial.width * initial.dpr);
  canvas.height = Math.floor(initial.height * initial.dpr);

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Failed to acquire 2D context on WeChat Mini Game main canvas.');
  }

  const app = new WechatMiniGameApp({
    ...initial,
    ctx,
    nowMs: () => Date.now(),
    nowPerf: () => (typeof performance !== 'undefined' ? performance.now() : Date.now()),
    scheduleFrame: (cb) => requestAnimationFrame(cb),
    cancelFrame: (id) => cancelAnimationFrame(id),
  });

  const syncViewport = (explicitW?: number, explicitH?: number) => {
    const next = readWindowMetrics(wxApi, explicitW, explicitH);
    const nextCanvasW = Math.floor(next.width * next.dpr);
    const nextCanvasH = Math.floor(next.height * next.dpr);
    if (canvas.width !== nextCanvasW || canvas.height !== nextCanvasH) {
      canvas.width = nextCanvasW;
      canvas.height = nextCanvasH;
    }
    app.updateViewport(next);
  };

  if (typeof wxApi.onWindowResize === 'function') {
    wxApi.onWindowResize((res) => {
      syncViewport(res.windowWidth, res.windowHeight);
    });
  }
  if (typeof wxApi.onDeviceOrientationChange === 'function') {
    wxApi.onDeviceOrientationChange(() => {
      syncViewport();
    });
  }
  if (typeof setTimeout === 'function') {
    setTimeout(() => syncViewport(), 120);
    setTimeout(() => syncViewport(), 400);
  }

  wxApi.onTouchStart((e: WxTouchEvent) => {
    app.handleTouchStart((e.touches || []).map(getPointCoords));
  });
  wxApi.onTouchMove((e: WxTouchEvent) => {
    app.handleTouchMove((e.touches || []).map(getPointCoords));
  });
  wxApi.onTouchEnd((e: WxTouchEvent) => {
    app.handleTouchEnd((e.changedTouches || []).map(getPointCoords));
  });
  wxApi.onTouchCancel((e: WxTouchEvent) => {
    app.handleTouchEnd((e.changedTouches || []).map(getPointCoords));
  });

  wxApi.onShow(() => {
    syncViewport();
    app.handleAppShow();
  });
  wxApi.onHide(() => app.handleAppHide());

  if (typeof wxApi.showShareMenu === 'function') {
    wxApi.showShareMenu({
      withShareTicket: true,
      menus: ['shareAppMessage', 'shareTimeline'],
    });
  }
  if (typeof wxApi.onShareAppMessage === 'function') {
    wxApi.onShareAppMessage(() => {
      const s = app.getStateSummary();
      return {
        title: `我在《天启崛起》建成了 ${s.village.townHallLevel} 级大本营，快来一起部落对战！`,
      };
    });
  }
  if (typeof wxApi.onShareTimeline === 'function') {
    wxApi.onShareTimeline(() => {
      const s = app.getStateSummary();
      return {
        title: `《天启崛起》TH${s.village.townHallLevel} · 5v5部落战火热开战！`,
      };
    });
  }

  app.start();
}

bootstrapWechatMiniGame();
