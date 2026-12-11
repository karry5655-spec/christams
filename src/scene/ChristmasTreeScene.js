import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { THEMES } from '../themes.js';
import { PolaroidGallery } from './PolaroidGallery.js';

const TREE_PARTICLE_COUNT = 15500;
const SNOW_COUNT = 1400;
const ORNAMENT_SPHERE_COUNT = 180;
const ORNAMENT_CRYSTAL_COUNT = 100;

const particleVertexShader = /* glsl */ `
  attribute vec3 aNebulaPos;
  attribute vec3 aRingPos;
  attribute float aSize;
  attribute float aPhase;
  attribute float aColorMix;
  attribute float aRole; // 0 = foliage, 1 = garland ribbon, 2 = fairy halo

  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uNebulaWeight;
  uniform float uRingWeight;
  uniform float uAudioEnergy;
  uniform vec3 uPointerPos;
  uniform float uPointerActive;
  uniform vec3 uColorPrimary;
  uniform vec3 uColorSecondary;
  uniform vec3 uColorAccent;
  uniform vec3 uColorHighlight;

  varying vec3 vColor;
  varying float vAlpha;
  varying float vTwinkle;

  mat2 rot2d(float a) {
    float c = cos(a);
    float s = sin(a);
    return mat2(c, -s, s, c);
  }

  void main() {
    float treeWeight = max(0.0, 1.0 - uNebulaWeight - uRingWeight);
    vec3 pos = position * treeWeight + aNebulaPos * uNebulaWeight + aRingPos * uRingWeight;

    // Cinematic swirl vortex during morph transition
    float transitionIntensity = sin(clamp(uNebulaWeight + uRingWeight, 0.0, 1.0) * 3.1415926);
    float swirlAngle = transitionIntensity * (2.2 + pos.y * 0.22);
    pos.xz = rot2d(swirlAngle) * pos.xz;

    // Gentle living breath and floating motion
    float breath = sin(uTime * 1.3 + aPhase) * 0.06;
    if (aRole > 1.5) {
      // Rising fairy fireflies
      pos.y += sin(uTime * 0.8 + aPhase) * 0.45;
      pos.xz = rot2d(uTime * 0.12 + aPhase * 0.1) * pos.xz;
    } else {
      pos.x += cos(uTime * 0.9 + aPhase) * (0.04 + uNebulaWeight * 0.25);
      pos.y += breath * (1.0 + uNebulaWeight * 3.0);
      pos.z += sin(uTime * 0.85 + aPhase) * (0.04 + uNebulaWeight * 0.25);
    }

    // Interactive pointer stardust ripple
    if (uPointerActive > 0.01) {
      vec3 diff = pos - uPointerPos;
      float dist = length(diff);
      float radius = 2.6;
      if (dist < radius && dist > 0.001) {
        float push = (1.0 - dist / radius);
        push = push * push * 1.15 * uPointerActive;
        pos += normalize(diff) * push;
      }
    }

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float twinkle = 0.52 + 0.48 * sin(uTime * (2.4 + mod(aPhase, 3.0)) + aPhase * 6.28);
    float beatBoost = 1.0 + uAudioEnergy * (aRole > 0.5 ? 0.35 : 0.14);

    float sizeAtten = (86.0 / max(1.0, -mvPosition.z));
    gl_PointSize = clamp(aSize * uPixelRatio * sizeAtten * (0.85 + 0.3 * twinkle) * beatBoost, 1.4, 15.0);

    // Theme-driven color blending by particle role
    vec3 col;
    if (aRole < 0.5) {
      col = mix(uColorSecondary, uColorPrimary, aColorMix);
      if (aColorMix > 0.86) {
        col = mix(col, uColorHighlight, (aColorMix - 0.86) * 4.5);
      }
    } else if (aRole < 1.5) {
      col = mix(uColorAccent, uColorHighlight, 0.25 + 0.45 * twinkle);
    } else {
      col = mix(uColorPrimary, uColorHighlight, 0.4 + 0.4 * sin(aPhase));
    }

    // Keep foliage jewel-toned and crisp; let garland lights & star sparks shine brighter
    float roleGain = aRole < 0.5 ? 0.58 : (aRole < 1.5 ? 1.05 : 0.72);
    vColor = col * roleGain * (1.0 + uAudioEnergy * 0.25);
    vTwinkle = twinkle;
    float baseAlpha = aRole < 0.5 ? 0.28 : (aRole < 1.5 ? 0.62 : 0.42);
    vAlpha = baseAlpha * (0.68 + 0.32 * twinkle);
  }
`;

const particleFragmentShader = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  varying float vTwinkle;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float dist = length(uv);
    if (dist > 0.5) discard;

    // Sharp jewel pinpoint core + delicate falloff (avoids additive white-out)
    float core = exp(-dist * dist * 42.0);
    float halo = pow(max(0.0, 1.0 - dist * 2.0), 3.4) * 0.42;
    float crossGlint = exp(-abs(uv.x) * 30.0) * exp(-abs(uv.y) * 7.0)
                     + exp(-abs(uv.y) * 30.0) * exp(-abs(uv.x) * 7.0);
    float intensity = core + halo + crossGlint * 0.14 * vTwinkle;

    vec3 finalColor = vColor * intensity + vec3(1.0, 0.97, 0.9) * core * 0.18;
    float alpha = clamp(intensity * vAlpha, 0.0, 0.92);
    gl_FragColor = vec4(finalColor, alpha);
  }
`;

const snowVertexShader = /* glsl */ `
  attribute float aScale;
  attribute float aPhase;
  uniform float uTime;
  uniform float uPixelRatio;
  varying float vAlpha;

  void main() {
    vec3 pos = position;
    float fallSpeed = 0.65 + mod(aPhase, 0.85);
    pos.y = mod(pos.y - uTime * fallSpeed + 12.0, 24.0) - 7.0;
    pos.x += sin(uTime * 0.45 + aPhase * 3.1) * 0.9;
    pos.z += cos(uTime * 0.38 + aPhase * 2.7) * 0.9;

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPos;
    gl_PointSize = clamp(aScale * uPixelRatio * (88.0 / max(1.0, -mvPos.z)), 1.4, 8.5);

    float fadeY = smoothstep(-6.5, -3.5, pos.y) * smoothstep(16.0, 11.0, pos.y);
    vAlpha = fadeY * (0.28 + 0.22 * sin(uTime * 1.4 + aPhase));
  }
`;

const snowFragmentShader = /* glsl */ `
  varying float vAlpha;
  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;
    float soft = smoothstep(0.5, 0.05, d);
    gl_FragColor = vec4(0.94, 0.97, 1.0, soft * vAlpha);
  }
`;

const floorVertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const floorFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform vec3 uColor;
  uniform float uAudioEnergy;
  varying vec2 vUv;

  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);
    if (r > 1.0) discard;

    // Concentric subtle magical ripples
    float rings = sin(r * 28.0 - uTime * 1.8) * 0.5 + 0.5;
    rings = pow(rings, 5.0) * (1.0 - r);

    // Central warm reflection glow under tree
    float centerGlow = exp(-r * r * 5.6) * (0.28 + uAudioEnergy * 0.15);

    // Faint outer starlight circle
    float outerRing = exp(-pow((r - 0.52) * 24.0, 2.0)) * 0.22;
    float innerRing = exp(-pow((r - 0.26) * 26.0, 2.0)) * 0.16;

    float edgeFade = smoothstep(1.0, 0.2, r);
    float alpha = (centerGlow + rings * 0.08 + outerRing + innerRing) * edgeFade;
    vec3 col = uColor * (0.72 + centerGlow * 0.45);
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.65));
  }
`;

export class ChristmasTreeScene {
  constructor(container, callbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;
    this.currentTheme = THEMES.champagne;
    this.mode = 'tree'; // 'tree' | 'nebula' | 'ring'
    this.nebulaWeight = 0;
    this.ringWeight = 0;
    this.targetNebulaWeight = 0;
    this.targetRingWeight = 0;

    this.clock = new THREE.Clock();
    this.elapsedTime = 0;
    this.audioEnergy = 0;
    this.autoRotate = true;
    this.gestureActive = false;
    this.handPresent = false;
    this.gestureVelocity = { x: 0, y: 0 };
    this.targetGestureVelocity = { x: 0, y: 0 };
    this.lastGestureMoveTime = 0;
    this.lastHandInteractionTime = 0;

    // Reusable scratch vectors (zero per-frame allocations)
    this._camDir = new THREE.Vector3();
    this._originCenter = new THREE.Vector3(0, 1.0, 0);
    this._orbitOffset = new THREE.Vector3();
    this._orbitSpherical = new THREE.Spherical();
    this._gestureNDC = new THREE.Vector2();

    // Pointer interaction state
    this.raycaster = new THREE.Raycaster();
    this.pointerNDC = new THREE.Vector2(99, 99);
    this.pointerWorld = new THREE.Vector3();
    this.pointerPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    this.pointerActive = 0;
    this.pointerTargetActive = 0;
    this.isPointerDown = false;
    this.pointerDownPos = { x: 0, y: 0 };

    this._initRenderer();
    this._initScene();
    this._initLights();
    this._initPostProcessing();
    this._initTreeParticles();
    this._initOrnaments();
    this._initStarTopper();
    this._initFloor();
    this._initGiftBox();
    this._initSnowfall();
    this._initDeepStars();

    this.polaroidGallery = new PolaroidGallery();
    this.scene.add(this.polaroidGallery.group);

    this._bindEvents();
    this.applyTheme('champagne');
    this._animate();
  }

  _initRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.02;
    this.container.appendChild(this.renderer.domElement);
  }

  _initScene() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(this.currentTheme.fogColor);
    this.scene.fog = new THREE.FogExp2(this.currentTheme.fogColor, 0.022);

    this.camera = new THREE.PerspectiveCamera(
      45,
      this.container.clientWidth / this.container.clientHeight,
      0.1,
      140
    );
    this.camera.position.set(0, 1.8, 19.6);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.055;
    this.controls.maxDistance = 30;
    this.controls.minDistance = 7;
    this.controls.maxPolarAngle = Math.PI * 0.56;
    this.controls.minPolarAngle = Math.PI * 0.18;
    this.controls.target.set(0, 0.75, 0);
    this.controls.autoRotate = true;
    this.controls.autoRotateSpeed = 0.55;
  }

  _initLights() {
    this.ambientLight = new THREE.AmbientLight(0xfff4e4, 0.9);
    this.scene.add(this.ambientLight);

    this.topLight = new THREE.PointLight(0xffe7a8, 28, 22, 1.4);
    this.topLight.position.set(0, 6.8, 0);
    this.scene.add(this.topLight);

    this.warmFillLight = new THREE.PointLight(0xffb766, 16, 26, 1.5);
    this.warmFillLight.position.set(6, 2.5, 8);
    this.scene.add(this.warmFillLight);

    this.coolRimLight = new THREE.PointLight(0x7db2ff, 12, 26, 1.5);
    this.coolRimLight.position.set(-7, 3.5, -6);
    this.scene.add(this.coolRimLight);
  }

  _initPostProcessing() {
    this.composer = new EffectComposer(this.renderer);
    const renderPass = new RenderPass(this.scene, this.camera);
    this.composer.addPass(renderPass);

    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(this.container.clientWidth, this.container.clientHeight),
      this.currentTheme.bloomStrength,
      this.currentTheme.bloomRadius,
      this.currentTheme.bloomThreshold
    );
    this.composer.addPass(this.bloomPass);

    const outputPass = new OutputPass();
    this.composer.addPass(outputPass);
  }

  _initTreeParticles() {
    const positions = new Float32Array(TREE_PARTICLE_COUNT * 3);
    const nebulaPositions = new Float32Array(TREE_PARTICLE_COUNT * 3);
    const ringPositions = new Float32Array(TREE_PARTICLE_COUNT * 3);
    const sizes = new Float32Array(TREE_PARTICLE_COUNT);
    const phases = new Float32Array(TREE_PARTICLE_COUNT);
    const colorMix = new Float32Array(TREE_PARTICLE_COUNT);
    const roles = new Float32Array(TREE_PARTICLE_COUNT);

    const treeHeight = 10.4;
    const baseY = -4.2;
    const maxRadius = 4.1;

    for (let i = 0; i < TREE_PARTICLE_COUNT; i++) {
      const i3 = i * 3;
      const rand = Math.random();

      let tx, ty, tz, role, size, cmix;

      if (rand < 0.64) {
        // Layered pine foliage & inner luminous core
        role = 0.0;
        const hNorm = Math.pow(Math.random(), 0.78); // denser toward base
        ty = baseY + hNorm * treeHeight;

        // Multi-tier organic pine bough scallop
        const tierWave = 1.0 + 0.16 * Math.sin(hNorm * Math.PI * 15.0);
        const coneR = Math.pow(1.0 - hNorm, 0.92) * maxRadius * tierWave;

        // Radial shell vs glowing inner core
        const shellBias = Math.pow(Math.random(), 0.42);
        const r = coneR * shellBias;
        const theta = Math.random() * Math.PI * 2;

        // Slight branch droop near outer edge
        const droop = shellBias * 0.24 * (1.0 - hNorm);
        tx = Math.cos(theta) * r;
        tz = Math.sin(theta) * r;
        ty -= droop;

        size = 0.26 + Math.random() * 0.56;
        cmix = Math.random() * 0.7 + (1.0 - shellBias) * 0.2 + hNorm * 0.22;
      } else if (rand < 0.87) {
        // Double-helix golden fairy-light garland ribbons
        role = 1.0;
        const hNorm = Math.random();
        ty = baseY + 0.15 + hNorm * (treeHeight - 0.4);
        const helixIndex = i % 2;
        const turns = 5.4;
        const angle = hNorm * Math.PI * 2 * turns + helixIndex * Math.PI;
        const ribbonR = Math.pow(1.0 - hNorm, 0.92) * (maxRadius + 0.18);
        const jitter = (Math.random() - 0.5) * 0.26;
        tx = Math.cos(angle) * (ribbonR + jitter);
        tz = Math.sin(angle) * (ribbonR + jitter);
        ty += (Math.random() - 0.5) * 0.16;

        size = 0.42 + Math.random() * 0.75;
        cmix = 0.92;
      } else {
        // Ethereal orbiting stardust fireflies around the tree
        role = 2.0;
        const hNorm = Math.random();
        ty = baseY - 0.3 + hNorm * (treeHeight + 1.8);
        const r = (1.1 - hNorm * 0.55) * (maxRadius + 0.6 + Math.random() * 2.8);
        const angle = Math.random() * Math.PI * 2;
        tx = Math.cos(angle) * r;
        tz = Math.sin(angle) * r;

        size = 0.24 + Math.random() * 0.52;
        cmix = 0.85;
      }

      positions[i3] = tx;
      positions[i3 + 1] = ty;
      positions[i3 + 2] = tz;

      // Nebula Galaxy Explosion morph target
      const arm = i % 3;
      const dist = 2.4 + Math.pow(Math.random(), 0.72) * 12.5;
      const spiralAngle = dist * 0.58 + (arm * Math.PI * 2) / 3 + (Math.random() - 0.5) * 0.85;
      const diskSpread = (Math.random() - 0.5) * (3.8 + dist * 0.28);
      nebulaPositions[i3] = Math.cos(spiralAngle) * dist;
      nebulaPositions[i3 + 1] = 1.2 + diskSpread;
      nebulaPositions[i3 + 2] = Math.sin(spiralAngle) * dist;

      // Exhibition Halo Ring morph target (frames the Polaroid gallery)
      const ringAngle = Math.random() * Math.PI * 2;
      const isUpperRing = i % 2 === 0;
      const ringRadius = 5.4 + (Math.random() - 0.5) * 2.4;
      const ringY = isUpperRing
        ? 3.7 + (Math.random() - 0.5) * 1.4
        : -1.6 + (Math.random() - 0.5) * 1.5;
      ringPositions[i3] = Math.cos(ringAngle) * ringRadius;
      ringPositions[i3 + 1] = ringY + Math.sin(ringAngle * 3.0) * 0.55;
      ringPositions[i3 + 2] = Math.sin(ringAngle) * ringRadius;

      sizes[i] = size;
      phases[i] = Math.random() * Math.PI * 2;
      colorMix[i] = Math.min(1.0, cmix);
      roles[i] = role;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('aNebulaPos', new THREE.BufferAttribute(nebulaPositions, 3));
    geometry.setAttribute('aRingPos', new THREE.BufferAttribute(ringPositions, 3));
    geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geometry.setAttribute('aColorMix', new THREE.BufferAttribute(colorMix, 1));
    geometry.setAttribute('aRole', new THREE.BufferAttribute(roles, 1));

    this.treeUniforms = {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
      uNebulaWeight: { value: 0 },
      uRingWeight: { value: 0 },
      uAudioEnergy: { value: 0 },
      uPointerPos: { value: new THREE.Vector3() },
      uPointerActive: { value: 0 },
      uColorPrimary: { value: new THREE.Color(this.currentTheme.primary) },
      uColorSecondary: { value: new THREE.Color(this.currentTheme.secondary) },
      uColorAccent: { value: new THREE.Color(this.currentTheme.accent) },
      uColorHighlight: { value: new THREE.Color(this.currentTheme.highlight) }
    };

    const material = new THREE.ShaderMaterial({
      vertexShader: particleVertexShader,
      fragmentShader: particleFragmentShader,
      uniforms: this.treeUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    this.treePoints = new THREE.Points(geometry, material);
    this.scene.add(this.treePoints);
  }

  _initOrnaments() {
    const sphereGeo = new THREE.SphereGeometry(0.14, 18, 18);
    const sphereMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.16,
      metalness: 0.88,
      emissive: 0x22180a,
      emissiveIntensity: 0.35
    });

    const crystalGeo = new THREE.OctahedronGeometry(0.15, 0);
    const crystalMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.1,
      metalness: 0.92,
      emissive: 0x332818,
      emissiveIntensity: 0.45
    });

    this.ornamentSpheres = new THREE.InstancedMesh(sphereGeo, sphereMat, ORNAMENT_SPHERE_COUNT);
    this.ornamentCrystals = new THREE.InstancedMesh(crystalGeo, crystalMat, ORNAMENT_CRYSTAL_COUNT);

    this.ornamentData = [];
    const buildData = (count, isCrystal) => {
      for (let i = 0; i < count; i++) {
        const hNorm = 0.06 + Math.pow(Math.random(), 0.85) * 0.86;
        const y = -4.0 + hNorm * 9.8;
        const r = Math.pow(1.0 - hNorm, 0.92) * 3.85 + 0.12;
        const angle = (i * 2.39996) + Math.random() * 0.35; // golden angle distribution

        const treePos = new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r);
        const nebR = 4.5 + Math.random() * 8.5;
        const nebAng = Math.random() * Math.PI * 2;
        const nebulaPos = new THREE.Vector3(
          Math.cos(nebAng) * nebR,
          -2.5 + Math.random() * 8.5,
          Math.sin(nebAng) * nebR
        );
        const ringAng = (i / count) * Math.PI * 2;
        const ringPos = new THREE.Vector3(
          Math.cos(ringAng) * 7.8,
          isCrystal ? 3.2 + Math.sin(ringAng * 4) * 0.6 : -2.1 + Math.cos(ringAng * 3) * 0.6,
          Math.sin(ringAng) * 7.8
        );

        this.ornamentData.push({
          meshIndex: i,
          isCrystal,
          treePos,
          nebulaPos,
          ringPos,
          scale: 0.72 + Math.random() * 0.78,
          phase: Math.random() * Math.PI * 2,
          colorIdx: i
        });
      }
    };

    buildData(ORNAMENT_SPHERE_COUNT, false);
    buildData(ORNAMENT_CRYSTAL_COUNT, true);

    this.scene.add(this.ornamentSpheres);
    this.scene.add(this.ornamentCrystals);
    this._dummy = new THREE.Object3D();
    this._tempPos = new THREE.Vector3();
  }

  _initStarTopper() {
    this.starGroup = new THREE.Group();
    this.starGroup.position.set(0, 6.42, 0);

    // Build extruded 5-pointed star shape
    const shape = new THREE.Shape();
    const spikes = 5;
    const outerR = 0.74;
    const innerR = 0.31;
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = (i * Math.PI) / spikes - Math.PI / 2;
      const x = Math.cos(a) * r;
      const y = -Math.sin(a) * r;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    shape.closePath();

    const starGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.16,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.06,
      bevelSegments: 2
    });
    starGeo.center();

    this.starMaterial = new THREE.MeshStandardMaterial({
      color: 0xfff3c4,
      emissive: 0xffd76e,
      emissiveIntensity: 1.35,
      roughness: 0.16,
      metalness: 0.85
    });

    this.starMesh = new THREE.Mesh(starGeo, this.starMaterial);
    this.starGroup.add(this.starMesh);

    // Twin delicate halo rings around the star
    const ringGeo1 = new THREE.TorusGeometry(1.08, 0.014, 12, 64);
    this.starRingMat = new THREE.MeshBasicMaterial({
      color: 0xffe8a3,
      transparent: true,
      opacity: 0.55
    });
    this.starRing1 = new THREE.Mesh(ringGeo1, this.starRingMat);
    this.starRing1.rotation.x = Math.PI * 0.32;
    this.starGroup.add(this.starRing1);

    const ringGeo2 = new THREE.TorusGeometry(1.36, 0.01, 10, 64);
    this.starRing2 = new THREE.Mesh(ringGeo2, this.starRingMat);
    this.starRing2.rotation.y = Math.PI * 0.4;
    this.starRing2.rotation.x = -Math.PI * 0.28;
    this.starGroup.add(this.starRing2);

    this.scene.add(this.starGroup);
  }

  _initFloor() {
    const floorGeo = new THREE.PlaneGeometry(18, 18);
    this.floorUniforms = {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(this.currentTheme.floorColor) },
      uAudioEnergy: { value: 0 }
    };
    const floorMat = new THREE.ShaderMaterial({
      vertexShader: floorVertexShader,
      fragmentShader: floorFragmentShader,
      uniforms: this.floorUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    this.floorMesh = new THREE.Mesh(floorGeo, floorMat);
    this.floorMesh.rotation.x = -Math.PI / 2;
    this.floorMesh.position.y = -4.45;
    this.scene.add(this.floorMesh);
  }

  _initGiftBox() {
    this.giftGroup = new THREE.Group();
    this.giftGroup.position.set(2.45, -3.95, 2.35);
    this.giftGroup.rotation.y = -0.52;

    const boxMat = new THREE.MeshStandardMaterial({
      color: 0xb52432,
      roughness: 0.34,
      metalness: 0.22,
      emissive: 0x450911,
      emissiveIntensity: 0.4
    });
    const ribbonMat = new THREE.MeshStandardMaterial({
      color: 0xf7d47c,
      roughness: 0.18,
      metalness: 0.85,
      emissive: 0x996d1e,
      emissiveIntensity: 0.5
    });

    const base = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.86, 1.02), boxMat);
    base.userData = { type: 'giftbox' };
    this.giftGroup.add(base);

    const lid = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.22, 1.1), boxMat);
    lid.position.y = 0.48;
    lid.userData = { type: 'giftbox' };
    this.giftGroup.add(lid);

    const ribX = new THREE.Mesh(new THREE.BoxGeometry(1.13, 1.12, 0.16), ribbonMat);
    ribX.position.y = 0.04;
    ribX.userData = { type: 'giftbox' };
    this.giftGroup.add(ribX);

    const ribZ = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.12, 1.13), ribbonMat);
    ribZ.position.y = 0.04;
    ribZ.userData = { type: 'giftbox' };
    this.giftGroup.add(ribZ);

    // Bow loops
    const bowGeo = new THREE.TorusGeometry(0.18, 0.048, 10, 24);
    const bowL = new THREE.Mesh(bowGeo, ribbonMat);
    bowL.position.set(-0.14, 0.72, 0);
    bowL.rotation.set(0.3, 0.2, 0.55);
    bowL.userData = { type: 'giftbox' };
    this.giftGroup.add(bowL);

    const bowR = new THREE.Mesh(bowGeo, ribbonMat);
    bowR.position.set(0.14, 0.72, 0);
    bowR.rotation.set(0.3, -0.2, -0.55);
    bowR.userData = { type: 'giftbox' };
    this.giftGroup.add(bowR);

    // Subtle magical glow beacon above gift box
    const beaconLight = new THREE.PointLight(0xffd778, 4.5, 4.5);
    beaconLight.position.set(0, 1.1, 0);
    this.giftGroup.add(beaconLight);

    this.scene.add(this.giftGroup);
  }

  _initSnowfall() {
    const positions = new Float32Array(SNOW_COUNT * 3);
    const scales = new Float32Array(SNOW_COUNT);
    const phases = new Float32Array(SNOW_COUNT);

    for (let i = 0; i < SNOW_COUNT; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 36;
      positions[i * 3 + 1] = Math.random() * 24 - 7;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 36;
      scales[i] = 0.25 + Math.random() * 0.75;
      phases[i] = Math.random() * Math.PI * 2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aScale', new THREE.BufferAttribute(scales, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    this.snowUniforms = {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) }
    };

    const mat = new THREE.ShaderMaterial({
      vertexShader: snowVertexShader,
      fragmentShader: snowFragmentShader,
      uniforms: this.snowUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    this.snowPoints = new THREE.Points(geo, mat);
    this.scene.add(this.snowPoints);
  }

  _initDeepStars() {
    const count = 1800;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = 34 + Math.random() * 44;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = r * Math.cos(phi);
      pos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xdbe9ff,
      size: 0.15,
      transparent: true,
      opacity: 0.58,
      depthWrite: false
    });
    this.deepStars = new THREE.Points(geo, mat);
    this.scene.add(this.deepStars);
  }

  applyTheme(themeId) {
    const theme = THEMES[themeId] || THEMES.champagne;
    this.currentTheme = theme;

    this.scene.background.setHex(theme.fogColor);
    this.scene.fog.color.setHex(theme.fogColor);

    this.treeUniforms.uColorPrimary.value.setHex(theme.primary);
    this.treeUniforms.uColorSecondary.value.setHex(theme.secondary);
    this.treeUniforms.uColorAccent.value.setHex(theme.accent);
    this.treeUniforms.uColorHighlight.value.setHex(theme.highlight);

    this.floorUniforms.uColor.value.setHex(theme.floorColor);
    this.starMaterial.emissive.setHex(theme.starColor);
    this.starRingMat.color.setHex(theme.ribbonColor);
    this.topLight.color.setHex(theme.starColor);

    this.bloomPass.strength = theme.bloomStrength;
    this.bloomPass.radius = theme.bloomRadius;
    this.bloomPass.threshold = theme.bloomThreshold;

    // Color ornaments according to palette
    const c = new THREE.Color();
    this.ornamentData.forEach((o) => {
      const hex = theme.ornamentColors[o.colorIdx % theme.ornamentColors.length];
      c.setHex(hex);
      if (o.isCrystal) {
        this.ornamentCrystals.setColorAt(o.meshIndex, c);
      } else {
        this.ornamentSpheres.setColorAt(o.meshIndex, c);
      }
    });
    if (this.ornamentSpheres.instanceColor) this.ornamentSpheres.instanceColor.needsUpdate = true;
    if (this.ornamentCrystals.instanceColor) this.ornamentCrystals.instanceColor.needsUpdate = true;
  }

  setMode(mode) {
    this.mode = mode;
    if (mode === 'tree') {
      this.targetNebulaWeight = 0;
      this.targetRingWeight = 0;
    } else if (mode === 'nebula') {
      this.targetNebulaWeight = 1;
      this.targetRingWeight = 0;
    } else if (mode === 'ring') {
      this.targetNebulaWeight = 0;
      this.targetRingWeight = 1;
    }
    this.polaroidGallery.setMode(mode);
  }

  setAudioEnergy(energy) {
    this.audioEnergy = energy;
  }

  setGestureActive(active) {
    this.gestureActive = active;
    if (!active) {
      this.handPresent = false;
      this.targetGestureVelocity.x = 0;
      this.targetGestureVelocity.y = 0;
      this.polaroidGallery.setHovered(-1);
    }
    const maxPr = active ? 1.35 : 2;
    const pr = Math.min(window.devicePixelRatio, maxPr);
    this.renderer.setPixelRatio(pr);
    this.composer.setPixelRatio(pr);
    this.treeUniforms.uPixelRatio.value = pr;
    this.snowUniforms.uPixelRatio.value = pr;
  }

  setHandPresent(present) {
    this.handPresent = present;
    this.lastHandInteractionTime = performance.now();
    if (!present) {
      // Do NOT zero gestureVelocity here — let swipe inertia glide smoothly even if hand exits camera edge!
      this.targetGestureVelocity.x = 0;
      this.targetGestureVelocity.y = 0;
      this.polaroidGallery.setHovered(-1);
    }
  }

  setGestureOrbit(vx, vy) {
    this.targetGestureVelocity.x = vx;
    this.targetGestureVelocity.y = vy;
    const now = performance.now();
    this.lastGestureMoveTime = now;
    if (Math.abs(vx) > 0.05 || Math.abs(vy) > 0.05) {
      this.lastHandInteractionTime = now;
    }
  }

  highlightPhotoAtNormalized(normX, normY) {
    this._gestureNDC.set(normX * 2 - 1, -(normY * 2 - 1));
    const idx = this.polaroidGallery.pickCardAtNDC(this._gestureNDC, this.camera, this.raycaster, 0.21);
    this.polaroidGallery.setHovered(idx);
    return this.polaroidGallery.getCard(idx);
  }

  clearPhotoHover() {
    this.polaroidGallery.setHovered(-1);
  }

  pinchPhotoAtNormalized(normX, normY) {
    this.lastHandInteractionTime = performance.now();
    this._gestureNDC.set(normX * 2 - 1, -(normY * 2 - 1));
    const idx = this.polaroidGallery.pickCardAtNDC(this._gestureNDC, this.camera, this.raycaster, 0.24);

    if (idx < 0) {
      return { action: 'none', card: null };
    }

    // If user pinches the ALREADY focused card, open that card's bespoke Greeting Card!
    if (this.polaroidGallery.focusedIndex === idx) {
      return { action: 'openCard', card: this.polaroidGallery.getCard(idx) };
    }

    // Focus the EXACT card the user aimed at and pinched!
    const card = this.polaroidGallery.focusCard(idx, true);
    return { action: 'focus', card };
  }

  addUserPhoto(imgEl, caption) {
    return this.polaroidGallery.addUserPhoto(imgEl, caption);
  }

  addBatchUserPhotos(items) {
    return this.polaroidGallery.addBatchPhotos(items);
  }

  replaceAllUserPhotos(items) {
    return this.polaroidGallery.replaceAllPhotos(items);
  }

  resetDefaultPhotos() {
    return this.polaroidGallery.resetDefaultPhotos();
  }

  getPhotoCount() {
    return this.polaroidGallery.getPhotoCount();
  }

  replaceUserPhoto(index, imgEl, caption) {
    return this.polaroidGallery.replacePhoto(index, imgEl, caption);
  }

  renameUserPhoto(index, newCaption) {
    return this.polaroidGallery.renamePhoto(index, newCaption);
  }

  serializePhotos() {
    return this.polaroidGallery.serializePhotos();
  }

  async restorePhotos(savedPhotos) {
    return this.polaroidGallery.restorePhotos(savedPhotos);
  }

  getFocusedPhoto() {
    return this.polaroidGallery.getFocusedCard();
  }

  getPhotoCard(index) {
    return this.polaroidGallery.getCard(index);
  }

  updatePhotoCardData(index, partial) {
    this.polaroidGallery.updateCardBlessing(index, partial);
  }

  clearPhotoFocus() {
    this.polaroidGallery.clearFocus();
  }

  captureSnapshot() {
    this.composer.render();
    return this.renderer.domElement.toDataURL('image/png');
  }

  _bindEvents() {
    const dom = this.renderer.domElement;

    this._onResize = () => {
      const w = this.container.clientWidth;
      const h = this.container.clientHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
      this.composer.setSize(w, h);
      const maxPr = this.gestureActive ? 1.35 : 2;
      const pr = Math.min(window.devicePixelRatio, maxPr);
      this.renderer.setPixelRatio(pr);
      this.composer.setPixelRatio(pr);
      this.treeUniforms.uPixelRatio.value = pr;
      this.snowUniforms.uPixelRatio.value = pr;
    };
    window.addEventListener('resize', this._onResize);

    dom.addEventListener('pointermove', (e) => {
      const rect = dom.getBoundingClientRect();
      this.pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.pointerTargetActive = 1.0;

      // Hover cursor check for Gift Box & Polaroids
      this.raycaster.setFromCamera(this.pointerNDC, this.camera);
      const cardHits = this.raycaster.intersectObjects(this.polaroidGallery.getInteractiveMeshes(), false);
      const giftHits = this.raycaster.intersectObjects(this.giftGroup.children, false);
      if (!this.handPresent) {
        this.polaroidGallery.setHovered(cardHits.length > 0 ? cardHits[0].object.userData.index : -1);
      }
      dom.style.cursor = cardHits.length > 0 || giftHits.length > 0 ? 'pointer' : 'grab';
    });

    dom.addEventListener('pointerleave', () => {
      this.pointerTargetActive = 0.0;
    });

    dom.addEventListener('pointerdown', (e) => {
      this.isPointerDown = true;
      this.pointerDownPos = { x: e.clientX, y: e.clientY };
    });

    dom.addEventListener('pointerup', (e) => {
      if (!this.isPointerDown) return;
      this.isPointerDown = false;
      const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
      if (dist > 7) return; // Dragged camera, not clicked

      const rect = dom.getBoundingClientRect();
      this.pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.pointerNDC, this.camera);

      // Check Gift Box first
      const giftHits = this.raycaster.intersectObjects(this.giftGroup.children, false);
      if (giftHits.length > 0) {
        this.callbacks.onGiftClick?.();
        return;
      }

      // Check Polaroid cards
      const cardHits = this.raycaster.intersectObjects(
        this.polaroidGallery.getInteractiveMeshes(),
        false
      );
      if (cardHits.length > 0) {
        const hitObj = cardHits[0].object;
        const idx = hitObj.userData.index;
        // Clicking the already-focused Polaroid directly opens its dedicated Greeting Card!
        if (this.polaroidGallery.focusedIndex === idx) {
          this.callbacks.onPhotoCardOpen?.(this.polaroidGallery.getCard(idx));
          return;
        }
        const focusedCard = this.polaroidGallery.focusCard(idx, true);
        this.callbacks.onPhotoSelect?.(focusedCard);
        return;
      }

      // Clicked empty sky: unfocus Polaroid if focused
      if (this.polaroidGallery.focusedIndex >= 0) {
        this.polaroidGallery.clearFocus();
        this.callbacks.onPhotoSelect?.(null);
      }
    });
  }

  _updateOrnaments(time) {
    const nw = this.nebulaWeight;
    const rw = this.ringWeight;
    const tw = Math.max(0, 1 - nw - rw);
    const swirl = Math.sin(Math.min(1, nw + rw) * Math.PI) * 1.8;

    for (let i = 0; i < this.ornamentData.length; i++) {
      const o = this.ornamentData[i];
      const p = this._tempPos;
      p.set(
        o.treePos.x * tw + o.nebulaPos.x * nw + o.ringPos.x * rw,
        o.treePos.y * tw + o.nebulaPos.y * nw + o.ringPos.y * rw,
        o.treePos.z * tw + o.nebulaPos.z * nw + o.ringPos.z * rw
      );

      if (swirl > 0.001) {
        const a = swirl * (1.0 + p.y * 0.14);
        const cosA = Math.cos(a);
        const sinA = Math.sin(a);
        const nx = p.x * cosA - p.z * sinA;
        const nz = p.x * sinA + p.z * cosA;
        p.x = nx;
        p.z = nz;
      }

      p.y += Math.sin(time * 1.4 + o.phase) * (0.04 + nw * 0.24);
      const pulse = 1.0 + this.audioEnergy * 0.22;

      this._dummy.position.copy(p);
      this._dummy.rotation.set(
        o.isCrystal ? time * 0.8 + o.phase : 0,
        time * 0.65 + o.phase,
        o.isCrystal ? time * 0.45 : 0
      );
      this._dummy.scale.setScalar(o.scale * pulse);
      this._dummy.updateMatrix();

      if (o.isCrystal) {
        this.ornamentCrystals.setMatrixAt(o.meshIndex, this._dummy.matrix);
      } else {
        this.ornamentSpheres.setMatrixAt(o.meshIndex, this._dummy.matrix);
      }
    }
    this.ornamentSpheres.instanceMatrix.needsUpdate = true;
    this.ornamentCrystals.instanceMatrix.needsUpdate = true;
  }

  _animate() {
    this._raf = requestAnimationFrame(() => this._animate());

    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.elapsedTime += dt;
    const t = this.elapsedTime;

    // Smooth morph transitions
    const morphRate = Math.min(1, dt * 3.1);
    this.nebulaWeight += (this.targetNebulaWeight - this.nebulaWeight) * morphRate;
    this.ringWeight += (this.targetRingWeight - this.ringWeight) * morphRate;

    // Update pointer plane facing camera at origin for stardust ripple (zero allocations)
    this.camera.getWorldDirection(this._camDir);
    this.pointerPlane.setFromNormalAndCoplanarPoint(this._camDir, this._originCenter);
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);
    this.raycaster.ray.intersectPlane(this.pointerPlane, this.pointerWorld);
    this.pointerActive += (this.pointerTargetActive - this.pointerActive) * Math.min(1, dt * 5);

    // Update tree shader uniforms
    this.treeUniforms.uTime.value = t;
    this.treeUniforms.uNebulaWeight.value = this.nebulaWeight;
    this.treeUniforms.uRingWeight.value = this.ringWeight;
    this.treeUniforms.uAudioEnergy.value = this.audioEnergy;
    this.treeUniforms.uPointerPos.value.copy(this.pointerWorld);
    this.treeUniforms.uPointerActive.value = this.pointerActive;

    // Floor & Snow uniforms
    this.floorUniforms.uTime.value = t;
    this.floorUniforms.uAudioEnergy.value = this.audioEnergy;
    this.snowUniforms.uTime.value = t;

    // Star topper animation
    const starTreeScale = 1.0 - this.nebulaWeight * 0.25 + this.audioEnergy * 0.25;
    this.starGroup.position.y = 6.42 + Math.sin(t * 1.8) * 0.12 - this.nebulaWeight * 2.2;
    this.starGroup.scale.setScalar(starTreeScale);
    this.starMesh.rotation.y = t * 0.95;
    this.starRing1.rotation.z = t * 0.7;
    this.starRing2.rotation.z = -t * 0.55;
    this.starMaterial.emissiveIntensity = 1.2 + Math.sin(t * 3.0) * 0.25 + this.audioEnergy * 0.7;

    // Gift box floating & subtle bounce invite
    this.giftGroup.position.y = -3.92 + Math.sin(t * 2.2) * 0.08;
    this.giftGroup.rotation.y = -0.52 + Math.sin(t * 0.9) * 0.12;
    const giftScale = 1.0 + Math.sin(t * 3.0) * 0.03;
    this.giftGroup.scale.setScalar(giftScale * (1.0 - this.nebulaWeight * 0.15));

    // Gentle deep star drift
    this.deepStars.rotation.y = t * 0.015;

    // Ornaments update
    this._updateOrnaments(t);

    // Polaroid gallery update
    this.polaroidGallery.update(t, dt, this.camera);

    // Silky symmetric gesture camera orbit steering with generous inertial glide
    const nowMs = performance.now();
    const staleGesture = nowMs - this.lastGestureMoveTime > 220;
    const tx = staleGesture ? 0 : this.targetGestureVelocity.x;
    const ty = staleGesture ? 0 : this.targetGestureVelocity.y;

    // Fast pickup while swiping, silky long coast (2.8) when releasing so left/right flicks rotate cleanly
    const smoothK = 1 - Math.exp(-dt * (staleGesture ? 2.8 : 13.0));
    this.gestureVelocity.x += (tx - this.gestureVelocity.x) * smoothK;
    this.gestureVelocity.y += (ty - this.gestureVelocity.y) * smoothK;

    if (Math.abs(this.gestureVelocity.x) > 0.001 || Math.abs(this.gestureVelocity.y) > 0.001) {
      this._orbitOffset.copy(this.camera.position).sub(this.controls.target);
      this._orbitSpherical.setFromVector3(this._orbitOffset);
      this._orbitSpherical.theta -= this.gestureVelocity.x * dt * 1.85;
      this._orbitSpherical.phi = THREE.MathUtils.clamp(
        this._orbitSpherical.phi + this.gestureVelocity.y * dt * 0.95,
        Math.PI * 0.22,
        Math.PI * 0.55
      );
      this._orbitOffset.setFromSpherical(this._orbitSpherical);
      this.camera.position.copy(this.controls.target).add(this._orbitOffset);
    }

    // Keep auto-rotate paused for 2.5s after ANY hand gesture so autoRotate NEVER fights a left swipe!
    const handCooldownActive = this.handPresent || nowMs - this.lastHandInteractionTime < 2500;
    this.controls.autoRotate =
      this.autoRotate && this.polaroidGallery.focusedIndex < 0 && !handCooldownActive;
    this.controls.update();

    this.composer.render();
  }

  dispose() {
    cancelAnimationFrame(this._raf);
    window.removeEventListener('resize', this._onResize);
    this.renderer.dispose();
  }
}
