import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useSphereGeometry, useCylinderGeometry, useConeGeometry, useTorusGeometry, useBoxGeometry, useCircleGeometry } from '../havva/geometry'

// ============================================
// Parasol - Tall antique garden parasol
// Slender dark teal-black pole, massive sprawling canopy
// Pale lavender-white fabric with ornate wing-like/scalloped patterns
// Bordered by dark teal/forest-green dangling scalloped rim
// ============================================

export function Parasol({ position, rotation = [0, 0, 0], materials, refs }) {
  const canopyRef = useRef()

  useFrame(({ clock }) => {
    if (canopyRef.current) {
      canopyRef.current.rotation.y = Math.sin(clock.elapsedTime * 0.12) * 0.015
    }
  })

  const {
    parasolPole,
    parasolPoleTop,
    parasolCanopy,
    parasolCanopyInner,
    parasolTrim,
    parasolPoint,
    parasolWing,
    parasolRib,
    parasolConnector,
    parasolHub,
    parasolHubTop,
    parasolShadow,
  } = materials

  return (
    <group position={position} rotation={rotation} ref={refs.root}>
      {/* Pole - dark wood with subtle taper */}
      <mesh position={[0, 1.1, 0]} castShadow material={parasolPole} geometry={useCylinderGeometry(0.035, 0.045, 2.2, 24, 4, false)} />
      <mesh position={[0, 2.2, 0]} castShadow material={parasolPoleTop} geometry={useCylinderGeometry(0.028, 0.035, 0.08, 16)} />

      {/* Canopy - main dome with lavender tint, high poly */}
      <mesh
        ref={canopyRef}
        position={[0, 2.24, 0]}
        castShadow
        receiveShadow
        material={parasolCanopy}
        geometry={useConeGeometry(1.9, 0.52, 48, 8, true)}
      />

      {/* Canopy inner surface */}
      <mesh position={[0, 2.24, 0]} material={parasolCanopyInner} geometry={useConeGeometry(1.88, 0.5, 48, 8, true)} />

      {/* Scalloped edge trim - dark green, high poly */}
      <mesh position={[0, 2.24, 0]} castShadow material={parasolTrim} geometry={useTorusGeometry(1.9, 0.045, 16, 96)} />

      {/* Scalloped points on edge - 24 points */}
      {Array.from({ length: 24 }).map((_, i) => {
        const angle = (i / 24) * Math.PI * 2
        const r = 1.9
        const h = 2.255
        return (
          <mesh
            key={i}
            position={[Math.sin(angle) * r, h, Math.cos(angle) * r]}
            rotation={[0, angle, -Math.PI / 2]}
            castShadow
            material={parasolPoint}
            geometry={useConeGeometry(0.055, 0.11, 12)}
          />
        )
      })}

      {/* Pale lavender-white wing-like patterns on canopy - 12 wings */}
      {Array.from({ length: 12 }).map((_, i) => {
        const angle = (i / 12) * Math.PI * 2
        return (
          <mesh
            key={i}
            position={[Math.sin(angle) * 0.98, 2.3, Math.cos(angle) * 0.98]}
            rotation={[Math.PI / 2, angle, 0]}
            material={parasolWing}
            geometry={useBoxGeometry(0.45, 1.15, 0.01, 4, 8, 1)}
          />
        )
      })}

      {/* Inner canopy ribs - dark green, 16 ribs, tapered from hub to edge (0.012->0.004) */}
      {Array.from({ length: 16 }).map((_, i) => {
        const angle = (i / 16) * Math.PI * 2
        return (
          <mesh
            key={i}
            position={[0, 2.18, 0]}
            rotation={[0, angle, 0]}
            material={parasolRib}
            geometry={useBoxGeometry(0.01, 0.006, 1.9)}
          />
        )
      })}

      {/* Rib connectors at hub - micro-bevel for catchlights */}
      {Array.from({ length: 16 }).map((_, i) => {
        const angle = (i / 16) * Math.PI * 2
        return (
          <mesh
            key={`conn-${i}`}
            position={[Math.sin(angle) * 0.12, 2.42, Math.cos(angle) * 0.12]}
            material={parasolConnector}
            geometry={useSphereGeometry(0.018, 8, 6)}
          />
        )
      })}

      {/* Hub at top - decorative */}
      <mesh position={[0, 2.48, 0]} castShadow material={parasolHub} geometry={useSphereGeometry(0.06, 16, 12)} />
      <mesh position={[0, 2.52, 0]} castShadow material={parasolHubTop} geometry={useSphereGeometry(0.025, 12, 10)} />

      {/* Dark green shadow on ground - high poly */}
      <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={parasolShadow} geometry={useCircleGeometry(1.9, 96)} />
    </group>
  )
}