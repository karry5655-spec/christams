import { THEMES, BLESSING_PRESETS } from '../themes.js';

function encodeCardState(state) {
  const params = new URLSearchParams();
  if (state.to) params.set('to', state.to);
  if (state.from) params.set('from', state.from);
  if (state.message) params.set('msg', state.message);
  if (state.theme) params.set('theme', state.theme);
  return params.toString();
}

export function readSharedCardFromURL() {
  const params = new URLSearchParams(window.location.search);
  const to = params.get('to');
  const from = params.get('from');
  const msg = params.get('msg');
  const theme = params.get('theme');
  if (!to && !from && !msg && !theme) return null;
  return {
    to: to || BLESSING_PRESETS[0].to,
    from: from || BLESSING_PRESETS[0].from,
    message: msg || BLESSING_PRESETS[0].message,
    theme: theme && THEMES[theme] ? theme : 'champagne'
  };
}

function wrapCanvasText(ctx, text, x, y, maxWidth, lineHeight) {
  const chars = Array.from(text);
  let line = '';
  let currentY = y;

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (ch === '\n') {
      ctx.fillText(line, x, currentY);
      line = '';
      currentY += lineHeight;
      continue;
    }
    const testLine = line + ch;
    if (ctx.measureText(testLine).width > maxWidth && line.length > 0) {
      ctx.fillText(line, x, currentY);
      line = ch;
      currentY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, currentY);
  }
  return currentY;
}

export class GreetingCardController {
  constructor({ overlayEl, getSnapshot, onToast, onSavePhotoCard, onMainCardChange, onRenamePhoto }) {
    this.overlayEl = overlayEl;
    this.getSnapshot = getSnapshot;
    this.onToast = onToast;
    this.onSavePhotoCard = onSavePhotoCard;
    this.onMainCardChange = onMainCardChange;
    this.onRenamePhoto = onRenamePhoto;
    this._renameDebounce = null;

    // Main Christmas card state (for gift box / default card)
    this.mainState = {
      to: BLESSING_PRESETS[0].to,
      from: BLESSING_PRESETS[0].from,
      message: BLESSING_PRESETS[0].message,
      theme: 'champagne'
    };

    // Active state currently displayed (either mainState or a specific Polaroid photo's bespoke card)
    this.state = { ...this.mainState };
    this.activePhoto = null; // { index, caption, photoDataUrl } or null for main card

    this.isOpen = false;
    this.unsealedKeys = new Set(); // track unsealed status per card ('main' or 'photo-0', etc.)
    this.isEditing = false;

    this._cacheElements();
    this._bindEvents();
    this._renderPresets();
    this._syncUI();
  }

  _cacheElements() {
    this.envelopeView = this.overlayEl.querySelector('#card-envelope-view');
    this.openedView = this.overlayEl.querySelector('#card-opened-view');
    this.waxSealBtn = this.overlayEl.querySelector('#wax-seal-btn');
    this.envelopeEyebrow = this.overlayEl.querySelector('#envelope-eyebrow');
    this.envelopeTo = this.overlayEl.querySelector('#envelope-to');
    this.envelopeFrom = this.overlayEl.querySelector('#envelope-from');
    this.envelopePhotoThumb = this.overlayEl.querySelector('#envelope-photo-thumb');

    this.cardSurface = this.overlayEl.querySelector('#luxury-card-surface');
    this.foilGlow = this.overlayEl.querySelector('#card-foil-glow');
    this.cardPhotoBanner = this.overlayEl.querySelector('#card-photo-banner');
    this.cardPhotoThumb = this.overlayEl.querySelector('#card-photo-thumb');
    this.cardPhotoTitle = this.overlayEl.querySelector('#card-photo-title');
    this.displayTo = this.overlayEl.querySelector('#card-display-to');
    this.displayMessage = this.overlayEl.querySelector('#card-display-message');
    this.displayFrom = this.overlayEl.querySelector('#card-display-from');

    this.editDrawer = this.overlayEl.querySelector('#card-edit-drawer');
    this.fieldPhotoCaption = this.overlayEl.querySelector('#field-photo-caption');
    this.inputPhotoCaption = this.overlayEl.querySelector('#input-photo-caption');
    this.inputTo = this.overlayEl.querySelector('#input-card-to');
    this.inputFrom = this.overlayEl.querySelector('#input-card-from');
    this.inputMessage = this.overlayEl.querySelector('#input-card-message');
    this.presetsContainer = this.overlayEl.querySelector('#blessing-presets');

    this.btnToggleEdit = this.overlayEl.querySelector('#btn-card-edit');
    this.btnCopyShare = this.overlayEl.querySelector('#btn-card-share');
    this.btnExportPng = this.overlayEl.querySelector('#btn-card-export');
    this.btnClose = this.overlayEl.querySelector('#btn-card-close');
  }

  _currentKey() {
    return this.activePhoto ? `photo-${this.activePhoto.index}` : 'main';
  }

  _persistActiveEdits() {
    if (this.activePhoto) {
      this.onSavePhotoCard?.(this.activePhoto.index, {
        to: this.state.to,
        from: this.state.from,
        message: this.state.message
      });
    } else {
      this.mainState.to = this.state.to;
      this.mainState.from = this.state.from;
      this.mainState.message = this.state.message;
      this.onMainCardChange?.({ ...this.mainState });
    }
  }

  getMainState() {
    return { ...this.mainState };
  }

  _renderPresets() {
    this.presetsContainer.innerHTML = '';
    BLESSING_PRESETS.forEach((preset) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'preset-chip';
      btn.textContent = preset.label;
      btn.addEventListener('click', () => {
        this.state.to = preset.to;
        this.state.from = preset.from;
        this.state.message = preset.message;
        this._persistActiveEdits();
        this._syncUI();
        this.onToast?.(`已套用「${preset.label}」祝福模板`);
      });
      this.presetsContainer.appendChild(btn);
    });
  }

  _bindEvents() {
    this.waxSealBtn.addEventListener('click', () => this.unseal());
    this.btnClose.addEventListener('click', () => this.close());

    this.overlayEl.addEventListener('click', (e) => {
      if (e.target === this.overlayEl) this.close();
    });

    this.btnToggleEdit.addEventListener('click', () => {
      this.isEditing = !this.isEditing;
      this.editDrawer.classList.toggle('open', this.isEditing);
      this.btnToggleEdit.classList.toggle('active', this.isEditing);
    });

    this.inputPhotoCaption.addEventListener('input', (e) => {
      if (!this.activePhoto) return;
      const val = e.target.value.slice(0, 14);
      this.activePhoto.caption = val.trim() || '专属圣诞回忆';
      this._syncDisplayOnly();
      if (this._renameDebounce) clearTimeout(this._renameDebounce);
      this._renameDebounce = setTimeout(() => {
        if (this.activePhoto) {
          this.onRenamePhoto?.(this.activePhoto.index, this.activePhoto.caption);
        }
      }, 150);
    });

    this.inputTo.addEventListener('input', (e) => {
      this.state.to = e.target.value;
      this._persistActiveEdits();
      this._syncDisplayOnly();
    });

    this.inputFrom.addEventListener('input', (e) => {
      this.state.from = e.target.value;
      this._persistActiveEdits();
      this._syncDisplayOnly();
    });

    this.inputMessage.addEventListener('input', (e) => {
      this.state.message = e.target.value;
      this._persistActiveEdits();
      this._syncDisplayOnly();
    });

    this.btnCopyShare.addEventListener('click', () => this.copyShareLink());
    this.btnExportPng.addEventListener('click', () => this.exportPosterPng());

    this.cardSurface.addEventListener('pointermove', (e) => {
      const rect = this.cardSurface.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width;
      const y = (e.clientY - rect.top) / rect.height;
      const rotY = (x - 0.5) * 14;
      const rotX = (0.5 - y) * 12;
      this.cardSurface.style.transform = `perspective(1000px) rotateX(${rotX}deg) rotateY(${rotY}deg)`;
      this.foilGlow.style.background = `radial-gradient(circle at ${x * 100}% ${y * 100}%, rgba(255, 245, 210, 0.24), transparent 58%)`;
    });

    this.cardSurface.addEventListener('pointerleave', () => {
      this.cardSurface.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg)';
      this.foilGlow.style.background =
        'radial-gradient(circle at 50% 0%, rgba(255, 245, 210, 0.12), transparent 60%)';
    });
  }

  setState(partial) {
    this.mainState = { ...this.mainState, ...partial };
    if (!this.activePhoto) {
      this.state = { ...this.mainState };
      this._syncUI();
    }
  }

  applyTheme(themeId) {
    const theme = THEMES[themeId] || THEMES.champagne;
    this.mainState.theme = theme.id;
    this.state.theme = theme.id;
    this.overlayEl.style.setProperty('--card-accent', theme.cardAccent);
    this.overlayEl.style.setProperty('--card-accent-soft', theme.cardAccentSoft);
    this.overlayEl.style.setProperty('--card-bg', theme.cardBg);
    this.overlayEl.style.setProperty('--seal-bg', theme.sealBg);
  }

  _syncDisplayOnly() {
    const toVal = this.state.to.trim() || '亲爱的朋友';
    const fromVal = this.state.from.trim() || '圣诞信使';
    const msgVal = this.state.message.trim() || '愿冬日星河温柔以待，圣诞快乐。';

    this.envelopeTo.textContent = `To: ${toVal}`;
    this.envelopeFrom.textContent = `From ${fromVal}`;
    this.displayTo.textContent = `Dear ${toVal}，`;
    this.displayMessage.textContent = msgVal;
    this.displayFrom.textContent = `— ${fromVal}`;

    if (this.activePhoto) {
      this.envelopeEyebrow.textContent = `MEMORY CARD · ${this.activePhoto.caption}`;
      this.envelopePhotoThumb.src = this.activePhoto.photoDataUrl;
      this.envelopePhotoThumb.classList.remove('hidden');

      this.cardPhotoThumb.src = this.activePhoto.photoDataUrl;
      this.cardPhotoTitle.textContent = `专属照片贺卡 · ${this.activePhoto.caption}`;
      this.cardPhotoBanner.classList.remove('hidden');
    } else {
      this.envelopeEyebrow.textContent = 'A WINTER LETTER · 2026';
      this.envelopePhotoThumb.classList.add('hidden');
      this.cardPhotoBanner.classList.add('hidden');
    }
  }

  _syncUI() {
    this.inputTo.value = this.state.to;
    this.inputFrom.value = this.state.from;
    this.inputMessage.value = this.state.message;
    if (this.activePhoto) {
      this.fieldPhotoCaption.classList.remove('hidden');
      this.inputPhotoCaption.value = this.activePhoto.caption;
    } else {
      this.fieldPhotoCaption.classList.add('hidden');
    }
    this._syncDisplayOnly();
    this.applyTheme(this.state.theme);
  }

  open({ startSealed = true } = {}) {
    this.activePhoto = null;
    this.state = { ...this.mainState };
    this._syncUI();
    this._showOverlay(startSealed);
  }

  openForPhoto(photoCard, { startSealed = true } = {}) {
    if (!photoCard) {
      this.open({ startSealed });
      return;
    }
    this.activePhoto = {
      index: photoCard.index,
      caption: photoCard.caption,
      photoDataUrl: photoCard.photoDataUrl
    };
    this.state = {
      to: photoCard.cardData.to,
      from: photoCard.cardData.from,
      message: photoCard.cardData.message,
      theme: this.mainState.theme
    };
    this._syncUI();
    this._showOverlay(startSealed);
  }

  updateActivePhotoAsset(photoCard) {
    if (!photoCard || !this.activePhoto || this.activePhoto.index !== photoCard.index) return;
    this.activePhoto = {
      index: photoCard.index,
      caption: photoCard.caption,
      photoDataUrl: photoCard.photoDataUrl
    };
    this.inputPhotoCaption.value = photoCard.caption;
    this._syncDisplayOnly();
  }

  _showOverlay(startSealed) {
    this.isOpen = true;
    this.overlayEl.classList.add('visible');
    this.overlayEl.setAttribute('aria-hidden', 'false');

    const key = this._currentKey();
    const alreadyUnsealed = this.unsealedKeys.has(key);

    if (startSealed && !alreadyUnsealed) {
      this.envelopeView.classList.remove('hidden');
      this.openedView.classList.add('hidden');
    } else {
      this.unsealedKeys.add(key);
      this.envelopeView.classList.add('hidden');
      this.openedView.classList.remove('hidden');
    }
  }

  unseal() {
    const key = this._currentKey();
    this.envelopeView.classList.add('unsealing');
    setTimeout(() => {
      this.unsealedKeys.add(key);
      this.envelopeView.classList.add('hidden');
      this.envelopeView.classList.remove('unsealing');
      this.openedView.classList.remove('hidden');
      this.openedView.classList.add('reveal-anim');
      setTimeout(() => this.openedView.classList.remove('reveal-anim'), 700);
    }, 340);
  }

  close() {
    this.isOpen = false;
    this.overlayEl.classList.remove('visible');
    this.overlayEl.setAttribute('aria-hidden', 'true');
  }

  toggle(focusedPhotoCard = null) {
    if (this.isOpen) {
      this.close();
    } else if (focusedPhotoCard) {
      this.openForPhoto(focusedPhotoCard, { startSealed: true });
    } else {
      this.open({ startSealed: true });
    }
  }

  async copyShareLink() {
    const query = encodeCardState(this.state);
    const shareUrl = `${window.location.origin}${window.location.pathname}?${query}`;
    window.history.replaceState(null, '', `?${query}`);
    try {
      await navigator.clipboard.writeText(shareUrl);
      this.onToast?.('专属贺卡链接已复制！发送给 TA 即可直接开启');
    } catch {
      this.onToast?.('已更新地址栏链接，直接复制浏览器网址即可分享');
    }
  }

  async exportPosterPng() {
    this.onToast?.('正在生成高清圣诞贺卡海报...');
    const theme = THEMES[this.state.theme] || THEMES.champagne;
    const snapshotUrl = this.getSnapshot?.();

    const W = 1080;
    const H = 1440;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, theme.bgTop);
    bg.addColorStop(1, theme.bgBottom);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Upper showcase 3D Tree Snapshot
    if (snapshotUrl) {
      await new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
          const frameX = 64;
          const frameY = 74;
          const frameW = W - 128;
          const frameH = 780;

          ctx.save();
          ctx.beginPath();
          ctx.roundRect(frameX, frameY, frameW, frameH, 28);
          ctx.clip();

          const scale = Math.max(frameW / img.width, frameH / img.height);
          const dw = img.width * scale;
          const dh = img.height * scale;
          ctx.drawImage(img, frameX + (frameW - dw) / 2, frameY + (frameH - dh) / 2, dw, dh);

          const fade = ctx.createLinearGradient(0, frameY + frameH - 180, 0, frameY + frameH);
          fade.addColorStop(0, 'rgba(8, 10, 22, 0)');
          fade.addColorStop(1, 'rgba(8, 10, 22, 0.85)');
          ctx.fillStyle = fade;
          ctx.fillRect(frameX, frameY + frameH - 180, frameW, 180);
          ctx.restore();

          ctx.strokeStyle = theme.cardAccent;
          ctx.globalAlpha = 0.5;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(frameX, frameY, frameW, frameH, 28);
          ctx.stroke();
          ctx.globalAlpha = 1;
          resolve();
        };
        img.onerror = resolve;
        img.src = snapshotUrl;
      });
    }

    // If this is a Per-Photo Exclusive Card, place a crisp tilted Polaroid inset on the corner!
    if (this.activePhoto?.photoDataUrl) {
      await new Promise((resolve) => {
        const pImg = new Image();
        pImg.onload = () => {
          ctx.save();
          ctx.translate(W - 210, 675);
          ctx.rotate(0.06);
          ctx.shadowColor = 'rgba(0,0,0,0.55)';
          ctx.shadowBlur = 24;
          ctx.fillStyle = '#fffdf8';
          ctx.beginPath();
          ctx.roundRect(-116, -138, 232, 278, 10);
          ctx.fill();
          ctx.shadowBlur = 0;

          ctx.drawImage(pImg, -100, -122, 200, 200);
          ctx.fillStyle = '#2d241c';
          ctx.font = '600 20px "Noto Serif SC", serif';
          ctx.textAlign = 'center';
          ctx.fillText(this.activePhoto.caption.slice(0, 10), 0, 114);
          ctx.restore();
          resolve();
        };
        pImg.onerror = resolve;
        pImg.src = this.activePhoto.photoDataUrl;
      });
    }

    ctx.strokeStyle = theme.cardAccent;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 2;
    ctx.strokeRect(32, 32, W - 64, H - 64);
    ctx.globalAlpha = 1;

    ctx.fillStyle = theme.cardAccent;
    ctx.textAlign = 'center';
    ctx.font = '600 44px "Cinzel", Georgia, serif';
    ctx.fillText('MERRY CHRISTMAS · 2026', W / 2, 940);

    ctx.strokeStyle = theme.cardAccent;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 140, 968);
    ctx.lineTo(W / 2 + 140, 968);
    ctx.stroke();
    ctx.globalAlpha = 1;

    ctx.textAlign = 'left';
    ctx.fillStyle = '#fff9eb';
    ctx.font = '600 34px "Noto Serif SC", "Songti SC", serif';
    const toVal = this.state.to.trim() || '亲爱的朋友';
    ctx.fillText(`Dear ${toVal}，`, 104, 1044);

    ctx.fillStyle = 'rgba(247, 243, 234, 0.9)';
    ctx.font = '400 30px "Noto Serif SC", "Songti SC", serif';
    const msgVal = this.state.message.trim() || BLESSING_PRESETS[0].message;
    const endY = wrapCanvasText(ctx, msgVal, 104, 1108, W - 208, 48);

    ctx.textAlign = 'right';
    ctx.fillStyle = theme.cardAccent;
    ctx.font = '600 32px "Noto Serif SC", "Songti SC", serif';
    const fromVal = this.state.from.trim() || '圣诞信使';
    ctx.fillText(`— ${fromVal}`, W - 104, Math.min(1340, endY + 72));

    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.font = '400 20px "Cinzel", Georgia, serif';
    ctx.fillText('3D INTERACTIVE PARTICLE TREE · WINTER EDITION', W / 2, H - 56);

    const link = document.createElement('a');
    link.download = `Merry-Christmas-2026-${Date.now().toString().slice(-4)}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    this.onToast?.('高清圣诞贺卡海报已保存！');
  }
}
