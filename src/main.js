import './style.css';
import { THEMES } from './themes.js';
import { ChristmasTreeScene } from './scene/ChristmasTreeScene.js';
import { MusicBox } from './audio/MusicBox.js';
import { GestureController } from './gestures/GestureController.js';
import { GreetingCardController, readSharedCardFromURL } from './card/GreetingCard.js';
import {
  saveProjectToDB,
  loadProjectFromDB,
  clearProjectFromDB,
  downloadBackupFile,
  parseBackupFile
} from './storage/ProjectStore.js';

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

// Photo caption pill helpers (supports Rename, Replace, and Exclusive Greeting Card!)
const photoCaptionPill = document.getElementById('photo-caption-pill');
const photoCaptionText = document.getElementById('photo-caption-text');
const photoRenameBox = document.getElementById('photo-rename-box');
const photoRenameInput = document.getElementById('photo-rename-input');
const btnPhotoRename = document.getElementById('btn-photo-rename');
const btnConfirmRename = document.getElementById('btn-confirm-rename');
const btnPhotoOpenCard = document.getElementById('btn-photo-open-card');
const btnUnfocusPhoto = document.getElementById('btn-unfocus-photo');
let activeFocusedPhoto = null;

function setInlineRenameMode(editing) {
  photoCaptionText.classList.toggle('hidden', editing);
  btnPhotoRename.classList.toggle('hidden', editing);
  photoRenameBox.classList.toggle('hidden', !editing);
  if (editing && activeFocusedPhoto) {
    photoRenameInput.value = activeFocusedPhoto.caption;
    setTimeout(() => {
      photoRenameInput.focus();
      photoRenameInput.select();
    }, 20);
  }
}

function commitInlineRename() {
  if (!activeFocusedPhoto) return;
  const nextName = photoRenameInput.value.trim();
  if (nextName) {
    const updated = treeScene.renameUserPhoto(activeFocusedPhoto.index, nextName);
    if (updated) {
      activeFocusedPhoto = updated;
      photoCaptionText.textContent = `✦ ${updated.caption}`;
      greetingCard.updateActivePhotoAsset(updated);
      scheduleAutoSave();
      showToast(`✏️ 已将拍立得改名为「${updated.caption}」`);
    }
  }
  setInlineRenameMode(false);
}

function updatePhotoPill(photoCard) {
  activeFocusedPhoto = photoCard || null;
  setInlineRenameMode(false);
  if (photoCard) {
    photoCaptionText.textContent = `✦ ${photoCard.caption}`;
    photoCaptionPill.classList.remove('hidden');
  } else {
    photoCaptionPill.classList.add('hidden');
  }
}

btnPhotoRename.addEventListener('click', () => setInlineRenameMode(true));
btnConfirmRename.addEventListener('click', commitInlineRename);
photoRenameInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    commitInlineRename();
  } else if (e.key === 'Escape') {
    e.preventDefault();
    setInlineRenameMode(false);
  }
});

// 1. Initialize 3D Particle Christmas Tree Scene
const container = document.getElementById('canvas-container');
const treeScene = new ChristmasTreeScene(container, {
  onGiftClick: () => {
    greetingCard.open({ startSealed: true });
  },
  onPhotoSelect: (photoCard) => {
    updatePhotoPill(photoCard);
  },
  onPhotoCardOpen: (photoCard) => {
    greetingCard.openForPhoto(photoCard, { startSealed: true });
  }
});

btnPhotoOpenCard.addEventListener('click', () => {
  if (activeFocusedPhoto) {
    greetingCard.openForPhoto(activeFocusedPhoto, { startSealed: true });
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
  scheduleAutoSave();
});

async function handleMediaImport(file) {
  if (!file) return;
  try {
    showToast('正在解析音轨，请稍候...');
    const info = await musicBox.loadFile(file);
    syncMusicUI();
    scheduleAutoSave();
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
  scheduleAutoSave();
  showToast('🔔 已切回内置圣诞八音盒');
});

// 3. Initialize Interactive Luxury Greeting Card (Main + Per-Photo Cards)
const greetingCard = new GreetingCardController({
  overlayEl: document.getElementById('card-overlay'),
  getSnapshot: () => treeScene.captureSnapshot(),
  onToast: (msg) => showToast(msg),
  onSavePhotoCard: (photoIndex, data) => {
    treeScene.updatePhotoCardData(photoIndex, data);
    scheduleAutoSave();
  },
  onMainCardChange: () => {
    scheduleAutoSave();
  },
  onRenamePhoto: (photoIndex, newCaption) => {
    const updated = treeScene.renameUserPhoto(photoIndex, newCaption);
    if (updated && activeFocusedPhoto && activeFocusedPhoto.index === photoIndex) {
      activeFocusedPhoto = updated;
      photoCaptionText.textContent = `✦ ${updated.caption}`;
    }
    scheduleAutoSave();
  }
});

document.getElementById('btn-open-card').addEventListener('click', () => {
  if (activeFocusedPhoto) {
    greetingCard.openForPhoto(activeFocusedPhoto, { startSealed: true });
  } else {
    greetingCard.open({ startSealed: true });
  }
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
    scheduleAutoSave();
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

// 6. Batch Photo Manager (One-Click Batch Replace All + Batch Add + Reset Default)
const btnPhotoManager = document.getElementById('btn-photo-manager');
const photoManagerPanel = document.getElementById('photo-manager-panel');
const btnClosePhotoPanel = document.getElementById('btn-close-photo-panel');
const photoCountStatus = document.getElementById('photo-count-status');
const photoBatchReplaceInput = document.getElementById('photo-batch-replace-input');
const photoInput = document.getElementById('photo-upload-input');
const btnResetPhotos = document.getElementById('btn-reset-photos');

function syncPhotoCountUI() {
  const count = treeScene.getPhotoCount();
  photoCountStatus.textContent = `当前树上共有 ${count} 张拍立得（最多 16 张）`;
}
syncPhotoCountUI();

btnPhotoManager.addEventListener('click', (e) => {
  e.stopPropagation();
  photoManagerPanel.classList.toggle('hidden');
});

btnClosePhotoPanel.addEventListener('click', () => {
  photoManagerPanel.classList.add('hidden');
});

document.addEventListener('click', (e) => {
  if (!photoManagerPanel.classList.contains('hidden') && !e.target.closest('.photo-manager-wrap')) {
    photoManagerPanel.classList.add('hidden');
  }
});

function loadImageFiles(fileList) {
  const files = Array.from(fileList || []).slice(0, 16);
  return Promise.all(
    files.map(
      (file) =>
        new Promise((resolve) => {
          const reader = new FileReader();
          reader.onload = (ev) => {
            const img = new Image();
            img.onload = () => {
              const caption = file.name.replace(/\.[^.]+$/, '').slice(0, 12) || '专属圣诞回忆';
              resolve({ imgElement: img, caption });
            };
            img.onerror = () => resolve(null);
            img.src = ev.target.result;
          };
          reader.onerror = () => resolve(null);
          reader.readAsDataURL(file);
        })
    )
  ).then((items) => items.filter(Boolean));
}

// One-click batch REPLACE ALL photos at once
photoBatchReplaceInput.addEventListener('change', async (e) => {
  const files = e.target.files;
  if (!files || !files.length) return;
  showToast(`正在批量生成 ${Math.min(files.length, 16)} 张 3D 拍立得...`);
  const items = await loadImageFiles(files);
  photoBatchReplaceInput.value = '';
  if (!items.length) return;

  treeScene.replaceAllUserPhotos(items);
  updatePhotoPill(null);
  syncPhotoCountUI();
  scheduleAutoSave();
  photoManagerPanel.classList.add('hidden');
  showToast(`🔄 已一键替换全部拍立得为你的 ${items.length} 张照片，并生成各自专属贺卡！`);
});

// One-click batch ADD multiple photos at once
photoInput.addEventListener('change', async (e) => {
  const files = e.target.files;
  if (!files || !files.length) return;
  showToast(`正在批量添加 ${Math.min(files.length, 16)} 张 3D 拍立得...`);
  const items = await loadImageFiles(files);
  photoInput.value = '';
  if (!items.length) return;

  const added = treeScene.addBatchUserPhotos(items);
  syncPhotoCountUI();
  scheduleAutoSave();
  photoManagerPanel.classList.add('hidden');
  if (added.length === 1) {
    treeScene.polaroidGallery.focusCard(added[0].index, true);
    updatePhotoPill(added[0]);
    showToast(`📸 已将「${added[0].caption}」挂上圣诞树，并生成专属贺卡！`);
  } else {
    updatePhotoPill(null);
    showToast(`➕ 已一键批量添加 ${added.length} 张照片（当前共 ${treeScene.getPhotoCount()} 张）！`);
  }
});

btnResetPhotos.addEventListener('click', () => {
  treeScene.resetDefaultPhotos();
  updatePhotoPill(null);
  syncPhotoCountUI();
  scheduleAutoSave();
  photoManagerPanel.classList.add('hidden');
  showToast('↩️ 已恢复默认 8 张冬日拍立得与专属贺卡');
});

// 6b. Replace Current Focused / Active Photo In-Place (works for both default & uploaded Polaroids!)
const photoReplaceInput = document.getElementById('photo-replace-input');
photoReplaceInput.addEventListener('change', (e) => {
  const file = e.target.files?.[0];
  if (!file) return;

  const targetIdx =
    greetingCard.activePhoto?.index ?? activeFocusedPhoto?.index ?? -1;
  if (targetIdx < 0) {
    showToast('请先点击或捏起一张拍立得照片，再进行替换');
    photoReplaceInput.value = '';
    return;
  }

  const reader = new FileReader();
  reader.onload = (ev) => {
    const img = new Image();
    img.onload = () => {
      const cleanName = file.name.replace(/\.[^.]+$/, '').slice(0, 12) || '专属圣诞回忆';
      const updatedCard = treeScene.replaceUserPhoto(targetIdx, img, cleanName);
      if (updatedCard) {
        updatePhotoPill(updatedCard);
        greetingCard.updateActivePhotoAsset(updatedCard);
        scheduleAutoSave();
        showToast(`🔄 已将当前照片替换为「${updatedCard.caption}」！`);
      }
    };
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
  photoReplaceInput.value = '';
});

// 7. AI Webcam Hand Gesture Controller (Spatial Cursor Picking + Smooth Left/Right Orbit)
const btnGesture = document.getElementById('btn-gesture');
const gesturePip = document.getElementById('gesture-pip');
const gestureStatusEl = document.getElementById('gesture-status');
const btnCloseGesture = document.getElementById('btn-close-gesture');
const gestureCursorEl = document.getElementById('gesture-cursor');
const gestureCursorLabel = document.getElementById('gesture-cursor-label');

const gestureController = new GestureController({
  videoEl: document.getElementById('gesture-video'),
  canvasEl: document.getElementById('gesture-canvas'),
  onStatus: (text, isError = false) => {
    gestureStatusEl.textContent = text;
    if (isError) {
      showToast(text, 4200);
      gesturePip.classList.add('hidden');
      gestureCursorEl.classList.add('hidden');
      btnGesture.classList.remove('active');
      treeScene.setGestureActive(false);
    }
  },
  onHandPresence: (present) => {
    treeScene.setHandPresent(present);
    if (!present) {
      gestureCursorEl.classList.add('hidden');
    }
  },
  onCursor: ({ visible, x, y, pinching }) => {
    if (!visible || greetingCard.isOpen) {
      gestureCursorEl.classList.add('hidden');
      gestureCursorLabel.classList.add('hidden');
      treeScene.clearPhotoHover();
      return;
    }
    gestureCursorEl.classList.remove('hidden');
    gestureCursorEl.style.left = `${x * 100}%`;
    gestureCursorEl.style.top = `${y * 100}%`;
    gestureCursorEl.classList.toggle('pinching', pinching);

    const hoveredCard = treeScene.highlightPhotoAtNormalized(x, y);
    if (hoveredCard) {
      gestureCursorEl.classList.add('hovering');
      const isFocused = activeFocusedPhoto && activeFocusedPhoto.index === hoveredCard.index;
      gestureCursorLabel.textContent = isFocused
        ? `👌 再捏一次拆「${hoveredCard.caption}」贺卡`
        : `👌 捏合查看「${hoveredCard.caption}」`;
      gestureCursorLabel.classList.remove('hidden');
    } else {
      gestureCursorEl.classList.remove('hovering');
      gestureCursorLabel.classList.add('hidden');
    }
  },
  onMove: (vx, vy) => {
    if (!greetingCard.isOpen) {
      treeScene.setGestureOrbit(vx, vy);
    }
  },
  onGesture: (gesture, pos) => {
    if (gesture === 'fist') {
      greetingCard.close();
      treeScene.clearPhotoFocus();
      updatePhotoPill(null);
      setSceneMode('tree', true);
      showToast('✊ 识别到握拳 · 万千粒子聚合圣诞树');
    } else if (gesture === 'palm') {
      if (greetingCard.isOpen) {
        greetingCard.close();
        showToast('🖐️ 识别到张掌 · 返回 3D 圣诞树');
      } else if (activeFocusedPhoto) {
        treeScene.clearPhotoFocus();
        updatePhotoPill(null);
        showToast('🖐️ 识别到张掌 · 放回拍立得卡片');
      } else {
        setSceneMode('nebula', true);
        showToast('🖐️ 识别到张掌 · 圣诞树星云绽放');
      }
    } else if (gesture === 'pinch') {
      if (greetingCard.isOpen) {
        // Pinching while sealed envelope is open unseals it!
        if (!greetingCard.unsealedKeys.has(greetingCard._currentKey())) {
          greetingCard.unseal();
          showToast('👌 捏合拆封 · 开启专属贺卡');
        }
        return;
      }
      const res = treeScene.pinchPhotoAtNormalized(pos?.x ?? 0.5, pos?.y ?? 0.5);
      if (res.action === 'focus' && res.card) {
        updatePhotoPill(res.card);
        showToast(`👌 已捏起「${res.card.caption}」· 再捏一次或比耶拆专属贺卡`);
      } else if (res.action === 'openCard' && res.card) {
        greetingCard.openForPhoto(res.card, { startSealed: true });
        showToast(`💌 正在拆启「${res.card.caption}」的专属贺卡`);
      } else {
        showToast('👌 请将金色手势光环对准任意一张拍立得再捏合');
      }
    } else if (gesture === 'peace') {
      greetingCard.toggle(activeFocusedPhoto);
      showToast(
        greetingCard.isOpen
          ? activeFocusedPhoto
            ? `✌️ 拆启「${activeFocusedPhoto.caption}」专属贺卡`
            : '✌️ 打开主圣诞贺卡'
          : '✌️ 关闭圣诞贺卡'
      );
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
    greetingCard.toggle(activeFocusedPhoto);
  } else if (e.key === 'm' || e.key === 'M') {
    btnMusic.click();
  } else if (e.key === 'h' || e.key === 'H') {
    setCinemaMode(!document.body.classList.contains('cinema-mode'));
  } else if (e.key === 's' || e.key === 'S') {
    saveAllNow(true);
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

// 10. Local Persistence (IndexedDB Auto-Save + Manual Save + Portable .xmas.json Backup)
const btnSaveMenu = document.getElementById('btn-save-menu');
const savePanel = document.getElementById('save-panel');
const btnCloseSavePanel = document.getElementById('btn-close-save-panel');
const saveStatusText = document.getElementById('save-status-text');
const btnSaveNow = document.getElementById('btn-save-now');
const btnExportBackup = document.getElementById('btn-export-backup');
const backupImportInput = document.getElementById('backup-import-input');
const btnClearSave = document.getElementById('btn-clear-save');

let autoSaveTimer = null;
let isRestoring = false;

function formatSaveTime(ts) {
  const d = new Date(ts);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`;
}

function buildProjectSnapshot() {
  return {
    savedAt: Date.now(),
    themeId: currentThemeId,
    mode: treeScene.mode,
    mainCard: greetingCard.getMainState(),
    photos: treeScene.serializePhotos(),
    audio: musicBox.serializeAudio()
  };
}

async function saveAllNow(showFeedback = false) {
  if (isRestoring) return;
  try {
    const snapshot = buildProjectSnapshot();
    await saveProjectToDB(snapshot);
    saveStatusText.textContent = `已自动保存至本地 · ${formatSaveTime(snapshot.savedAt)}（共 ${snapshot.photos.length} 张照片）`;
    if (showFeedback) {
      showToast(`💾 保存成功！已将 ${snapshot.photos.length} 张照片、全部贺卡与音乐存至本地`);
    }
  } catch (err) {
    if (showFeedback) {
      showToast(`保存失败：${err?.message || '浏览器本地存储空间不足'}`, 4000);
    }
  }
}

function scheduleAutoSave() {
  if (isRestoring) return;
  if (autoSaveTimer) clearTimeout(autoSaveTimer);
  autoSaveTimer = setTimeout(() => {
    saveAllNow(false);
  }, 550);
}

btnSaveMenu.addEventListener('click', (e) => {
  e.stopPropagation();
  musicPanel.classList.add('hidden');
  savePanel.classList.toggle('hidden');
});

btnCloseSavePanel.addEventListener('click', () => {
  savePanel.classList.add('hidden');
});

document.addEventListener('click', (e) => {
  if (!savePanel.classList.contains('hidden') && !e.target.closest('.save-control-wrap')) {
    savePanel.classList.add('hidden');
  }
});

btnSaveNow.addEventListener('click', async () => {
  await saveAllNow(true);
  savePanel.classList.add('hidden');
});

btnExportBackup.addEventListener('click', () => {
  const snapshot = buildProjectSnapshot();
  downloadBackupFile(snapshot);
  savePanel.classList.add('hidden');
  showToast('📦 已导出专属备份文件（.xmas.json），换电脑也能一键恢复！');
});

backupImportInput.addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  backupImportInput.value = '';
  if (!file) return;
  try {
    isRestoring = true;
    const data = await parseBackupFile(file);
    if (data.themeId) selectTheme(data.themeId, true);
    if (data.mode) setSceneMode(data.mode, true);
    if (data.mainCard) greetingCard.setState(data.mainCard);
    if (data.photos) await treeScene.restorePhotos(data.photos);
    updatePhotoPill(null);
    syncPhotoCountUI();
    isRestoring = false;
    await saveAllNow(false);
    savePanel.classList.add('hidden');
    showToast(`📂 已成功恢复备份（${data.photos.length} 张照片与全部专属贺卡）！`);
  } catch (err) {
    isRestoring = false;
    showToast(`备份恢复失败：${err?.message || '请确认是导出的 .xmas.json 文件'}`, 4200);
  }
});

btnClearSave.addEventListener('click', async () => {
  try {
    isRestoring = true;
    await clearProjectFromDB();
    treeScene.resetDefaultPhotos();
    await musicBox.switchToBuiltIn();
    musicBox.setVolume(0.7);
    musicVolumeEl.value = '0.7';
    syncMusicUI();
    selectTheme('champagne', true);
    setSceneMode('tree', true);
    updatePhotoPill(null);
    syncPhotoCountUI();
    saveStatusText.textContent = '已清空本地存档 · 当前为默认出厂配置';
    isRestoring = false;
    savePanel.classList.add('hidden');
    showToast('🗑️ 已清空本地存档并恢复默认圣诞树');
  } catch {
    isRestoring = false;
  }
});

// 11. Boot: Restore Local Saved Snapshot First, Then Apply Shared URL Params (if any)
async function bootstrapApp() {
  const sharedState = readSharedCardFromURL();
  let restoredLocal = false;

  try {
    isRestoring = true;
    const saved = await loadProjectFromDB();
    if (saved) {
      if (saved.themeId) selectTheme(saved.themeId, true);
      if (saved.mode) setSceneMode(saved.mode, true);
      if (saved.mainCard) greetingCard.setState(saved.mainCard);
      if (saved.photos?.length) {
        await treeScene.restorePhotos(saved.photos);
        syncPhotoCountUI();
      }
      if (saved.audio) {
        await musicBox.restoreAudio(saved.audio);
        musicVolumeEl.value = String(musicBox.volume);
        syncMusicUI();
      }
      if (saved.savedAt) {
        saveStatusText.textContent = `已自动恢复上次存档 · ${formatSaveTime(saved.savedAt)}（共 ${treeScene.getPhotoCount()} 张照片）`;
      }
      restoredLocal = true;
    }
  } catch {
    // Fallback gracefully if IndexedDB is restricted in private browsing
  } finally {
    isRestoring = false;
  }

  if (sharedState) {
    greetingCard.setState(sharedState);
    selectTheme(sharedState.theme, true);
    setTimeout(() => {
      showToast(`💌 你收到一张来自「${sharedState.from}」的专属圣诞贺卡`, 4500);
      greetingCard.open({ startSealed: true });
    }, 900);
  } else if (restoredLocal) {
    setTimeout(() => {
      showToast(`💾 已自动恢复你保存的圣诞树（共 ${treeScene.getPhotoCount()} 张照片与专属贺卡）`, 4200);
    }, 700);
  } else {
    selectTheme('champagne', true);
    setTimeout(() => {
      showToast('✨ 欢迎来到 2026 3D 粒子圣诞树 · 按空格体验星云绽放', 4200);
    }, 800);
  }
}

bootstrapApp();
