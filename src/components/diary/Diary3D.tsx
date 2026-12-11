import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { DIARY, Z, holeFromTop, loopXs } from '@/lib/diaryDims';
import { drawPage, drawPaperEdge, ensureCanvasFonts, PAGE_PX, type PageState } from '@/lib/pageArt';
import { getCover } from '@/data/covers';
import { SpiralBinding } from './SpiralBinding';
import { loadCoverTexture, setActiveCoverTexture, setMaxAnisotropy } from './textures';

export interface DragState {
  yaw: number;
  pitch: number;
  dragging: boolean;
}

interface Props {
  coverId: string;
  coverNonce: number;
  isOpen: boolean;
  page: PageState;
  drag: RefObject<DragState>;
  reducedMotion: boolean;
}

/** Fully open = past vertical, cover resting back over the spiral */
const OPEN_ANGLE = Math.PI * 1.2;
const BASE_TILT = -0.38;
const { size: W, coverT, backT, blockT, blockInset } = DIARY;
const TOP = W / 2;

/**
 * Procedural top-spiral pocket diary.
 *
 *  rig (drag rotation + idle)
 *   ├─ back board
 *   ├─ paper block (+ first page CanvasTexture)
 *   ├─ SpiralBinding (loops centred on the hinge axis)
 *   └─ hinge  ← group placed ON the hinge axis (y = top edge, z = 0)
 *        └─ cover mesh, offset down by W/2 so it rotates about the TOP edge
 */
export function Diary3D({ coverId, coverNonce, isOpen, page, drag, reducedMotion }: Props) {
  const gl = useThree((s) => s.gl);
  const invalidate = useThree((s) => s.invalidate);
  const rig = useRef<THREE.Group>(null);
  const hinge = useRef<THREE.Group>(null);

  // ---------- materials ----------
  const cover = getCover(coverId);
  const coverArt = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: '#ffffff',
        roughness: 0.48,
        clearcoat: 0.35,
        clearcoatRoughness: 0.45,
        sheen: 0.2,
      }),
    [],
  );
  const board = useMemo(() => new THREE.MeshStandardMaterial({ color: '#F1ECE3', roughness: 0.85 }), []);
  const insideCover = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#F3EEE5', roughness: 0.9, emissive: '#efe6da', emissiveIntensity: 0.35 }),
    [],
  );
  const backBoard = useMemo(() => new THREE.MeshStandardMaterial({ color: '#E9E2D6', roughness: 0.8 }), []);
  const holeMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#2a2530' }), []);

  const edgeTex = useMemo(() => {
    const t = new THREE.CanvasTexture(drawPaperEdge());
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  const edgeMat = useMemo(() => new THREE.MeshStandardMaterial({ map: edgeTex, roughness: 0.95 }), [edgeTex]);

  // first page canvas texture
  const pageCanvas = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = c.height = PAGE_PX;
    return c;
  }, []);
  const pageTex = useMemo(() => {
    const t = new THREE.CanvasTexture(pageCanvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }, [pageCanvas]);
  const pageMat = useMemo(
    () => new THREE.MeshStandardMaterial({ map: pageTex, roughness: 0.92, emissive: '#ffffff', emissiveMap: pageTex, emissiveIntensity: 0.18 }),
    [pageTex],
  );

  useEffect(() => {
    setMaxAnisotropy(gl.capabilities.getMaxAnisotropy());
  }, [gl]);

  // redraw the page whenever its content changes
  useEffect(() => {
    let alive = true;
    const paint = () => {
      if (!alive) return;
      drawPage(pageCanvas.getContext('2d')!, page);
      pageTex.needsUpdate = true;
      invalidate();
    };
    paint();
    ensureCanvasFonts().then(paint);
    return () => {
      alive = false;
    };
  }, [page.dedicationName, page.handwriting, page.impression, page.hideStamp, pageCanvas, pageTex, invalidate]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- cover switching ----------
  const swap = useRef({ t: 1, pending: null as THREE.Texture | null, first: true });
  useEffect(() => {
    let alive = true;
    coverArt.color.set(coverArt.map ? '#ffffff' : cover.tone);
    loadCoverTexture(coverId).then((tex) => {
      if (!alive) return;
      if (swap.current.first || reducedMotion) {
        setActiveCoverTexture(tex);
        coverArt.map = tex;
        coverArt.color.set('#ffffff');
        coverArt.needsUpdate = true;
        swap.current.first = false;
      } else {
        swap.current.pending = tex;
        swap.current.t = 0; // play the lift-and-swap flourish
      }
      invalidate();
    });
    return () => {
      alive = false;
    };
  }, [coverId, coverNonce]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- animation ----------
  const motion = useRef({ angle: 0, vel: 0, yaw: 0, pitch: 0, lift: 0, idleT: 0 });

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 1 / 30);
    const m = motion.current;
    const d = drag.current;

    // hinge spring — slightly under-damped so the cover settles like real board
    const target = isOpen ? OPEN_ANGLE : 0;
    if (reducedMotion) {
      m.angle += (target - m.angle) * Math.min(1, dt * 14);
      m.vel = 0;
    } else {
      const k = 46;
      const c = 10.5;
      m.vel += (k * (target - m.angle) - c * m.vel) * dt;
      m.angle += m.vel * dt;
    }
    // The spring overshoots a little. Past 0 the cover would swing through the
    // page block, so it lands on the paper instead with a small soft bounce.
    if (m.angle < 0) {
      m.angle = 0;
      if (m.vel < 0) m.vel = -m.vel * 0.18;
    }

    // swap flourish: the cover lifts on its hinge, art changes at the peak
    const s = swap.current;
    let flourish = 0;
    if (s.t < 1) {
      s.t = Math.min(1, s.t + dt / 0.62);
      flourish = Math.sin(Math.PI * s.t) * 0.5;
      if (s.t >= 0.5 && s.pending) {
        setActiveCoverTexture(s.pending);
        coverArt.map = s.pending;
        coverArt.color.set('#ffffff');
        coverArt.needsUpdate = true;
        s.pending = null;
      }
    }
    // Lift away from whatever the cover rests on: forward when closed, back when open.
    // A smooth blend (not a hard switch at half-open) so a swap during the
    // open/close swing can't snap the cover by a full radian.
    const dir = 1 - 2 * THREE.MathUtils.smoothstep(m.angle, 0, OPEN_ANGLE);
    if (hinge.current) hinge.current.rotation.x = -Math.max(0, m.angle + flourish * dir);

    // drag rotation (damped)
    const ease = 1 - Math.exp(-dt * (d.dragging ? 18 : 6));
    m.yaw += (d.yaw - m.yaw) * ease;
    m.pitch += (d.pitch - m.pitch) * ease;

    // idle drift — only when nobody is touching it
    if (!reducedMotion && !d.dragging) m.idleT += dt;
    const t = m.idleT;
    const idle = reducedMotion ? 0 : 1;
    if (rig.current) {
      const openK = Math.min(1, m.angle / OPEN_ANGLE);
      rig.current.rotation.set(
        BASE_TILT + m.pitch + Math.sin(t * 0.7) * 0.025 * idle - openK * 0.12,
        m.yaw + Math.sin(t * 0.45) * 0.07 * idle,
        Math.sin(t * 0.6) * 0.015 * idle,
      );
      rig.current.position.y = Math.sin(t * 0.9) * 0.012 * idle - openK * 0.3;
    }
    state.invalidate();
  });

  // ---------- geometry ----------
  const xs = useMemo(() => loopXs(), []);
  const holeGeo = useMemo(() => new THREE.CircleGeometry(0.0085, 20), []);
  const coverHoleY = TOP - holeFromTop(Z.coverFront);
  const blockW = W - blockInset;
  const blockH = W - blockInset;
  const coverMats = useMemo(() => [board, board, board, board, coverArt, insideCover], [board, coverArt, insideCover]);
  const blockMats = useMemo(() => [edgeMat, edgeMat, edgeMat, edgeMat, pageMat, edgeMat], [edgeMat, pageMat]);

  return (
    <group ref={rig}>
      {/* back board */}
      <mesh position={[0, 0, Z.backCenter]} material={backBoard} castShadow receiveShadow>
        <boxGeometry args={[W, W, backT]} />
      </mesh>

      {/* paper block — its +Z face is the first page */}
      <mesh position={[0, -blockInset / 2, Z.blockCenter]} material={blockMats} castShadow receiveShadow>
        <boxGeometry args={[blockW, blockH, blockT]} />
      </mesh>

      <SpiralBinding y={TOP} z={0} />

      {/* the hinge: pivot sits exactly on the wire axis at the TOP edge */}
      <group ref={hinge} position={[0, TOP, 0]}>
        <mesh position={[0, -W / 2, Z.coverCenter]} material={coverMats} castShadow receiveShadow>
          <boxGeometry args={[W, W, coverT]} />
        </mesh>
        {xs.map((x) => (
          <group key={x}>
            <mesh geometry={holeGeo} material={holeMat} position={[x, coverHoleY - TOP, Z.coverFront + 0.0006]} />
            <mesh
              geometry={holeGeo}
              material={holeMat}
              position={[x, coverHoleY - TOP, Z.coverFront - coverT - 0.0006]}
              rotation={[0, Math.PI, 0]}
            />
          </group>
        ))}
      </group>
    </group>
  );
}
