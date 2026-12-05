import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

// Quiet backdrop: a few dim wireframe nodes, faint links, two tiny lime packets.
// No lights, shared geometry/materials, no per-frame allocation.
const LIME = '#C8FF2E';
const DIM = '#8A93A6';

const NODES = [
  [-5.2, 2.0, -1], [-4.4, -2.2, 0], [-1.2, 0.9, -1],
  [0.8, -1.5, -2], [4.4, 1.8, -1], [5.0, -1.6, 0],
];
const EDGES = [[0, 2], [1, 2], [2, 3], [2, 4], [3, 5], [4, 5]];
const PACKET_EDGES = [[0, 2], [3, 5]];

// Slow drift does not need 60fps: render on demand at ~20fps.
function Throttle({ paused }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    if (paused) return undefined;
    const id = setInterval(() => invalidate(), 50);
    return () => clearInterval(id);
  }, [paused, invalidate]);
  return null;
}

function Scene({ pointer, still }) {
  const group = useRef();
  const p0 = useRef();
  const p1 = useRef();
  const packetRefs = [p0, p1];

  const shared = useMemo(() => {
    const pts = [];
    EDGES.forEach(([a, b]) => pts.push(...NODES[a], ...NODES[b]));
    const lines = new THREE.BufferGeometry();
    lines.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    return {
      lines,
      lineMat: new THREE.LineBasicMaterial({ color: DIM, transparent: true, opacity: 0.12 }),
      nodeGeo: new THREE.IcosahedronGeometry(0.28, 0),
      nodeMat: new THREE.MeshBasicMaterial({ color: DIM, wireframe: true, transparent: true, opacity: 0.2 }),
      packetGeo: new THREE.SphereGeometry(0.045, 8, 8),
      packetMat: new THREE.MeshBasicMaterial({ color: LIME, transparent: true, opacity: 0.55 }),
    };
  }, []);
  useEffect(() => () => Object.values(shared).forEach((d) => d.dispose()), [shared]);

  useFrame(({ clock }, dt) => {
    const g = group.current;
    if (!g) return;
    const t = clock.elapsedTime;
    if (!still) {
      const k = Math.min(1, dt * 1.5);
      g.rotation.y += (pointer.current.x * 0.12 + Math.sin(t * 0.07) * 0.05 - g.rotation.y) * k;
      g.rotation.x += (-pointer.current.y * 0.07 - g.rotation.x) * k;
    }
    packetRefs.forEach((r, i) => {
      if (!r.current) return;
      const [a, b] = PACKET_EDGES[i];
      const f = still ? 0.5 : (t * 0.06 + i * 0.5) % 1;
      const A = NODES[a], B = NODES[b];
      r.current.position.set(A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f, A[2] + (B[2] - A[2]) * f);
    });
  });

  return (
    <group ref={group}>
      <lineSegments geometry={shared.lines} material={shared.lineMat} />
      {NODES.map((p, i) => <mesh key={i} position={p} geometry={shared.nodeGeo} material={shared.nodeMat} />)}
      {packetRefs.map((r, i) => <mesh key={i} ref={r} geometry={shared.packetGeo} material={shared.packetMat} />)}
    </group>
  );
}

export default function Background3D({ still = false }) {
  const pointer = useRef({ x: 0, y: 0 });
  const [hidden, setHidden] = useState(typeof document !== 'undefined' && document.hidden);
  useEffect(() => {
    const m = (e) => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    const v = () => setHidden(document.hidden);
    window.addEventListener('pointermove', m, { passive: true });
    document.addEventListener('visibilitychange', v);
    return () => {
      window.removeEventListener('pointermove', m);
      document.removeEventListener('visibilitychange', v);
    };
  }, []);
  return (
    <Canvas dpr={1} camera={{ position: [0, 0, 10], fov: 50 }}
      frameloop={hidden ? 'never' : 'demand'}
      gl={{ antialias: false, alpha: true, powerPreference: 'low-power' }}
      style={{ pointerEvents: 'none' }}>
      <Throttle paused={still || hidden} />
      <Scene pointer={pointer} still={still} />
    </Canvas>
  );
}
