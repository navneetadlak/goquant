// app/components/EnhancedWorldMap3D.tsx - COMPLETELY REVISED
'use client';

import { useRef, useEffect, useState, useMemo } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Sphere, Text } from '@react-three/drei';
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

// Correct coordinate conversion for globe
function latLonToVector3(lat: number, lon: number, radius: number): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);

  const x = -(radius * Math.sin(phi) * Math.cos(theta));
  const y = radius * Math.cos(phi);
  const z = radius * Math.sin(phi) * Math.sin(theta);

  return new THREE.Vector3(x, y, z);
}

// Earth with better texture and appearance
function Earth() {
  const meshRef = useRef<THREE.Mesh>(null);
  
  // Create a more detailed earth material
  return (
    <Sphere ref={meshRef} args={[1, 64, 64]}>
      <meshPhongMaterial
        color="#1e3a8a"
        transparent
        opacity={0.95}
        specular={0x444444}
        shininess={10}
        emissive="#0f172a"
        emissiveIntensity={0.1}
      />
    </Sphere>
  );
}

// Grid lines for better orientation
function GridLines() {
  return (
    <group>
      {/* Longitude lines */}
      {Array.from({ length: 12 }).map((_, i) => {
        const theta = (i / 12) * Math.PI * 2;
        const points = [];
        for (let j = 0; j <= 32; j++) {
          const phi = (j / 32) * Math.PI;
          const x = Math.sin(phi) * Math.cos(theta);
          const y = Math.cos(phi);
          const z = Math.sin(phi) * Math.sin(theta);
          points.push(new THREE.Vector3(x, y, z));
        }
        return (
          <line key={`long-${i}`}>
            <bufferGeometry>
              <bufferAttribute
                attach="attributes-position"
                count={points.length}
                array={new Float32Array(points.flatMap(p => [p.x, p.y, p.z]))}
                itemSize={3}
              />
            </bufferGeometry>
            <lineBasicMaterial color="#334155" transparent opacity={0.3} />
          </line>
        );
      })}
      
      {/* Latitude lines */}
      {[-60, -30, 0, 30, 60].map((lat, i) => {
        const points = [];
        for (let j = 0; j <= 64; j++) {
          const lon = (j / 64) * Math.PI * 2;
          const position = latLonToVector3(lat, (lon * 180 / Math.PI) - 180, 1.005);
          points.push(position);
        }
        return (
          <line key={`lat-${i}`}>
            <bufferGeometry>
              <bufferAttribute
                attach="attributes-position"
                count={points.length}
                array={new Float32Array(points.flatMap(p => [p.x, p.y, p.z]))}
                itemSize={3}
              />
            </bufferGeometry>
            <lineBasicMaterial color="#334155" transparent opacity={0.3} />
          </line>
        );
      })}
    </group>
  );
}

// Enhanced exchange marker with better visuals
function ExchangeMarker({ exchange, isSelected }: { exchange: ExchangeServer; isSelected: boolean }) {
  const meshRef = useRef<THREE.Mesh>(null);
  const groupRef = useRef<THREE.Group>(null);

  const lat = exchange.coordinates[1];
  const lon = exchange.coordinates[0];
  const position = latLonToVector3(lat, lon, 1.02);

  const getColor = (provider: string) => {
    switch (provider) {
      case 'aws': return '#ff9900';
      case 'gcp': return '#4285f4';
      case 'azure': return '#0078d4';
      default: return '#94a3b8';
    }
  };

  const getGlowColor = (provider: string) => {
    switch (provider) {
      case 'aws': return '#f59e0b';
      case 'gcp': return '#60a5fa';
      case 'azure': return '#38bdf8';
      default: return '#cbd5e1';
    }
  };

  useFrame((state) => {
    if (meshRef.current) {
      // Gentle floating animation
      meshRef.current.position.y = position.y + Math.sin(state.clock.elapsedTime * 2) * 0.01;
      
      if (isSelected) {
        // Enhanced pulsing for selected markers
        const scale = 1.5 + Math.sin(state.clock.elapsedTime * 5) * 0.3;
        meshRef.current.scale.set(scale, scale, scale);
      } else {
        meshRef.current.scale.set(1, 1, 1);
      }
    }
  });

  return (
    <group ref={groupRef} position={[position.x, position.y, position.z]}>
      {/* Connection line to surface */}
      <line>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={2}
            array={new Float32Array([
              0, 0, 0,
              0, -position.y * 0.3, 0
            ])}
            itemSize={3}
          />
        </bufferGeometry>
        <lineBasicMaterial color={getColor(exchange.cloudProvider)} transparent opacity={0.5} />
      </line>

      {/* Main marker */}
      <mesh ref={meshRef}>
        <sphereGeometry args={[0.025, 16, 16]} />
        <meshBasicMaterial color={getColor(exchange.cloudProvider)} />
      </mesh>

      {/* Glow effect */}
      <mesh>
        <sphereGeometry args={[0.035, 8, 8]} />
        <meshBasicMaterial 
          color={getGlowColor(exchange.cloudProvider)} 
          transparent 
          opacity={0.3}
        />
      </mesh>

      {/* Label */}
      <Text
        position={[0.08, 0.02, 0]}
        fontSize={0.03}
        color="white"
        anchorX="left"
        anchorY="middle"
        font="/inter-regular.woff"
        // Fallback if font doesn't load
      >
        {exchange.name}
      </Text>
    </group>
  );
}

// Enhanced latency connection with curved lines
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

  // Create curved arc
  const midPoint = new THREE.Vector3()
    .addVectors(fromVec, toVec)
    .normalize()
    .multiplyScalar(1.2);

  const curve = new THREE.QuadraticBezierCurve3(fromVec, midPoint, toVec);
  const points = curve.getPoints(20);

  const getColor = (latency: number) => {
    if (latency < 50) return '#10b981'; // green
    if (latency < 100) return '#f59e0b'; // yellow
    return '#ef4444'; // red
  };

  const getWidth = (isSelected: boolean, latency: number) => {
    if (isSelected) return 3;
    return Math.max(1, Math.min(3, latency / 50));
  };

  useFrame((state) => {
    if (lineRef.current) {
      const material = lineRef.current.material as THREE.LineBasicMaterial;
      
      // Pulsing animation
      if (isSelected) {
        material.opacity = 0.8 + Math.sin(state.clock.elapsedTime * 4) * 0.3;
      } else {
        material.opacity = 0.4 + Math.sin(state.clock.elapsedTime * 2) * 0.2;
      }
    }
  });

  return (
    <line ref={lineRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={points.length}
          array={new Float32Array(points.flatMap(p => [p.x, p.y, p.z]))}
          itemSize={3}
        />
      </bufferGeometry>
      <lineBasicMaterial
        color={isSelected ? '#8b5cf6' : getColor(latency)}
        linewidth={getWidth(isSelected, latency)}
        transparent
        opacity={0.6}
      />
    </line>
  );
}

// Data flow particles
function DataFlowParticles({ latencyData, exchanges }: { latencyData: LatencyData[], exchanges: ExchangeServer[] }) {
  const [particles, setParticles] = useState<any[]>([]);

  useEffect(() => {
    // Create particles for active low-latency connections
    const activeParticles = latencyData
      .filter(data => data.latency < 80)
      .slice(0, 10)
      .map((data, index) => {
        const fromExchange = exchanges.find(e => e.id === data.from);
        const toExchange = exchanges.find(e => e.id === data.to);

        if (!fromExchange || !toExchange) return null;

        return {
          id: index,
          from: fromExchange.coordinates,
          to: toExchange.coordinates,
          progress: Math.random(),
          speed: 0.1 + Math.random() * 0.1,
          size: 0.008 + Math.random() * 0.004,
        };
      })
      .filter(Boolean);

    setParticles(activeParticles);
  }, [latencyData, exchanges]);

  useFrame((state) => {
    setParticles(prev => 
      prev.map(particle => ({
        ...particle,
        progress: (particle.progress + particle.speed * 0.01) % 1
      }))
    );
  });

  return (
    <group>
      {particles.map((particle) => {
        const fromVec = latLonToVector3(particle.from[1], particle.from[0], 1.03);
        const toVec = latLonToVector3(particle.to[1], particle.to[0], 1.03);
        
        const midPoint = new THREE.Vector3()
          .addVectors(fromVec, toVec)
          .normalize()
          .multiplyScalar(1.2);

        const curve = new THREE.QuadraticBezierCurve3(fromVec, midPoint, toVec);
        const position = curve.getPoint(particle.progress);

        return (
          <mesh key={particle.id} position={position}>
            <sphereGeometry args={[particle.size, 6, 6]} />
            <meshBasicMaterial color="#60a5fa" transparent opacity={0.8} />
          </mesh>
        );
      })}
    </group>
  );
}

// Main scene component
function EnhancedWorldMapScene(props: EnhancedWorldMap3DProps) {
  const { camera, scene } = useThree();
  const { exchanges, latencyData, selectedPair, showTopology } = props;

  useEffect(() => {
    // Set better initial camera position
    camera.position.set(2, 1, 2);
    camera.lookAt(0, 0, 0);
    
    // Add some fog for depth
    scene.fog = new THREE.Fog(0x111827, 2, 5);
  }, [camera, scene]);

  // Filter valid exchanges
  const validExchanges = useMemo(() => {
    return exchanges.filter(exchange => {
      const [lon, lat] = exchange.coordinates;
      return !isNaN(lat) && !isNaN(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180;
    });
  }, [exchanges]);

  // Get connections for topology
  const connections = useMemo(() => {
    if (!showTopology) return [];
    
    return latencyData.slice(0, 15).map(data => {
      const fromExchange = validExchanges.find(e => e.id === data.from);
      const toExchange = validExchanges.find(e => e.id === data.to);
      
      if (fromExchange && toExchange) {
        return {
          from: fromExchange.coordinates,
          to: toExchange.coordinates,
          latency: data.latency,
          isSelected: selectedPair?.from === data.from && selectedPair?.to === data.to
        };
      }
      return null;
    }).filter(Boolean);
  }, [latencyData, validExchanges, selectedPair, showTopology]);

  return (
    <>
      {/* Lighting */}
      <ambientLight intensity={0.7} />
      <directionalLight position={[5, 5, 5]} intensity={0.9} castShadow />
      <pointLight position={[-3, -3, -3]} intensity={0.4} color="#1e40af" />
      
      {/* Earth and Grid */}
      <Earth />
      <GridLines />

      {/* Exchange Markers */}
      {validExchanges.map((exchange) => (
        <ExchangeMarker
          key={exchange.id}
          exchange={exchange}
          isSelected={
            selectedPair?.from === exchange.id || selectedPair?.to === exchange.id
          }
        />
      ))}

      {/* Latency Connections */}
      {connections.map((connection, index) => (
        <LatencyConnection
          key={index}
          from={connection.from}
          to={connection.to}
          latency={connection.latency}
          isSelected={connection.isSelected}
        />
      ))}

      {/* Data Flow Particles */}
      <DataFlowParticles latencyData={latencyData} exchanges={validExchanges} />

      {/* Controls */}
      <OrbitControls
        enablePan={true}
        enableZoom={true}
        enableRotate={true}
        minDistance={1.3}
        maxDistance={6}
        dampingFactor={0.05}
        rotateSpeed={0.5}
        zoomSpeed={0.8}
      />
    </>
  );
}

export default function EnhancedWorldMap3D(props: EnhancedWorldMap3DProps) {
  const [hasMounted, setHasMounted] = useState(false);

  useEffect(() => {
    setHasMounted(true);
  }, []);

  if (!hasMounted) {
    return (
      <div className="w-full h-full bg-gradient-to-br from-gray-900 to-blue-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <div className="text-white text-lg font-semibold">Loading 3D World Map</div>
          <div className="text-gray-400 text-sm">Initializing globe visualization...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full bg-gradient-to-br from-gray-900 to-blue-900">
      <Canvas
        camera={{ position: [2, 1, 2], fov: 60 }}
        gl={{
          antialias: true,
          alpha: false,
          powerPreference: "high-performance"
        }}
        shadows
        dpr={[1, 2]} // Better pixel ratio handling
      >
        <EnhancedWorldMapScene {...props} />
      </Canvas>
    </div>
  );
}