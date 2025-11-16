// app/components/EnhancedWorldMap3D.tsx - COMPLETE ENHANCED VERSION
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

// Enhanced coordinate conversion
function latLonToVector3(lat: number, lon: number, radius: number): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);

  const x = -(radius * Math.sin(phi) * Math.cos(theta));
  const y = radius * Math.cos(phi);
  const z = radius * Math.sin(phi) * Math.sin(theta);

  return new THREE.Vector3(x, y, z);
}

// Enhanced Earth with multiple layers
function Earth() {
  const meshRef = useRef<THREE.Mesh>(null);
  
  useFrame((state) => {
    if (meshRef.current) {
      // Very slow rotation for natural effect
      meshRef.current.rotation.y = state.clock.elapsedTime * 0.05;
    }
  });

  return (
    <group>
      {/* Base Earth */}
      <Sphere ref={meshRef} args={[1, 64, 64]}>
        <meshPhongMaterial
          color="#1e3a8a"
          transparent
          opacity={0.95}
          specular={0x444444}
          shininess={15}
          emissive="#0f172a"
          emissiveIntensity={0.2}
        />
      </Sphere>
      
      {/* Atmosphere glow */}
      <Sphere args={[1.02, 48, 48]}>
        <meshBasicMaterial
          color="#3b82f6"
          transparent
          opacity={0.1}
          side={THREE.BackSide}
        />
      </Sphere>
    </group>
  );
}

// Enhanced grid system
function GridSystem() {
  return (
    <group>
      {/* Longitude lines */}
      {Array.from({ length: 24 }).map((_, i) => {
        const theta = (i / 24) * Math.PI * 2;
        const points = [];
        for (let j = 0; j <= 32; j++) {
          const phi = (j / 32) * Math.PI;
          const x = Math.sin(phi) * Math.cos(theta);
          const y = Math.cos(phi);
          const z = Math.sin(phi) * Math.sin(theta);
          points.push(new THREE.Vector3(x, y, z));
        }
        return (
          <line key={`longitude-${i}`}>
            <bufferGeometry>
              <bufferAttribute
                attach="attributes-position"
                count={points.length}
                array={new Float32Array(points.flatMap(p => [p.x, p.y, p.z]))}
                itemSize={3}
              />
            </bufferGeometry>
            <lineBasicMaterial color="#475569" transparent opacity={0.4} linewidth={1} />
          </line>
        );
      })}
      
      {/* Latitude lines */}
      {[-75, -60, -45, -30, -15, 0, 15, 30, 45, 60, 75].map((lat, i) => {
        const points = [];
        for (let j = 0; j <= 64; j++) {
          const lon = (j / 64) * Math.PI * 2;
          const position = latLonToVector3(lat, (lon * 180 / Math.PI) - 180, 1.005);
          points.push(position);
        }
        return (
          <line key={`latitude-${i}`}>
            <bufferGeometry>
              <bufferAttribute
                attach="attributes-position"
                count={points.length}
                array={new Float32Array(points.flatMap(p => [p.x, p.y, p.z]))}
                itemSize={3}
              />
            </bufferGeometry>
            <lineBasicMaterial color="#475569" transparent opacity={0.4} linewidth={1} />
          </line>
        );
      })}
    </group>
  );
}

// Enhanced exchange marker with animations
function ExchangeMarker({ exchange, isSelected }: { exchange: ExchangeServer; isSelected: boolean }) {
  const meshRef = useRef<THREE.Mesh>(null);
  const glowRef = useRef<THREE.Mesh>(null);
  const groupRef = useRef<THREE.Group>(null);

  const [lon, lat] = exchange.coordinates;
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
    if (meshRef.current && glowRef.current) {
      // Floating animation
      const floatY = Math.sin(state.clock.elapsedTime * 2 + exchange.id.length) * 0.01;
      meshRef.current.position.y = position.y + floatY;
      glowRef.current.position.y = position.y + floatY;

      // Pulsing animation for selected markers
      if (isSelected) {
        const pulse = 1.5 + Math.sin(state.clock.elapsedTime * 6) * 0.5;
        meshRef.current.scale.set(pulse, pulse, pulse);
        glowRef.current.scale.set(pulse * 1.5, pulse * 1.5, pulse * 1.5);
      } else {
        const gentlePulse = 1 + Math.sin(state.clock.elapsedTime * 2 + exchange.id.length) * 0.1;
        meshRef.current.scale.set(gentlePulse, gentlePulse, gentlePulse);
        glowRef.current.scale.set(gentlePulse * 1.3, gentlePulse * 1.3, gentlePulse * 1.3);
      }
    }
  });

  return (
    <group ref={groupRef} position={[position.x, position.y, position.z]}>
      {/* Connection line to Earth surface */}
      <line>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={2}
            array={new Float32Array([
              0, 0, 0,
              0, -position.y * 0.2, 0
            ])}
            itemSize={3}
          />
        </bufferGeometry>
        <lineBasicMaterial 
          color={getColor(exchange.cloudProvider)} 
          transparent 
          opacity={0.6}
          linewidth={2}
        />
      </line>

      {/* Glow effect */}
      <mesh ref={glowRef}>
        <sphereGeometry args={[0.04, 12, 12]} />
        <meshBasicMaterial 
          color={getGlowColor(exchange.cloudProvider)} 
          transparent 
          opacity={0.3}
        />
      </mesh>

      {/* Main marker */}
      <mesh ref={meshRef}>
        <sphereGeometry args={[0.02, 16, 16]} />
        <meshBasicMaterial color={getColor(exchange.cloudProvider)} />
      </mesh>

      {/* Label - only show on hover/select for performance */}
      {isSelected && (
        <Text
          position={[0.06, 0.04, 0]}
          fontSize={0.025}
          color="white"
          anchorX="left"
          anchorY="middle"
          font="/inter-regular.woff"
          // Fallback font
        >
          {exchange.name}
        </Text>
      )}
    </group>
  );
}

// Enhanced latency connection with curvature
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

  // Create beautiful arc
  const midPoint = new THREE.Vector3()
    .addVectors(fromVec, toVec)
    .normalize()
    .multiplyScalar(1.3); // Curvature height

  const curve = new THREE.QuadraticBezierCurve3(fromVec, midPoint, toVec);
  const points = curve.getPoints(32);

  const getColor = (latency: number) => {
    if (latency < 50) return '#10b981'; // green
    if (latency < 100) return '#f59e0b'; // yellow
    return '#ef4444'; // red
  };

  const getWidth = (isSelected: boolean, latency: number) => {
    if (isSelected) return 4;
    return Math.max(1, Math.min(3, 1 + latency / 100));
  };

  useFrame((state) => {
    if (lineRef.current) {
      const material = lineRef.current.material as THREE.LineBasicMaterial;
      
      // Animated pulsing
      if (isSelected) {
        material.opacity = 0.9 + Math.sin(state.clock.elapsedTime * 5) * 0.3;
      } else {
        material.opacity = 0.5 + Math.sin(state.clock.elapsedTime * 2) * 0.2;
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
        opacity={0.7}
      />
    </line>
  );
}

// Data flow particles for active connections
function DataFlowParticles({ latencyData, exchanges }: { latencyData: LatencyData[], exchanges: ExchangeServer[] }) {
  const [particles, setParticles] = useState<any[]>([]);

  useEffect(() => {
    // Create particles for low-latency connections
    const activeParticles = latencyData
      .filter(data => data.latency < 100)
      .slice(0, 8) // Limit for performance
      .map((data, index) => {
        const fromExchange = exchanges.find(e => e.id === data.from);
        const toExchange = exchanges.find(e => e.id === data.to);

        if (!fromExchange || !toExchange) return null;

        return {
          id: index,
          from: fromExchange.coordinates,
          to: toExchange.coordinates,
          progress: Math.random(),
          speed: 0.08 + Math.random() * 0.08,
          size: 0.006 + Math.random() * 0.004,
          color: data.latency < 50 ? '#10b981' : data.latency < 100 ? '#f59e0b' : '#ef4444'
        };
      })
      .filter(Boolean);

    setParticles(activeParticles);
  }, [latencyData, exchanges]);

  useFrame((state) => {
    setParticles(prev => 
      prev.map(particle => ({
        ...particle,
        progress: (particle.progress + particle.speed * 0.02) % 1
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
          .multiplyScalar(1.3);

        const curve = new THREE.QuadraticBezierCurve3(fromVec, midPoint, toVec);
        const position = curve.getPoint(particle.progress);

        return (
          <mesh key={particle.id} position={position}>
            <sphereGeometry args={[particle.size, 8, 8]} />
            <meshBasicMaterial color={particle.color} transparent opacity={0.9} />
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
    // Enhanced camera setup
    camera.position.set(2.5, 1.5, 2.5);
    camera.lookAt(0, 0, 0);
    
    // Add atmospheric fog
    scene.fog = new THREE.Fog(0x111827, 2, 8);
  }, [camera, scene]);

  // Filter valid exchanges
  const validExchanges = useMemo(() => {
    return exchanges.filter(exchange => {
      const [lon, lat] = exchange.coordinates;
      return !isNaN(lat) && !isNaN(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180;
    });
  }, [exchanges]);

  // Get active connections
  const connections = useMemo(() => {
    if (!showTopology) return [];
    
    return latencyData.slice(0, 20).map(data => {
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
      {/* Enhanced Lighting */}
      <ambientLight intensity={0.8} color="#3b82f6" />
      <directionalLight position={[10, 10, 5]} intensity={1.2} castShadow color="#ffffff" />
      <pointLight position={[-5, -5, -5]} intensity={0.5} color="#1e40af" />
      <pointLight position={[5, -5, 5]} intensity={0.3} color="#8b5cf6" />
      
      {/* Earth and Grid */}
      <Earth />
      <GridSystem />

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

      {/* Enhanced Controls */}
      <OrbitControls
        enablePan={true}
        enableZoom={true}
        enableRotate={true}
        minDistance={1.5}
        maxDistance={10}
        dampingFactor={0.05}
        rotateSpeed={0.8}
        zoomSpeed={1.2}
        panSpeed={0.8}
        target={[0, 0, 0]}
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
      <div className="w-full h-full bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-400 mx-auto mb-4"></div>
          <div className="text-white text-xl font-semibold mb-2">Initializing 3D Globe</div>
          <div className="text-blue-300 text-sm">Loading exchange infrastructure visualization...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900 relative">
      <Canvas
        camera={{ position: [2.5, 1.5, 2.5], fov: 75 }}
        gl={{
          antialias: true,
          alpha: false,
          powerPreference: "high-performance"
        }}
        shadows
        dpr={[1, 2]}
        style={{ 
          background: 'linear-gradient(135deg, #111827 0%, #1e3a8a 50%, #4c1d95 100%)'
        }}
      >
        <EnhancedWorldMapScene {...props} />
      </Canvas>
      
      {/* Overlay instructions */}
      <div className="absolute bottom-4 left-4 bg-black/50 backdrop-blur-sm rounded-lg p-3 text-sm">
        <div className="text-white font-semibold mb-1">Controls</div>
        <div className="text-gray-300 text-xs">
          • Drag to rotate • Scroll to zoom • Right-click to pan
        </div>
      </div>
    </div>
  );
}