# 天启崛起 · 微信小游戏打包产物 (dist-wechat)

## 方式一：一键 CI 上传至微信小游戏发布平台
在配置好环境变量 `WECHAT_APPID` 与 `WECHAT_PRIVATE_KEY`（或 `WECHAT_PRIVATE_KEY_PATH`）后运行：
```bash
npm run upload:wechat -- --version 1.0.0 --desc "正式发布版本"
```
或在游戏内打开「设置 -> 微信小游戏发布平台」点击一键上传。

## 方式二：微信开发者工具导入
1. 打开 **微信开发者工具**，选择 **导入项目**（小游戏项目）。
2. 将目录指向本工程的 `dist-wechat/` 文件夹。
3. AppID 默认使用 `touristappid`（游客模式可直接真机预览与调试）；绑定正式 AppID 可设置 `WECHAT_APPID` 环境变量后重新打包。
4. 点击 **编译 / 预览 / 上传** 即可提交审核发布（横屏模式 `deviceOrientation: "landscape"`）。

## 已包含内容
- `game.js`：纯原生 Canvas 2D + 触摸交互引擎（零 DOM 依赖）：
  - 村庄建造、移动、升级、建筑商店、金币/圣水/暗黑重油一键收集、工人与宝石加速；
  - 双英雄系统（野蛮人之王 & 弓箭手女王祭坛、休眠切换、宝石恢复、战中大招狂暴/隐身）；
  - 实验室科技升级、双兵营/法术工厂练兵配药与一键重训、模拟部落联盟增援；
  - 联机掠夺、战役关卡、友谊挑战、暗夜来袭波次防守（含战术闪电/防御超频/紧急修复/民兵支援技能）；
  - 5v5 部落战系统（备战侦察敌方阵型、战斗日两次实战掠夺、实时战况日志与「观看回放」）；
  - 战斗回放影院（倍速播放/暂停/进度条）、每日任务、`wx.setStorageSync` 本地存档、`wx.createWebAudioContext` 音效与背景音乐、横屏自适应与微信转发/朋友圈分享。
- `game.json`：横屏小游戏配置（`deviceOrientation: "landscape"`）。
- `project.config.json`：微信开发者工具工程配置（`compileType: "game"`）。
- `assets/sprites/*.png`：建筑与兵种透明精灵贴图。
