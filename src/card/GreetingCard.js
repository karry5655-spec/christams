import { THEMES, BLESSING_PRESETS } from '../themes.js';

// UTF-8 safe URL share state helpers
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
  constructor({ overlayEl, getSnapshot, onToast, onThemeSync }) {
    this.overlayEl = overlayEl;
    this.getSnapshot = getSnapshot;
    this.onToast = onToast;
    this.onThemeSync = onThemeSync;

    this.state = {
      to: BLESSING_PRESETS[0].to,
      from: BLESSING_PRESETS[0].from,
      message: BLESSING_PRESETS[0].message,
      theme: 'champagne'
    };

    this.isOpen = false;
    this.isUnsealed = false;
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
    this.envelopeTo = this.overlayEl.querySelector('#envelope-to');
    this.envelopeFrom = this.overlayEl.querySelector('#envelope-from');

    this.cardSurface = this.overlayEl.querySelector('#luxury-card-surface');
    this.foilGlow = this.overlayEl.querySelector('#card-foil-glow');
    this.displayTo = this.overlayEl.querySelector('#card-display-to');
    this.displayMessage = this.overlayEl.querySelector('#card-display-message');
    this.displayFrom = this.overlayEl.querySelector('#card-display-from');

    this.editDrawer = this.overlayEl.querySelector('#card-edit-drawer');
    this.inputTo = this.overlayEl.querySelector('#input-card-to');
    this.inputFrom = this.overlayEl.querySelector('#input-card-from');
    this.inputMessage = this.overlayEl.querySelector('#input-card-message');
    this.presetsContainer = this.overlayEl.querySelector('#blessing-presets');

    this.btnToggleEdit = this.overlayEl.querySelector('#btn-card-edit');
    this.btnCopyShare = this.overlayEl.querySelector('#btn-card-share');
    this.btnExportPng = this.overlayEl.querySelector('#btn-card-export');
    this.btnClose = this.overlayEl.querySelector('#btn-card-close');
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
        this._syncUI();
        this.onToast?.(`已套用「${preset.label}」祝福模板`);
      });
      this.presetsContainer.appendChild(btn);
    });
  }

  _bindEvents() {
    this.waxSealBtn.addEventListener('click', () => {
      this.unseal();
    });

    this.btnClose.addEventListener('click', () => this.close());

    this.overlayEl.addEventListener('click', (e) => {
      if (e.target === this.overlayEl) {
        this.close();
      }
    });

    this.btnToggleEdit.addEventListener('click', () => {
      this.isEditing = !this.isEditing;
      this.editDrawer.classList.toggle('open', this.isEditing);
      this.btnToggleEdit.classList.toggle('active', this.isEditing);
    });

    this.inputTo.addEventListener('input', (e) => {
      this.state.to = e.target.value;
      this._syncDisplayOnly();
    });

    this.inputFrom.addEventListener('input', (e) => {
      this.state.from = e.target.value;
      this._syncDisplayOnly();
    });

    this.inputMessage.addEventListener('input', (e) => {
      this.state.message = e.target.value;
      this._syncDisplayOnly();
    });

    this.btnCopyShare.addEventListener('click', () => this.copyShareLink());
    this.btnExportPng.addEventListener('click', () => this.exportPosterPng());

    // 3D holographic tilt & foil shimmer on mouse move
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
      this.foilGlow.style.background = 'radial-gradient(circle at 50% 0%, rgba(255, 245, 210, 0.12), transparent 60%)';
    });
  }

  setState(partial) {
    this.state = { ...this.state, ...partial };
    this._syncUI();
  }

  applyTheme(themeId) {
    const theme = THEMES[themeId] || THEMES.champagne;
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
  }

  _syncUI() {
    this.inputTo.value = this.state.to;
    this.inputFrom.value = this.state.from;
    this.inputMessage.value = this.state.message;
    this._syncDisplayOnly();
    this.applyTheme(this.state.theme);
  }

  open({ startSealed = true } = {}) {
    this.isOpen = true;
    this.overlayEl.classList.add('visible');
    this.overlayEl.setAttribute('aria-hidden', 'false');

    if (startSealed && !this.isUnsealed) {
      this.envelopeView.classList.remove('hidden');
      this.openedView.classList.add('hidden');
    } else {
      this.isUnsealed = true;
      this.envelopeView.classList.add('hidden');
      this.openedView.classList.remove('hidden');
    }
  }

  unseal() {
    this.envelopeView.classList.add('unsealing');
    setTimeout(() => {
      this.isUnsealed = true;
      this.envelopeView.classList.add('hidden');
      this.envelopeView.classList.remove('unsealing');
      this.openedView.classList.remove('hidden');
      this.openedView.classList.add('reveal-anim');
      setTimeout(() => this.openedView.classList.remove('reveal-anim'), 700);
    }, 360);
  }

  close() {
    this.isOpen = false;
    this.overlayEl.classList.remove('visible');
    this.overlayEl.setAttribute('aria-hidden', 'true');
  }

  toggle() {
    if (this.isOpen) this.close();
    else this.open({ startSealed: !this.isUnsealed });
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

    // Luxury night background gradient
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, theme.bgTop);
    bg.addColorStop(1, theme.bgBottom);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Draw live 3D Christmas Tree snapshot into upper showcase frame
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

          // Cover-crop 3D viewport into showcase frame
          const scale = Math.max(frameW / img.width, frameH / img.height);
          const dw = img.width * scale;
          const dh = img.height * scale;
          ctx.drawImage(img, frameX + (frameW - dw) / 2, frameY + (frameH - dh) / 2, dw, dh);

          // Soft bottom vignette fade into card copy area
          const fade = ctx.createLinearGradient(0, frameY + frameH - 180, 0, frameY + frameH);
          fade.addColorStop(0, 'rgba(8, 10, 22, 0)');
          fade.addColorStop(1, 'rgba(8, 10, 22, 0.85)');
          ctx.fillStyle = fade;
          ctx.fillRect(frameX, frameY + frameH - 180, frameW, 180);
          ctx.restore();

          // Gold hairline frame around 3D snapshot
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

    // Outer double luxury border
    ctx.strokeStyle = theme.cardAccent;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 2;
    ctx.strokeRect(32, 32, W - 64, H - 64);
    ctx.globalAlpha = 1;

    // Typography section
    ctx.fillStyle = theme.cardAccent;
    ctx.textAlign = 'center';
    ctx.font = '600 44px "Cinzel", Georgia, serif';
    ctx.fillText('MERRY CHRISTMAS · 2026', W / 2, 940);

    // Decorative divider line
    ctx.strokeStyle = theme.cardAccent;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 140, 968);
    ctx.lineTo(W / 2 + 140, 968);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Recipient
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fff9eb';
    ctx.font = '600 34px "Noto Serif SC", "Songti SC", serif';
    const toVal = this.state.to.trim() || '亲爱的朋友';
    ctx.fillText(`Dear ${toVal}，`, 104, 1044);

    // Blessing message
    ctx.fillStyle = 'rgba(247, 243, 234, 0.9)';
    ctx.font = '400 30px "Noto Serif SC", "Songti SC", serif';
    const msgVal = this.state.message.trim() || BLESSING_PRESETS[0].message;
    const endY = wrapCanvasText(ctx, msgVal, 104, 1108, W - 208, 48);

    // Sender signature
    ctx.textAlign = 'right';
    ctx.fillStyle = theme.cardAccent;
    ctx.font = '600 32px "Noto Serif SC", "Songti SC", serif';
    const fromVal = this.state.from.trim() || '圣诞信使';
    ctx.fillText(`— ${fromVal}`, W - 104, Math.min(1340, endY + 72));

    // Subtle footer watermark
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.font = '400 20px "Cinzel", Georgia, serif';
    ctx.fillText('3D INTERACTIVE PARTICLE TREE · WINTER EDITION', W / 2, H - 56);

    // Trigger PNG download
    const link = document.createElement('a');
    link.download = `Merry-Christmas-2026-${Date.now().toString().slice(-4)}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    this.onToast?.('高清圣诞贺卡海报已保存！');
  }
}
