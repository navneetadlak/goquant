// app/components/EnhancedWorldMap3D.tsx
'use client';

import { useRef, useEffect, useState, useMemo } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Sphere, Text, Line } from '@react-three/drei';
import * as THREE from 'three';
import { ExchangeServer, CloudRegion, LatencyData } from '../../types';

interface EnhancedWorldMap3DProps {
  exchanges: ExchangeServer[];
  regions: CloudRegion[];
  latencyData: LatencyData[];
  selectedPair: { from: string; to: string } | null;
  showHeatmap: boolean;
  showTopology: boolean;
}

// Helper function to convert lat/lon to 3D coordinates
function latLonToVector3(lat: number, lon: number, radius: number): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);

  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
}

// Helper function to get latency color
function getLatencyColor(latency: number): string {
  if (latency < 50) return '#10b981'; // green
  if (latency < 100) return '#f59e0b'; // yellow
  return '#ef4444'; // red
}

function Earth() {
  return (
    <Sphere args={[1, 64, 64]}>
      <meshPhongMaterial
        color="#1e40af"
        transparent
        opacity={0.8}
        wireframe={false}
        specular={0x222222}
        shininess={5}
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
  const position = latLonToVector3(lat, lon, 1.02);

  useFrame((state) => {
    if (meshRef.current && isSelected) {
      // Pulsing animation for selected markers
      meshRef.current.scale.x = 1 + Math.sin(state.clock.elapsedTime * 3) * 0.3;
      meshRef.current.scale.y = 1 + Math.sin(state.clock.elapsedTime * 3) * 0.3;
      meshRef.current.scale.z = 1 + Math.sin(state.clock.elapsedTime * 3) * 0.3;
    } else if (meshRef.current) {
      meshRef.current.scale.set(1, 1, 1);
    }
  });

  return (
    <group position={[position.x, position.y, position.z]}>
      <mesh ref={meshRef}>
        <sphereGeometry args={[0.02, 16, 16]} />
        <meshBasicMaterial color={getColor(exchange.cloudProvider)} />
      </mesh>
      <Text
        position={[0, 0.05, 0]}
        fontSize={0.02}
        color="white"
        anchorX="center"
        anchorY="middle"
        font="/fonts/inter-regular.woff"
      >
        {exchange.name}
      </Text>
    </group>
  );
}

function LatencyConnection({
  from,
  to,
  latency,
  isSelected
}: {
  from: [number, number];
  to: [number, number];
  latency: number;
  isSelected: boolean;
}) {
  const lineRef = useRef<THREE.Line>(null);

  const fromVec = latLonToVector3(from[1], from[0], 1.03);
  const toVec = latLonToVector3(to[1], to[0], 1.03);

  // Create a curved line for better visualization
  const curve = new THREE.QuadraticBezierCurve3(
    fromVec,
    new THREE.Vector3(0, 0, 0).add(fromVec).add(toVec).multiplyScalar(0.5).normalize().multiplyScalar(1.5),
    toVec
  );

  const points = curve.getPoints(20);

  useFrame((state) => {
    if (lineRef.current) {
      const material = lineRef.current.material as THREE.LineBasicMaterial;

      if (isSelected) {
        // Enhanced pulsing for selected connections
        material.opacity = 0.8 + Math.sin(state.clock.elapsedTime * 4) * 0.4;
        material.linewidth = 4;
      } else {
        material.opacity = 0.5 + Math.sin(state.clock.elapsedTime * 2) * 0.2;
        material.linewidth = 2;
      }
    }
  });

  return (
    <Line
      ref={lineRef}
      points={points}
      color={isSelected ? '#8b5cf6' : getLatencyColor(latency)} // Purple for selected
      lineWidth={isSelected ? 4 : 2}
      transparent
      opacity={0.7}
    />
  );
}

function HeatmapOverlay({ latencyData, exchanges }: { latencyData: LatencyData[], exchanges: ExchangeServer[] }) {
  const meshRef = useRef<THREE.Mesh>(null);
  const [heatmapTexture, setHeatmapTexture] = useState<THREE.DataTexture | null>(null);

  useEffect(() => {
    // Create heatmap data based on latency concentrations
    const size = 256;
    const data = new Uint8Array(size * size * 4);

    // Initialize with zeros
    for (let i = 0; i < data.length; i += 4) {
      data[i] = 0;     // R
      data[i + 1] = 0; // G
      data[i + 2] = 0; // B
      data[i + 3] = 0; // A
    }

    // Add heat points for each exchange based on latency
    exchanges.forEach(exchange => {
      const exchangeLatencies = latencyData.filter(data =>
        data.to === exchange.id
      );

      if (exchangeLatencies.length > 0) {
        const avgLatency = exchangeLatencies.reduce((sum, data) => sum + data.latency, 0) / exchangeLatencies.length;

        // Convert lat/lon to texture coordinates
        const x = Math.floor((exchange.coordinates[0] + 180) / 360 * size);
        const y = Math.floor((exchange.coordinates[1] + 90) / 180 * size);

        // Create heat spot
        const radius = Math.min(20, Math.max(5, avgLatency / 10));
        const intensity = Math.min(255, Math.max(0, avgLatency * 2));

        for (let dx = -radius; dx <= radius; dx++) {
          for (let dy = -radius; dy <= radius; dy++) {
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist <= radius) {
              const tx = x + dx;
              const ty = y + dy;

              if (tx >= 0 && tx < size && ty >= 0 && ty < size) {
                const index = (ty * size + tx) * 4;
                const heatValue = Math.max(0, 1 - dist / radius) * (intensity / 255);

                // Red for high latency, blue for low
                data[index] = Math.min(255, heatValue * 255); // R
                data[index + 1] = Math.min(255, heatValue * 128); // G
                data[index + 2] = Math.max(0, 255 - heatValue * 255); // B
                data[index + 3] = Math.min(255, heatValue * 200); // Alpha
              }
            }
          }
        }
      }
    });

    const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
    texture.needsUpdate = true;
    setHeatmapTexture(texture);
  }, [latencyData, exchanges]);

  return (
    <mesh ref={meshRef} position={[0, 0, 0]}>
      <sphereGeometry args={[1.01, 64, 64]} />
      <meshBasicMaterial
        map={heatmapTexture}
        transparent
        opacity={0.6}
        side={THREE.BackSide}
      />
    </mesh>
  );
}

function NetworkTopology({ exchanges, latencyData, selectedPair }: {
  exchanges: ExchangeServer[],
  latencyData: LatencyData[],
  selectedPair: { from: string; to: string } | null
}) {
  const groupRef = useRef<THREE.Group>(null);

  // Calculate network paths using minimum spanning tree algorithm
  const networkPaths = useMemo(() => {
    const paths: { from: ExchangeServer; to: ExchangeServer; latency: number }[] = [];

    if (exchanges.length < 2) return paths;

    const visited = new Set<string>();
    const unvisited = new Set(exchanges.map(e => e.id));

    // Start with first exchange
    visited.add(exchanges[0].id);
    unvisited.delete(exchanges[0].id);

    while (unvisited.size > 0) {
      let minConnection: { from: string; to: string; latency: number } | null = null;

      // Find minimum latency connection between visited and unvisited
      for (const visitedId of visited) {
        for (const unvisitedId of unvisited) {
          const connection = latencyData.find(data =>
            (data.from === visitedId && data.to === unvisitedId) ||
            (data.from === unvisitedId && data.to === visitedId)
          );

          if (connection && (!minConnection || connection.latency < minConnection.latency)) {
            minConnection = {
              from: visitedId,
              to: unvisitedId,
              latency: connection.latency
            };
          }
        }
      }

      if (minConnection) {
        const fromExchange = exchanges.find(e => e.id === minConnection!.from);
        const toExchange = exchanges.find(e => e.id === minConnection!.to);

        if (fromExchange && toExchange) {
          paths.push({
            from: fromExchange,
            to: toExchange,
            latency: minConnection.latency
          });

          visited.add(minConnection.to);
          unvisited.delete(minConnection.to);
        }
      } else {
        // If no connection found, connect to nearest exchange by distance
        break;
      }
    }

    return paths;
  }, [exchanges, latencyData]);

  return (
    <group ref={groupRef}>
      {networkPaths.map((path, index) => (
        <LatencyConnection
          key={index}
          from={path.from.coordinates}
          to={path.to.coordinates}
          latency={path.latency}
          isSelected={
            selectedPair?.from === path.from.id && selectedPair?.to === path.to.id ||
            selectedPair?.from === path.to.id && selectedPair?.to === path.from.id
          }
        />
      ))}
    </group>
  );
}

function AnimatedDataFlow({ latencyData, exchanges }: { latencyData: LatencyData[], exchanges: ExchangeServer[] }) {
  const particlesRef = useRef<THREE.Group>(null);
  const [particles, setParticles] = useState<Array<{
    id: number;
    from: [number, number];
    to: [number, number];
    progress: number;
    speed: number;
    size: number;
    color: string;
  }>>([]);

  useEffect(() => {
    // Create data flow particles for active connections
    const newParticles = latencyData
      .filter(data => data.latency < 100) // Only show for good connections
      .slice(0, 15) // Limit number of particles
      .map((data, index) => {
        const fromExchange = exchanges.find(e => e.id === data.from);
        const toExchange = exchanges.find(e => e.id === data.to);

        if (!fromExchange || !toExchange) return null;

        return {
          id: index,
          from: fromExchange.coordinates,
          to: toExchange.coordinates,
          progress: Math.random(),
          speed: 0.1 + Math.random() * 0.2,
          size: 0.008 + Math.random() * 0.012,
          color: getLatencyColor(data.latency)
        };
      })
      .filter(Boolean) as any;

    setParticles(newParticles);
  }, [latencyData, exchanges]);

  useFrame((state) => {
    if (particlesRef.current) {
      setParticles(prev =>
        prev.map(particle => ({
          ...particle,
          progress: (particle.progress + particle.speed * 0.02) % 1
        }))
      );
    }
  });

  return (
    <group ref={particlesRef}>
      {particles.map((particle) => {
        const fromVec = latLonToVector3(particle.from[1], particle.from[0], 1.03);
        const toVec = latLonToVector3(particle.to[1], particle.to[0], 1.03);

        const curve = new THREE.QuadraticBezierCurve3(
          fromVec,
          new THREE.Vector3(0, 0, 0).add(fromVec).add(toVec).multiplyScalar(0.5).normalize().multiplyScalar(1.6),
          toVec
        );

        const position = curve.getPoint(particle.progress);

        return (
          <mesh key={particle.id} position={position}>
            <sphereGeometry args={[particle.size, 8, 8]} />
            <meshBasicMaterial color={particle.color} transparent opacity={0.8} />
          </mesh>
        );
      })}
    </group>
  );
}

function EnhancedWorldMapScene({
  exchanges,
  latencyData,
  selectedPair,
  showHeatmap,
  showTopology
}: EnhancedWorldMap3DProps) {
  const { camera } = useThree();

  useEffect(() => {
    // Set initial camera position
    camera.position.set(0, 0, 2.5);
  }, [camera]);

  return (
    <>
      <ambientLight intensity={0.6} />
      <directionalLight position={[10, 10, 5]} intensity={0.8} />
      <pointLight position={[-5, -5, -5]} intensity={0.3} />

      {/* Earth Globe */}
      <Earth />

      {/* Heatmap Overlay */}
      {showHeatmap && (
        <HeatmapOverlay latencyData={latencyData} exchanges={exchanges} />
      )}

      {/* Network Topology */}
      {showTopology && (
        <NetworkTopology
          exchanges={exchanges}
          latencyData={latencyData}
          selectedPair={selectedPair}
        />
      )}

      {/* Animated Data Flow */}
      <AnimatedDataFlow latencyData={latencyData} exchanges={exchanges} />

      {/* Exchange Markers */}
      {exchanges.map((exchange) => (
        <ExchangeMarker
          key={exchange.id}
          exchange={exchange}
          isSelected={
            selectedPair?.from === exchange.id || selectedPair?.to === exchange.id
          }
        />
      ))}

      {/* Direct latency connections */}
      {latencyData.map((data, index) => {
        const fromExchange = exchanges.find(e => e.id === data.from);
        const toExchange = exchanges.find(e => e.id === data.to);

        if (fromExchange && toExchange) {
          return (
            <LatencyConnection
              key={`direct-${index}`}
              from={fromExchange.coordinates}
              to={toExchange.coordinates}
              latency={data.latency}
              isSelected={
                selectedPair?.from === data.from && selectedPair?.to === data.to ||
                selectedPair?.from === data.to && selectedPair?.to === data.from
              }
            />
          );
        }
        return null;
      })}

      <OrbitControls
        enablePan={true}
        enableZoom={true}
        enableRotate={true}
        minDistance={1.2}
        maxDistance={8}
        dampingFactor={0.1}
        rotateSpeed={0.5}
      />
    </>
  );
}

export default function EnhancedWorldMap3D(props: EnhancedWorldMap3DProps) {
  return (
    <div className="w-full h-full">
      <Canvas
        camera={{ position: [0, 0, 2.5], fov: 60 }}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: "high-performance"
        }}
        performance={{ min: 0.5 }}
      >
        <EnhancedWorldMapScene {...props} />
      </Canvas>
    </div>
  );
}