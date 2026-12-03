'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { PublicConfess } from '@/types/database';
import { formatRolodexIndex, getTabOffsetPercent } from './rolodex-helpers';

export interface ConfessRolodex3DProps {
  deck: PublicConfess[];
  activeIndex: number;
  tearTick: number;
  onSelectIndex: (index: number) => void;
  onStep: (delta: 1 | -1) => void;
  onCardClick: () => void;
  onTearComplete: () => void;
  onHoverChange?: (hovering: boolean) => void;
}

const CARD_W = 2.62;
const CARD_H = 1.9;
const CARD_BASE_Y = 0.14;
const TAB_W = 0.44;
const TAB_H = 0.24;
const FLIP_MS = 520;
const TEAR_MS = 380;

const TAB_CSS_VARS = [
  '--rolodex-tab-1',
  '--rolodex-tab-2',
  '--rolodex-tab-3',
  '--rolodex-tab-4',
  '--rolodex-tab-5',
  '--rolodex-tab-6',
] as const;

function resolveTokenToRgb(varName: string): [number, number, number] {
  const raw = getComputedStyle(document.documentElement)
    .getPropertyValue(varName)
    .trim();
  const canvas = document.createElement('canvas');
  canvas.width = 1;
  canvas.height = 1;
  const ctx = canvas.getContext('2d');
  if (!ctx || !raw) return [245, 242, 235];
  ctx.fillStyle = raw;
  ctx.fillRect(0, 0, 1, 1);
  const data = ctx.getImageData(0, 0, 1, 1).data;
  return [data[0], data[1], data[2]];
}

function tokenColor(varName: string): THREE.Color {
  const [r, g, b] = resolveTokenToRgb(varName);
  return new THREE.Color(r / 255, g / 255, b / 255);
}

function tokenCss(varName: string): string {
  const [r, g, b] = resolveTokenToRgb(varName);
  return `rgb(${r}, ${g}, ${b})`;
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.replace(/\s+/g, ' ').trim().split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  if (lines.length === maxLines && words.join(' ').length > lines.join(' ').length) {
    lines[maxLines - 1] = `${lines[maxLines - 1].replace(/[.,!?;:\s]+$/, '')}...`;
  }
  return lines;
}

function createCardFrontTexture(
  confess: PublicConfess,
  colors: {
    paper: string;
    edge: string;
    ink: string;
    muted: string;
    burn: string;
    burnBg: string;
  }
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 744;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  // Paper base with subtle warm bottom gradient
  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0, colors.paper);
  grad.addColorStop(1, colors.edge);
  ctx.fillStyle = colors.paper;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle paper border hairline
  ctx.strokeStyle = colors.edge;
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, canvas.width - 4, canvas.height - 4);

  // Subtle top accent rule
  ctx.fillStyle = grad;
  ctx.globalAlpha = 0.14;
  ctx.fillRect(0, canvas.height - 64, canvas.width, 64);
  ctx.globalAlpha = 1;

  const padX = 76;
  const maxW = canvas.width - padX * 2;

  // Quoted message body (editorial crisp sans, matching Threads card hierarchy)
  ctx.fillStyle = colors.ink;
  ctx.font = '500 44px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
  ctx.textBaseline = 'top';
  const lines = wrapTextLines(ctx, `"${confess.message}"`, maxW, 5);
  let y = 78;
  for (const line of lines) {
    ctx.fillText(line, padX, y);
    y += 64;
  }

  // Dashed hairline separator above attribution
  const sepY = 532;
  ctx.save();
  ctx.strokeStyle = colors.edge;
  ctx.lineWidth = 2.5;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.moveTo(padX, sepY);
  ctx.lineTo(canvas.width - padX, sepY);
  ctx.stroke();
  ctx.restore();

  // Attribution: Untuk: <to_name>
  ctx.fillStyle = colors.ink;
  ctx.font = '700 34px "Plus Jakarta Sans", system-ui, sans-serif';
  const toLabel = `Untuk: ${confess.to_name}`;
  ctx.fillText(
    toLabel.length > 32 ? `${toLabel.slice(0, 31)}...` : toLabel,
    padX,
    562
  );

  // Reply count & pull cue
  ctx.fillStyle = colors.muted;
  ctx.font = '500 26px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(`${confess.reply_count ?? 0} balasan`, padX, 616);

  if (confess.is_burn) {
    const badgeText = 'Mode hangus';
    ctx.font = '600 24px "Plus Jakarta Sans", system-ui, sans-serif';
    const bw = ctx.measureText(badgeText).width + 36;
    const bx = canvas.width - padX - bw;
    const by = 562;
    ctx.fillStyle = colors.burnBg;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, 44, 8);
    ctx.fill();
    ctx.strokeStyle = colors.burn;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = colors.burn;
    ctx.fillText(badgeText, bx + 18, by + 10);
  } else {
    ctx.fillStyle = colors.muted;
    ctx.font = '600 25px "Plus Jakarta Sans", system-ui, sans-serif';
    const cue = 'Tarik kartu';
    const cw = ctx.measureText(cue).width;
    ctx.fillText(cue, canvas.width - padX - cw, 616);
  }

  // Two subtle punched ring-hole cues at bottom margin
  const holeY = canvas.height - 26;
  ctx.fillStyle = colors.edge;
  ctx.beginPath();
  ctx.arc(canvas.width * 0.25, holeY, 16, 0, Math.PI * 2);
  ctx.arc(canvas.width * 0.75, holeY, 16, 0, Math.PI * 2);
  ctx.fill();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

function createTabTexture(
  label: string,
  bgCss: string,
  inkCss: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 220;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  ctx.fillStyle = bgCss;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = inkCss;
  ctx.font = '700 58px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, canvas.width / 2, canvas.height / 2 + 4);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

function createCardShape(): THREE.Shape {
  const hw = CARD_W / 2;
  const r = 0.06;
  const s = new THREE.Shape();
  s.moveTo(-hw + r, 0);
  s.lineTo(hw - r, 0);
  s.quadraticCurveTo(hw, 0, hw, r);
  s.lineTo(hw, CARD_H - r);
  s.quadraticCurveTo(hw, CARD_H, hw - r, CARD_H);
  s.lineTo(-hw + r, CARD_H);
  s.quadraticCurveTo(-hw, CARD_H, -hw, CARD_H - r);
  s.lineTo(-hw, r);
  s.quadraticCurveTo(-hw, 0, -hw + r, 0);
  return s;
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

interface CardRig {
  pivot: THREE.Group;
  bodyGroup: THREE.Group;
  frontMesh: THREE.Mesh;
  tabMesh: THREE.Mesh;
  frontMat: THREE.MeshStandardMaterial;
  backMat: THREE.MeshStandardMaterial;
  tabMat: THREE.MeshStandardMaterial;
  currentRotX: number;
  startRotX: number;
  targetRotX: number;
  restRotX: number;
  flipStart: number;
  isFlipping: boolean;
}

export default function ConfessRolodex3D({
  deck,
  activeIndex,
  tearTick,
  onSelectIndex,
  onStep,
  onCardClick,
  onTearComplete,
  onHoverChange,
}: ConfessRolodex3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  const callbacksRef = useRef({
    onSelectIndex,
    onStep,
    onCardClick,
    onTearComplete,
    onHoverChange,
  });
  callbacksRef.current = {
    onSelectIndex,
    onStep,
    onCardClick,
    onTearComplete,
    onHoverChange,
  };

  const activeIndexRef = useRef(activeIndex);
  const prevActiveRef = useRef(activeIndex);
  const cardsRef = useRef<CardRig[]>([]);
  const tearStateRef = useRef<{
    active: boolean;
    cardIndex: number;
    startTime: number;
  }>({ active: false, cardIndex: 0, startTime: 0 });
  const prevTearTickRef = useRef(tearTick);

  // Sync activeIndex changes into 3D card flip targets (single circular direction around spindle)
  useEffect(() => {
    const cards = cardsRef.current;
    const total = cards.length;
    if (total === 0) return;

    const prev = prevActiveRef.current;
    activeIndexRef.current = activeIndex;
    prevActiveRef.current = activeIndex;

    if (prev === activeIndex) return;

    const forwardDist = ((activeIndex - prev) % total + total) % total;
    const dir: 1 | -1 = forwardDist <= total / 2 ? 1 : -1;
    const TWO_PI = Math.PI * 2;
    const now = performance.now();

    for (let i = 0; i < total; i++) {
      const card = cards[i];
      const rel = ((i - activeIndex) % total + total) % total;
      let restRotX: number;
      if (rel === 0) {
        // Front upright readable card
        restRotX = -0.05;
      } else if (rel <= Math.ceil((total - 1) / 2)) {
        // Stacked upright behind the active card (fanned slightly backward)
        restRotX = -0.09 - rel * 0.065;
      } else {
        // Flipped down onto the lower resting parchment deck
        const backDepth = total - rel;
        restRotX = Math.PI * 0.91 - (backDepth - 1) * 0.055;
      }

      // Normalize current angle to [-PI, PI] before choosing shortest directional arc
      let startRotX = card.currentRotX % TWO_PI;
      if (startRotX > Math.PI) startRotX -= TWO_PI;
      if (startRotX < -Math.PI) startRotX += TWO_PI;

      let targetRotX = restRotX;
      const directDelta = restRotX - startRotX;

      // Only wrap around the back of the spindle when crossing between upper & lower decks
      if (Math.abs(directDelta) > 0.7) {
        if (dir === 1 && targetRotX < startRotX) {
          // Forward: card at bottom wraps underneath & behind the spindle (+2PI), never upward in front
          targetRotX += TWO_PI;
        } else if (dir === -1 && targetRotX > startRotX) {
          // Backward: back upright card wraps behind the spindle (-2PI), never downward in front
          targetRotX -= TWO_PI;
        }
      }

      card.currentRotX = startRotX;
      card.startRotX = startRotX;
      card.targetRotX = targetRotX;
      card.restRotX = restRotX;
      card.flipStart = now;
      card.isFlipping = true;
    }
  }, [activeIndex, deck.length]);

  // Trigger 3D tear-off physics when tearTick increments
  useEffect(() => {
    if (tearTick === prevTearTickRef.current) return;
    prevTearTickRef.current = tearTick;
    tearStateRef.current = {
      active: true,
      cardIndex: activeIndexRef.current,
      startTime: performance.now(),
    };
  }, [tearTick]);

  // Mount Three.js WebGL scene once per deck change
  useEffect(() => {
    const container = containerRef.current;
    if (!container || deck.length === 0) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const width = container.clientWidth || 520;
    const height = container.clientHeight || 460;
    renderer.setSize(width, height, false);

    // 3/4 studio camera matching @sourasith.design angle with full unclipped framing
    const camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 45);
    camera.position.set(-2.35, 1.35, 9.35);
    camera.lookAt(0.05, -0.05, 0);

    // Studio lighting rig
    const hemiLight = new THREE.HemisphereLight(
      tokenColor('--color-surface'),
      tokenColor('--color-subtle'),
      1.35
    );
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(
      tokenColor('--color-surface'),
      1.95
    );
    keyLight.position.set(-2.6, 5.2, 4.4);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 16;
    keyLight.shadow.camera.left = -4;
    keyLight.shadow.camera.right = 4;
    keyLight.shadow.camera.top = 4;
    keyLight.shadow.camera.bottom = -4;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.radius = 4;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(
      tokenColor('--color-accent-soft'),
      0.75
    );
    rimLight.position.set(3.8, 2.2, -2.5);
    scene.add(rimLight);

    // Transparent shadow-catcher desk plane
    const deskGeo = new THREE.PlaneGeometry(16, 16);
    const deskMat = new THREE.ShadowMaterial({ opacity: 0.16 });
    const deskPlane = new THREE.Mesh(deskGeo, deskMat);
    deskPlane.rotation.x = -Math.PI / 2;
    deskPlane.position.y = -2.28;
    deskPlane.receiveShadow = true;
    scene.add(deskPlane);

    // Master Rolodex rig (receives subtle pointer parallax)
    const rolodexRig = new THREE.Group();
    rolodexRig.position.y = -0.05;
    scene.add(rolodexRig);

    // Track disposable resources
    const geometries: THREE.BufferGeometry[] = [deskGeo];
    const materials: THREE.Material[] = [deskMat];
    const textures: THREE.Texture[] = [];

    // 1. Central Cylindrical Spindle
    const spindleMat = new THREE.MeshStandardMaterial({
      color: tokenColor('--rolodex-spindle'),
      metalness: 0.52,
      roughness: 0.22,
    });
    materials.push(spindleMat);

    const spindleGeo = new THREE.CylinderGeometry(0.18, 0.18, 3.06, 48);
    geometries.push(spindleGeo);
    const spindleMesh = new THREE.Mesh(spindleGeo, spindleMat);
    spindleMesh.rotation.z = Math.PI / 2;
    spindleMesh.castShadow = true;
    spindleMesh.receiveShadow = true;
    rolodexRig.add(spindleMesh);

    // 2. Left & Right Knurled Rotary Knobs
    const knobMat = new THREE.MeshStandardMaterial({
      color: tokenColor('--rolodex-knob'),
      metalness: 0.35,
      roughness: 0.34,
    });
    const knobRidgeMat = new THREE.MeshStandardMaterial({
      color: tokenColor('--rolodex-knob-ridge'),
      metalness: 0.42,
      roughness: 0.28,
    });
    materials.push(knobMat, knobRidgeMat);

    const knobDrumGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.28, 40);
    const knobCapGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.305, 32);
    const ridgeGeo = new THREE.BoxGeometry(0.25, 0.032, 0.042);
    geometries.push(knobDrumGeo, knobCapGeo, ridgeGeo);

    const interactiveMeshes: THREE.Object3D[] = [];

    const buildKnob = (xPos: number, action: 'prev' | 'next') => {
      const knobGroup = new THREE.Group();
      knobGroup.position.set(xPos, 0, 0);

      const drum = new THREE.Mesh(knobDrumGeo, knobMat);
      drum.rotation.z = Math.PI / 2;
      drum.castShadow = true;
      drum.userData = { action };
      knobGroup.add(drum);
      interactiveMeshes.push(drum);

      const cap = new THREE.Mesh(knobCapGeo, spindleMat);
      cap.rotation.z = Math.PI / 2;
      cap.userData = { action };
      knobGroup.add(cap);
      interactiveMeshes.push(cap);

      const ridgeCount = 28;
      for (let r = 0; r < ridgeCount; r++) {
        const theta = (r / ridgeCount) * Math.PI * 2;
        const ridge = new THREE.Mesh(ridgeGeo, knobRidgeMat);
        ridge.position.set(0, Math.sin(theta) * 0.352, Math.cos(theta) * 0.352);
        ridge.rotation.x = -theta;
        knobGroup.add(ridge);
      }

      rolodexRig.add(knobGroup);
      return knobGroup;
    };

    const leftKnob = buildKnob(-1.66, 'prev');
    const rightKnob = buildKnob(1.66, 'next');

    // 3. Two Metallic Silver Binding Rings
    const ringMat = new THREE.MeshStandardMaterial({
      color: tokenColor('--rolodex-ring'),
      metalness: 0.92,
      roughness: 0.14,
    });
    materials.push(ringMat);

    const ringGeo = new THREE.TorusGeometry(0.265, 0.028, 20, 48);
    geometries.push(ringGeo);

    for (const rx of [-0.66, 0.66]) {
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.y = Math.PI / 2;
      ring.position.set(rx, 0, 0);
      ring.castShadow = true;
      rolodexRig.add(ring);
    }

    // 4. Continuous Tubular Gunmetal Wire Cradle Stand
    const wireMat = new THREE.MeshStandardMaterial({
      color: tokenColor('--rolodex-wire'),
      metalness: 0.82,
      roughness: 0.22,
    });
    materials.push(wireMat);

    // Front continuous U-cradle wrapping cleanly below the lower deck
    const frontCurve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(-1.46, 0.0, 0.0),
        new THREE.Vector3(-1.38, -1.05, 0.36),
        new THREE.Vector3(-1.24, -2.02, 0.72),
        new THREE.Vector3(-1.02, -2.22, 0.79),
        new THREE.Vector3(0.0, -2.22, 0.81),
        new THREE.Vector3(1.02, -2.22, 0.79),
        new THREE.Vector3(1.24, -2.02, 0.72),
        new THREE.Vector3(1.38, -1.05, 0.36),
        new THREE.Vector3(1.46, 0.0, 0.0),
      ],
      false,
      'centripetal',
      0.35
    );
    const frontTubeGeo = new THREE.TubeGeometry(frontCurve, 72, 0.048, 16, false);
    geometries.push(frontTubeGeo);
    const frontTube = new THREE.Mesh(frontTubeGeo, wireMat);
    frontTube.castShadow = true;
    frontTube.receiveShadow = true;
    rolodexRig.add(frontTube);

    // Rear support legs looping behind the lower deck
    const rearCurve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(-1.46, 0.0, 0.0),
        new THREE.Vector3(-1.54, -1.15, -0.45),
        new THREE.Vector3(-1.48, -2.1, -0.78),
        new THREE.Vector3(-1.2, -2.22, -0.82),
        new THREE.Vector3(1.2, -2.22, -0.82),
        new THREE.Vector3(1.48, -2.1, -0.78),
        new THREE.Vector3(1.54, -1.15, -0.45),
        new THREE.Vector3(1.46, 0.0, 0.0),
      ],
      false,
      'centripetal',
      0.35
    );
    const rearTubeGeo = new THREE.TubeGeometry(rearCurve, 72, 0.044, 16, false);
    geometries.push(rearTubeGeo);
    const rearTube = new THREE.Mesh(rearTubeGeo, wireMat);
    rearTube.castShadow = true;
    rolodexRig.add(rearTube);

    // 5. Index Card Deck (01..N) + Warm Parchment Filler Cards for Full Silhouette
    const cardFrontGeo = new THREE.PlaneGeometry(CARD_W, CARD_H);
    const cardBackGeo = new THREE.PlaneGeometry(CARD_W, CARD_H);
    const tabGeo = new THREE.BoxGeometry(TAB_W, TAB_H, 0.014);
    const cardShape = createCardShape();
    const cardEdgeGeo = new THREE.ShapeGeometry(cardShape);
    geometries.push(cardFrontGeo, cardBackGeo, tabGeo, cardEdgeGeo);

    const sharedBackColor = tokenColor('--rolodex-card-back');
    const fillerMat = new THREE.MeshStandardMaterial({
      color: sharedBackColor,
      roughness: 0.92,
      metalness: 0.02,
      side: THREE.DoubleSide,
    });
    materials.push(fillerMat);

    // Static lower resting parchment stack depth sheets (ensures rich bottom deck even with 3 confesses)
    for (let f = 0; f < 4; f++) {
      const fillerPivot = new THREE.Group();
      fillerPivot.rotation.x = Math.PI * 0.94 + f * 0.035;
      const filler = new THREE.Mesh(cardBackGeo, fillerMat);
      filler.position.set(0, CARD_BASE_Y + CARD_H / 2, -0.01 - f * 0.018);
      filler.castShadow = true;
      filler.receiveShadow = true;
      fillerPivot.add(filler);
      rolodexRig.add(fillerPivot);
    }

    const paletteCss = {
      paper: tokenCss('--rolodex-card-front'),
      edge: tokenCss('--rolodex-card-edge'),
      ink: tokenCss('--color-ink'),
      muted: tokenCss('--color-ink-muted'),
      burn: tokenCss('--color-burn'),
      burnBg: tokenCss('--color-sticky-burn'),
    };

    const builtCards: CardRig[] = deck.map((confess, idx) => {
      const pivot = new THREE.Group();
      const bodyGroup = new THREE.Group();
      pivot.add(bodyGroup);

      const frontTex = createCardFrontTexture(confess, paletteCss);
      textures.push(frontTex);

      const frontMat = new THREE.MeshStandardMaterial({
        map: frontTex,
        roughness: 0.85,
        metalness: 0.02,
        transparent: true,
        opacity: 1,
      });
      const backMat = new THREE.MeshStandardMaterial({
        color: sharedBackColor,
        roughness: 0.92,
        metalness: 0.02,
        transparent: true,
        opacity: 1,
      });

      const tabVar = TAB_CSS_VARS[idx % TAB_CSS_VARS.length];
      const tabTex = createTabTexture(
        formatRolodexIndex(idx),
        tokenCss(tabVar),
        paletteCss.ink
      );
      textures.push(tabTex);

      const tabMat = new THREE.MeshStandardMaterial({
        map: tabTex,
        roughness: 0.78,
        metalness: 0.02,
        transparent: true,
        opacity: 1,
      });
      materials.push(frontMat, backMat, tabMat);

      const frontMesh = new THREE.Mesh(cardFrontGeo, frontMat);
      frontMesh.position.set(0, CARD_BASE_Y + CARD_H / 2, 0.008);
      frontMesh.castShadow = true;
      frontMesh.receiveShadow = true;
      frontMesh.userData = { action: 'card', index: idx };
      bodyGroup.add(frontMesh);
      interactiveMeshes.push(frontMesh);

      const backMesh = new THREE.Mesh(cardBackGeo, backMat);
      backMesh.position.set(0, CARD_BASE_Y + CARD_H / 2, -0.008);
      backMesh.rotation.y = Math.PI;
      backMesh.castShadow = true;
      backMesh.receiveShadow = true;
      bodyGroup.add(backMesh);

      // Staggered colored index tab protruding above top edge of card
      const leftPct = getTabOffsetPercent(idx, deck.length);
      const tabX = -CARD_W / 2 + (leftPct / 100) * (CARD_W - TAB_W) + TAB_W / 2;
      const tabMesh = new THREE.Mesh(tabGeo, tabMat);
      tabMesh.position.set(tabX, CARD_BASE_Y + CARD_H + TAB_H / 2 - 0.02, 0);
      tabMesh.castShadow = true;
      tabMesh.userData = { action: 'tab', index: idx };
      bodyGroup.add(tabMesh);
      interactiveMeshes.push(tabMesh);

      // Initial resting angle
      const total = deck.length;
      const rel = ((idx - activeIndexRef.current) % total + total) % total;
      let initRotX: number;
      if (rel === 0) {
        initRotX = -0.05;
      } else if (rel <= Math.ceil((total - 1) / 2)) {
        initRotX = -0.09 - rel * 0.065;
      } else {
        const backDepth = total - rel;
        initRotX = Math.PI * 0.91 - (backDepth - 1) * 0.055;
      }
      pivot.rotation.x = initRotX;
      rolodexRig.add(pivot);

      return {
        pivot,
        bodyGroup,
        frontMesh,
        tabMesh,
        frontMat,
        backMat,
        tabMat,
        currentRotX: initRotX,
        startRotX: initRotX,
        targetRotX: initRotX,
        restRotX: initRotX,
        flipStart: 0,
        isFlipping: false,
      };
    });

    cardsRef.current = builtCards;

    // Pointer interaction & raycasting
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2(0, 0);
    let targetYaw = 0;
    let targetPitch = 0;
    let hoveringCard = false;

    const updatePointer = (event: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      targetYaw = pointer.x * 0.08;
      targetPitch = -pointer.y * 0.045;

      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(interactiveMeshes, false);
      const topHit = hits[0]?.object;
      const action = topHit?.userData?.action;
      hoveringCard =
        action === 'card' &&
        topHit?.userData?.index === activeIndexRef.current;
      renderer.domElement.style.cursor = action ? 'pointer' : 'default';
    };

    const handlePointerLeave = () => {
      targetYaw = 0;
      targetPitch = 0;
      hoveringCard = false;
      renderer.domElement.style.cursor = 'default';
      callbacksRef.current.onHoverChange?.(false);
    };

    const handlePointerEnter = () => {
      callbacksRef.current.onHoverChange?.(true);
    };

    const handleClick = (event: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(interactiveMeshes, false);
      const hit = hits[0]?.object;
      if (!hit) return;

      const { action, index } = hit.userData as {
        action?: 'prev' | 'next' | 'tab' | 'card';
        index?: number;
      };

      if (action === 'prev') {
        callbacksRef.current.onStep(-1);
      } else if (action === 'next') {
        callbacksRef.current.onStep(1);
      } else if (action === 'tab' && typeof index === 'number') {
        callbacksRef.current.onSelectIndex(index);
      } else if (action === 'card') {
        callbacksRef.current.onCardClick();
      }
    };

    renderer.domElement.addEventListener('pointermove', updatePointer);
    renderer.domElement.addEventListener('pointerenter', handlePointerEnter);
    renderer.domElement.addEventListener('pointerleave', handlePointerLeave);
    renderer.domElement.addEventListener('click', handleClick);

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(240, Math.floor(entry.contentRect.width));
      const h = Math.max(260, Math.floor(entry.contentRect.height));
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    });
    resizeObserver.observe(container);

    // Animation loop
    let rafId = 0;
    const animate = (now: number) => {
      rafId = window.requestAnimationFrame(animate);

      // Gentle pointer parallax on the whole Rolodex
      rolodexRig.rotation.y += (targetYaw - rolodexRig.rotation.y) * 0.08;
      rolodexRig.rotation.x += (targetPitch - rolodexRig.rotation.x) * 0.08;

      // Update each card's 3D flip angle & hover lift
      const tear = tearStateRef.current;
      let anyFlipping = false;

      for (let i = 0; i < builtCards.length; i++) {
        const card = builtCards[i];
        if (card.isFlipping) {
          anyFlipping = true;
          const t = Math.min(1, (now - card.flipStart) / FLIP_MS);
          const eased = easeInOutCubic(t);
          card.currentRotX =
            card.startRotX + (card.targetRotX - card.startRotX) * eased;
          if (t >= 1) {
            card.currentRotX = card.restRotX;
            card.isFlipping = false;
          }
          card.pivot.rotation.x = card.currentRotX;
        }

        // Handle 3D tear-off physics for the active card
        if (tear.active && i === tear.cardIndex) {
          const progress = Math.min(1, (now - tear.startTime) / TEAR_MS);
          if (progress < 0.35) {
            // Phase 1: Tug upward resisting the two silver rings
            const p = easeOutCubic(progress / 0.35);
            card.bodyGroup.position.set(0, p * 0.24, p * 0.08);
            card.bodyGroup.rotation.set(0, 0, -p * 0.04);
          } else {
            // Phase 2: Snap free off the rings and fly toward the reader
            const p = easeOutCubic((progress - 0.35) / 0.65);
            card.bodyGroup.position.set(0, 0.24 + p * 0.95, 0.08 + p * 1.45);
            card.bodyGroup.rotation.set(-p * 0.14, 0, -0.04 - p * 0.07);
            const alpha = Math.max(0, 1 - p * 1.15);
            card.frontMat.opacity = alpha;
            card.backMat.opacity = alpha;
            card.tabMat.opacity = alpha;
          }

          if (progress >= 1) {
            tear.active = false;
            // Reset card cleanly back into deck for when modal closes
            card.bodyGroup.position.set(0, 0, 0);
            card.bodyGroup.rotation.set(0, 0, 0);
            card.frontMat.opacity = 1;
            card.backMat.opacity = 1;
            card.tabMat.opacity = 1;
            callbacksRef.current.onTearComplete();
          }
        } else {
          // Subtle hover lift on active upright card
          const desiredY =
            hoveringCard && i === activeIndexRef.current ? 0.075 : 0;
          card.bodyGroup.position.y +=
            (desiredY - card.bodyGroup.position.y) * 0.16;
        }
      }

      // Spin rotary knobs gently while flipping
      if (anyFlipping) {
        leftKnob.rotation.x += 0.09;
        rightKnob.rotation.x += 0.09;
      }

      renderer.render(scene, camera);
    };

    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointermove', updatePointer);
      renderer.domElement.removeEventListener(
        'pointerenter',
        handlePointerEnter
      );
      renderer.domElement.removeEventListener(
        'pointerleave',
        handlePointerLeave
      );
      renderer.domElement.removeEventListener('click', handleClick);

      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
      for (const t of textures) t.dispose();
      renderer.dispose();
      cardsRef.current = [];
    };
  }, [deck]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="relative w-full h-[430px] sm:h-[520px] select-none"
    />
  );
}
