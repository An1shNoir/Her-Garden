import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useSphereGeometry, useCylinderGeometry, useConeGeometry, useTorusGeometry, useCircleGeometry, useBoxGeometry } from '../havva/geometry'

// ============================================
// TeapotOnTray - Porcelain teapot, cup, tray with steam
// ============================================

export function TeapotOnTray({ position, materials, refs }) {
  const {
    trayRim,
    trayBand,
    ceramic,
    teapotAccent,
    goldRim,
    tea,
    teaHighlight,
    cupInner,
    steam,
  } = materials

  const steamRef = useRef()

  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    if (steamRef.current) {
      steamRef.current.forEach((puff, i) => {
        if (!puff.mesh) return
        const phase = (t * 0.65 + i * 0.33) % 1
        puff.mesh.position.y = 0.1 + phase * 0.25
        puff.mesh.position.x = Math.sin(phase * Math.PI * 2 + i) * 0.03
        puff.mesh.material.opacity = (1 - phase) * 0.28
        puff.mesh.scale.setScalar(0.7 + phase * 0.8)
      })
    }
  })

  // Initialize steam puffs
  if (!steamRef.current.length) {
    for (let i = 0; i < 3; i++) {
      steamRef.current.push({})
    }
  }

  return (
    <group position={position} ref={refs.root}>
      {/* Round tray - dark slate, high poly */}
      <mesh position={[0, 0.02, 0]} castShadow receiveShadow material={materials.trayBase || trayRim} geometry={useCylinderGeometry(0.3, 0.3, 0.02, 48)} />
      <mesh position={[0, 0.03, 0]} castShadow material={trayRim} geometry={useTorusGeometry(0.3, 0.015, 10, 48)} />
      {/* Tray decorative rim */}
      <mesh position={[0, 0.04, 0]} material={trayBand} geometry={useTorusGeometry(0.285, 0.008, 8, 48)} />

      {/* Teapot - porcelain, high poly */}
      <group position={[-0.06, 0.05, 0]}>
        {/* Body */}
        <mesh position={[0, 0.11, 0]} scale={[1, 0.85, 0.9]} castShadow material={ceramic} geometry={useSphereGeometry(0.15, 32, 24)} />
        {/* Body lower highlight */}
        <mesh position={[0, 0.02, 0]} scale={[0.95, 0.7, 0.85]} material={materials.teapotInner || ceramic} geometry={useSphereGeometry(0.15, 24, 16)} />
        {/* Lid */}
        <mesh position={[0, 0.24, 0]} castShadow material={ceramic} geometry={useConeGeometry(0.08, 0.05, 24)} />
        <mesh position={[0, 0.27, 0]} material={teapotAccent} geometry={useSphereGeometry(0.02, 12, 10)} />
        {/* Lid flange */}
        <mesh position={[0, 0.235, 0]} rotation={[Math.PI / 2, 0, 0]} material={materials.lidFlange || ceramic} geometry={useTorusGeometry(0.08, 0.005, 8, 24)} />
        {/* Spout - curved */}
        <group>
          <mesh position={[0.18, 0.12, 0]} rotation={[0, 0, Math.PI / 2]} castShadow material={ceramic} geometry={useCylinderGeometry(0.035, 0.045, 0.14, 16, 3, false)} />
          <mesh position={[0.31, 0.12, 0]} rotation={[0, 0, Math.PI / 2]} castShadow material={ceramic} geometry={useConeGeometry(0.045, 0.03, 12)} />
        </group>
        {/* Handle */}
        <mesh position={[-0.16, 0.15, 0]} rotation={[0, 0, Math.PI / 2]} material={teapotAccent} geometry={useTorusGeometry(0.07, 0.012, 10, 24)} />
        {/* Gold band at base */}
        <mesh position={[0, 0.025, 0]} rotation={[Math.PI / 2, 0, 0]} material={goldRim} geometry={useTorusGeometry(0.15, 0.006, 8, 32)} />
        {/* Gold band at neck */}
        <mesh position={[0, 0.195, 0]} rotation={[Math.PI / 2, 0, 0]} material={goldRim} geometry={useTorusGeometry(0.145, 0.005, 8, 32)} />
      </group>

      {/* Teacup and saucer - high poly */}
      <group position={[0.24, 0.05, 0]}>
        {/* Saucer */}
        <mesh position={[0, 0.02, 0]} castShadow material={ceramic} geometry={useCylinderGeometry(0.115, 0.125, 0.015, 28)} />
        <mesh position={[0, 0.028, 0]} material={materials.saucerRim || ceramic} geometry={useTorusGeometry(0.125, 0.006, 8, 28)} />
        {/* Cup */}
        <mesh position={[0, 0.075, 0]} castShadow material={ceramic} geometry={useCylinderGeometry(0.075, 0.085, 0.11, 24, 4, true)} />
        {/* Cup inner surface */}
        <mesh position={[0, 0.07, 0]} material={cupInner} geometry={useCylinderGeometry(0.07, 0.078, 0.105, 24, 4, true)} />
        {/* Cup handle */}
        <mesh position={[0.105, 0.075, 0]} rotation={[0, 0, Math.PI / 2]} material={ceramic} geometry={useTorusGeometry(0.04, 0.008, 10, 16)} />
        {/* Tea in cup - warm amber */}
        <mesh position={[0, 0.115, 0]} material={tea} geometry={useCircleGeometry(0.062, 24)} />
        {/* Tea surface highlight */}
        <mesh position={[0, 0.116, 0]} material={teaHighlight} geometry={useCircleGeometry(0.04, 16)} />
        {/* Gold rim on cup */}
        <mesh position={[0, 0.13, 0]} rotation={[Math.PI / 2, 0, 0]} material={goldRim} geometry={useTorusGeometry(0.085, 0.005, 8, 24)} />
      </group>

      {/* Steam from teapot */}
      <group position={[-0.06, 0.32, 0]} ref={steamRef}>
        {steamRef.current.map((_, i) => (
          <mesh
            key={i}
            ref={(el) => { steamRef.current[i].mesh = el }}
            position={[0, 0.12 + i * 0.02, 0]}
          >
            <useSphereGeometry args={[0.03, 12, 10]} />
            <meshBasicMaterial color="#fff1d6" transparent opacity={0.22} depthWrite={false} />
          </mesh>
        ))}
      </group>
    </group>
  )
}