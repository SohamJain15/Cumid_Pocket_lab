import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { DIARY, RING_R, loopXs } from '@/lib/diaryDims';

interface Props {
  /** Centre of every loop: the top edge line, mid-thickness */
  y: number;
  z: number;
}

/**
 * Twin-loop wire binding. One InstancedMesh: each loop is a torus whose axis
 * runs along X, so it wraps over the top edge and passes through the punched
 * holes at y - RING_R. The front cover hinges about this same axis.
 */
export function SpiralBinding({ y, z }: Props) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const xs = useMemo(() => loopXs(), []);
  const count = xs.length * 2;

  const geometry = useMemo(() => new THREE.TorusGeometry(RING_R, DIARY.wireRadius, 10, 48), []);
  const material = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#cfccd6', metalness: 1, roughness: 0.28, envMapIntensity: 1.1 }),
    [],
  );

  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const o = new THREE.Object3D();
    let i = 0;
    for (const x of xs) {
      for (const side of [-1, 1]) {
        o.position.set(x + side * DIARY.twinGap * 0.5, y, z);
        // torus lies in XY; rotate so its axis is X, then a tiny lean for the wire pitch
        o.rotation.set(0, Math.PI / 2 + side * 0.06, 0);
        o.updateMatrix();
        m.setMatrixAt(i++, o.matrix);
      }
    }
    m.instanceMatrix.needsUpdate = true;
  }, [xs, y, z]);

  return <instancedMesh ref={ref} args={[geometry, material, count]} castShadow />;
}
