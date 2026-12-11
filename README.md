<div align="center">

# 🎄 Merry Christmas 2026 · 3D 粒子圣诞树与互动贺卡

**基于 Three.js + GLSL 着色器 + MediaPipe AI 手势识别打造的沉浸式 3D 粒子圣诞树、环绕拍立得回忆墙与可定制圣诞贺卡系统**

![Three.js](https://img.shields.io/badge/Three.js-0.170-black?style=flat-square&logo=threedotjs)
![Vite](https://img.shields.io/badge/Vite-6.0-646CFF?style=flat-square&logo=vite&logoColor=white)
![WebGL2](https://img.shields.io/badge/WebGL2-Custom%20GLSL-f5d283?style=flat-square)
![MediaPipe](https://img.shields.io/badge/MediaPipe-AI%20Hand%20Gestures-0097A7?style=flat-square)
![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)

<br />

<img src="docs/screenshots/01-champagne-tree.png" alt="香槟鎏金 3D 粒子圣诞树" width="88%" />

</div>

---

## ✨ 功能界面展示

### 1. 🎄 3D 粒子圣诞树 & 星云绽放变形
15,500+ 自定义 GLSL 粒子构成多层松枝与双螺旋流光灯带，搭配 280 颗金属球与菱形水晶挂饰、双环星芒树顶星及地面星涟漪；一键（或按 `Space` / 张开手掌）即可丝滑炸裂为漫天星河。

| 香槟鎏金 · 粒子圣诞树 | ✨ 星云绽放 · 漫天星河 |
| :---: | :---: |
| <img src="docs/screenshots/01-champagne-tree.png" alt="香槟鎏金 3D 粒子圣诞树" /> | <img src="docs/screenshots/02-nebula-mode.png" alt="星云绽放形态" /> |

---

### 2. 🎨 4 款高定主题切换 & 3D 拍立得回忆画廊
支持 **香槟鎏金（Champagne Gold）**、**粉晶幻梦（Rose Quartz）**、**极光冰蓝（Aurora Frost）**、**复古圣诞（Classic Noel）** 4 款主题实时同步切换（3D 树与贺卡联动变色）。内置 8 张冬日拍立得，也支持点击「📸 挂照片」上传本地照片实时挂上 3D 圣诞树。

| 粉晶幻梦 · 🖼️ 3D 回忆画廊 | 极光冰蓝 · 冰雪粒子树 |
| :---: | :---: |
| <img src="docs/screenshots/03-rosequartz-gallery.png" alt="粉晶幻梦与3D回忆画廊" /> | <img src="docs/screenshots/04-aurora-frost.png" alt="极光冰蓝主题" /> |

---

### 3. 💌 火漆印章圣诞贺卡 · 在线定制 · 海报导出
点击树下红金 3D 礼盒或底部「💌 圣诞贺卡」，即可体验火漆印章拆封仪式。拆封后支持 **3D 鼠标倾斜与烫金流光**、实时编辑收件人/落款/祝福语、一键套用热门文案、**生成专属分享链接**，以及**一键截取 3D 树实景合成 1080×1440 高清 PNG 贺卡海报**。

| 火漆印章信封（拆封前） | 3D 烫金贺卡 + 实时定制面板 |
| :---: | :---: |
| <img src="docs/screenshots/05-wax-envelope.png" alt="火漆印章信封" /> | <img src="docs/screenshots/06-greeting-card.png" alt="拆封圣诞贺卡与定制面板" /> |

---

## 🖐️ 核心交互与玩法清单

| 模块 | 交互说明 |
| :--- | :--- |
| **3D 粒子形态切换** | 支持 `粒子树` / `星云绽放` / `回忆画廊` 三种形态平滑螺旋变形 |
| **AI 隔空手势控制** | 按需加载 MediaPipe 手部识别，支持画中画实时骨架预览（无摄像头亦可完整鼠标/触控交互） |
| **3D 拍立得照片墙** | 支持一键批量替换/批量添加多张照片（最多 16 张）、单张原地换图、实时修改拍立得相纸名字，且**每张照片都自带独立可定制的专属圣诞贺卡** |
| **圣诞音乐盒（支持自定义与视频提取）** | 内置纯 Web Audio 八音盒，同时支持导入本地音乐（MP3/WAV/M4A 等）与直接提取本地视频音频（MP4/MOV/WebM）实时律动播放，并支持一键导出 `.wav` 音频 |
| **定制贺卡与分享** | 支持 URL 参数还原专属主题与祝福（收到分享链接自动弹出待拆封火漆信封）；支持一键导出高清 PNG 贺卡海报 |
| **本地保存与便携备份** | 内置 `IndexedDB` 自动本地持久化，刷新/重启浏览器自动还原你的全部照片、拍立得改名、每张专属贺卡、主题配色与导入音乐；支持一键导出/导入 `.xmas.json` 备份文件 |
| **纯净录屏模式** | 一键隐藏所有 UI 控件，方便录制抖音 / 小红书 / 朋友圈展示视频 |

### AI 手势对照表（点击底部 `🖐️ AI手势` 开启）
- ✊ **握拳**：万千粒子螺旋聚合为 3D 圣诞树
- 🖐️ **张开手掌**：放回卡片 / 关闭贺卡 / 触发星云绽放
- 👌 **OK / 捏合手势**：仅在做出捏合手势时唤出金色瞄准光环，指哪张拍立得就精准捏起哪张；再捏一次直接拆开该照片的专属贺卡
- ✌️ **比耶**：打开 / 关闭当前照片或主圣诞贺卡
- 👋 **左右滑 / 边缘滞留**：对称高响应惯性旋转，手停留在画面左/右边缘区域可 360° 持续顺滑旋转

### 快捷键一览
- `Space`：循环切换 粒子树 / 星云绽放 / 回忆画廊
- `1` `2` `3` `4`：快速切换 4 款高定主题
- `C`：打开 / 关闭圣诞贺卡
- `M`：开启 / 暂停圣诞音乐盒
- `H`：开启 / 退出纯净录屏模式
- `Esc`：关闭贺卡 / 退出纯净模式 / 取消照片聚焦

---

## 🚀 本地运行与构建部署

### 环境要求
- Node.js `>= 18`

### 启动步骤
```bash
# 1. 克隆仓库
git clone https://github.com/karry5655-spec/christams.git
cd christams

# 2. 安装依赖
npm install

# 3. 启动本地开发预览
npm run dev

# 4. 打包生产静态文件（输出至 dist/）
npm run build
```

打包后的 `dist/` 为纯静态资源，可直接部署至 **Vercel**、**Cloudflare Pages**、**GitHub Pages** 或任意静态服务器。

---

## 📁 项目结构

```text
christmas-3d-2026/
├── index.html                  # 主页面与玻璃拟态 HUD / 贺卡结构
├── package.json                # 依赖与构建脚本
├── vite.config.js              # Vite 构建配置
├── docs/screenshots/           # 各核心功能高清展示图
└── src/
    ├── main.js                 # 应用主入口、交互事件、URL 分享参数解析
    ├── style.css               # 视觉样式、3D 卡片动效与响应式布局
    ├── themes.js               # 4 套高定配色主题与热门祝福文案模板
    ├── scene/
    │   ├── ChristmasTreeScene.js  # Three.js 场景、GLSL 粒子着色器、后处理泛光
    │   └── PolaroidGallery.js     # 3D 环绕拍立得画廊与本地照片贴图生成
    ├── card/
    │   └── GreetingCard.js        # 火漆信封、3D 倾斜贺卡、分享链接与 PNG 海报导出
    ├── gestures/
    │   └── GestureController.js   # MediaPipe AI 摄像头手势追踪控制器
    └── audio/
        └── MusicBox.js            # Web Audio 圣诞八音盒合成器与律动能量输出
```

---

## 📄 License

[MIT](LICENSE) © [karry5655-spec](https://github.com/karry5655-spec)
