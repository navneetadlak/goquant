// app/components/DebugWorldMap.tsx - CREATE THIS FIRST
'use client';

import { Canvas } from '@react-three/fiber';
import { OrbitControls, Sphere } from '@react-three/drei';
import * as THREE from 'three';

export default function DebugWorldMap() {
  return (
    <div className="w-full h-full bg-gray-800">
      <Canvas
        camera={{ position: [0, 0, 3], fov: 60 }}
        gl={{ antialias: true }}
      >
        {/* Simple Earth */}
        <Sphere args={[1, 32, 32]}>
          <meshPhongMaterial color="#1e40af" />
        </Sphere>

        {/* Simple marker */}
        <mesh position={[1, 0, 0]}>
          <sphereGeometry args={[0.05, 16, 16]} />
          <meshBasicMaterial color="red" />
        </mesh>

        {/* Controls */}
        <OrbitControls enableZoom enableRotate />
        
        {/* Lights */}
        <ambientLight intensity={0.6} />
        <directionalLight position={[5, 5, 5]} intensity={0.8} />
      </Canvas>
    </div>
  );
}