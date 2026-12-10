// AI Webcam Hand Gesture Controller using MediaPipe Tasks Vision (dynamically loaded on demand)
// Gestures:
// ✊ Fist  -> Assemble 3D Christmas Tree
// 🖐️ Palm  -> Explode into Star Nebula
// 👌 Pinch -> Focus / Cycle Polaroid Memories
// ✌️ Peace -> Open / Toggle Christmas Greeting Card
// Hand X/Y movement -> Orbit 3D Scene

const HAND_CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17]
];

export class GestureController {
  constructor({ videoEl, canvasEl, onGesture, onMove, onStatus }) {
    this.videoEl = videoEl;
    this.canvasEl = canvasEl;
    this.ctx = canvasEl.getContext('2d');
    this.onGesture = onGesture;
    this.onMove = onMove;
    this.onStatus = onStatus;

    this.active = false;
    this.handLandmarker = null;
    this.stream = null;
    this.rafId = null;
    this.lastVideoTime = -1;

    this.lastGesture = null;
    this.gestureStableCount = 0;
    this.lastTriggerTime = 0;
    this.prevCenter = null;
  }

  async _loadModel() {
    if (this.handLandmarker) return;
    this.onStatus?.('正在加载 AI 手势模型...');
    const visionModule = await import(
      /* @vite-ignore */
      'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs'
    );
    const { FilesetResolver, HandLandmarker } = visionModule;
    const fileset = await FilesetResolver.forVisionTasks(
      'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm'
    );
    this.handLandmarker = await HandLandmarker.createFromOptions(fileset, {
      baseOptions: {
        modelAssetPath:
          'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
        delegate: 'GPU'
      },
      runningMode: 'VIDEO',
      numHands: 1
    });
  }

  async start() {
    if (this.active) return true;
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('当前浏览器不支持摄像头访问');
      }
      this.onStatus?.('请求摄像头权限...');
      this.stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 320, height: 240, facingMode: 'user' },
        audio: false
      });
      this.videoEl.srcObject = this.stream;
      await this.videoEl.play();

      await this._loadModel();
      this.active = true;
      this.prevCenter = null;
      this.onStatus?.('AI 手势已就绪 · 挥手试试');
      this._loop();
      return true;
    } catch (err) {
      this.stop();
      const msg =
        err?.name === 'NotAllowedError'
          ? '未获得摄像头权限，可继续使用鼠标/触控交互'
          : `手势启动失败：${err?.message || '请检查网络或摄像头'}`;
      this.onStatus?.(msg, true);
      return false;
    }
  }

  stop() {
    this.active = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
    if (this.videoEl) {
      this.videoEl.srcObject = null;
    }
    if (this.ctx) {
      this.ctx.clearRect(0, 0, this.canvasEl.width, this.canvasEl.height);
    }
    this.prevCenter = null;
  }

  _dist(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y, (a.z || 0) - (b.z || 0));
  }

  _classifyGesture(lm) {
    const wrist = lm[0];
    const palmSize = Math.max(0.08, this._dist(wrist, lm[9]));

    // Finger extended checks (tip farther from wrist than PIP joint)
    const indexExt = this._dist(lm[8], wrist) > this._dist(lm[6], wrist) * 1.15;
    const middleExt = this._dist(lm[12], wrist) > this._dist(lm[10], wrist) * 1.15;
    const ringExt = this._dist(lm[16], wrist) > this._dist(lm[14], wrist) * 1.15;
    const pinkyExt = this._dist(lm[20], wrist) > this._dist(lm[18], wrist) * 1.15;

    const pinchDist = this._dist(lm[4], lm[8]) / palmSize;
    if (pinchDist < 0.34 && (middleExt || ringExt)) {
      return 'pinch';
    }
    if (indexExt && middleExt && !ringExt && !pinkyExt) {
      return 'peace';
    }
    if (indexExt && middleExt && ringExt && pinkyExt) {
      return 'palm';
    }
    if (!indexExt && !middleExt && !ringExt && !pinkyExt) {
      return 'fist';
    }
    return null;
  }

  _drawLandmarks(lm) {
    const w = this.canvasEl.width;
    const h = this.canvasEl.height;
    this.ctx.clearRect(0, 0, w, h);

    // Mirror X to match mirrored video preview
    this.ctx.strokeStyle = 'rgba(247, 216, 139, 0.85)';
    this.ctx.lineWidth = 2;
    for (const [a, b] of HAND_CONNECTIONS) {
      this.ctx.beginPath();
      this.ctx.moveTo((1 - lm[a].x) * w, lm[a].y * h);
      this.ctx.lineTo((1 - lm[b].x) * w, lm[b].y * h);
      this.ctx.stroke();
    }

    this.ctx.fillStyle = '#fff5d6';
    for (let i = 0; i < lm.length; i++) {
      const p = lm[i];
      this.ctx.beginPath();
      this.ctx.arc((1 - p.x) * w, p.y * h, i % 4 === 0 ? 3.5 : 2.2, 0, Math.PI * 2);
      this.ctx.fill();
    }
  }

  _loop() {
    if (!this.active) return;
    this.rafId = requestAnimationFrame(() => this._loop());

    if (
      this.videoEl.readyState >= 2 &&
      this.handLandmarker &&
      this.videoEl.currentTime !== this.lastVideoTime
    ) {
      this.lastVideoTime = this.videoEl.currentTime;
      const result = this.handLandmarker.detectForVideo(this.videoEl, performance.now());

      if (result.landmarks && result.landmarks.length > 0) {
        const lm = result.landmarks[0];
        this._drawLandmarks(lm);

        // Smooth hand motion -> 3D camera orbit
        const centerX = 1 - lm[9].x; // mirrored
        const centerY = lm[9].y;
        if (this.prevCenter) {
          const dx = (centerX - this.prevCenter.x) * 14;
          const dy = (centerY - this.prevCenter.y) * 10;
          if (Math.abs(dx) > 0.04 || Math.abs(dy) > 0.04) {
            this.onMove?.(Math.max(-1.6, Math.min(1.6, dx)), Math.max(-1.0, Math.min(1.0, dy)));
          }
        }
        this.prevCenter = { x: centerX, y: centerY };

        const gesture = this._classifyGesture(lm);
        if (gesture && gesture === this.lastGesture) {
          this.gestureStableCount++;
          const now = performance.now();
          if (this.gestureStableCount === 7 && now - this.lastTriggerTime > 900) {
            this.lastTriggerTime = now;
            this.onGesture?.(gesture);
          }
        } else {
          this.lastGesture = gesture;
          this.gestureStableCount = 0;
        }
      } else {
        this.ctx.clearRect(0, 0, this.canvasEl.width, this.canvasEl.height);
        this.prevCenter = null;
      }
    }
  }
}
