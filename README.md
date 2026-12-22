# Merry Christmas｜David888.com 手勢聖誕樹

即時 3D 手勢聖誕樹，WebGL 渲染（Three.js / react-three-fiber）＋ MediaPipe 手部追蹤。
正式站：https://fe-3d-xmastree.vercel.app/
Powered by DAVID888.com

## 玩法 / How to play

- ✋ 張開手掌 Open palm：粒子爆裂散開（CHAOS）
- ✊ 握拳 Make a fist／🤏 捏合 Pinch：收回聖誕樹（FORMED）
- 沒有攝影機也可按 NEXT FORM 切換形態。No camera? Use the NEXT FORM button.
- 觸控：滑動旋轉、雙指縮放。Touch: drag to rotate, pinch to zoom.

畫面有繁體中文＋英文雙語引導面板，英文字體 JetBrains Mono（Google Fonts）。

## 規格

- 約 2,500 樹葉粒子＋1,800 裝飾＋5,000 星空，WebGL 即時渲染，手機與電腦瀏覽器皆可開啟。
- 攝影機手勢為選用功能；請用 Safari 或 Chrome 直接開啟（LINE／FB 內建瀏覽器常擋攝影機）。
- 手機效能模式：dpr 上限 1.5、小螢幕關 Bloom、MediaPipe 輕量模型、NEXT FORM 常駐。

## 快速開始

```bash
npm install
npm run dev     # 開發伺服器
npm run build   # 正式建置
npm run preview # 本機預覽
```

## English

A real-time 3D Christmas tree in WebGL (Three.js / react-three-fiber) with MediaPipe hand tracking.
Open your palm to burst the particles, make a fist or pinch to reform the tree.
Works on mobile and desktop browsers; camera gestures are optional.
Powered by DAVID888.com
