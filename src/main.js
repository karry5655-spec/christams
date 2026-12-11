import './style.css';
import { THEMES } from './themes.js';
import { ChristmasTreeScene } from './scene/ChristmasTreeScene.js';
import { MusicBox } from './audio/MusicBox.js';
import { GestureController } from './gestures/GestureController.js';
import { GreetingCardController, readSharedCardFromURL } from './card/GreetingCard.js';

// Toast Helper
const toastEl = document.getElementById('toast');
let toastTimer = null;
function showToast(msg, duration = 3000) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.classList.remove('show');
  }, duration);
}

// Photo caption pill helpers
const photoCaptionPill = document.getElementById('photo-caption-pill');
const photoCaptionText = document.getElementById('photo-caption-text');
const btnUnfocusPhoto = document.getElementById('btn-unfocus-photo');

function updatePhotoPill(caption) {
  if (caption) {
    photoCaptionText.textContent = `✦ ${caption}`;
    photoCaptionPill.classList.remove('hidden');
  } else {
    photoCaptionPill.classList.add('hidden');
  }
}

// 1. Initialize 3D Particle Christmas Tree Scene
const container = document.getElementById('canvas-container');
const treeScene = new ChristmasTreeScene(container, {
  onGiftClick: () => {
    greetingCard.open({ startSealed: !greetingCard.isUnsealed });
  },
  onPhotoSelect: (caption) => {
    updatePhotoPill(caption);
  }
});

btnUnfocusPhoto.addEventListener('click', () => {
  treeScene.clearPhotoFocus();
  updatePhotoPill(null);
});

// 2. Initialize Music Box (Built-in + Local Audio Import + Video Audio Extraction)
const musicBox = new MusicBox();
const btnMusic = document.getElementById('btn-music');
const musicSplitPill = btnMusic.closest('.music-split-pill');
const btnMusicMenu = document.getElementById('btn-music-menu');
const musicPanel = document.getElementById('music-panel');
const btnCloseMusicPanel = document.getElementById('btn-close-music-panel');
const musicTrackNameEl = document.getElementById('music-track-name');
const musicVolumeEl = document.getElementById('music-volume');
const musicAudioInput = document.getElementById('music-audio-input');
const musicVideoInput = document.getElementById('music-video-input');
const btnExportWav = document.getElementById('btn-export-wav');
const btnBuiltinMusic = document.getElementById('btn-builtin-music');

function syncMusicUI() {
  musicSplitPill.classList.toggle('active', musicBox.isPlaying);
  musicTrackNameEl.textContent = musicBox.trackName;
  btnBuiltinMusic.classList.toggle('hidden', musicBox.mode === 'synth');
  btnExportWav.classList.toggle('hidden', !(musicBox.mode === 'custom' && musicBox.isVideoSource));
}

function syncAudioLoop() {
  treeScene.setAudioEnergy(musicBox.getEnergy());
  requestAnimationFrame(syncAudioLoop);
}
syncAudioLoop();

btnMusic.addEventListener('click', async () => {
  const playing = await musicBox.toggle();
  syncMusicUI();
  showToast(playing ? `♫ 正在播放：${musicBox.trackName}` : '音乐盒已暂停');
});

btnMusicMenu.addEventListener('click', (e) => {
  e.stopPropagation();
  musicPanel.classList.toggle('hidden');
});

btnCloseMusicPanel.addEventListener('click', () => {
  musicPanel.classList.add('hidden');
});

document.addEventListener('click', (e) => {
  if (!musicPanel.classList.contains('hidden') && !e.target.closest('.music-control-wrap')) {
    musicPanel.classList.add('hidden');
  }
});

musicVolumeEl.addEventListener('input', (e) => {
  musicBox.setVolume(e.target.value);
});

async function handleMediaImport(file) {
  if (!file) return;
  try {
    showToast('正在解析音轨，请稍候...');
    const info = await musicBox.loadFile(file);
    syncMusicUI();
    showToast(
      info.isVideoSource
        ? `🎬 已从视频提取音频并开始律动播放：${file.name}`
        : `🎵 已导入音乐并开始播放：${file.name}`
    );
  } catch (err) {
    showToast(err?.message || '音频加载失败，请尝试 MP3 / WAV / MP4 格式', 4000);
  }
}

musicAudioInput.addEventListener('change', (e) => {
  handleMediaImport(e.target.files?.[0]);
  e.target.value = '';
});

musicVideoInput.addEventListener('change', (e) => {
  handleMediaImport(e.target.files?.[0]);
  e.target.value = '';
});

btnExportWav.addEventListener('click', async () => {
  try {
    showToast('正在将视频音轨导出为 WAV 文件...');
    const savedName = await musicBox.exportExtractedWav();
    showToast(`⬇️ 已导出提取音频：${savedName}`);
  } catch (err) {
    showToast(`音频导出失败：${err?.message || '当前视频编码暂不支持离线转 WAV'}`, 4200);
  }
});

btnBuiltinMusic.addEventListener('click', async () => {
  await musicBox.switchToBuiltIn();
  syncMusicUI();
  showToast('🔔 已切回内置圣诞八音盒');
});

// 3. Initialize Interactive Luxury Greeting Card
const greetingCard = new GreetingCardController({
  overlayEl: document.getElementById('card-overlay'),
  getSnapshot: () => treeScene.captureSnapshot(),
  onToast: (msg) => showToast(msg)
});

document.getElementById('btn-open-card').addEventListener('click', () => {
  greetingCard.open({ startSealed: !greetingCard.isUnsealed });
});

// 4. Theme Switcher (Synchronizes 3D Tree + Greeting Card)
const themeSwitcher = document.getElementById('theme-switcher');
let currentThemeId = 'champagne';

function selectTheme(themeId, silent = false) {
  if (!THEMES[themeId]) return;
  currentThemeId = themeId;
  treeScene.applyTheme(themeId);
  greetingCard.applyTheme(themeId);

  document.querySelectorAll('.theme-orb').forEach((orb) => {
    orb.classList.toggle('active', orb.dataset.theme === themeId);
  });

  if (!silent) {
    showToast(`已切换主题：${THEMES[themeId].name} (${THEMES[themeId].subtitle})`);
  }
}

Object.values(THEMES).forEach((theme) => {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'theme-orb';
  btn.dataset.theme = theme.id;
  btn.title = `${theme.name} · ${theme.subtitle}`;
  btn.style.background = theme.swatch;
  btn.addEventListener('click', () => selectTheme(theme.id));
  themeSwitcher.appendChild(btn);
});

// 5. Morph Mode Switcher (Tree / Nebula / Photo Ring)
const modeButtons = document.querySelectorAll('.mode-btn');
function setSceneMode(mode, silent = false) {
  treeScene.setMode(mode);
  modeButtons.forEach((b) => b.classList.toggle('active', b.dataset.mode === mode));
  if (mode !== 'ring') updatePhotoPill(null);

  if (!silent) {
    const labels = {
      tree: '🎄 粒子聚合 · 圣诞树形态',
      nebula: '✨ 星云绽放 · 漫天星河形态',
      ring: '🖼️ 回忆画廊 · 点击任意拍立得查看'
    };
    showToast(labels[mode] || '');
  }
}

modeButtons.forEach((btn) => {
  btn.addEventListener('click', () => setSceneMode(btn.dataset.mode));
});

// 6. Custom Photo Upload -> Hang on 3D Polaroid Gallery
const photoInput = document.getElementById('photo-upload-input');
photoInput.addEventListener('change', (e) => {
  const files = Array.from(e.target.files || []);
  if (!files.length) return;

  files.forEach((file) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const cleanName = file.name.replace(/\.[^.]+$/, '').slice(0, 12) || '专属圣诞回忆';
        treeScene.addUserPhoto(img, cleanName);
        updatePhotoPill(cleanName);
        showToast(`📸 已将「${cleanName}」挂上 3D 圣诞树拍立得墙！`);
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  });
  photoInput.value = '';
});

// 7. AI Webcam Hand Gesture Controller (MediaPipe on demand)
const btnGesture = document.getElementById('btn-gesture');
const gesturePip = document.getElementById('gesture-pip');
const gestureStatusEl = document.getElementById('gesture-status');
const btnCloseGesture = document.getElementById('btn-close-gesture');

const gestureController = new GestureController({
  videoEl: document.getElementById('gesture-video'),
  canvasEl: document.getElementById('gesture-canvas'),
  onStatus: (text, isError = false) => {
    gestureStatusEl.textContent = text;
    if (isError) {
      showToast(text, 4200);
      gesturePip.classList.add('hidden');
      btnGesture.classList.remove('active');
      treeScene.setGestureActive(false);
    }
  },
  onHandPresence: (present) => {
    treeScene.setHandPresent(present);
  },
  onMove: (vx, vy) => {
    treeScene.setGestureOrbit(vx, vy);
  },
  onGesture: (gesture) => {
    if (gesture === 'fist') {
      greetingCard.close();
      setSceneMode('tree', true);
      showToast('✊ 识别到握拳 · 万千粒子聚合圣诞树');
    } else if (gesture === 'palm') {
      greetingCard.close();
      setSceneMode('nebula', true);
      showToast('🖐️ 识别到张掌 · 圣诞树星云绽放');
    } else if (gesture === 'pinch') {
      greetingCard.close();
      setSceneMode('ring', true);
      const caption = treeScene.cyclePhotoFocus();
      updatePhotoPill(caption);
      showToast(`👌 识别到捏合 · 聚焦回忆「${caption}」`);
    } else if (gesture === 'peace') {
      greetingCard.toggle();
      showToast('✌️ 识别到比耶 · 切换圣诞贺卡');
    }
  }
});

async function toggleGestureMode() {
  if (gestureController.active) {
    gestureController.stop();
    treeScene.setGestureActive(false);
    gesturePip.classList.add('hidden');
    btnGesture.classList.remove('active');
    showToast('AI 手势控制已关闭');
  } else {
    gesturePip.classList.remove('hidden');
    btnGesture.classList.add('active');
    const ok = await gestureController.start();
    if (ok) {
      treeScene.setGestureActive(true);
    } else {
      treeScene.setGestureActive(false);
      gesturePip.classList.add('hidden');
      btnGesture.classList.remove('active');
    }
  }
}

btnGesture.addEventListener('click', toggleGestureMode);
btnCloseGesture.addEventListener('click', () => {
  if (gestureController.active) toggleGestureMode();
});

// 8. Cinema / Clean Recording Mode (for Douyin / Xiaohongshu screen capture)
const btnCinema = document.getElementById('btn-cinema');
const btnExitCinema = document.getElementById('btn-exit-cinema');

function setCinemaMode(enabled) {
  document.body.classList.toggle('cinema-mode', enabled);
  btnExitCinema.classList.toggle('hidden', !enabled);
}

btnCinema.addEventListener('click', () => setCinemaMode(true));
btnExitCinema.addEventListener('click', () => setCinemaMode(false));

// 9. Keyboard Shortcuts
window.addEventListener('keydown', (e) => {
  if (['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;

  if (e.code === 'Space') {
    e.preventDefault();
    const order = ['tree', 'nebula', 'ring'];
    const next = order[(order.indexOf(treeScene.mode) + 1) % order.length];
    setSceneMode(next);
  } else if (e.key === 'c' || e.key === 'C') {
    greetingCard.toggle();
  } else if (e.key === 'm' || e.key === 'M') {
    btnMusic.click();
  } else if (e.key === 'h' || e.key === 'H') {
    setCinemaMode(!document.body.classList.contains('cinema-mode'));
  } else if (e.key === 'Escape') {
    if (greetingCard.isOpen) greetingCard.close();
    else if (document.body.classList.contains('cinema-mode')) setCinemaMode(false);
    else {
      treeScene.clearPhotoFocus();
      updatePhotoPill(null);
    }
  } else if (['1', '2', '3', '4'].includes(e.key)) {
    const ids = Object.keys(THEMES);
    selectTheme(ids[Number(e.key) - 1]);
  }
});

// 10. Parse Incoming Shared Greeting Card URL if present
const sharedState = readSharedCardFromURL();
if (sharedState) {
  greetingCard.setState(sharedState);
  selectTheme(sharedState.theme, true);
  setTimeout(() => {
    showToast(`💌 你收到一张来自「${sharedState.from}」的专属圣诞贺卡`, 4500);
    greetingCard.open({ startSealed: true });
  }, 900);
} else {
  selectTheme('champagne', true);
  setTimeout(() => {
    showToast('✨ 欢迎来到 2026 3D 粒子圣诞树 · 按空格体验星云绽放', 4200);
  }, 800);
}
