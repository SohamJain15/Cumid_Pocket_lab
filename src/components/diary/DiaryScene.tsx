import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import { usePageStrokes, useLab } from '@/store/useLab';
import { useInView } from '@/hooks/useInView';
import { useReducedMotionPref } from '@/hooks/useMedia';
import { Diary3D, type DragState, type HoverState } from './Diary3D';

interface Props {
  /** Stamp press animation in progress — keep the stamp off the 3D page until it lands */
  hideStamp?: boolean;
  onReady?: () => void;
  /** First time the visitor drags, taps or uses the keyboard on the diary */
  onInteract?: () => void;
}

/** Camera eases back when the diary opens so the raised cover stays in frame. */
function CameraRig({ open, compact }: { open: boolean; compact: boolean }) {
  const look = useRef(new THREE.Vector3());
  useFrame(({ camera }, dt) => {
    const k = 1 - Math.exp(-dt * 3.2);
    // a little extra distance leaves room for the cover name and progress bar above the diary
    // phones: the desk is short, so pull back further and nudge the diary down, clear of the name and progress bar
    const z = (open ? 5.0 : 4.15) + (compact ? 0.85 : 0);
    const y = (open ? 0.75 : 0.12) + (compact ? 0.16 : 0);
    camera.position.x += (0 - camera.position.x) * k;
    camera.position.y += (y - camera.position.y) * k;
    camera.position.z += (z - camera.position.z) * k;
    look.current.lerp(new THREE.Vector3(0, (open ? 0.02 : -0.1) + (compact ? 0.16 : 0), 0), k);
    camera.lookAt(look.current);
  });
  return null;
}

export default function DiaryScene({ hideStamp, onReady, onInteract }: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const visible = useInView(wrap, '120px');
  const reducedMotion = useReducedMotionPref();
  const [compact, setCompact] = useState(false);

  const coverId = useLab((s) => s.coverId);
  const coverNonce = useLab((s) => s.coverNonce);
  const isOpen = useLab((s) => s.isOpen);
  const toggleOpen = useLab((s) => s.toggleOpen);
  const dedicationName = useLab((s) => s.dedicationName);
  const handwriting = useLab((s) => s.handwriting);
  const impression = useLab((s) => s.impression);
  const spin = useLab((s) => s.spin);
  const bump = useLab((s) => s.bump);
  const doodle = usePageStrokes();

  const drag = useRef<DragState>({ yaw: -0.38, pitch: 0, dragging: false });
  /** Mouse position over the canvas, -1..1 — the diary leans toward it (desktop only) */
  const hover = useRef<HoverState>({ x: 0, y: 0, active: false });
  const interacted = useRef(false);
  const interact = () => {
    if (interacted.current) return;
    interacted.current = true;
    onInteract?.();
  };

  useEffect(() => {
    const on = () => setCompact(window.innerWidth < 640);
    on();
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);

  // easter egg: full spin
  useEffect(() => {
    if (spin > 0) drag.current.yaw += Math.PI * 2;
  }, [spin]);

  // pointer drag → yaw/pitch. Touch only rotates horizontally so the page can still scroll.
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    let last: { x: number; y: number; id: number; touch: boolean; moved: number } | null = null;
    let lastTap = 0;
    const down = (e: PointerEvent) => {
      last = { x: e.clientX, y: e.clientY, id: e.pointerId, touch: e.pointerType === 'touch', moved: 0 };
      drag.current.dragging = true;
      hover.current.active = false;
      el.setPointerCapture(e.pointerId);
      interact();
    };
    const move = (e: PointerEvent) => {
      if (!last && e.pointerType === 'mouse') {
        const r = el.getBoundingClientRect();
        hover.current = { x: ((e.clientX - r.left) / r.width) * 2 - 1, y: ((e.clientY - r.top) / r.height) * 2 - 1, active: true };
      }
      if (!last || e.pointerId !== last.id) return;
      const dx = e.clientX - last.x;
      const dy = e.clientY - last.y;
      last.x = e.clientX;
      last.y = e.clientY;
      last.moved += Math.abs(dx) + Math.abs(dy);
      drag.current.yaw += dx * 0.0085;
      if (!last.touch) drag.current.pitch = THREE.MathUtils.clamp(drag.current.pitch + dy * 0.006, -0.55, 0.75);
    };
    const up = (e: PointerEvent) => {
      if (!last || e.pointerId !== last.id) return;
      // double-tap to open on touch screens (the browser's dblclick isn't reliable there)
      if (last.touch && last.moved < 12) {
        const now = performance.now();
        if (now - lastTap < 320) {
          toggleOpen();
          lastTap = 0;
        } else lastTap = now;
      }
      last = null;
      drag.current.dragging = false;
      if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
    };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    const leave = () => {
      hover.current.active = false;
    };
    el.addEventListener('pointerleave', leave);
    return () => {
      el.removeEventListener('pointerleave', leave);
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // keyboard: arrows turn the diary, Enter/Space opens it, 0 resets the view
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const d = drag.current;
    const step = e.shiftKey ? 0.7 : 0.32;
    let handled = true;
    switch (e.key) {
      case 'ArrowLeft':
        d.yaw -= step;
        break;
      case 'ArrowRight':
        d.yaw += step;
        break;
      case 'ArrowUp':
        d.pitch = THREE.MathUtils.clamp(d.pitch - step * 0.6, -0.55, 0.75);
        break;
      case 'ArrowDown':
        d.pitch = THREE.MathUtils.clamp(d.pitch + step * 0.6, -0.55, 0.75);
        break;
      case 'Enter':
      case ' ':
        toggleOpen();
        break;
      case '0':
      case 'Home':
        d.yaw = Math.round(d.yaw / (Math.PI * 2)) * Math.PI * 2 - 0.38;
        d.pitch = 0;
        break;
      default:
        handled = false;
    }
    if (handled) {
      e.preventDefault();
      interact();
    }
  };

  return (
    <div
      ref={wrap}
      tabIndex={0}
      role="group"
      aria-roledescription="3D viewer"
      aria-label={`3D diary, ${isOpen ? 'open' : 'closed'}. Arrow keys turn it, Enter opens or closes it, 0 resets the view.`}
      className="absolute inset-0 cursor-grab touch-pan-y select-none outline-none active:cursor-grabbing focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ink/60"
      onDoubleClick={() => {
        toggleOpen();
        interact();
      }}
      onKeyDown={onKeyDown}
    >
      <Canvas
        aria-hidden="true"
        shadows={{ type: THREE.PCFShadowMap }}
        frameloop={visible ? 'always' : 'never'}
        dpr={[1, 1.75]}
        camera={{ fov: 30, position: [0, 0.22, 4.15], near: 0.1, far: 30 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          // Neutral keeps the cover artwork's printed colours faithful
          gl.toneMapping = THREE.NeutralToneMapping;
          gl.toneMappingExposure = 1;
        }}
      >
        <hemisphereLight args={['#fff8ef', '#d8cfe6', 0.55]} />
        <directionalLight
          position={[1.6, 2.6, 2.4]}
          intensity={2.1}
          castShadow
          shadow-mapSize={[1024, 1024]}
          shadow-bias={-0.0004}
          shadow-normalBias={0.02}
          shadow-camera-left={-1.4}
          shadow-camera-right={1.4}
          shadow-camera-top={1.4}
          shadow-camera-bottom={-1.4}
        />
        <directionalLight position={[-2, 0.6, 1.2]} intensity={0.45} color="#f5c8d8" />

        {/* procedural reflections for the wire — no network HDR */}
        <Environment resolution={64} frames={1}>
          <Lightformer intensity={2.2} position={[0, 3, 2]} scale={[6, 1.2, 1]} />
          <Lightformer intensity={1.2} color="#f6e6a9" position={[-3, 0.5, 1]} scale={[1, 4, 1]} />
          <Lightformer intensity={1} color="#dcccf5" position={[3, 0, -1]} scale={[1, 4, 1]} />
        </Environment>

        <Diary3D
          coverId={coverId}
          coverNonce={coverNonce}
          isOpen={isOpen}
          page={{ dedicationName, handwriting, impression, hideStamp, doodle }}
          drag={drag}
          hover={hover}
          bump={bump}
          onShown={onReady}
          reducedMotion={reducedMotion}
        />

        <ContactShadows position={[0, -0.92, 0]} opacity={0.32} scale={4} blur={2.6} far={1.6} resolution={512} color="#302a35" />
        <CameraRig open={isOpen} compact={compact} />
      </Canvas>
    </div>
  );
}
