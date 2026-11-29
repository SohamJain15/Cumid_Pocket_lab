import { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import { useLab } from '@/store/useLab';
import { useInView } from '@/hooks/useInView';
import { useReducedMotionPref } from '@/hooks/useMedia';
import { Diary3D, type DragState } from './Diary3D';

interface Props {
  /** Stamp press animation in progress — keep the stamp off the 3D page until it lands */
  hideStamp?: boolean;
  onReady?: () => void;
}

/** Camera eases back when the diary opens so the raised cover stays in frame. */
function CameraRig({ open, compact }: { open: boolean; compact: boolean }) {
  const look = useRef(new THREE.Vector3());
  useFrame(({ camera }, dt) => {
    const k = 1 - Math.exp(-dt * 3.2);
    const z = (open ? 4.6 : 3.7) + (compact ? 0.25 : 0);
    const y = open ? 0.75 : 0.22;
    camera.position.x += (0 - camera.position.x) * k;
    camera.position.y += (y - camera.position.y) * k;
    camera.position.z += (z - camera.position.z) * k;
    look.current.lerp(new THREE.Vector3(0, open ? 0.08 : -0.02, 0), k);
    camera.lookAt(look.current);
  });
  return null;
}

export default function DiaryScene({ hideStamp, onReady }: Props) {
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

  const drag = useRef<DragState>({ yaw: -0.38, pitch: 0, dragging: false });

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
    let last: { x: number; y: number; id: number; touch: boolean } | null = null;
    const down = (e: PointerEvent) => {
      last = { x: e.clientX, y: e.clientY, id: e.pointerId, touch: e.pointerType === 'touch' };
      drag.current.dragging = true;
      el.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (!last || e.pointerId !== last.id) return;
      const dx = e.clientX - last.x;
      const dy = e.clientY - last.y;
      last.x = e.clientX;
      last.y = e.clientY;
      drag.current.yaw += dx * 0.0085;
      if (!last.touch) drag.current.pitch = THREE.MathUtils.clamp(drag.current.pitch + dy * 0.006, -0.55, 0.75);
    };
    const up = (e: PointerEvent) => {
      if (!last || e.pointerId !== last.id) return;
      last = null;
      drag.current.dragging = false;
      if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
    };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    return () => {
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
    };
  }, []);

  return (
    <div
      ref={wrap}
      className="absolute inset-0 cursor-grab touch-pan-y select-none active:cursor-grabbing"
      onDoubleClick={toggleOpen}
      aria-hidden="true"
    >
      <Canvas
        shadows={{ type: THREE.PCFShadowMap }}
        frameloop={visible ? 'always' : 'never'}
        dpr={[1, 1.75]}
        camera={{ fov: 30, position: [0, 0.22, 3.7], near: 0.1, far: 30 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          // Neutral keeps the cover artwork's printed colours faithful
          gl.toneMapping = THREE.NeutralToneMapping;
          gl.toneMappingExposure = 1;
          onReady?.();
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
          page={{ dedicationName, handwriting, impression, hideStamp }}
          drag={drag}
          reducedMotion={reducedMotion}
        />

        <ContactShadows position={[0, -0.92, 0]} opacity={0.32} scale={4} blur={2.6} far={1.6} resolution={512} color="#302a35" />
        <CameraRig open={isOpen} compact={compact} />
      </Canvas>
    </div>
  );
}
