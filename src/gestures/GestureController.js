// Optimized AI Webcam Hand Gesture Controller (MediaPipe Tasks Vision)
// Enhancements:
// 1. Symmetric left/right swipe velocity + gentle edge-zone continuous spin
//    so rotating left or right 360° feels equally responsive & effortless!
// 2. Real-time spatial hand cursor (midpoint of thumb & index tip) for exact
//    "pinch whichever Polaroid card you point at" picking!
// 3. Snappy pinch edge-trigger (2 frames ≈ 115ms) + lightweight ~17Hz inference

const HAND_CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17]
];

const DETECT_INTERVAL_MS = 56; // ~18Hz inference leaves full GPU budget for 60fps 3D scene

export class GestureController {
  constructor({ videoEl, canvasEl, onGesture, onMove, onCursor, onHandPresence, onStatus }) {
    this.videoEl = videoEl;
    this.canvasEl = canvasEl;
    this.ctx = canvasEl.getContext('2d');
    this.onGesture = onGesture;
    this.onMove = onMove;
    this.onCursor = onCursor;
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

    // Dedicated snappy pinch edge detector
    this.isPinching = false;
    this.pinchFrames = 0;
    this.lastPinchTriggerTime = 0;

    // Smoothed palm & aiming cursor coordinates
    this.smoothedPalm = null;
    this.prevSmoothedPalm = null;
    this.smoothedCursor = null;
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
      minHandDetectionConfidence: 0.5,
      minHandPresenceConfidence: 0.5,
      minTrackingConfidence: 0.5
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
      this.smoothedPalm = null;
      this.prevSmoothedPalm = null;
      this.smoothedCursor = null;
      this.isPinching = false;
      this.pinchFrames = 0;
      this.lastDetectMs = 0;
      this.onStatus?.('AI 手势已就绪 · 指向卡片捏合');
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
    this.smoothedPalm = null;
    this.prevSmoothedPalm = null;
    this.smoothedCursor = null;
    this.isPinching = false;
    this.pinchFrames = 0;
    this.onCursor?.({ visible: false, x: 0.5, y: 0.5, pinching: false });
    if (this.handPresent) {
      this.handPresent = false;
      this.onHandPresence?.(false);
    }
  }

  _dist(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y, (a.z || 0) - (b.z || 0));
  }

  _getPinchState(lm) {
    const wrist = lm[0];
    const palmSize = Math.max(0.08, this._dist(wrist, lm[9]));
    const pinchRatio = this._dist(lm[4], lm[8]) / palmSize;

    // Require at least middle or ring finger extended (OK / pinch pose) so a ✊ Fist NEVER misfires!
    const middleExt = this._dist(lm[12], wrist) > this._dist(lm[10], wrist) * 1.12;
    const ringExt = this._dist(lm[16], wrist) > this._dist(lm[14], wrist) * 1.12;
    const pinkyExt = this._dist(lm[20], wrist) > this._dist(lm[18], wrist) * 1.12;
    const okSupportFingers = middleExt || ringExt || pinkyExt;

    if (!okSupportFingers) {
      return { aiming: false, pinching: false };
    }

    // Strict pinch threshold (0.27 to trigger, 0.35 hysteresis to hold) — eliminates accidental misfires
    const pinching = this.isPinching ? pinchRatio < 0.35 : pinchRatio < 0.27;
    // Show aiming ring ONLY when user intentionally brings thumb & index close into 👌 pinch-ready pose
    const aiming = pinching || pinchRatio < 0.48;

    return { aiming, pinching };
  }

  _classifyMacroGesture(lm) {
    const wrist = lm[0];
    const indexExt = this._dist(lm[8], wrist) > this._dist(lm[6], wrist) * 1.15;
    const middleExt = this._dist(lm[12], wrist) > this._dist(lm[10], wrist) * 1.15;
    const ringExt = this._dist(lm[16], wrist) > this._dist(lm[14], wrist) * 1.15;
    const pinkyExt = this._dist(lm[20], wrist) > this._dist(lm[18], wrist) * 1.15;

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

  _drawLandmarks(lm, isPinching) {
    const w = this.canvasEl.width;
    const h = this.canvasEl.height;
    this.ctx.clearRect(0, 0, w, h);

    this.ctx.strokeStyle = isPinching ? 'rgba(255, 232, 130, 0.95)' : 'rgba(247, 216, 139, 0.8)';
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
      this.ctx.arc((1 - p.x) * w, p.y * h, i === 4 || i === 8 ? 3.8 : 2.0, 0, Math.PI * 2);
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
        const { aiming: pinchAiming, pinching: pinchNow } = this._getPinchState(lm);
        this._drawLandmarks(lm, pinchNow);

        // 1. Aiming cursor from index-thumb midpoint — ONLY visible when hand is in 👌 pinch/OK pose!
        const rawCurX = 1 - (lm[4].x + lm[8].x) * 0.5;
        const rawCurY = (lm[4].y + lm[8].y) * 0.5;
        const mappedCurX = Math.max(0, Math.min(1, (rawCurX - 0.12) / 0.76));
        const mappedCurY = Math.max(0, Math.min(1, (rawCurY - 0.1) / 0.78));

        if (!this.smoothedCursor) {
          this.smoothedCursor = { x: mappedCurX, y: mappedCurY };
        } else {
          this.smoothedCursor.x += (mappedCurX - this.smoothedCursor.x) * 0.48;
          this.smoothedCursor.y += (mappedCurY - this.smoothedCursor.y) * 0.48;
        }

        // Hide reticle completely during fist, open-palm rotation, peace, or idle hand!
        this.onCursor?.({
          visible: pinchAiming,
          x: this.smoothedCursor.x,
          y: this.smoothedCursor.y,
          pinching: pinchNow
        });

        // 2. Deliberate pinch trigger: requires 3 steady frames (~170ms) + 900ms cooldown
        if (pinchNow) {
          this.pinchFrames++;
          if (!this.isPinching && this.pinchFrames >= 3 && now - this.lastPinchTriggerTime > 900) {
            this.isPinching = true;
            this.lastPinchTriggerTime = now;
            this.onGesture?.('pinch', {
              x: this.smoothedCursor.x,
              y: this.smoothedCursor.y
            });
          }
        } else {
          this.pinchFrames = 0;
          this.isPinching = false;
        }

        // 3. Symmetric Left/Right Swipe + Gentle Edge-Zone Continuous Spin
        const rawPalmX = 1 - (lm[0].x * 0.4 + lm[9].x * 0.6);
        const rawPalmY = lm[0].y * 0.4 + lm[9].y * 0.6;

        if (!this.smoothedPalm) {
          this.smoothedPalm = { x: rawPalmX, y: rawPalmY };
          this.prevSmoothedPalm = { x: rawPalmX, y: rawPalmY };
        } else {
          // Snappy EMA (0.54) so left/right flicks register immediately without mushy lag
          const alpha = 0.54;
          this.smoothedPalm.x += (rawPalmX - this.smoothedPalm.x) * alpha;
          this.smoothedPalm.y += (rawPalmY - this.smoothedPalm.y) * alpha;

          const vx = (this.smoothedPalm.x - this.prevSmoothedPalm.x) / dtSec;
          const vy = (this.smoothedPalm.y - this.prevSmoothedPalm.y) / dtSec;
          this.prevSmoothedPalm.x = this.smoothedPalm.x;
          this.prevSmoothedPalm.y = this.smoothedPalm.y;

          // Pause orbit spinning while aiming/pinching a card so targeting stays rock-steady
          if (!pinchAiming) {
            const swipeVx = Math.abs(vx) > 0.018 ? vx * 3.8 : 0;
            const swipeVy = Math.abs(vy) > 0.025 ? vy * 1.45 : 0;

            let edgeVx = 0;
            if (this.smoothedPalm.x < 0.25) {
              edgeVx = -((0.25 - this.smoothedPalm.x) / 0.25) * 1.55;
            } else if (this.smoothedPalm.x > 0.75) {
              edgeVx = ((this.smoothedPalm.x - 0.75) / 0.25) * 1.55;
            }

            const totalVx = Math.max(-6.8, Math.min(6.8, swipeVx + edgeVx));
            const totalVy = Math.max(-2.2, Math.min(2.2, swipeVy));
            this.onMove?.(totalVx, totalVy);
          }
        }

        // 4. Macro gestures (fist / palm / peace) when not pinching
        if (!pinchNow && !pinchAiming) {
          const macro = this._classifyMacroGesture(lm);
          if (macro && macro === this.lastGesture) {
            this.gestureStableCount++;
            if (this.gestureStableCount === 4 && now - this.lastTriggerTime > 950) {
              this.lastTriggerTime = now;
              this.onGesture?.(macro, {
                x: this.smoothedCursor.x,
                y: this.smoothedCursor.y
              });
            }
          } else {
            this.lastGesture = macro;
            this.gestureStableCount = 0;
          }
        } else {
          this.lastGesture = null;
          this.gestureStableCount = 0;
        }
      } else {
        this.ctx.clearRect(0, 0, this.canvasEl.width, this.canvasEl.height);
        this.smoothedPalm = null;
        this.prevSmoothedPalm = null;
        this.smoothedCursor = null;
        this.isPinching = false;
        this.pinchFrames = 0;
        this.onCursor?.({ visible: false, x: 0.5, y: 0.5, pinching: false });
        if (this.handPresent) {
          this.handPresent = false;
          this.onHandPresence?.(false);
        }
      }
    }
  }
}
