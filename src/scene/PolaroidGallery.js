import * as THREE from 'three';

const DEFAULT_MEMORIES = [
  {
    caption: '2026 初雪降临',
    date: 'DEC 2026',
    palette: ['#0f2027', '#203a43', '#2c5364'],
    accent: '#ffe49e',
    motif: 'snowCabin',
    card: {
      to: '一起看初雪的你',
      from: '冬日守候者',
      message: '2026 年的第一场雪落在了木屋与松枝间，愿往后每一个飘雪的冬夜，都有暖灯与温柔相伴，圣诞快乐！'
    }
  },
  {
    caption: '星河与圣诞树',
    date: 'DEC 24',
    palette: ['#1a0b2e', '#3d155f', '#7a2c85'],
    accent: '#ffb3d1',
    motif: 'starTree',
    card: {
      to: '闪闪发光的你',
      from: '星光邮递员',
      message: '我把整片银河揉碎点亮了这棵粒子圣诞树，愿你在新的一年里被星光偏爱，心之所向皆成现实。'
    }
  },
  {
    caption: '暖冬热红酒',
    date: 'WINTER NIGHT',
    palette: ['#2b0f14', '#5c1a24', '#9e2a2b'],
    accent: '#ffd166',
    motif: 'fireplace',
    card: {
      to: '最暖心的老友',
      from: '壁炉旁等你的人',
      message: '窗外寒风凛冽，屋里肉桂与热红酒香气正浓。敬我们一起走过的 2026，祝你岁岁欢愉，常暖常安！'
    }
  },
  {
    caption: '极光下的愿望',
    date: 'NORTH POLE',
    palette: ['#04151f', '#0a3a52', '#1d7874'],
    accent: '#72efdd',
    motif: 'aurora',
    card: {
      to: '追光的梦想家',
      from: '北极星信使',
      message: '听说在极光下许下的心愿最容易实现，把这份跨越冰原的清澈祝愿送给你：愿你自由热烈，奔赴山海。'
    }
  },
  {
    caption: '铃铛与礼盒',
    date: 'DEC 25',
    palette: ['#181c2e', '#2d3250', '#424769'],
    accent: '#f6b17a',
    motif: 'giftNight',
    card: {
      to: '收礼小幸运',
      from: '你的圣诞老人',
      message: '叮咚！你的 2026 惊喜礼盒已送达～拆开是满格好运、暴富密码与一整年的好心情，平安喜乐！'
    }
  },
  {
    caption: '漫天烟火迎新年',
    date: 'HELLO 2027',
    palette: ['#120c24', '#26174a', '#482673'],
    accent: '#ffda79',
    motif: 'fireworks',
    card: {
      to: '并肩前行的伙伴',
      from: '共赴新岁的人',
      message: '圣诞的钟声紧接着跨年的烟火，愿旧岁所有遗憾皆为序章，2027 我们继续携手看遍璀璨人间！'
    }
  },
  {
    caption: '麋鹿雪橇信使',
    date: 'MAGIC EVE',
    palette: ['#0b132b', '#1c2541', '#3a506b'],
    accent: '#a8dadc',
    motif: 'moonSleigh',
    card: {
      to: '童心未泯的你',
      from: '雪夜麋鹿车队',
      message: '平安夜的雪橇已经掠过月色，悄悄在你的枕边放满奇迹与甜梦。愿你永远保持热爱与好奇，圣诞快乐！'
    }
  },
  {
    caption: '金色铃声常伴',
    date: 'MERRY XMAS',
    palette: ['#1b150e', '#3c2a1a', '#6b4726'],
    accent: '#ffe082',
    motif: 'bells',
    card: {
      to: '最珍贵的你',
      from: '一直惦记你的人',
      message: '金色铃声响起时，最想祝福的人就是你。愿健康、幸运与温柔如期而至，Merry Christmas 2026!'
    }
  }
];

function drawArtisticMotif(ctx, w, h, motif, accent) {
  ctx.save();
  for (let i = 0; i < 48; i++) {
    const sx = (((i * 73) % 100) / 100) * w;
    const sy = (((i * 37) % 62) / 100) * h;
    const sr = 0.8 + (i % 3) * 0.9;
    ctx.fillStyle = `rgba(255,255,255,${0.35 + (i % 5) * 0.13})`;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  if (motif === 'snowCabin') {
    const mg = ctx.createRadialGradient(w * 0.76, h * 0.24, 5, w * 0.76, h * 0.24, 54);
    mg.addColorStop(0, '#fff9db');
    mg.addColorStop(0.4, 'rgba(255,235,170,0.45)');
    mg.addColorStop(1, 'rgba(255,235,170,0)');
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.arc(w * 0.76, h * 0.24, 54, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(225, 240, 255, 0.88)';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.78);
    ctx.quadraticCurveTo(w * 0.35, h * 0.66, w * 0.7, h * 0.77);
    ctx.quadraticCurveTo(w * 0.88, h * 0.82, w, h * 0.74);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#3a261d';
    ctx.fillRect(w * 0.35, h * 0.57, w * 0.28, h * 0.19);
    ctx.fillStyle = '#f8f9fa';
    ctx.beginPath();
    ctx.moveTo(w * 0.3, h * 0.58);
    ctx.lineTo(w * 0.49, h * 0.43);
    ctx.lineTo(w * 0.68, h * 0.58);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.shadowColor = '#ffb703';
    ctx.shadowBlur = 18;
    ctx.fillRect(w * 0.44, h * 0.63, w * 0.1, h * 0.08);
    ctx.shadowBlur = 0;
  } else if (motif === 'starTree') {
    for (let i = 0; i < 120; i++) {
      const t = i / 120;
      const y = h * (0.2 + t * 0.65);
      const spread = t * w * 0.34;
      const x = w * 0.5 + Math.sin(i * 1.7) * spread;
      ctx.fillStyle = i % 3 === 0 ? accent : '#ffffff';
      ctx.globalAlpha = 0.5 + Math.random() * 0.5;
      ctx.beginPath();
      ctx.arc(x, y, 1.5 + (i % 4), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#fff5c0';
    ctx.shadowColor = accent;
    ctx.shadowBlur = 22;
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.17, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  } else if (motif === 'aurora') {
    const ag = ctx.createLinearGradient(0, h * 0.15, w, h * 0.55);
    ag.addColorStop(0, 'rgba(114, 239, 221, 0)');
    ag.addColorStop(0.3, 'rgba(114, 239, 221, 0.55)');
    ag.addColorStop(0.65, 'rgba(160, 140, 255, 0.5)');
    ag.addColorStop(1, 'rgba(114, 239, 221, 0)');
    ctx.fillStyle = ag;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.38);
    ctx.bezierCurveTo(w * 0.3, h * 0.1, w * 0.65, h * 0.55, w, h * 0.22);
    ctx.lineTo(w, h * 0.52);
    ctx.bezierCurveTo(w * 0.62, h * 0.75, w * 0.32, h * 0.36, 0, h * 0.58);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#071420';
    for (let i = 0; i < 6; i++) {
      const px = w * (0.08 + i * 0.17);
      const ph = 55 + (i % 3) * 28;
      ctx.beginPath();
      ctx.moveTo(px, h);
      ctx.lineTo(px + 24, h - ph);
      ctx.lineTo(px + 48, h);
      ctx.closePath();
      ctx.fill();
    }
  } else if (motif === 'fireplace') {
    for (let i = 0; i < 18; i++) {
      const bx = (((i * 59) % 100) / 100) * w;
      const by = (((i * 43) % 70) / 100) * h;
      const br = 10 + (i % 4) * 9;
      ctx.fillStyle = `rgba(255, 209, 102, ${0.12 + (i % 3) * 0.08})`;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#f8edeb';
    ctx.beginPath();
    ctx.roundRect(w * 0.34, h * 0.52, w * 0.28, h * 0.28, 12);
    ctx.fill();
    ctx.strokeStyle = '#f8edeb';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(w * 0.63, h * 0.66, 20, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 3;
    for (let s = 0; s < 3; s++) {
      const sx = w * (0.41 + s * 0.07);
      ctx.beginPath();
      ctx.moveTo(sx, h * 0.48);
      ctx.bezierCurveTo(sx - 12, h * 0.38, sx + 14, h * 0.32, sx, h * 0.22);
      ctx.stroke();
    }
  } else if (motif === 'fireworks') {
    const centers = [
      [w * 0.35, h * 0.36, '#ffd166'],
      [w * 0.68, h * 0.28, '#ff8fab'],
      [w * 0.54, h * 0.52, '#72efdd']
    ];
    for (const [cx, cy, col] of centers) {
      ctx.strokeStyle = col;
      ctx.lineWidth = 2;
      for (let r = 0; r < 18; r++) {
        const ang = (r / 18) * Math.PI * 2;
        const len = 28 + (r % 3) * 14;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ang) * 6, cy + Math.sin(ang) * 6);
        ctx.lineTo(cx + Math.cos(ang) * len, cy + Math.sin(ang) * len);
        ctx.stroke();
      }
    }
  } else {
    const cg = ctx.createRadialGradient(w * 0.5, h * 0.48, 8, w * 0.5, h * 0.48, w * 0.42);
    cg.addColorStop(0, accent);
    cg.addColorStop(0.35, 'rgba(255,255,255,0.2)');
    cg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.48, w * 0.42, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.strokeStyle = accent;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(w * 0.32, h * 0.42, w * 0.36, h * 0.32, 10);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(w * 0.5, h * 0.42);
    ctx.lineTo(w * 0.5, h * 0.74);
    ctx.moveTo(w * 0.32, h * 0.57);
    ctx.lineTo(w * 0.68, h * 0.57);
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 24; i++) {
    const fx = (((i * 89 + 17) % 100) / 100) * w;
    const fy = (((i * 53 + 11) % 100) / 100) * h;
    ctx.beginPath();
    ctx.arc(fx, fy, 1.5 + (i % 3) * 0.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function compressImageToDataUrl(imgElement, maxSide = 768) {
  const w = imgElement.naturalWidth || imgElement.width || 512;
  const h = imgElement.naturalHeight || imgElement.height || 512;
  const scale = Math.min(1, maxSide / Math.max(w, h));
  const cw = Math.max(1, Math.round(w * scale));
  const ch = Math.max(1, Math.round(h * scale));
  const c = document.createElement('canvas');
  c.width = cw;
  c.height = ch;
  c.getContext('2d').drawImage(imgElement, 0, 0, cw, ch);
  return c.toDataURL('image/jpeg', 0.88);
}

function loadImageFromUrl(url) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

function createPolaroidAsset({ image = null, memory = null, caption = '2026 圣诞回忆', date = 'DEC 2026' }) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 620;
  const ctx = canvas.getContext('2d');

  // Cream polaroid frame
  const paperGrad = ctx.createLinearGradient(0, 0, 512, 620);
  paperGrad.addColorStop(0, '#fffdf9');
  paperGrad.addColorStop(1, '#f4ede1');
  ctx.fillStyle = paperGrad;
  ctx.fillRect(0, 0, 512, 620);

  ctx.strokeStyle = 'rgba(212, 175, 55, 0.35)';
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, 496, 604);

  const pad = 28;
  const imgW = 512 - pad * 2;
  const imgH = 448;

  // Also capture a clean inner-photo dataURL for displaying inside this photo's Greeting Card!
  const thumbCanvas = document.createElement('canvas');
  thumbCanvas.width = 360;
  thumbCanvas.height = 360;
  const tctx = thumbCanvas.getContext('2d');

  ctx.save();
  ctx.beginPath();
  ctx.rect(pad, pad, imgW, imgH);
  ctx.clip();

  if (image) {
    const scale = Math.max(imgW / image.width, imgH / image.height);
    const dw = image.width * scale;
    const dh = image.height * scale;
    ctx.drawImage(image, pad + (imgW - dw) / 2, pad + (imgH - dh) / 2, dw, dh);

    const tScale = Math.max(360 / image.width, 360 / image.height);
    const tdw = image.width * tScale;
    const tdh = image.height * tScale;
    tctx.drawImage(image, (360 - tdw) / 2, (360 - tdh) / 2, tdw, tdh);
  } else if (memory) {
    const bg = ctx.createLinearGradient(pad, pad, pad, pad + imgH);
    bg.addColorStop(0, memory.palette[0]);
    bg.addColorStop(0.55, memory.palette[1]);
    bg.addColorStop(1, memory.palette[2]);
    ctx.fillStyle = bg;
    ctx.fillRect(pad, pad, imgW, imgH);
    ctx.translate(pad, pad);
    drawArtisticMotif(ctx, imgW, imgH, memory.motif, memory.accent);

    const tbg = tctx.createLinearGradient(0, 0, 0, 360);
    tbg.addColorStop(0, memory.palette[0]);
    tbg.addColorStop(0.55, memory.palette[1]);
    tbg.addColorStop(1, memory.palette[2]);
    tctx.fillStyle = tbg;
    tctx.fillRect(0, 0, 360, 360);
    drawArtisticMotif(tctx, 360, 360, memory.motif, memory.accent);
  }
  ctx.restore();

  ctx.strokeStyle = 'rgba(0, 0, 0, 0.14)';
  ctx.lineWidth = 2;
  ctx.strokeRect(pad, pad, imgW, imgH);

  ctx.fillStyle = '#2c2520';
  ctx.font = '600 28px "Noto Serif SC", "Songti SC", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(caption.slice(0, 14), 256, 536);

  ctx.fillStyle = '#9c8568';
  ctx.font = '500 16px "Cinzel", Georgia, serif';
  ctx.fillText(date, 256, 574);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;

  const photoDataUrl = thumbCanvas.toDataURL('image/jpeg', 0.88);
  return { texture, photoDataUrl };
}

export class PolaroidGallery {
  constructor() {
    this.group = new THREE.Group();
    this.cards = [];
    this.focusedIndex = -1;
    this.hoveredIndex = -1;
    this.mode = 'tree'; // 'tree' | 'nebula' | 'ring'
    this.cardGeometry = new THREE.BoxGeometry(1.48, 1.8, 0.035);
    this.backMaterial = new THREE.MeshStandardMaterial({
      color: 0xf5efe6,
      roughness: 0.75,
      metalness: 0.05
    });
    this.sideMaterial = new THREE.MeshStandardMaterial({
      color: 0xe6dccb,
      roughness: 0.65,
      metalness: 0.12
    });

    this._projVec = new THREE.Vector3();
    this._camDir = new THREE.Vector3();
    this._focusAnchor = new THREE.Vector3();
    this._lookMat = new THREE.Matrix4();
    this._lookQ = new THREE.Quaternion();
    this._targetEuler = new THREE.Euler();
    this._targetQ = new THREE.Quaternion();

    this._initDefaultMemories();
  }

  _initDefaultMemories() {
    DEFAULT_MEMORIES.forEach((memory, index) => {
      const { texture, photoDataUrl } = createPolaroidAsset({
        memory,
        caption: memory.caption,
        date: memory.date
      });
      this._createCardMesh({
        texture,
        photoDataUrl,
        caption: memory.caption,
        dateStr: memory.date,
        sourceMemory: memory,
        sourceImage: null,
        cardData: { ...memory.card },
        index,
        total: DEFAULT_MEMORIES.length
      });
    });
  }

  _createCardMesh({
    texture,
    photoDataUrl,
    caption,
    dateStr = 'DEC 2026',
    sourceMemory = null,
    sourceImage = null,
    cardData,
    index,
    total
  }) {
    const frontMat = new THREE.MeshStandardMaterial({
      map: texture,
      roughness: 0.42,
      metalness: 0.04,
      emissive: new THREE.Color(0x111111),
      emissiveIntensity: 0.22
    });
    const materials = [
      this.sideMaterial,
      this.sideMaterial,
      this.sideMaterial,
      this.sideMaterial,
      frontMat,
      this.backMaterial
    ];

    const mesh = new THREE.Mesh(this.cardGeometry, materials);
    mesh.userData = {
      type: 'polaroid',
      index,
      caption
    };

    const card = {
      mesh,
      index,
      caption,
      dateStr,
      sourceMemory,
      sourceImage,
      texture,
      photoDataUrl,
      cardData: {
        to: cardData?.to || '最珍贵的你',
        from: cardData?.from || '圣诞信使',
        message:
          cardData?.message ||
          `这张名为「${caption}」的冬日回忆里，藏着我对你最真挚的 2026 圣诞祝福：愿星光长明，岁岁常安！`
      },
      orbitAngle: (index / total) * Math.PI * 2,
      phaseOffset: index * 0.9,
      treePos: new THREE.Vector3(),
      nebulaPos: new THREE.Vector3(),
      ringPos: new THREE.Vector3(),
      targetPos: new THREE.Vector3(),
      targetScale: new THREE.Vector3(1, 1, 1)
    };

    this.cards.push(card);
    this.group.add(mesh);
    this._recomputeLayouts();
    mesh.position.copy(card.treePos);
  }

  _recomputeLayouts() {
    const total = this.cards.length;
    this.cards.forEach((card, i) => {
      card.index = i;
      card.mesh.userData.index = i;
      const frac = i / total;
      const angle = frac * Math.PI * 2;
      card.orbitAngle = angle;

      const h = -2.2 + ((i % 4) / 3) * 6.4;
      const r = 4.6 + (1 - (h + 2.5) / 8.5) * 1.6;
      card.treePos.set(Math.cos(angle) * r, h, Math.sin(angle) * r);

      const nr = 7.5 + (i % 3) * 2.4;
      const ny = -2.5 + ((i * 1.7) % 6.5);
      card.nebulaPos.set(Math.cos(angle * 1.4) * nr, ny, Math.sin(angle * 1.4) * nr);

      const rr = 6.2;
      card.ringPos.set(Math.cos(angle) * rr, 1.4 + Math.sin(angle * 2) * 0.45, Math.sin(angle) * rr);
    });
  }

  addUserPhoto(imgElement, caption = '专属圣诞回忆') {
    const now = new Date();
    const dateStr = `DEC ${String(now.getDate()).padStart(2, '0')} · 2026`;
    const { texture, photoDataUrl } = createPolaroidAsset({
      image: imgElement,
      caption,
      date: dateStr
    });

    const defaultCardData = {
      to: '最珍贵的你',
      from: '你的专属圣诞老人',
      message: `把这张「${caption}」挂在 2026 圣诞树上送给你。愿画面里的温暖永远定格，祝你圣诞快乐、万事胜意！`
    };

    const idx = this.cards.length;
    if (this.cards.length >= 16) {
      const replaceIdx = idx % this.cards.length;
      const target = this.cards[replaceIdx];
      target.texture.dispose();
      target.texture = texture;
      target.photoDataUrl = photoDataUrl;
      target.sourceImage = imgElement;
      target.sourceMemory = null;
      target.dateStr = dateStr;
      target.cardData = defaultCardData;
      target.mesh.material[4].map = texture;
      target.mesh.material[4].needsUpdate = true;
      target.caption = caption;
      target.mesh.userData.caption = caption;
      this.focusCard(replaceIdx, true);
      return target;
    } else {
      this._createCardMesh({
        texture,
        photoDataUrl,
        caption,
        dateStr,
        sourceImage: imgElement,
        sourceMemory: null,
        cardData: defaultCardData,
        index: idx,
        total: idx + 1
      });
      this.focusCard(this.cards.length - 1, true);
      return this.cards[this.cards.length - 1];
    }
  }

  _clearAllCards() {
    this.focusedIndex = -1;
    this.hoveredIndex = -1;
    this.cards.forEach((card) => {
      if (card.texture) card.texture.dispose();
      if (Array.isArray(card.mesh.material) && card.mesh.material[4]) {
        card.mesh.material[4].dispose();
      }
      this.group.remove(card.mesh);
    });
    this.cards = [];
  }

  // One-click batch replace: replaces the entire Polaroid wall with all selected user photos!
  replaceAllPhotos(items) {
    if (!items || items.length === 0) return [];
    const batch = items.slice(0, 16);
    this._clearAllCards();

    const now = new Date();
    const dateStr = `DEC ${String(now.getDate()).padStart(2, '0')} · 2026`;

    batch.forEach(({ imgElement, caption }, i) => {
      const cleanCaption = caption || `圣诞回忆 ${i + 1}`;
      const { texture, photoDataUrl } = createPolaroidAsset({
        image: imgElement,
        caption: cleanCaption,
        date: dateStr
      });
      this._createCardMesh({
        texture,
        photoDataUrl,
        caption: cleanCaption,
        dateStr,
        sourceImage: imgElement,
        sourceMemory: null,
        cardData: {
          to: '最珍贵的你',
          from: '你的专属圣诞老人',
          message: `把这张「${cleanCaption}」挂在 2026 圣诞树上送给你。愿画面里的温暖永远定格，祝你圣诞快乐、万事胜意！`
        },
        index: i,
        total: batch.length
      });
    });

    this._recomputeLayouts();
    return this.cards;
  }

  // One-click batch add: appends multiple user photos at once (up to 16 total on tree)
  addBatchPhotos(items) {
    if (!items || items.length === 0) return [];
    const now = new Date();
    const dateStr = `DEC ${String(now.getDate()).padStart(2, '0')} · 2026`;
    const added = [];

    items.forEach(({ imgElement, caption }, offset) => {
      const cleanCaption = caption || `圣诞回忆 ${this.cards.length + 1}`;
      const { texture, photoDataUrl } = createPolaroidAsset({
        image: imgElement,
        caption: cleanCaption,
        date: dateStr
      });
      const defaultCardData = {
        to: '最珍贵的你',
        from: '你的专属圣诞老人',
        message: `把这张「${cleanCaption}」挂在 2026 圣诞树上送给你。愿画面里的温暖永远定格，祝你圣诞快乐、万事胜意！`
      };

      if (this.cards.length >= 16) {
        const replaceIdx = offset % this.cards.length;
        const target = this.cards[replaceIdx];
        if (target.texture) target.texture.dispose();
        target.texture = texture;
        target.photoDataUrl = photoDataUrl;
        target.sourceImage = imgElement;
        target.sourceMemory = null;
        target.dateStr = dateStr;
        target.cardData = defaultCardData;
        target.caption = cleanCaption;
        target.mesh.userData.caption = cleanCaption;
        target.mesh.material[4].map = texture;
        target.mesh.material[4].needsUpdate = true;
        added.push(target);
      } else {
        const idx = this.cards.length;
        this._createCardMesh({
          texture,
          photoDataUrl,
          caption: cleanCaption,
          dateStr,
          sourceImage: imgElement,
          sourceMemory: null,
          cardData: defaultCardData,
          index: idx,
          total: idx + 1
        });
        added.push(this.cards[this.cards.length - 1]);
      }
    });

    this._recomputeLayouts();
    return added;
  }

  resetDefaultPhotos() {
    this._clearAllCards();
    this._initDefaultMemories();
    return this.cards;
  }

  getPhotoCount() {
    return this.cards.length;
  }

  serializePhotos() {
    return this.cards.map((card) => {
      const memIdx = card.sourceMemory ? DEFAULT_MEMORIES.indexOf(card.sourceMemory) : -1;
      let imageDataUrl = null;
      if (card.sourceImage) {
        if (!card._cachedSaveUrl) {
          card._cachedSaveUrl = compressImageToDataUrl(card.sourceImage, 768);
        }
        imageDataUrl = card._cachedSaveUrl;
      }
      return {
        caption: card.caption,
        dateStr: card.dateStr || 'DEC 2026',
        memoryIndex: memIdx,
        imageDataUrl,
        cardData: {
          to: card.cardData.to,
          from: card.cardData.from,
          message: card.cardData.message
        }
      };
    });
  }

  async restorePhotos(savedPhotos) {
    if (!Array.isArray(savedPhotos) || savedPhotos.length === 0) return false;
    const batch = savedPhotos.slice(0, 16);

    // Preload all custom images in parallel before swapping scene meshes
    const loadedImgs = await Promise.all(
      batch.map((item) => (item.imageDataUrl ? loadImageFromUrl(item.imageDataUrl) : Promise.resolve(null)))
    );

    this._clearAllCards();

    batch.forEach((item, i) => {
      const img = loadedImgs[i];
      const mem =
        !img && item.memoryIndex >= 0 && item.memoryIndex < DEFAULT_MEMORIES.length
          ? DEFAULT_MEMORIES[item.memoryIndex]
          : !img
            ? DEFAULT_MEMORIES[i % DEFAULT_MEMORIES.length]
            : null;
      const caption = (item.caption || mem?.caption || `圣诞回忆 ${i + 1}`).slice(0, 14);
      const dateStr = item.dateStr || mem?.date || 'DEC 2026';

      const { texture, photoDataUrl } = createPolaroidAsset({
        image: img,
        memory: mem,
        caption,
        date: dateStr
      });

      this._createCardMesh({
        texture,
        photoDataUrl,
        caption,
        dateStr,
        sourceImage: img,
        sourceMemory: mem,
        cardData: item.cardData || mem?.card,
        index: i,
        total: batch.length
      });

      if (img && item.imageDataUrl) {
        this.cards[this.cards.length - 1]._cachedSaveUrl = item.imageDataUrl;
      }
    });

    this._recomputeLayouts();
    return true;
  }

  replacePhoto(index, imgElement, caption) {
    const target = this.getCard(index);
    if (!target) return null;

    const now = new Date();
    const dateStr = `DEC ${String(now.getDate()).padStart(2, '0')} · 2026`;
    const nextCaption = caption || target.caption || '专属圣诞回忆';
    const { texture, photoDataUrl } = createPolaroidAsset({
      image: imgElement,
      caption: nextCaption,
      date: dateStr
    });

    if (target.texture) {
      target.texture.dispose();
    }
    target.texture = texture;
    target.photoDataUrl = photoDataUrl;
    target.sourceImage = imgElement;
    target.sourceMemory = null;
    target._cachedSaveUrl = null;
    target.dateStr = dateStr;
    target.caption = nextCaption;
    target.mesh.userData.caption = nextCaption;
    target.mesh.material[4].map = texture;
    target.mesh.material[4].needsUpdate = true;

    return target;
  }

  renamePhoto(index, newCaption) {
    const target = this.getCard(index);
    if (!target) return null;

    const cleanCaption = (newCaption || '').trim().slice(0, 14) || '专属圣诞回忆';
    if (cleanCaption === target.caption) return target;

    const { texture } = createPolaroidAsset({
      image: target.sourceImage || null,
      memory: target.sourceMemory || null,
      caption: cleanCaption,
      date: target.dateStr || 'DEC 2026'
    });

    if (target.texture) {
      target.texture.dispose();
    }
    target.texture = texture;
    target.caption = cleanCaption;
    target.mesh.userData.caption = cleanCaption;
    target.mesh.material[4].map = texture;
    target.mesh.material[4].needsUpdate = true;

    return target;
  }

  setMode(mode) {
    this.mode = mode;
    if (mode !== 'ring' && this.focusedIndex >= 0) {
      this.focusedIndex = -1;
    }
  }

  setHovered(index) {
    this.hoveredIndex = index;
  }

  // Exact spatial picker: raycast first, then nearest visible front-of-camera card to NDC cursor!
  pickCardAtNDC(ndc, camera, raycaster, maxScreenDist = 0.34) {
    if (this.cards.length === 0) return -1;

    // 1. Direct raycast hit on Polaroid 3D mesh (highest priority!)
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObjects(this.getInteractiveMeshes(), false);
    if (hits.length > 0) {
      return hits[0].object.userData.index;
    }

    // 2. Magnetic screen-space nearest visible card (so pinching a moving floating card is effortless!)
    let bestIdx = -1;
    let bestScore = Infinity;

    for (let i = 0; i < this.cards.length; i++) {
      const mesh = this.cards[i].mesh;
      this._projVec.copy(mesh.position).project(camera);
      // Skip cards behind camera
      if (this._projVec.z < -1 || this._projVec.z > 1) continue;

      const dist2D = Math.hypot(this._projVec.x - ndc.x, this._projVec.y - ndc.y);
      if (dist2D <= maxScreenDist) {
        // Favor cards both closer to the hand cursor AND closer to the front camera
        const depthBias = (this._projVec.z + 1) * 0.08;
        const score = dist2D + depthBias;
        if (score < bestScore) {
          bestScore = score;
          bestIdx = i;
        }
      }
    }
    return bestIdx;
  }

  focusCard(index, forceOpen = false) {
    if (index < 0 || index >= this.cards.length) {
      this.focusedIndex = -1;
      return null;
    }
    if (!forceOpen && this.focusedIndex === index) {
      this.focusedIndex = -1;
      return null;
    }
    this.focusedIndex = index;
    return this.cards[index];
  }

  clearFocus() {
    this.focusedIndex = -1;
  }

  getCard(index) {
    return index >= 0 && index < this.cards.length ? this.cards[index] : null;
  }

  getFocusedCard() {
    return this.getCard(this.focusedIndex);
  }

  updateCardBlessing(index, partial) {
    const card = this.getCard(index);
    if (!card) return;
    card.cardData = { ...card.cardData, ...partial };
  }

  getInteractiveMeshes() {
    return this.cards.map((c) => c.mesh);
  }

  update(time, dt, camera) {
    const lerpSpeed = Math.min(1, dt * 4.8);
    const orbitSpeed = this.mode === 'ring' ? 0.12 : 0.085;

    camera.getWorldDirection(this._camDir);
    this._focusAnchor.copy(camera.position).addScaledVector(this._camDir, 5.8);

    this.cards.forEach((card, i) => {
      const isFocused = i === this.focusedIndex;
      const isHovered = i === this.hoveredIndex && !isFocused;
      const frontMat = card.mesh.material[4];

      // Subtle warm golden hover glow so user clearly sees which card their hand aims at
      if (isHovered) {
        frontMat.emissive.setHex(0x6b4f1d);
        frontMat.emissiveIntensity = 0.52;
      } else if (isFocused) {
        frontMat.emissive.setHex(0x1f1910);
        frontMat.emissiveIntensity = 0.25;
      } else {
        frontMat.emissive.setHex(0x111111);
        frontMat.emissiveIntensity = 0.2;
      }

      if (isFocused) {
        card.targetPos.copy(this._focusAnchor);
        card.targetScale.setScalar(1.65);
        card.mesh.position.lerp(card.targetPos, Math.min(1, dt * 7.2));
        card.mesh.scale.lerp(card.targetScale, Math.min(1, dt * 7.2));

        this._lookMat.lookAt(camera.position, card.mesh.position, camera.up);
        this._lookQ.setFromRotationMatrix(this._lookMat);
        card.mesh.quaternion.slerp(this._lookQ, Math.min(1, dt * 8.0));
      } else {
        const base =
          this.mode === 'nebula'
            ? card.nebulaPos
            : this.mode === 'ring'
              ? card.ringPos
              : card.treePos;

        const rotAngle = time * orbitSpeed;
        const cosA = Math.cos(rotAngle);
        const sinA = Math.sin(rotAngle);
        const rx = base.x * cosA - base.z * sinA;
        const rz = base.x * sinA + base.z * cosA;
        const bobY = Math.sin(time * 1.15 + card.phaseOffset) * 0.22;

        card.targetPos.set(rx, base.y + bobY, rz);
        const baseSc = this.mode === 'ring' ? 1.18 : this.mode === 'nebula' ? 0.96 : 0.78;
        card.targetScale.setScalar(isHovered ? baseSc * 1.24 : baseSc);

        card.mesh.position.lerp(card.targetPos, lerpSpeed);
        card.mesh.scale.lerp(card.targetScale, Math.min(1, dt * 8.5));

        const outwardAngle = Math.atan2(card.mesh.position.x, card.mesh.position.z);
        this._targetEuler.set(
          Math.sin(time * 0.7 + card.phaseOffset) * 0.08,
          outwardAngle,
          Math.cos(time * 0.6 + card.phaseOffset) * 0.06
        );
        this._targetQ.setFromEuler(this._targetEuler);
        card.mesh.quaternion.slerp(this._targetQ, lerpSpeed);
      }
    });
  }
}
