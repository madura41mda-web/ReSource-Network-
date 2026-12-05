import React, { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, Line } from '@react-three/drei';

const LIME = '#C8FF2E';
const SKY = '#4FE0F0';
const CORAL = '#FF5B3A';

// A small supply network: givers (boxes), collectors (octahedra), receivers (icosahedra).
const GIVERS = [[-5, 2.2, -1], [-4.2, -2.4, 0.5], [-6.5, 0, 1.5]];
const COLLECTORS = [[-0.8, 1.2, 0], [0.4, -1.6, -1], [-1.6, -0.2, 1.2]];
const ORGS = [[4.6, 2, -0.5], [5.2, -1.8, 0.8], [3.6, 0.1, -2]];
const EDGES = [
  [GIVERS[0], COLLECTORS[0]], [GIVERS[1], COLLECTORS[1]], [GIVERS[2], COLLECTORS[2]], [GIVERS[0], COLLECTORS[2]],
  [COLLECTORS[0], ORGS[0]], [COLLECTORS[1], ORGS[1]], [COLLECTORS[2], ORGS[2]], [COLLECTORS[0], ORGS[2]],
];

function Packet({ a, b, speed, offset, still }) {
  const ref = useRef();
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = still ? 0.5 : (clock.elapsedTime * speed + offset) % 1;
    ref.current.position.set(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t);
  });
  return (
    <mesh ref={ref}>
      <sphereGeometry args={[0.07, 10, 10]} />
      <meshBasicMaterial color={LIME} />
    </mesh>
  );
}

function Node({ pos, kind }) {
  const color = kind === 'giver' ? LIME : kind === 'org' ? SKY : CORAL;
  return (
    <Float speed={1.4} rotationIntensity={0.8} floatIntensity={0.9} position={pos}>
      <mesh>
        {kind === 'giver' && <boxGeometry args={[0.7, 0.7, 0.7]} />}
        {kind === 'org' && <icosahedronGeometry args={[0.5, 0]} />}
        {kind === 'collector' && <octahedronGeometry args={[0.42, 0]} />}
        <meshStandardMaterial color={color} flatShading metalness={0.2} roughness={0.5} emissive={color} emissiveIntensity={0.25} />
      </mesh>
      <mesh scale={1.5}>
        <icosahedronGeometry args={[0.5, 0]} />
        <meshBasicMaterial color={color} wireframe transparent opacity={0.12} />
      </mesh>
    </Float>
  );
}

function Scene({ pointer, still }) {
  const group = useRef();
  const packets = useMemo(() => EDGES.map((e, i) => ({ e, speed: 0.12 + (i % 3) * 0.04, offset: i * 0.173 })), []);
  useFrame(({ camera }, dt) => {
    const g = group.current;
    if (!g || still) return;
    const sy = window.scrollY || 0;
    const tx = pointer.current.x * 0.45 + Math.sin(sy / 900) * 0.35;
    const ty = pointer.current.y * 0.22;
    g.rotation.y += (tx - g.rotation.y) * Math.min(1, dt * 3);
    g.rotation.x += (-ty - g.rotation.x) * Math.min(1, dt * 3);
    g.position.y += (sy * 0.0016 - g.position.y) * Math.min(1, dt * 3);
    camera.position.z += (10 + Math.sin(sy / 700) * 1.6 - camera.position.z) * Math.min(1, dt * 2);
  });
  return (
    <group ref={group}>
      <ambientLight intensity={0.6} />
      <pointLight position={[0, 4, 6]} intensity={30} color={LIME} />
      <pointLight position={[-6, -3, 3]} intensity={18} color={CORAL} />
      {GIVERS.map((p, i) => <Node key={`g${i}`} pos={p} kind="giver" />)}
      {COLLECTORS.map((p, i) => <Node key={`c${i}`} pos={p} kind="collector" />)}
      {ORGS.map((p, i) => <Node key={`o${i}`} pos={p} kind="org" />)}
      {EDGES.map(([a, b], i) => <Line key={i} points={[a, b]} color={LIME} lineWidth={1} transparent opacity={0.28} />)}
      {packets.map((p, i) => <Packet key={i} a={p.e[0]} b={p.e[1]} speed={p.speed} offset={p.offset} still={still} />)}
    </group>
  );
}

export default function Background3D({ still = false }) {
  const pointer = useRef({ x: 0, y: 0 });
  useEffect(() => {
    const m = (e) => { pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1; pointer.current.y = (e.clientY / window.innerHeight) * 2 - 1; };
    window.addEventListener('pointermove', m, { passive: true });
    return () => window.removeEventListener('pointermove', m);
  }, []);
  return (
    <Canvas dpr={[1, 1.5]} camera={{ position: [0, 0, 10], fov: 50 }} frameloop={still ? 'demand' : 'always'}
      gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }} style={{ pointerEvents: 'none' }}>
      <Scene pointer={pointer} still={still} />
    </Canvas>
  );
}
