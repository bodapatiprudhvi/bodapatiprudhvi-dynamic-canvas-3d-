import { Canvas, useFrame } from "@react-three/fiber";
import { Float, MeshDistortMaterial, Sphere, Stars } from "@react-three/drei";
import { useRef, Suspense } from "react";
import type { Mesh } from "three";

function FloatingOrb({ position, color, scale }: { position: [number, number, number]; color: string; scale: number }) {
  const ref = useRef<Mesh>(null);
  useFrame((state) => {
    if (ref.current) {
      ref.current.rotation.x = state.clock.elapsedTime * 0.2;
      ref.current.rotation.y = state.clock.elapsedTime * 0.3;
    }
  });
  return (
    <Float speed={2} rotationIntensity={1} floatIntensity={2}>
      <Sphere ref={ref} args={[1, 64, 64]} position={position} scale={scale}>
        <MeshDistortMaterial color={color} distort={0.45} speed={2} roughness={0.1} metalness={0.8} />
      </Sphere>
    </Float>
  );
}

export function ThreeHero({ className = "" }: { className?: string }) {
  return (
    <div className={`absolute inset-0 ${className}`}>
      <Canvas camera={{ position: [0, 0, 6], fov: 60 }} dpr={[1, 2]}>
        <Suspense fallback={null}>
          <ambientLight intensity={0.4} />
          <pointLight position={[10, 10, 10]} intensity={1.2} color="#b794f4" />
          <pointLight position={[-10, -10, -5]} intensity={0.8} color="#4fd1c5" />
          <Stars radius={50} depth={50} count={2500} factor={4} fade speed={0.5} />
          <FloatingOrb position={[-2.5, 0.5, 0]} color="#a78bfa" scale={1.2} />
          <FloatingOrb position={[2.5, -0.5, -1]} color="#22d3ee" scale={0.9} />
          <FloatingOrb position={[0, 1.5, -2]} color="#f472b6" scale={0.6} />
        </Suspense>
      </Canvas>
    </div>
  );
}
