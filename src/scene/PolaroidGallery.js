import * as THREE from 'three';

const DEFAULT_MEMORIES = [
  {
    caption: '2026 初雪降临',
    date: 'DEC 2026',
    palette: ['#0f2027', '#203a43', '#2c5364'],
    accent: '#ffe49e',
    motif: 'snowCabin'
  },
  {
    caption: '星河与圣诞树',
    date: 'DEC 24',
    palette: ['#1a0b2e', '#3d155f', '#7a2c85'],
    accent: '#ffb3d1',
    motif: 'starTree'
  },
  {
    caption: '暖冬热红酒',
    date: 'WINTER NIGHT',
    palette: ['#2b0f14', '#5c1a24', '#9e2a2b'],
    accent: '#ffd166',
    motif: 'fireplace'
  },
  {
    caption: '极光下的愿望',
    date: 'NORTH POLE',
    palette: ['#04151f', '#0a3a52', '#1d7874'],
    accent: '#72efdd',
    motif: 'aurora'
  },
  {
    caption: '铃铛与礼盒',
    date: 'DEC 25',
    palette: ['#181c2e', '#2d3250', '#424769'],
    accent: '#f6b17a',
    motif: 'giftNight'
  },
  {
    caption: '漫天烟火迎新年',
    date: 'HELLO 2027',
    palette: ['#120c24', '#26174a', '#482673'],
    accent: '#ffda79',
    motif: 'fireworks'
  },
  {
    caption: '麋鹿雪橇信使',
    date: 'MAGIC EVE',
    palette: ['#0b132b', '#1c2541', '#3a506b'],
    accent: '#a8dadc',
    motif: 'moonSleigh'
  },
  {
    caption: '金色铃声常伴',
    date: 'MERRY XMAS',
    palette: ['#1b150e', '#3c2a1a', '#6b4726'],
    accent: '#ffe082',
    motif: 'bells'
  }
];

function drawArtisticMotif(ctx, w, h, motif, accent) {
  ctx.save();
  // Soft stars in sky
  for (let i = 0; i < 48; i++) {
    const sx = ((i * 73) % 100) / 100 * w;
    const sy = ((i * 37) % 62) / 100 * h;
    const sr = 0.8 + (i % 3) * 0.9;
    ctx.fillStyle = `rgba(255,255,255,${0.35 + (i % 5) * 0.13})`;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  if (motif === 'snowCabin') {
    // Glowing moon
    const mg = ctx.createRadialGradient(w * 0.76, h * 0.24, 5, w * 0.76, h * 0.24, 54);
    mg.addColorStop(0, '#fff9db');
    mg.addColorStop(0.4, 'rgba(255,235,170,0.45)');
    mg.addColorStop(1, 'rgba(255,235,170,0)');
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.arc(w * 0.76, h * 0.24, 54, 0, Math.PI * 2);
    ctx.fill();
    // Snowy hills
    ctx.fillStyle = 'rgba(225, 240, 255, 0.88)';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.78);
    ctx.quadraticCurveTo(w * 0.35, h * 0.66, w * 0.7, h * 0.77);
    ctx.quadraticCurveTo(w * 0.88, h * 0.82, w, h * 0.74);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();
    // Cozy cabin
    ctx.fillStyle = '#3a261d';
    ctx.fillRect(w * 0.35, h * 0.57, w * 0.28, h * 0.19);
    ctx.fillStyle = '#f8f9fa';
    ctx.beginPath();
    ctx.moveTo(w * 0.3, h * 0.58);
    ctx.lineTo(w * 0.49, h * 0.43);
    ctx.lineTo(w * 0.68, h * 0.58);
    ctx.closePath();
    ctx.fill();
    // Warm lit window
    ctx.fillStyle = '#ffd166';
    ctx.shadowColor = '#ffb703';
    ctx.shadowBlur = 18;
    ctx.fillRect(w * 0.44, h * 0.63, w * 0.1, h * 0.08);
    ctx.shadowBlur = 0;
  } else if (motif === 'starTree') {
    // Glowing mini particle tree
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
    // Star top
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
    // Pine silhouettes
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
    // Glowing bokeh lights & steaming mug silhouette
    for (let i = 0; i < 18; i++) {
      const bx = ((i * 59) % 100) / 100 * w;
      const by = ((i * 43) % 70) / 100 * h;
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
    // Steam swirls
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
    // Festive radiant gift / bells / crescent moon glow
    const cg = ctx.createRadialGradient(w * 0.5, h * 0.48, 8, w * 0.5, h * 0.48, w * 0.42);
    cg.addColorStop(0, accent);
    cg.addColorStop(0.35, 'rgba(255,255,255,0.2)');
    cg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.48, w * 0.42, 0, Math.PI * 2);
    ctx.fill();

    // Ribboned gift icon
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

  // Falling snow dots
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 24; i++) {
    const fx = ((i * 89 + 17) % 100) / 100 * w;
    const fy = ((i * 53 + 11) % 100) / 100 * h;
    ctx.beginPath();
    ctx.arc(fx, fy, 1.5 + (i % 3) * 0.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function createPolaroidTexture({ image = null, memory = null, caption = '2026 圣诞回忆', date = 'DEC 2026' }) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 620;
  const ctx = canvas.getContext('2d');

  // Cream polaroid frame with subtle warm paper tint
  const paperGrad = ctx.createLinearGradient(0, 0, 512, 620);
  paperGrad.addColorStop(0, '#fffdf9');
  paperGrad.addColorStop(1, '#f4ede1');
  ctx.fillStyle = paperGrad;
  ctx.fillRect(0, 0, 512, 620);

  // Subtle gold hairline border
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.35)';
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, 496, 604);

  // Photo viewport
  const pad = 28;
  const imgW = 512 - pad * 2;
  const imgH = 448;

  ctx.save();
  ctx.beginPath();
  ctx.rect(pad, pad, imgW, imgH);
  ctx.clip();

  if (image) {
    // Cover fit
    const scale = Math.max(imgW / image.width, imgH / image.height);
    const dw = image.width * scale;
    const dh = image.height * scale;
    ctx.drawImage(image, pad + (imgW - dw) / 2, pad + (imgH - dh) / 2, dw, dh);
  } else if (memory) {
    const bg = ctx.createLinearGradient(pad, pad, pad, pad + imgH);
    bg.addColorStop(0, memory.palette[0]);
    bg.addColorStop(0.55, memory.palette[1]);
    bg.addColorStop(1, memory.palette[2]);
    ctx.fillStyle = bg;
    ctx.fillRect(pad, pad, imgW, imgH);
    ctx.translate(pad, pad);
    drawArtisticMotif(ctx, imgW, imgH, memory.motif, memory.accent);
  }
  ctx.restore();

  // Inner subtle photo shadow border
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.14)';
  ctx.lineWidth = 2;
  ctx.strokeRect(pad, pad, imgW, imgH);

  // Caption text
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
  return texture;
}

export class PolaroidGallery {
  constructor() {
    this.group = new THREE.Group();
    this.cards = [];
    this.focusedIndex = -1;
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

    this._initDefaultMemories();
  }

  _initDefaultMemories() {
    DEFAULT_MEMORIES.forEach((memory, index) => {
      const texture = createPolaroidTexture({
        memory,
        caption: memory.caption,
        date: memory.date
      });
      this._createCardMesh(texture, memory.caption, index, DEFAULT_MEMORIES.length);
    });
  }

  _createCardMesh(texture, caption, index, total) {
    const frontMat = new THREE.MeshStandardMaterial({
      map: texture,
      roughness: 0.42,
      metalness: 0.04,
      emissive: new THREE.Color(0x111111),
      emissiveIntensity: 0.25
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
      texture,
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

      // Tree orbit positions (spiraling gently around the tree)
      const h = -2.2 + ((i % 4) / 3) * 6.4;
      const r = 4.6 + (1 - (h + 2.5) / 8.5) * 1.6;
      card.treePos.set(Math.cos(angle) * r, h, Math.sin(angle) * r);

      // Nebula scattered positions
      const nr = 7.5 + (i % 3) * 2.4;
      const ny = -2.5 + ((i * 1.7) % 6.5);
      card.nebulaPos.set(Math.cos(angle * 1.4) * nr, ny, Math.sin(angle * 1.4) * nr);

      // Gallery Ring positions (clean exhibition circle facing outward)
      const rr = 6.2;
      card.ringPos.set(Math.cos(angle) * rr, 1.4 + Math.sin(angle * 2) * 0.45, Math.sin(angle) * rr);
    });
  }

  addUserPhoto(imgElement, caption = '专属圣诞回忆') {
    const now = new Date();
    const dateStr = `DEC ${String(now.getDate()).padStart(2, '0')} · 2026`;
    const texture = createPolaroidTexture({
      image: imgElement,
      caption,
      date: dateStr
    });
    const idx = this.cards.length;
    // Replace oldest default card if we already have >= 12 to keep orbit uncluttered
    if (this.cards.length >= 12) {
      const replaceIdx = idx % DEFAULT_MEMORIES.length;
      const target = this.cards[replaceIdx];
      target.texture.dispose();
      target.texture = texture;
      target.mesh.material[4].map = texture;
      target.mesh.material[4].needsUpdate = true;
      target.caption = caption;
      target.mesh.userData.caption = caption;
      this.focusCard(replaceIdx);
      return replaceIdx;
    } else {
      this._createCardMesh(texture, caption, idx, idx + 1);
      this.focusCard(this.cards.length - 1);
      return this.cards.length - 1;
    }
  }

  setMode(mode) {
    this.mode = mode;
    if (mode !== 'ring' && this.focusedIndex >= 0) {
      this.focusedIndex = -1;
    }
  }

  focusCard(index) {
    if (index < 0 || index >= this.cards.length) {
      this.focusedIndex = -1;
      return;
    }
    this.focusedIndex = this.focusedIndex === index ? -1 : index;
  }

  cycleFocus() {
    if (this.cards.length === 0) return;
    this.focusedIndex = (this.focusedIndex + 1) % this.cards.length;
    return this.cards[this.focusedIndex].caption;
  }

  clearFocus() {
    this.focusedIndex = -1;
  }

  getInteractiveMeshes() {
    return this.cards.map((c) => c.mesh);
  }

  update(time, dt, camera) {
    const lerpSpeed = Math.min(1, dt * 4.5);
    const orbitSpeed = this.mode === 'ring' ? 0.14 : 0.1;

    // Camera front vector for focused card placement
    const camDir = new THREE.Vector3();
    camera.getWorldDirection(camDir);
    const focusAnchor = camera.position.clone().add(camDir.multiplyScalar(5.8));

    this.cards.forEach((card, i) => {
      const isFocused = i === this.focusedIndex;

      if (isFocused) {
        card.targetPos.copy(focusAnchor);
        card.targetScale.setScalar(1.65);
        card.mesh.position.lerp(card.targetPos, Math.min(1, dt * 6.5));
        card.mesh.scale.lerp(card.targetScale, Math.min(1, dt * 6.5));
        // Face camera smoothly
        const lookQ = new THREE.Quaternion();
        const m = new THREE.Matrix4().lookAt(camera.position, card.mesh.position, camera.up);
        lookQ.setFromRotationMatrix(m);
        card.mesh.quaternion.slerp(lookQ, Math.min(1, dt * 7.5));
      } else {
        const base =
          this.mode === 'nebula'
            ? card.nebulaPos
            : this.mode === 'ring'
              ? card.ringPos
              : card.treePos;

        // Rotate base position slowly around Y axis
        const rotAngle = time * orbitSpeed;
        const cosA = Math.cos(rotAngle);
        const sinA = Math.sin(rotAngle);
        const rx = base.x * cosA - base.z * sinA;
        const rz = base.x * sinA + base.z * cosA;
        const bobY = Math.sin(time * 1.15 + card.phaseOffset) * 0.22;

        card.targetPos.set(rx, base.y + bobY, rz);
        const targetSc = this.mode === 'ring' ? 1.18 : this.mode === 'nebula' ? 0.96 : 0.78;
        card.targetScale.setScalar(targetSc);

        card.mesh.position.lerp(card.targetPos, lerpSpeed);
        card.mesh.scale.lerp(card.targetScale, lerpSpeed);

        // Gently face outward from Y axis with subtle artistic tilt
        const outwardAngle = Math.atan2(card.mesh.position.x, card.mesh.position.z);
        const targetEuler = new THREE.Euler(
          Math.sin(time * 0.7 + card.phaseOffset) * 0.08,
          outwardAngle,
          Math.cos(time * 0.6 + card.phaseOffset) * 0.06
        );
        const targetQ = new THREE.Quaternion().setFromEuler(targetEuler);
        card.mesh.quaternion.slerp(targetQ, lerpSpeed);
      }
    });
  }
}
