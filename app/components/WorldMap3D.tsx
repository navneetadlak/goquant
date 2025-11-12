// app/components/WorldMap3D.tsx
'use client';

import { useRef, useEffect, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Sphere, Text, Line } from '@react-three/drei';
import * as THREE from 'three';
import { ExchangeServer, CloudRegion, LatencyData } from '../../types';

interface WorldMap3DProps {
  exchanges: ExchangeServer[];
  regions: CloudRegion[];
  latencyData: LatencyData[];
  selectedPair: { from: string; to: string } | null;
}

function Earth() {
  return (
    <Sphere args={[1, 32, 32]}>
      <meshPhongMaterial
        color="#2c5282"
        transparent
        opacity={0.8}
        wireframe={false}
      />
    </Sphere>
  );
}

function ExchangeMarker({ exchange, isSelected }: { exchange: ExchangeServer; isSelected: boolean }) {
  const meshRef = useRef<THREE.Mesh>(null);
  
  const getColor = (provider: string) => {
    switch (provider) {
      case 'aws': return '#ff9900';
      case 'gcp': return '#4285f4';
      case 'azure': return '#0078d4';
      default: return '#ffffff';
    }
  };

  const lat = exchange.coordinates[1];
  const lon = exchange.coordinates[0];
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);
  
  const x = -(1.1 * Math.sin(phi) * Math.cos(theta));
  const y = 1.1 * Math.cos(phi);
  const z = 1.1 * Math.sin(phi) * Math.sin(theta);

  useFrame((state) => {
    if (meshRef.current && isSelected) {
      meshRef.current.scale.x = 1 + Math.sin(state.clock.elapsedTime * 2) * 0.2;
      meshRef.current.scale.y = 1 + Math.sin(state.clock.elapsedTime * 2) * 0.2;
      meshRef.current.scale.z = 1 + Math.sin(state.clock.elapsedTime * 2) * 0.2;
    }
  });

  return (
    <group position={[x, y, z]}>
      <mesh ref={meshRef}>
        <sphereGeometry args={[0.02, 16, 16]} />
        <meshBasicMaterial color={getColor(exchange.cloudProvider)} />
      </mesh>
      <Text
        position={[0, 0.05, 0]}
        fontSize={0.03}
        color="white"
        anchorX="center"
        anchorY="middle"
      >
        {exchange.name}
      </Text>
    </group>
  );
}

function LatencyConnection({ 
  from, 
  to, 
  latency 
}: { 
  from: [number, number]; 
  to: [number, number]; 
  latency: number;
}) {
  const lineRef = useRef<THREE.Line>(null);
  
  const getLatencyColor = (latency: number) => {
    if (latency < 50) return '#10b981'; // green
    if (latency < 100) return '#f59e0b'; // yellow
    return '#ef4444'; // red
  };

  const fromCoords = latLonToVector3(from[1], from[0], 1.05);
  const toCoords = latLonToVector3(to[1], to[0], 1.05);

  useFrame((state) => {
    if (lineRef.current) {
      const material = lineRef.current.material as THREE.LineBasicMaterial;
      material.opacity = 0.5 + Math.sin(state.clock.elapsedTime * 2) * 0.3;
    }
  });

  return (
    <Line
      ref={lineRef}
      points={[fromCoords, toCoords]}
      color={getLatencyColor(latency)}
      lineWidth={2}
      transparent
      opacity={0.7}
    />
  );
}

function latLonToVector3(lat: number, lon: number, radius: number) {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);
  
  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
}

function WorldMapScene({ exchanges, regions, latencyData, selectedPair }: WorldMap3DProps) {
  const { camera } = useThree();
  
  useEffect(() => {
    camera.position.set(0, 0, 3);
  }, [camera]);

  return (
    <>
      <ambientLight intensity={0.5} />
      <pointLight position={[10, 10, 10]} />
      
      <Earth />
      
      {/* Exchange Markers */}
      {exchanges.map((exchange) => (
        <ExchangeMarker
          key={exchange.id}
          exchange={exchange}
          isSelected={selectedPair?.from === exchange.id || selectedPair?.to === exchange.id}
        />
      ))}
      
      {/* Latency Connections */}
      {latencyData.map((data, index) => {
        const fromExchange = exchanges.find(e => e.id === data.from);
        const toExchange = exchanges.find(e => e.id === data.to);
        
        if (fromExchange && toExchange) {
          return (
            <LatencyConnection
              key={index}
              from={fromExchange.coordinates}
              to={toExchange.coordinates}
              latency={data.latency}
            />
          );
        }
        return null;
      })}
      
      <OrbitControls
        enablePan={true}
        enableZoom={true}
        enableRotate={true}
        minDistance={1.5}
        maxDistance={10}
      />
    </>
  );
}

export default function WorldMap3D(props: WorldMap3DProps) {
  return (
    <div className="w-full h-full">
      <Canvas
        camera={{ position: [0, 0, 3], fov: 75 }}
        gl={{ antialias: true }}
      >
        <WorldMapScene {...props} />
      </Canvas>
    </div>
  );
}