export interface WxTouchPoint {
  identifier: number;
  clientX?: number;
  clientY?: number;
  pageX?: number;
  pageY?: number;
  x?: number;
  y?: number;
}

export interface WxTouchEvent {
  touches: WxTouchPoint[];
  changedTouches: WxTouchPoint[];
  timeStamp: number;
}

export interface WxCanvas {
  width: number;
  height: number;
  getContext(type: '2d'): CanvasRenderingContext2D | null;
}

export interface WxSafeArea {
  left: number;
  right: number;
  top: number;
  bottom: number;
  width: number;
  height: number;
}

export interface WxSystemInfo {
  windowWidth: number;
  windowHeight: number;
  pixelRatio: number;
  statusBarHeight?: number;
  safeArea?: WxSafeArea;
}

export interface WxResizeInfo {
  windowWidth: number;
  windowHeight: number;
}

export interface WxMenuButtonRect {
  left: number;
  right: number;
  top: number;
  bottom: number;
  width: number;
  height: number;
}

export interface WxLoginResult {
  code?: string;
  errMsg?: string;
}

export interface WxRequestOptions {
  url: string;
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  data?: Record<string, unknown> | string;
  header?: Record<string, string>;
  timeout?: number;
  success?: (res: { statusCode: number; data: unknown }) => void;
  fail?: (err: { errMsg?: string }) => void;
}

export interface WxShowModalOptions {
  title?: string;
  content?: string;
  editable?: boolean;
  placeholderText?: string;
  confirmText?: string;
  cancelText?: string;
  showCancel?: boolean;
  success?: (res: { confirm: boolean; cancel: boolean; content?: string }) => void;
  fail?: (err: { errMsg?: string }) => void;
}

export interface WxMiniGameGlobal {
  createCanvas(): WxCanvas;
  createImage(): HTMLImageElement;
  getSystemInfoSync(): WxSystemInfo;
  getWindowInfo?: () => WxSystemInfo;
  getMenuButtonBoundingClientRect?: () => WxMenuButtonRect;
  getAccountInfoSync?: () => { miniProgram?: { appId?: string; envVersion?: string } };
  onTouchStart(cb: (e: WxTouchEvent) => void): void;
  onTouchMove(cb: (e: WxTouchEvent) => void): void;
  onTouchEnd(cb: (e: WxTouchEvent) => void): void;
  onTouchCancel(cb: (e: WxTouchEvent) => void): void;
  onShow(cb: () => void): void;
  onHide(cb: () => void): void;
  onWindowResize?: (cb: (res: WxResizeInfo) => void) => void;
  onDeviceOrientationChange?: (cb: (res: { value: string }) => void) => void;
  showShareMenu?: (opts: { withShareTicket?: boolean; menus?: string[] }) => void;
  onShareAppMessage?: (cb: () => { title: string; imageUrl?: string }) => void;
  onShareTimeline?: (cb: () => { title: string; imageUrl?: string }) => void;
  showToast?: (opts: { title: string; icon?: 'success' | 'error' | 'loading' | 'none'; duration?: number }) => void;
  showModal?: (opts: WxShowModalOptions) => void;
  login?: (opts: {
    timeout?: number;
    success?: (res: WxLoginResult) => void;
    fail?: (err: { errMsg?: string }) => void;
  }) => void;
  request?: (opts: WxRequestOptions) => void;
  getStorageSync(key: string): unknown;
  setStorageSync(key: string, data: string): void;
  removeStorageSync(key: string): void;
}

export interface MiniGamePlatformAdapter {
  width: number;
  height: number;
  dpr: number;
  safeLeft: number;
  safeRight: number;
  safeTop: number;
  safeBottom: number;
  menuReserveRight?: number;
  ctx: CanvasRenderingContext2D;
  nowMs: () => number;
  nowPerf: () => number;
  scheduleFrame: (cb: (time: number) => void) => number;
  cancelFrame: (id: number) => void;
  onShowToast?: (message: string) => void;
}
