// Optimized AI Webcam Hand Gesture Controller (MediaPipe Tasks Vision)
// Key smoothness optimizations:
// - Lightweight 256x192@20fps webcam capture + 60ms (~16Hz) inference throttle
//   so MediaPipe never starves Three.js 60fps WebGL rendering
// - EMA low-pass filtering on hand center eliminates raw landmark jitter
// - Frame-rate-independent velocity signaling + hand-presence callback

const HAND_CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17]
];

const DETECT_INTERVAL_MS = 58; // ~17Hz inference leaves ample GPU headroom for 60fps 3D scene

export class GestureController {
  constructor({ videoEl, canvasEl, onGesture, onMove, onHandPresence, onStatus }) {
    this.videoEl = videoEl;
    this.canvasEl = canvasEl;
    this.ctx = canvasEl.getContext('2d');
    this.onGesture = onGesture;
    this.onMove = onMove;
    this.onHandPresence = onHandPresence;
    this.onStatus = onStatus;

    this.active = false;
    this.handLandmarker = null;
    this.stream = null;
    this.rafId = null;
    this.lastVideoTime = -1;
    this.lastDetectMs = 0;

    this.lastGesture = null;
    this.gestureStableCount = 0;
    this.lastTriggerTime = 0;

    // Smoothed hand tracking state
    this.smoothedPos = null;
    this.prevSmoothedPos = null;
    this.handPresent = false;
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
      numHands: 1,
      minHandDetectionConfidence: 0.55,
      minHandPresenceConfidence: 0.55,
      minTrackingConfidence: 0.55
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
        video: {
          width: { ideal: 256 },
          height: { ideal: 192 },
          frameRate: { ideal: 20, max: 24 },
          facingMode: 'user'
        },
        audio: false
      });
      this.videoEl.srcObject = this.stream;
      await this.videoEl.play();

      await this._loadModel();
      this.active = true;
      this.smoothedPos = null;
      this.prevSmoothedPos = null;
      this.lastDetectMs = 0;
      this.onStatus?.('AI 手势已就绪 · 轻挥即可旋转');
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
    this.smoothedPos = null;
    this.prevSmoothedPos = null;
    if (this.handPresent) {
      this.handPresent = false;
      this.onHandPresence?.(false);
    }
  }

  _dist(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y, (a.z || 0) - (b.z || 0));
  }

  _classifyGesture(lm) {
    const wrist = lm[0];
    const palmSize = Math.max(0.08, this._dist(wrist, lm[9]));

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

    this.ctx.strokeStyle = 'rgba(247, 216, 139, 0.85)';
    this.ctx.lineWidth = 2;
    this.ctx.beginPath();
    for (const [a, b] of HAND_CONNECTIONS) {
      this.ctx.moveTo((1 - lm[a].x) * w, lm[a].y * h);
      this.ctx.lineTo((1 - lm[b].x) * w, lm[b].y * h);
    }
    this.ctx.stroke();

    this.ctx.fillStyle = '#fff5d6';
    for (let i = 0; i < lm.length; i++) {
      const p = lm[i];
      this.ctx.beginPath();
      this.ctx.arc((1 - p.x) * w, p.y * h, i % 4 === 0 ? 3.2 : 2.0, 0, Math.PI * 2);
      this.ctx.fill();
    }
  }

  _loop() {
    if (!this.active) return;
    this.rafId = requestAnimationFrame(() => this._loop());

    const now = performance.now();
    if (now - this.lastDetectMs < DETECT_INTERVAL_MS) return;

    if (
      this.videoEl.readyState >= 2 &&
      this.handLandmarker &&
      this.videoEl.currentTime !== this.lastVideoTime
    ) {
      const dtSec = Math.max(0.025, Math.min(0.15, (now - this.lastDetectMs) / 1000));
      this.lastDetectMs = now;
      this.lastVideoTime = this.videoEl.currentTime;

      const result = this.handLandmarker.detectForVideo(this.videoEl, now);

      if (result.landmarks && result.landmarks.length > 0) {
        if (!this.handPresent) {
          this.handPresent = true;
          this.onHandPresence?.(true);
        }

        const lm = result.landmarks[0];
        this._drawLandmarks(lm);

        // Use average of wrist + middle MCP for ultra-stable palm center
        const rawX = 1 - (lm[0].x * 0.4 + lm[9].x * 0.6); // mirrored
        const rawY = lm[0].y * 0.4 + lm[9].y * 0.6;

        if (!this.smoothedPos) {
          this.smoothedPos = { x: rawX, y: rawY };
          this.prevSmoothedPos = { x: rawX, y: rawY };
        } else {
          // Exponential smoothing removes MediaPipe micro-jitter
          const alpha = 0.36;
          this.smoothedPos.x += (rawX - this.smoothedPos.x) * alpha;
          this.smoothedPos.y += (rawY - this.smoothedPos.y) * alpha;

          // Normalize velocity by real elapsed dtSec so speed is smooth & consistent
          const vx = (this.smoothedPos.x - this.prevSmoothedPos.x) / dtSec;
          const vy = (this.smoothedPos.y - this.prevSmoothedPos.y) / dtSec;

          this.prevSmoothedPos.x = this.smoothedPos.x;
          this.prevSmoothedPos.y = this.smoothedPos.y;

          // Soft deadzone suppresses tiny idle tremor while keeping swipes super responsive
          const cleanVx = Math.abs(vx) > 0.03 ? vx : 0;
          const cleanVy = Math.abs(vy) > 0.03 ? vy : 0;

          this.onMove?.(
            Math.max(-3.2, Math.min(3.2, cleanVx * 2.1)),
            Math.max(-1.6, Math.min(1.6, cleanVy * 1.15))
          );
        }

        const gesture = this._classifyGesture(lm);
        if (gesture && gesture === this.lastGesture) {
          this.gestureStableCount++;
          // At ~17Hz detection, 4 consistent frames ≈ 230ms snappy gesture lock
          if (this.gestureStableCount === 4 && now - this.lastTriggerTime > 950) {
            this.lastTriggerTime = now;
            this.onGesture?.(gesture);
          }
        } else {
          this.lastGesture = gesture;
          this.gestureStableCount = 0;
        }
      } else {
        this.ctx.clearRect(0, 0, this.canvasEl.width, this.canvasEl.height);
        this.smoothedPos = null;
        this.prevSmoothedPos = null;
        if (this.handPresent) {
          this.handPresent = false;
          this.onHandPresence?.(false);
        }
      }
    }
  }
}
