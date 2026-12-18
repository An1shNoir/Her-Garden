import { useSphereGeometry, useCylinderGeometry, useTorusGeometry, useCircleGeometry } from '../havva/geometry'

// ============================================
// TeaTable - Ornate dark teal-grey antique round wrought-iron garden table
// Dark bulbous ceramic vase with compact dark muted flowers/leaves
// Small dark teapot with handle/spout on round tray/saucer
// Single dark teacup on saucer
// ============================================

export function TeaTable({ position, materials }) {
  const { tableTeal, tableStem, tableBase, trayRim, trayBand, doily } = materials

  return (
    <group position={position}>
      {/* Table top - high poly */}
      <mesh position={[0, 0.38, 0]} castShadow receiveShadow material={tableTeal} geometry={useCylinderGeometry(0.58, 0.62, 0.055, 48)} />
      <mesh position={[0, 0.41, 0]} castShadow material={trayRim} geometry={useTorusGeometry(0.62, 0.022, 10, 48)} />

      {/* Table stem - tapered */}
      <mesh position={[0, 0.1, 0]} castShadow material={tableStem} geometry={useCylinderGeometry(0.065, 0.11, 0.7, 24, 4, false)} />
      <mesh position={[0, -0.05, 0]} castShadow material={tableBase} geometry={useCylinderGeometry(0.3, 0.34, 0.09, 32)} />
      <mesh position={[0, -0.095, 0]} castShadow material={tableBase} geometry={useCylinderGeometry(0.22, 0.3, 0.03, 32)} />

      {/* Base */}
      <mesh position={[0, -0.12, 0]} castShadow receiveShadow material={tableBase} geometry={useCylinderGeometry(0.38, 0.38, 0.04, 32)} />

      {/* Table decorative band */}
      <mesh position={[0, 0.0, 0]} castShadow material={trayBand} geometry={useTorusGeometry(0.34, 0.015, 10, 48)} />

      {/* Table lace doily - high poly */}
      <mesh position={[0, 0.44, 0]} rotation={[Math.PI / 2, 0, 0]} material={doily} geometry={useTorusGeometry(0.55, 0.015, 10, 48)} />
      <mesh position={[0, 0.442, 0]} rotation={[Math.PI / 2, 0, 0]} material={materials.doilyInner || doily} geometry={useCircleGeometry(0.52, 48)} />
    </group>
  )
}