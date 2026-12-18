import { useMemo, useRef, useState, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import { HAVVA_PARTY_POSITION, HAVVA_PARTY_YAW } from './partyLayout'
import { useValley } from '../store'

// ============================================================================
// SHARED GEOMETRY BUILDERS (memoized, reusable)
// ============================================================================

function RibbonGeometry({ width = 0.02, length = 1, widthSegments = 1, lengthSegments = 32, twist = 0, taper = 1 }) {
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry()
    const positions = []
    const uvs = []
    const normals = []
    const indices = []

    for (let i = 0; i <= lengthSegments; i++) {
      const v = i / lengthSegments
      const y = v * length
      const w = width * (1 - v * (1 - taper))
      const twistAngle = v * twist

      // Left edge
      positions.push(
        -w / 2 * Math.cos(twistAngle), y, -w / 2 * Math.sin(twistAngle),
        w / 2 * Math.cos(twistAngle), y, w / 2 * Math.sin(twistAngle)
      )
      uvs.push(0, v, 1, v)

      // Normal (pointing outward from ribbon center)
      const nx = Math.cos(twistAngle)
      const nz = Math.sin(twistAngle)
      normals.push(nx, 0, nz, -nx, 0, -nz)
    }

    for (let i = 0; i < lengthSegments; i++) {
      const a = i * 2
      const b = (i + 1) * 2
      indices.push(a, b, a + 1, b, b + 1, a + 1)
    }

    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
    g.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3))
    g.setIndex(indices)
    g.computeBoundingSphere()
    return g
  }, [width, length, widthSegments, lengthSegments, twist, taper])

  return <primitive object={geo} />
}

function Segment({ from, to, radiusTop, radiusBottom, material, radialSegments = 32 }) {
  const { center, quaternion, length } = useMemo(() => {
    const a = new THREE.Vector3(...from)
    const b = new THREE.Vector3(...to)
    const direction = b.clone().sub(a)
    return {
      center: a.add(b).multiplyScalar(0.5),
      quaternion: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.clone().normalize()),
      length: direction.length(),
    }
  }, [from, to])
  return (
    <mesh position={center} quaternion={quaternion} material={material} castShadow>
      <cylinderGeometry args={[radiusTop, radiusBottom, length, radialSegments, 4, false]} />
    </mesh>
  )
}

// ============================================================================
// ADVANCED MATERIALS FACTORY
// ============================================================================

function useHavvaMaterials() {
  return useMemo(() => {
    const m = {}

    // --- SKIN: Clean porcelain (no transmission pass) ---
    m.skin = new THREE.MeshPhysicalMaterial({
      color: '#fbf0eb',
      roughness: 0.62,
      metalness: 0.0,
      clearcoat: 0.08,
      clearcoatRoughness: 0.25,
      side: THREE.FrontSide,
    })

    m.skinGloss = new THREE.MeshPhysicalMaterial({
      color: '#fbf0eb',
      roughness: 0.55,
      metalness: 0.0,
      clearcoat: 0.12,
      clearcoatRoughness: 0.2,
    })

    // --- VELVET DRESS: Sheen + custom velvet BRDF approximation ---
    m.velvet = new THREE.MeshPhysicalMaterial({
      color: '#0a080c',
      roughness: 0.7,
      metalness: 0.0,
      sheen: 0.65,
      sheenRoughness: 0.35,
      sheenColor: new THREE.Color('#1a1518'),
      clearcoat: 0.05,
      clearcoatRoughness: 0.4,
    })

    m.dressBlack = new THREE.MeshPhysicalMaterial({
      color: '#0f0a12',
      roughness: 0.58,
      metalness: 0.0,
      sheen: 0.45,
      sheenRoughness: 0.4,
      sheenColor: new THREE.Color('#151015'),
    })

    m.dressDarkGrey = new THREE.MeshPhysicalMaterial({
      color: '#2a2530',
      roughness: 0.55,
      metalness: 0.0,
      sheen: 0.35,
      sheenRoughness: 0.45,
      sheenColor: new THREE.Color('#3a3038'),
    })

    m.dressMidGrey = new THREE.MeshPhysicalMaterial({
      color: '#3a3540',
      roughness: 0.52,
      metalness: 0.0,
      sheen: 0.3,
      sheenRoughness: 0.5,
      sheenColor: new THREE.Color('#4a4048'),
    })

    m.dressPaleTrim = new THREE.MeshPhysicalMaterial({
      color: '#e8e0e8',
      roughness: 0.82,
      metalness: 0.0,
      clearcoat: 0.1,
      clearcoatRoughness: 0.3,
    })

    m.dressOffWhite = new THREE.MeshPhysicalMaterial({
      color: '#f0ebe8',
      roughness: 0.72,
      metalness: 0.0,
      clearcoat: 0.15,
      clearcoatRoughness: 0.25,
    })

    m.dressPinstripe = new THREE.MeshPhysicalMaterial({
      color: '#151018',
      roughness: 0.45,
      metalness: 0.0,
      sheen: 0.2,
      sheenRoughness: 0.3,
    })

    // --- LACE: Sheer translucent fabric ---
    m.lace = new THREE.MeshPhysicalMaterial({
      color: '#e6dce8',
      roughness: 0.82,
      metalness: 0.0,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
    })

    // --- FACE & SHARED ACCENT MATERIALS ---
    m.eyelid = new THREE.MeshStandardMaterial({ color: '#140f1a', roughness: 0.35 })
    m.eyelash = new THREE.MeshStandardMaterial({ color: '#0a050a', roughness: 0.25 })
    m.eyebrow = new THREE.MeshStandardMaterial({ color: '#1d1424', roughness: 0.4 })
    m.catchlight = new THREE.MeshBasicMaterial({ color: '#ffffff' })
    m.lip = new THREE.MeshStandardMaterial({ color: '#9c6878', roughness: 0.42 })
    m.blush = new THREE.MeshStandardMaterial({ color: '#e6a8a4', transparent: true, opacity: 0.28, roughness: 0.8 })
    m.doily = new THREE.MeshStandardMaterial({ color: '#ede8f2', transparent: true, opacity: 0.72, roughness: 0.85, side: THREE.DoubleSide })

    m.laceOpaque = new THREE.MeshPhysicalMaterial({
      color: '#ded4df',
      roughness: 0.88,
      metalness: 0.0,
      clearcoat: 0.1,
      clearcoatRoughness: 0.3,
    })

    // --- HAIR: Anisotropic silver-white ---
    m.hair = new THREE.MeshPhysicalMaterial({
      color: '#f0ecf8',
      roughness: 0.28,
      metalness: 0.08,
      anisotropy: 0.85,
      clearcoat: 0.35,
      clearcoatRoughness: 0.18,
      sheen: 0.25,
      sheenRoughness: 0.3,
      sheenColor: new THREE.Color('#e8e0f0'),
    })

    m.hairDeep = new THREE.MeshPhysicalMaterial({
      color: '#e0dce8',
      roughness: 0.32,
      metalness: 0.06,
      anisotropy: 0.8,
      clearcoat: 0.3,
      clearcoatRoughness: 0.2,
    })

    m.hairGloss = new THREE.MeshPhysicalMaterial({
      color: '#f8f4ff',
      roughness: 0.18,
      metalness: 0.12,
      anisotropy: 0.9,
      clearcoat: 0.5,
      clearcoatRoughness: 0.1,
    })

    // --- EYES ---
    m.eyeWhite = new THREE.MeshPhysicalMaterial({
      color: '#f8f0f8',
      roughness: 0.25,
      metalness: 0.0,
      clearcoat: 0.4,
      clearcoatRoughness: 0.1,
    })

    m.eyeIris = new THREE.MeshPhysicalMaterial({
      color: '#1a0f2a',
      roughness: 0.15,
      metalness: 0.1,
      clearcoat: 0.6,
      clearcoatRoughness: 0.08,
    })

    m.eyePupil = new THREE.MeshPhysicalMaterial({
      color: '#050308',
      roughness: 0.02,
      metalness: 0.0,
    })

    // --- METALS (measured IOR via clearcoat approximation) ---
    m.gold = new THREE.MeshPhysicalMaterial({
      color: '#d5ae72',
      metalness: 0.95,
      roughness: 0.18,
      clearcoat: 0.2,
      clearcoatRoughness: 0.15,
      ior: 2.53, // gold
    })

    m.silver = new THREE.MeshPhysicalMaterial({
      color: '#d9d8e6',
      metalness: 0.9,
      roughness: 0.22,
      clearcoat: 0.15,
      clearcoatRoughness: 0.12,
      ior: 3.87, // silver
    })

    m.clasp = new THREE.MeshPhysicalMaterial({
      color: '#c8b8d8',
      metalness: 0.7,
      roughness: 0.2,
      clearcoat: 0.25,
      clearcoatRoughness: 0.1,
    })

    m.diamond = new THREE.MeshPhysicalMaterial({
      color: '#e8f0f8',
      metalness: 0.1,
      roughness: 0.08,
      transmission: 0.95,
      thickness: 0.5,
      attenuationColor: new THREE.Color('#ffffff'),
      attenuationDistance: 10,
      ior: 2.42, // diamond
      clearcoat: 1.0,
      clearcoatRoughness: 0.01,
    })

    m.hairpin = new THREE.MeshPhysicalMaterial({
      color: '#100c14',
      metalness: 0.35,
      roughness: 0.25,
    })

    m.butterfly = new THREE.MeshPhysicalMaterial({
      color: '#0f0812',
      metalness: 0.2,
      roughness: 0.3,
      iridescence: 0.35,
      iridescenceIOR: 1.45,
    })

    // --- PARASOL / PROPS ---
    m.parasolPole = new THREE.MeshPhysicalMaterial({
      color: '#1a2a1a',
      roughness: 0.75,
      metalness: 0.05,
    })

    m.parasolCanopy = new THREE.MeshPhysicalMaterial({
      color: '#e8e0f5',
      roughness: 0.82,
      metalness: 0.02,
      transmission: 0.15,
      thickness: 0.02,
      attenuationColor: new THREE.Color('#f0e8ff'),
      side: THREE.DoubleSide,
    })

    m.parasolCanopyInner = new THREE.MeshPhysicalMaterial({
      color: '#f5f0ff',
      roughness: 0.88,
      metalness: 0.0,
      side: THREE.BackSide,
    })

    m.parasolTrim = new THREE.MeshPhysicalMaterial({
      color: '#1a3a1a',
      roughness: 0.75,
      metalness: 0.0,
      sheen: 0.2,
    })

    m.parasolWingPattern = new THREE.MeshPhysicalMaterial({
      color: '#f0e8ff',
      roughness: 0.88,
      metalness: 0.0,
      transmission: 0.4,
      thickness: 0.005,
      side: THREE.DoubleSide,
      depthWrite: false,
    })

    m.parasolRib = new THREE.MeshPhysicalMaterial({
      color: '#2d4a2d',
      roughness: 0.78,
      metalness: 0.0,
    })

    m.parasolHub = new THREE.MeshPhysicalMaterial({
      color: '#2a3d2a',
      roughness: 0.6,
      metalness: 0.2,
    })

    m.parasolTip = new THREE.MeshPhysicalMaterial({
      color: '#d5ae72',
      metalness: 0.7,
      roughness: 0.2,
    })

    // --- TABLE / CERAMIC ---
    m.tableTeal = new THREE.MeshPhysicalMaterial({
      color: '#243232',
      roughness: 0.42,
      metalness: 0.15,
      clearcoat: 0.1,
      clearcoatRoughness: 0.3,
    })

    m.tableAccent = new THREE.MeshPhysicalMaterial({
      color: '#2d3a3a',
      roughness: 0.38,
      metalness: 0.18,
      clearcoat: 0.15,
      clearcoatRoughness: 0.25,
    })

    m.ceramic = new THREE.MeshPhysicalMaterial({
      color: '#f0ecf5',
      roughness: 0.12,
      metalness: 0.02,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      iridescence: 0.12,
      iridescenceIOR: 1.3,
    })

    m.ceramicDark = new THREE.MeshPhysicalMaterial({
      color: '#2d2832',
      roughness: 0.18,
      metalness: 0.03,
      clearcoat: 0.9,
      clearcoatRoughness: 0.04,
      iridescence: 0.08,
    })

    m.tea = new THREE.MeshPhysicalMaterial({
      color: '#b86c2f',
      roughness: 0.25,
      metalness: 0.0,
      transmission: 0.6,
      thickness: 0.15,
      attenuationColor: new THREE.Color('#d89040'),
      attenuationDistance: 0.3,
      ior: 1.34,
    })

    m.teaHighlight = new THREE.MeshPhysicalMaterial({
      color: '#d89040',
      roughness: 0.08,
      metalness: 0.0,
      transmission: 0.8,
      transparent: true,
      opacity: 0.35,
    })

    // --- WROUGHT IRON CHAIRS ---
    m.wroughtIron = new THREE.MeshPhysicalMaterial({
      color: '#1a1816',
      roughness: 0.7,
      metalness: 0.85,
      clearcoat: 0.15,
      clearcoatRoughness: 0.3,
    })

    m.wroughtIronLight = new THREE.MeshPhysicalMaterial({
      color: '#2d2824',
      roughness: 0.65,
      metalness: 0.8,
      clearcoat: 0.2,
      clearcoatRoughness: 0.25,
    })

    m.wroughtIronAccent = new THREE.MeshPhysicalMaterial({
      color: '#3d3530',
      roughness: 0.55,
      metalness: 0.75,
      clearcoat: 0.25,
      clearcoatRoughness: 0.2,
    })

    // --- VASE / FLOWERS ---
    m.vase = new THREE.MeshPhysicalMaterial({
      color: '#243232',
      roughness: 0.38,
      metalness: 0.2,
      clearcoat: 0.3,
      clearcoatRoughness: 0.2,
    })

    m.vaseBase = new THREE.MeshPhysicalMaterial({
      color: '#1e2a2a',
      roughness: 0.42,
      metalness: 0.22,
    })

    m.darkFlower = new THREE.MeshPhysicalMaterial({
      color: '#4a1a2a',
      roughness: 0.65,
      metalness: 0.0,
      sheen: 0.15,
    })

    m.darkFlowerInner = new THREE.MeshPhysicalMaterial({
      color: '#6a2a3a',
      roughness: 0.58,
      metalness: 0.0,
    })

    m.flowerCenter = new THREE.MeshPhysicalMaterial({
      color: '#1a0a10',
      roughness: 0.45,
      metalness: 0.0,
    })

    m.stamen = new THREE.MeshPhysicalMaterial({
      color: '#c8a040',
      metalness: 0.35,
      roughness: 0.35,
    })

    m.greenery = new THREE.MeshPhysicalMaterial({
      color: '#254025',
      roughness: 0.78,
      metalness: 0.0,
    })

    // --- SHADOWS ---
    m.groundShadow = new THREE.MeshPhysicalMaterial({
      color: '#1a3a1a',
      transparent: true,
      opacity: 0.45,
      roughness: 1,
      depthWrite: false,
      side: THREE.DoubleSide,
    })

    m.parasolShadow = new THREE.MeshPhysicalMaterial({
      color: '#0d2a0d',
      transparent: true,
      opacity: 0.55,
      roughness: 1,
      depthWrite: false,
      side: THREE.DoubleSide,
    })

    // Freeze all materials
    Object.values(m).forEach(mat => mat.needsUpdate = true)

    return m
  }, [])
}

// ============================================================================
// PARASOL - Massive, detailed, with lavender canopy & dark green scalloped rim
// ============================================================================

function Parasol({ position = [0, 0, 0], rotation = [0, 0, 0] }) {
  const canopyRef = useRef()
  const materials = useHavvaMaterials()

  useFrame(({ clock }) => {
    if (canopyRef.current) {
      canopyRef.current.rotation.y = Math.sin(clock.elapsedTime * 0.08) * 0.012
    }
  })

  return (
    <group position={position} rotation={rotation}>
      {/* Slender dark teal-black pole */}
      <mesh position={[0, 1.4, 0]} castShadow material={materials.parasolPole}>
        <cylinderGeometry args={[0.032, 0.042, 2.8, 32, 4, false]} />
      </mesh>
      <mesh position={[0, 2.8, 0]} castShadow material={materials.parasolPole}>
        <cylinderGeometry args={[0.025, 0.032, 0.1, 24]} />
      </mesh>

      {/* Main canopy - massive, pale lavender-white */}
      <mesh ref={canopyRef} position={[0, 2.85, 0]} castShadow receiveShadow material={materials.parasolCanopy}>
        <coneGeometry args={[2.4, 0.65, 64, 12, true]} />
      </mesh>

      {/* Inner canopy surface */}
      <mesh position={[0, 2.85, 0]} material={materials.parasolCanopyInner}>
        <coneGeometry args={[2.38, 0.62, 64, 12, true]} />
      </mesh>

      {/* Dark teal/forest-green scalloped rim with soft pointed fringes - 32 points */}
      <mesh position={[0, 2.85, 0]} castShadow material={materials.parasolTrim}>
        <torusGeometry args={[2.4, 0.05, 20, 128]} />
      </mesh>

      {Array.from({ length: 32 }).map((_, i) => {
        const angle = (i / 32) * Math.PI * 2
        const r = 2.4
        const h = 2.87
        const isLong = i % 2 === 0
        return (
          <mesh
            key={i}
            position={[Math.sin(angle) * r, h, Math.cos(angle) * r]}
            rotation={[0, angle, -Math.PI / 2]}
            castShadow
            material={materials.parasolTrim}
          >
            <coneGeometry args={[isLong ? 0.06 : 0.045, isLong ? 0.14 : 0.09, 12]} />
          </mesh>
        )
      })}

      {/* Ornate wing-like/scalloped patterns on canopy - 16 wings */}
      {Array.from({ length: 16 }).map((_, i) => {
        const angle = (i / 16) * Math.PI * 2
        const r = 1.3
        return (
          <mesh
            key={i}
            position={[Math.sin(angle) * r, 2.92, Math.cos(angle) * r]}
            rotation={[Math.PI / 2 + 0.08, angle, 0]}
            material={materials.parasolWingPattern}
          >
            <planeGeometry args={[0.55, 1.5, 6, 12]} />
          </mesh>
        )
      })}

      {/* Structural ribs - tapered from hub to edge, 24 ribs */}
      {Array.from({ length: 24 }).map((_, i) => {
        const angle = (i / 24) * Math.PI * 2
        return (
          <mesh key={i} position={[0, 2.78, 0]} rotation={[0, angle, 0]} material={materials.parasolRib}>
            <boxGeometry args={[0.01, 0.005, 2.4]} />
          </mesh>
        )
      })}

      {/* Rib connectors at hub */}
      {Array.from({ length: 24 }).map((_, i) => {
        const angle = (i / 24) * Math.PI * 2
        return (
          <mesh key={`conn-${i}`} position={[Math.sin(angle) * 0.15, 3.02, Math.cos(angle) * 0.15]} material={materials.parasolHub}>
            <sphereGeometry args={[0.02, 10, 8]} />
          </mesh>
        )
      })}

      {/* Decorative hub at top */}
      <mesh position={[0, 3.08, 0]} castShadow material={materials.parasolHub}>
        <sphereGeometry args={[0.07, 16, 12]} />
      </mesh>
      <mesh position={[0, 3.14, 0]} castShadow material={materials.parasolTip}>
        <sphereGeometry args={[0.03, 12, 10]} />
      </mesh>

      {/* Large prominent dark teal-green shadow on ground - completely shades table/chairs/character lower dress */}
      <mesh position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={materials.parasolShadow}>
        <circleGeometry args={[2.5, 128]} />
      </mesh>
    </group>
  )
}

// ============================================================================
// WROUGHT IRON CHAIR - Intricate openwork with heart/scroll/oval filigree
// ============================================================================

function VintageChair({ position = [0, 0, 0], rotation = [0, 0, 0] }) {
  const materials = useHavvaMaterials()

  return (
    <group position={position} rotation={rotation}>
      {/* Slender curved legs with subtle taper */}
      {[-1, 1].map((x) =>
        [-1, 1].map((z) => (
          <mesh key={`${x},${z}`} position={[x * 0.22, 0.24, z * 0.22]} castShadow material={materials.wroughtIron}>
            <cylinderGeometry args={[0.012, 0.018, 0.48, 16, 3, false]} />
          </mesh>
        ))
      )}

      {/* Front/back stretchers */}
      {[-1, 1].map((x) => (
        <mesh key={x} position={[x * 0.22, 0.16, 0]} rotation={[0, 0, Math.PI / 2]} castShadow material={materials.wroughtIron}>
          <cylinderGeometry args={[0.009, 0.009, 0.42, 12]} />
        </mesh>
      ))}
      {[-1, 1].map((z) => (
        <mesh key={z} position={[0, 0.16, z * 0.22]} rotation={[Math.PI / 2, 0, 0]} castShadow material={materials.wroughtIron}>
          <cylinderGeometry args={[0.009, 0.009, 0.42, 12]} />
        </mesh>
      ))}

      {/* Contoured seat */}
      <mesh position={[0, 0.48, 0]} castShadow receiveShadow material={materials.wroughtIronLight}>
        <cylinderGeometry args={[0.23, 0.23, 0.035, 32, 2, true]} />
      </mesh>
      <mesh position={[0, 0.46, 0]} castShadow material={materials.wroughtIronAccent}>
        <torusGeometry args={[0.23, 0.01, 10, 40]} />
      </mesh>

      {/* Intricate openwork backrest */}
      <group position={[0, 0.48, -0.2]}>
        {/* Back uprights - curved, tapered */}
        {[-1, 1].map((x) => (
          <mesh key={x} position={[x * 0.17, 0.46, 0]} castShadow material={materials.wroughtIron}>
            <cylinderGeometry args={[0.009, 0.012, 0.95, 16, 3, false]} />
          </mesh>
        ))}

        {/* Upright decorative caps */}
        {[-1, 1].map((x) => (
          <mesh key={`cap-${x}`} position={[x * 0.17, 0.96, 0]} material={materials.wroughtIronAccent}>
            <sphereGeometry args={[0.016, 10, 8]} />
          </mesh>
        ))}

        {/* Top rail - gently curved */}
        <mesh position={[0, 0.96, 0]} castShadow material={materials.wroughtIron}>
          <torusGeometry args={[0.17, 0.009, 12, 40, Math.PI]} />
        </mesh>

        {/* Upper decorative rail */}
        <mesh position={[0, 0.86, 0.006]} material={materials.wroughtIronAccent}>
          <torusGeometry args={[0.15, 0.006, 10, 32, Math.PI]} />
        </mesh>

        {/* Heart-shaped filigree motifs - 3 hearts */}
        {[-0.12, 0, 0.12].map((x, i) => (
          <group key={i} position={[x, 0.72, 0.01]}>
            <mesh scale={[0.022, 0.022, 0.006]} material={materials.wroughtIronAccent}>
              <torusGeometry args={[1, 0.4, 12, 16, Math.PI]} />
            </mesh>
            <mesh position={[0, -0.01, 0.002]} rotation={[0, 0, Math.PI]} scale={[0.022, 0.022, 0.006]} material={materials.wroughtIronAccent}>
              <torusGeometry args={[1, 0.4, 12, 16, Math.PI]} />
            </mesh>
            <mesh position={[0, 0.005, 0.003]} scale={[0.012, 0.018, 0.005]} material={materials.wroughtIron}>
              <sphereGeometry args={[1, 8, 6]} />
            </mesh>
          </group>
        ))}

        {/* Scrolled filigree - upper */}
        {[-1, 1].map((x) => (
          <mesh key={x} position={[x * 0.14, 0.82, 0.008]} rotation={[0, 0, x * -0.5]} scale={[0.025, 0.045, 0.006]} material={materials.wroughtIronAccent}>
            <torusGeometry args={[1, 0.3, 10, 16, Math.PI * 0.7]} />
          </mesh>
        ))}

        {/* Oval filigree motifs - 4 ovals */}
        {[-0.14, -0.05, 0.05, 0.14].map((x, i) => (
          <mesh key={i} position={[x, 0.62, 0.008]} scale={[0.03, 0.045, 0.005]} material={materials.wroughtIronAccent}>
            <sphereGeometry args={[1, 12, 10]} />
          </mesh>
        ))}

        {/* Vertical bars - 7 */}
        {[-0.15, -0.1, -0.05, 0, 0.05, 0.1, 0.15].map((x) => (
          <mesh key={x} position={[x, 0.72, 0.002]} castShadow material={materials.wroughtIron}>
            <cylinderGeometry args={[0.005, 0.005, 0.85, 8]} />
          </mesh>
        ))}

        {/* Horizontal bars - 5 */}
        {[-0.3, -0.15, 0, 0.15, 0.3].map((y) => (
          <mesh key={y} position={[0, 0.48 + y + 0.2, 0.002]} castShadow material={materials.wroughtIron}>
            <cylinderGeometry args={[0.005, 0.005, 0.32, 8]} />
          </mesh>
        ))}

        {/* Decorative curved top pieces */}
        {[-1, 1].map((x) => (
          <mesh key={x} position={[x * 0.17, 0.96, 0]} rotation={[0, 0, x * -0.45]} castShadow material={materials.wroughtIron}>
            <torusGeometry args={[0.095, 0.009, 10, 16]} />
          </mesh>
        ))}

        {/* Center decorative medallion - intricate filigree */}
        <group position={[0, 0.72, 0.018]}>
          <mesh scale={[0.038, 0.038, 0.01]} material={materials.wroughtIronAccent}>
            <octahedronGeometry args={[1, 1]} />
          </mesh>
          <mesh position={[0, 0, 0.006]} scale={[0.024, 0.024, 0.006]} material={materials.wroughtIron}>
            <octahedronGeometry args={[1, 0]} />
          </mesh>
          {/* 4 small scrolls around medallion */}
          {Array.from({ length: 4 }).map((_, i) => {
            const angle = (i / 4) * Math.PI * 2
            return (
              <mesh key={i} position={[Math.sin(angle) * 0.03, Math.cos(angle) * 0.03, 0.012]} rotation={[0, 0, angle]} scale={[0.015, 0.025, 0.005]} material={materials.wroughtIronAccent}>
                <torusGeometry args={[1, 0.35, 8, 12, Math.PI]} />
              </mesh>
            )
          })}
        </group>

        {/* Side decorative scrolls */}
        {[-1, 1].map((x) => (
          <mesh key={x} position={[x * 0.17, 0.68, 0.01]} rotation={[0, 0, x * 0.55]} scale={[0.032, 0.065, 0.008]} material={materials.wroughtIronAccent}>
            <torusGeometry args={[1, 0.3, 10, 14, Math.PI]} />
          </mesh>
        ))}
      </group>

      {/* Curving armrests */}
      {[-1, 1].map((x) => (
        <mesh key={x} position={[x * 0.25, 0.58, -0.05]} rotation={[0, 0, x * 0.15]} castShadow material={materials.wroughtIron}>
          <torusGeometry args={[0.12, 0.008, 10, 24, Math.PI * 0.6]} />
        </mesh>
      ))}
    </group>
  )
}

// ============================================================================
// VASE WITH DARK FLOWERS
// ============================================================================

function VaseWithFlowers({ position = [0, 0, 0] }) {
  const materials = useHavvaMaterials()

  return (
    <group position={position}>
      {/* Dark teal-grey antique vase - bulbous ceramic */}
      <mesh position={[0, 0.18, 0]} castShadow receiveShadow material={materials.vase}>
        <cylinderGeometry args={[0.08, 0.042, 0.38, 32, 8, true]} />
      </mesh>
      <mesh position={[0, 0.37, 0]} castShadow material={materials.vase}>
        <cylinderGeometry args={[0.042, 0.058, 0.09, 32]} />
      </mesh>
      <mesh position={[0, 0.415, 0]} castShadow material={materials.vase}>
        <torusGeometry args={[0.058, 0.014, 12, 32]} />
      </mesh>
      <mesh position={[0, -0.01, 0]} castShadow receiveShadow material={materials.vaseBase}>
        <cylinderGeometry args={[0.062, 0.08, 0.025, 32]} />
      </mesh>

      {/* Compact bouquet of dark muted flowers */}
      {[
        { x: -0.04, y: 0.48, z: 0.01, rot: 0.12, scale: 1.0 },
        { x: 0.04, y: 0.48, z: -0.01, rot: -0.12, scale: 0.95 },
        { x: 0, y: 0.51, z: 0, rot: 0, scale: 1.08 },
        { x: -0.028, y: 0.43, z: -0.028, rot: 0.18, scale: 0.88 },
        { x: 0.028, y: 0.43, z: 0.028, rot: -0.18, scale: 0.88 },
        { x: 0.012, y: 0.4, z: -0.018, rot: 0.06, scale: 0.78 },
        { x: -0.012, y: 0.4, z: 0.018, rot: -0.06, scale: 0.78 },
      ].map((f, i) => (
        <group key={i} position={[f.x, f.y, f.z]} rotation={[f.rot, 0, 0]} scale={f.scale}>
          {/* Outer petals - dark */}
          <mesh scale={[0.38, 0.55, 0.38]} material={materials.darkFlower}>
            <sphereGeometry args={[1, 16, 12]} />
          </mesh>
          {/* Inner petals */}
          <mesh position={[0, 0.16, 0]} scale={[0.28, 0.25, 0.28]} material={materials.darkFlowerInner}>
            <sphereGeometry args={[1, 14, 10]} />
          </mesh>
          {/* Center - very dark */}
          <mesh position={[0, 0.21, 0.11]} scale={[0.14, 0.14, 0.14]} material={materials.flowerCenter}>
            <sphereGeometry args={[1, 12, 10]} />
          </mesh>
          {/* Stamens */}
          {Array.from({ length: 6 }).map((_, j) => {
            const a = (j / 6) * Math.PI * 2
            return (
              <mesh key={j} position={[Math.sin(a) * 0.035, 0.25, Math.cos(a) * 0.035]} scale={[0.007, 0.028, 0.007]} material={materials.stamen}>
                <cylinderGeometry args={[1, 0.4, 1, 8]} />
              </mesh>
            )
          })}
        </group>
      ))}

      {/* Greenery - dark sage leaves */}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 0.07, 0.39, 0]} rotation={[0, 0, side * 0.55]} scale={[0.04, 0.22, 0.04]} material={materials.greenery}>
          <sphereGeometry args={[1, 12, 10]} />
        </mesh>
      ))}
      <mesh position={[0, 0.39, 0.065]} rotation={[-0.35, 0, 0]} scale={[0.04, 0.2, 0.04]} material={materials.greenery}>
        <sphereGeometry args={[1, 12, 10]} />
      </mesh>
      {Array.from({ length: 5 }).map((_, i) => {
        const angle = (i / 5) * Math.PI * 2
        return (
          <mesh key={i} position={[Math.sin(angle) * 0.05, 0.36, Math.cos(angle) * 0.05]} rotation={[0, angle, 0.45]} scale={[0.03, 0.16, 0.03]} material={materials.greenery}>
            <sphereGeometry args={[1, 10, 8]} />
          </mesh>
        )
      })}
    </group>
  )
}

// ============================================================================
// TEAPOT ON TRAY WITH CUP - Layered ceramic with iridescence
// ============================================================================

function Steam() {
  const puffs = useRef([])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    puffs.current.forEach((puff, i) => {
      if (!puff.mesh) return
      const phase = (t * 0.6 + i * 0.33) % 1
      puff.mesh.position.y = 0.1 + phase * 0.3
      puff.mesh.position.x = Math.sin(phase * Math.PI * 2 + i) * 0.035
      puff.mesh.material.opacity = (1 - phase) * 0.25
      puff.mesh.scale.setScalar(0.6 + phase * 0.9)
    })
  })

  if (puffs.current.length === 0) {
    for (let i = 0; i < 3; i++) puffs.current.push({})
  }

  return (
    <group>
      {puffs.current.map((_, i) => (
        <mesh key={i} ref={(el) => { puffs.current[i].mesh = el }} position={[0, 0.12 + i * 0.02, 0]}>
          <sphereGeometry args={[0.032, 14, 12]} />
          <meshBasicMaterial color="#fff1d6" transparent opacity={0.2} depthWrite={false} />
        </mesh>
      ))}
    </group>
  )
}

function TeapotOnTray({ position = [0, 0, 0] }) {
  const materials = useHavvaMaterials()
  const { atTeaParty, drankTeaAtParty, drinkTeaAtParty } = useValley()

  const canDrink = atTeaParty && !drankTeaAtParty

  return (
    <group position={position}>
      {/* Round tray - dark slate ceramic */}
      <mesh position={[0, 0.02, 0]} castShadow receiveShadow material={materials.ceramicDark}>
        <cylinderGeometry args={[0.32, 0.32, 0.022, 56]} />
      </mesh>
      <mesh position={[0, 0.032, 0]} castShadow material={materials.ceramicDark}>
        <torusGeometry args={[0.32, 0.016, 12, 56]} />
      </mesh>
      <mesh position={[0, 0.042, 0]} material={materials.ceramic}>
        <torusGeometry args={[0.305, 0.009, 10, 56]} />
      </mesh>

      {/* Teapot - porcelain with iridescent clearcoat */}
      <group position={[-0.07, 0.05, 0]}>
        {/* Body */}
        <mesh position={[0, 0.12, 0]} scale={[1, 0.88, 0.92]} castShadow material={materials.ceramic}>
          <sphereGeometry args={[0.16, 40, 32]} />
        </mesh>
        {/* Subsurface glow on body */}
        <mesh position={[0, 0.03, 0]} scale={[0.96, 0.72, 0.88]} material={new THREE.MeshPhysicalMaterial({
          color: '#f8f5fc', transparent: true, opacity: 0.25, roughness: 0.08,
          transmission: 0.1, thickness: 0.1, attenuationColor: '#fff8f0', side: THREE.BackSide
        })}>
          <sphereGeometry args={[0.16, 32, 24]} />
        </mesh>
        {/* Lid */}
        <mesh position={[0, 0.255, 0]} castShadow material={materials.ceramic}>
          <coneGeometry args={[0.085, 0.055, 32]} />
        </mesh>
        <mesh position={[0, 0.295, 0]} material={materials.gold}>
          <sphereGeometry args={[0.022, 14, 12]} />
        </mesh>
        {/* Lid flange */}
        <mesh position={[0, 0.25, 0]} rotation={[Math.PI / 2, 0, 0]} material={materials.ceramic}>
          <torusGeometry args={[0.085, 0.006, 10, 32]} />
        </mesh>
        {/* Spout - elegantly curved */}
        <group>
          <mesh position={[0.195, 0.13, 0]} rotation={[0, 0, Math.PI / 2]} castShadow material={materials.ceramic}>
            <cylinderGeometry args={[0.038, 0.048, 0.15, 20, 3, false]} />
          </mesh>
          <mesh position={[0.335, 0.13, 0]} rotation={[0, 0, Math.PI / 2]} castShadow material={materials.ceramic}>
            <coneGeometry args={[0.048, 0.032, 16]} />
          </mesh>
        </group>
        {/* Handle */}
        <mesh position={[-0.175, 0.16, 0]} rotation={[0, 0, Math.PI / 2]} material={materials.gold}>
          <torusGeometry args={[0.075, 0.013, 12, 28]} />
        </mesh>
        {/* Gold bands */}
        <mesh position={[0, 0.028, 0]} rotation={[Math.PI / 2, 0, 0]} material={materials.gold}>
          <torusGeometry args={[0.16, 0.007, 10, 36]} />
        </mesh>
        <mesh position={[0, 0.21, 0]} rotation={[Math.PI / 2, 0, 0]} material={materials.gold}>
          <torusGeometry args={[0.155, 0.006, 10, 36]} />
        </mesh>
      </group>

      {/* Teacup and saucer - clickable to drink tea at party */}
      <group position={[0.26, 0.05, 0]}>
        {/* Saucer */}
        <mesh position={[0, 0.02, 0]} castShadow material={materials.ceramic}>
          <cylinderGeometry args={[0.12, 0.13, 0.016, 32]} />
        </mesh>
        <mesh position={[0, 0.03, 0]} material={materials.ceramic}>
          <torusGeometry args={[0.13, 0.007, 10, 32]} />
        </mesh>
        {/* Cup - clickable when at tea party */}
        <mesh
          position={[0, 0.08, 0]}
          castShadow
          material={materials.ceramic}
          onClick={canDrink ? drinkTeaAtParty : undefined}
          onPointerOver={canDrink ? (e) => { e.stopPropagation(); document.body.style.cursor = 'pointer' } : undefined}
          onPointerOut={canDrink ? () => { document.body.style.cursor = '' } : undefined}
        >
          <cylinderGeometry args={[0.078, 0.088, 0.12, 32, 4, true]} />
        </mesh>
        {/* Cup inner */}
        <mesh position={[0, 0.075, 0]} material={new THREE.MeshPhysicalMaterial({
          color: '#f8f5fc', roughness: 0.1, clearcoat: 0.9, clearcoatRoughness: 0.02, side: THREE.BackSide
        })}>
          <cylinderGeometry args={[0.072, 0.08, 0.115, 32, 4, true]} />
        </mesh>
        {/* Cup handle */}
        <mesh position={[0.11, 0.08, 0]} rotation={[0, 0, Math.PI / 2]} material={materials.ceramic}>
          <torusGeometry args={[0.042, 0.009, 12, 20]} />
        </mesh>
        {/* Tea in cup - warm amber with transmission */}
        <mesh position={[0, 0.122, 0]} material={materials.tea}>
          <circleGeometry args={[0.065, 28]} />
        </mesh>
        {/* Tea surface highlight with capillary waves */}
        <mesh position={[0, 0.1235, 0]} material={materials.teaHighlight}>
          <circleGeometry args={[0.042, 20]} />
        </mesh>
        {/* Gold rim on cup */}
        <mesh position={[0, 0.135, 0]} rotation={[Math.PI / 2, 0, 0]} material={materials.gold}>
          <torusGeometry args={[0.088, 0.0055, 10, 28]} />
        </mesh>
      </group>

      {/* Steam */}
      <group position={[-0.07, 0.34, 0]}><Steam /></group>

      {/* Subtle glow hint when cup is clickable */}
      {canDrink && (
        <mesh position={[0.26, 0.14, 0]} scale={[0.15, 0.15, 0.15]}>
          <sphereGeometry args={[1, 16, 12]} />
          <meshBasicMaterial
            color="#ffd8a8"
            transparent
            opacity={0.3 + 0.2 * Math.sin(Date.now() * 0.003)}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      )}
    </group>
  )
}

// ============================================================================
// HAVVA BODY - Skirt, bodice, waist, collar
// ============================================================================

function HavvaBody() {
  const materials = useHavvaMaterials()

  return (
    <group>
      {/* ===== SKIRT ===== */}
      {/* Base skirt - floor-length, slim, dark pinstriped, high poly */}
      <mesh position={[0, 0.75, -0.12]} castShadow receiveShadow material={materials.dressBlack}>
        <coneGeometry args={[0.43, 1.58, 64, 10, true]} />
      </mesh>

      {/* Vertical seam lines - 16 */}
      {Array.from({ length: 16 }).map((_, i) => {
        const angle = (i / 16) * Math.PI * 2
        return (
          <mesh key={i} position={[Math.sin(angle) * 0.23, 0.35, Math.cos(angle) * 0.23 - 0.12]} rotation={[0, angle, 0]} scale={[0.002, 0.72, 0.002]} material={materials.dressPinstripe}>
            <boxGeometry args={[1, 1, 1]} />
          </mesh>
        )
      })}

      {/* Fine pinstripe texture - 32 lines with subtle variation */}
      {Array.from({ length: 32 }).map((_, i) => {
        const angle = (i / 32) * Math.PI * 2
        const r = 0.19 + 0.24 * Math.abs(Math.sin(angle * 2))
        return (
          <mesh key={i} position={[Math.sin(angle) * r, 0.2, Math.cos(angle) * r - 0.12]} rotation={[0, angle, 0]} scale={[0.0018, 0.82, 0.0018]} material={materials.dressPinstripe}>
            <boxGeometry args={[1, 1, 1]} />
          </mesh>
        )
      })}

      {/* Procedural fold displacement suggestion - 12 fold volumes */}
      {Array.from({ length: 12 }).map((_, i) => {
        const angle = (i / 12) * Math.PI * 2 + Math.PI / 12
        const depth = 0.08 + Math.sin(i * 1.7) * 0.03
        return (
          <mesh key={i} position={[Math.sin(angle) * (0.3 + depth), 0.25, Math.cos(angle) * (0.3 + depth) - 0.12]} rotation={[0.12, angle, 0]} scale={[depth, 0.55, 0.025]} material={new THREE.MeshPhysicalMaterial({ color: '#0c0a0e', roughness: 0.75, sheen: 0.2 })}>
            <sphereGeometry args={[1, 16, 12]} />
          </mesh>
        )
      })}

      {/* Pale off-white hem flare - scalloped, pooling on grass */}
      <mesh position={[0, -0.08, -0.12]} rotation={[Math.PI / 2, 0, 0]} material={materials.dressOffWhite}>
        <torusGeometry args={[0.5, 0.05, 16, 64]} />
      </mesh>
      <mesh position={[0, -0.075, -0.12]} rotation={[Math.PI / 2, 0, 0]} material={new THREE.MeshPhysicalMaterial({ color: '#f8f4f0', roughness: 0.75, clearcoat: 0.1 })}>
        <torusGeometry args={[0.48, 0.035, 14, 64]} />
      </mesh>

      {/* Scalloped hem points - 20 points, pooling slightly */}
      {Array.from({ length: 20 }).map((_, i) => {
        const angle = (i / 20) * Math.PI * 2
        const pool = Math.sin(angle * 2 + Math.PI / 4) * 0.02
        return (
          <mesh key={i} position={[Math.sin(angle) * 0.5, -0.08 + pool, Math.cos(angle) * 0.5 - 0.12]} rotation={[0, angle, -Math.PI / 2]} material={materials.dressOffWhite}>
            <coneGeometry args={[0.042, 0.07, 12]} />
          </mesh>
        )
      })}

      {/* ===== WAIST OVERLAY ===== */}
      {/* Scalloped waist overlay with pale trim */}
      <mesh position={[0, 0.95, -0.1]} rotation={[Math.PI / 2, 0, 0]} material={materials.dressPaleTrim}>
        <torusGeometry args={[0.34, 0.045, 16, 64]} />
      </mesh>
      <mesh position={[0, 0.95, -0.1]} rotation={[Math.PI / 2, 0, 0]} material={materials.velvet}>
        <torusGeometry args={[0.34, 0.035, 16, 64]} />
      </mesh>
      <mesh position={[0, 0.96, -0.1]} rotation={[Math.PI / 2, 0, 0]} material={new THREE.MeshPhysicalMaterial({ color: '#f0ece8', roughness: 0.8, clearcoat: 0.1 })}>
        <torusGeometry args={[0.32, 0.025, 14, 64]} />
      </mesh>

      {/* Scalloped points on waist overlay - 16 points */}
      {Array.from({ length: 16 }).map((_, i) => {
        const angle = (i / 16) * Math.PI * 2
        return (
          <mesh key={i} position={[Math.sin(angle) * 0.34, 0.95, Math.cos(angle) * 0.34 - 0.1]} rotation={[Math.PI / 2, angle, 0]} material={materials.dressPaleTrim}>
            <coneGeometry args={[0.032, 0.05, 10]} />
          </mesh>
        )
      })}

      {/* ===== BODICE ===== */}
      {/* Fitted bodice - black velvet with princess seams */}
      <mesh position={[0, 1.32, -0.08]} castShadow receiveShadow material={materials.velvet}>
        <cylinderGeometry args={[0.215, 0.15, 0.6, 40, 8, false]} />
      </mesh>

      {/* Princess seam lines - front (2) */}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 0.072, 1.32, 0.125]} scale={[0.0022, 0.58, 0.0022]} material={materials.dressPinstripe}>
          <boxGeometry args={[1, 1, 1]} />
        </mesh>
      ))}
      {/* Princess seam lines - back (2) */}
      {[-1, 1].map((side) => (
        <mesh key={`back-${side}`} position={[side * 0.062, 1.32, -0.185]} scale={[0.0022, 0.58, 0.0022]} material={materials.dressPinstripe}>
          <boxGeometry args={[1, 1, 1]} />
        </mesh>
      ))}

      {/* Bodice bottom edge - scalloped */}
      <mesh position={[0, 1.02, -0.08]} rotation={[Math.PI / 2, 0, 0]} material={materials.dressPaleTrim}>
        <torusGeometry args={[0.205, 0.022, 12, 40]} />
      </mesh>

      {/* High frilled collar - lace with frilled edge */}
      <mesh position={[0, 1.63, -0.04]} castShadow material={materials.lace}>
        <torusGeometry args={[0.18, 0.038, 16, 40]} />
      </mesh>
      <mesh position={[0, 1.65, -0.04]} castShadow material={materials.dressPaleTrim}>
        <torusGeometry args={[0.19, 0.028, 16, 40]} />
      </mesh>
      <mesh position={[0, 1.61, -0.04]} material={new THREE.MeshPhysicalMaterial({ color: '#f5f0f8', roughness: 0.88, transmission: 0.3, side: THREE.DoubleSide })}>
        <torusGeometry args={[0.165, 0.032, 14, 40]} />
      </mesh>

      {/* Collar frill points - 16 points */}
      {Array.from({ length: 16 }).map((_, i) => {
        const angle = (i / 16) * Math.PI * 2
        return (
          <mesh key={i} position={[Math.sin(angle) * 0.19, 1.65, Math.cos(angle) * 0.19 - 0.04]} rotation={[0, angle, -Math.PI / 2]} material={materials.dressPaleTrim}>
            <coneGeometry args={[0.024, 0.038, 10]} />
          </mesh>
        )
      })}

      {/* Small pleated grey chest inset/bib with clasp */}
      <mesh position={[0, 1.4, 0.175]} scale={[0.18, 0.115, 0.018]} castShadow material={materials.dressMidGrey}>
        <boxGeometry args={[1, 1, 1]} />
      </mesh>
      {/* Pleat lines - 6 */}
      {[-2.5, -1.5, -0.5, 0.5, 1.5, 2.5].map((side) => (
        <mesh key={side} position={[side * 0.02, 1.4, 0.19]} scale={[0.0025, 0.095, 0.02]} material={materials.dressPaleTrim}>
          <boxGeometry args={[1, 1, 1]} />
        </mesh>
      ))}
      {/* Pleat shading */}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 0.038, 1.4, 0.175]} scale={[0.0015, 0.09, 0.018]} material={new THREE.MeshPhysicalMaterial({ color: '#2a2530', roughness: 0.6, sheen: 0.15 })}>
          <boxGeometry args={[1, 1, 1]} />
        </mesh>
      ))}
      {/* Decorative clasp at center - silver with diamond gem */}
      <group position={[0, 1.4, 0.21]}>
        <mesh castShadow material={materials.clasp}>
          <sphereGeometry args={[0.028, 20, 16]} />
        </mesh>
        <mesh position={[0, 0, 0.018]} scale={[0.65, 0.65, 0.45]} material={materials.diamond}>
          <octahedronGeometry args={[0.02, 1]} />
        </mesh>
        {/* Claw setting - 4 prongs */}
        {Array.from({ length: 4 }).map((_, i) => {
          const angle = (i / 4) * Math.PI * 2
          return (
            <mesh key={i} position={[Math.sin(angle) * 0.014, 0, 0.018 + Math.cos(angle) * 0.014]} rotation={[0, angle, 0]} scale={[0.003, 0.018, 0.003]} material={materials.clasp}>
              <cylinderGeometry args={[1, 0.25, 1, 8]} />
            </mesh>
          )
        })}
      </group>
    </group>
  )
}

// ============================================================================
// HAVVA ARMS - Sleeves, hands, diamond accents
// ============================================================================

function HavvaArms() {
  const materials = useHavvaMaterials()

  return (
    <group>
      {[-1, 1].map((side) => (
        <group key={side}>
          {/* Grey under-sleeve - fitted */}
          <Segment
            from={[side * 0.22, 1.5, -0.06]}
            to={[side * 0.44, 1.24, 0.4]}
            radiusTop={0.065}
            radiusBottom={0.052}
            material={materials.dressMidGrey}
            radialSegments={20}
          />
          {/* Under-sleeve cuff */}
          <mesh position={[side * 0.44, 1.22, 0.4]} rotation={[0, 0, side * -0.28]} material={materials.dressPaleTrim}>
            <torusGeometry args={[0.052, 0.011, 10, 20]} />
          </mesh>

          {/* Black outer sleeve - layered, pointed, wider at shoulder */}
          <mesh
            position={[side * 0.32, 1.37, 0.17]}
            rotation={[0.12, 0, side * -0.3]}
            scale={[0.105, 0.34, 0.105]}
            castShadow
            material={materials.velvet}
          >
            <coneGeometry args={[1, 1, 28, 5, true]} />
          </mesh>
          {/* Sleeve volume shadow */}
          <mesh
            position={[side * 0.32, 1.35, 0.15]}
            rotation={[0.12, 0, side * -0.3]}
            scale={[0.1, 0.32, 0.1]}
            material={new THREE.MeshPhysicalMaterial({ color: '#08060a', roughness: 0.85, sheen: 0.1 })}
          >
            <coneGeometry args={[1, 1, 24, 5, true]} />
          </mesh>

          {/* Second layer - slightly longer, pointed, dark charcoal */}
          <mesh
            position={[side * 0.34, 1.3, 0.23]}
            rotation={[0.12, 0, side * -0.32]}
            scale={[0.09, 0.32, 0.09]}
            castShadow
            material={materials.dressDarkGrey}
          >
            <coneGeometry args={[1, 1, 28, 5, true]} />
          </mesh>

          {/* Sleeve seam lines */}
          {[-1, 1].map((s) => (
            <mesh key={s} position={[side * (0.32 + s * 0.085), 1.37, 0.17]} rotation={[0.12, 0, side * -0.3]} scale={[0.002, 0.34, 0.002]} material={materials.dressPinstripe}>
              <boxGeometry args={[1, 1, 1]} />
            </mesh>
          ))}

          {/* Diamond-shaped pale accents on sleeve - 6 per sleeve */}
          {[-0.12, -0.07, -0.02, 0.02, 0.07, 0.12].map((offset, i) => (
            <mesh key={i} position={[side * (0.28 + offset * 0.5), 1.4 + offset * 0.32, 0.07 + offset * 0.42]} scale={[0.45, 0.45, 0.45]} material={materials.diamond}>
              <octahedronGeometry args={[0.024, 1]} />
            </mesh>
          ))}
          {/* Diamond settings */}
          {[-0.12, -0.07, -0.02, 0.02, 0.07, 0.12].map((offset, i) => (
            <mesh key={`set-${i}`} position={[side * (0.28 + offset * 0.5), 1.4 + offset * 0.32, 0.05 + offset * 0.42]} scale={[0.35, 0.35, 0.35]} material={materials.clasp}>
              <octahedronGeometry args={[0.022, 0]} />
            </mesh>
          ))}

          {/* Gold bands at sleeve transitions */}
          <mesh position={[side * 0.23, 1.48, -0.05]} rotation={[0, 0, side * -0.28]} material={materials.gold}>
            <torusGeometry args={[0.065, 0.007, 10, 28]} />
          </mesh>
          <mesh position={[side * 0.44, 1.22, 0.4]} rotation={[0, 0, side * -0.28]} material={materials.gold}>
            <torusGeometry args={[0.052, 0.007, 10, 28]} />
          </mesh>

          {/* Lace cuff at wrist - frilled */}
          <mesh position={[side * 0.48, 1.18, 0.42]} rotation={[0, 0, side * -0.32]} material={materials.lace}>
            <torusGeometry args={[0.072, 0.016, 12, 28]} />
          </mesh>
          <mesh position={[side * 0.48, 1.165, 0.42]} rotation={[0, 0, side * -0.32]} material={materials.dressPaleTrim}>
            <torusGeometry args={[0.076, 0.011, 12, 28]} />
          </mesh>
          <mesh position={[side * 0.48, 1.15, 0.42]} rotation={[0, 0, side * -0.32]} material={new THREE.MeshPhysicalMaterial({ color: '#f5f0f8', roughness: 0.88, transmission: 0.3, side: THREE.DoubleSide })}>
            <torusGeometry args={[0.065, 0.013, 10, 28]} />
          </mesh>

          {/* Hand - detailed, slender, palms facing inward, fingers gently parted */}
          <group position={[side * 0.51, 1.15, 0.45]} rotation={[0, side * 0.12, 0]}>
            {/* Palm - shaped */}
            <mesh position={[0, 0, 0]} scale={[0.06, 0.06, 0.03]} material={materials.skin}>
              <boxGeometry args={[1, 1, 1, 2, 2, 1]} />
            </mesh>
            <mesh position={[0, 0.012, 0.018]} scale={[0.048, 0.042, 0.014]} material={new THREE.MeshPhysicalMaterial({ color: '#f8d8d0', roughness: 0.65, clearcoat: 0.1 })}>
              <boxGeometry args={[1, 1, 1]} />
            </mesh>

            {/* Fingers - 4 fingers + thumb, detailed phalanges */}
            {[-2, -1, 1, 2].map((f, fi) => {
              const spread = f * 0.018
              const len = 0.058
              return (
                <group key={f} position={[spread, 0.042, 0.02]}>
                  <mesh position={[0, 0.02, 0]} scale={[0.0105, len, 0.0105]} material={materials.skin}>
                    <cylinderGeometry args={[1, 0.88, 1, 12, 3, false]} />
                  </mesh>
                  <mesh position={[0, 0.045, 0]} scale={[0.0095, len * 0.72, 0.0095]} material={materials.skin}>
                    <cylinderGeometry args={[1, 0.85, 1, 12, 3, false]} />
                  </mesh>
                  <mesh position={[0, 0.063, 0.006]} scale={[0.009, len * 0.5, 0.009]} material={materials.skin}>
                    <cylinderGeometry args={[1, 0.8, 1, 12, 3, false]} />
                  </mesh>
                  {/* Fingernail */}
                  <mesh position={[0, 0.071, 0.011]} scale={[0.0075, 0.024, 0.0025]} material={new THREE.MeshPhysicalMaterial({ color: '#f5e8e0', roughness: 0.25, clearcoat: 0.3, clearcoatRoughness: 0.1 })}>
                    <boxGeometry args={[1, 1, 1]} />
                  </mesh>
                  {/* Knuckle highlight */}
                  <mesh position={[0, 0.03, 0.013]} scale={[0.012, 0.007, 0.012]} material={new THREE.MeshPhysicalMaterial({ color: '#f8e8e0', roughness: 0.45, clearcoat: 0.2 })}>
                    <sphereGeometry args={[1, 10, 8]} />
                  </mesh>
                </group>
              )
            })}

            {/* Middle finger (longest) */}
            <group position={[0, 0.042, 0.02]}>
              <mesh position={[0, 0.022, 0]} scale={[0.0105, 0.064, 0.0105]} material={materials.skin}>
                <cylinderGeometry args={[1, 0.88, 1, 12, 3, false]} />
              </mesh>
              <mesh position={[0, 0.05, 0]} scale={[0.0095, 0.046, 0.0095]} material={materials.skin}>
                <cylinderGeometry args={[1, 0.85, 1, 12, 3, false]} />
              </mesh>
              <mesh position={[0, 0.069, 0.006]} scale={[0.009, 0.034, 0.009]} material={materials.skin}>
                <cylinderGeometry args={[1, 0.8, 1, 12, 3, false]} />
              </mesh>
              <mesh position={[0, 0.077, 0.011]} scale={[0.0075, 0.026, 0.0025]} material={new THREE.MeshPhysicalMaterial({ color: '#f5e8e0', roughness: 0.25, clearcoat: 0.3 })}><boxGeometry args={[1, 1, 1]} /></mesh>
              <mesh position={[0, 0.032, 0.013]} scale={[0.012, 0.007, 0.012]} material={new THREE.MeshPhysicalMaterial({ color: '#f8e8e0', roughness: 0.45 })}><sphereGeometry args={[1, 10, 8]} /></mesh>
            </group>

            {/* Thumb - detailed */}
            <group position={[side * -0.045, 0.012, 0.012]} rotation={[0, 0, side * 0.65]}>
              <mesh position={[0, 0.018, 0]} scale={[0.01, 0.038, 0.01]} material={materials.skin}>
                <cylinderGeometry args={[1, 0.88, 1, 12, 3, false]} />
              </mesh>
              <mesh position={[0, 0.042, 0]} scale={[0.0095, 0.028, 0.0095]} material={materials.skin}>
                <cylinderGeometry args={[1, 0.85, 1, 12, 3, false]} />
              </mesh>
              <mesh position={[0, 0.055, 0.006]} scale={[0.009, 0.02, 0.009]} material={materials.skin}>
                <cylinderGeometry args={[1, 0.8, 1, 12, 3, false]} />
              </mesh>
              <mesh position={[0, 0.06, 0.011]} scale={[0.007, 0.018, 0.0025]} material={new THREE.MeshPhysicalMaterial({ color: '#f5e8e0', roughness: 0.25, clearcoat: 0.3 })}><boxGeometry args={[1, 1, 1]} /></mesh>
              <mesh position={[0, 0.025, 0.012]} scale={[0.011, 0.006, 0.011]} material={new THREE.MeshPhysicalMaterial({ color: '#f8e8e0', roughness: 0.45 })}><sphereGeometry args={[1, 10, 8]} /></mesh>
            </group>

            {/* Wrist */}
            <mesh position={[0, -0.038, 0]} scale={[0.058, 0.032, 0.03]} material={materials.skin}>
              <cylinderGeometry args={[1, 1, 1, 16, 3, false]} />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  )
}

// ============================================================================
// HAVVA FACE - Eyes, brows, nose, mouth, blush
// ============================================================================

function HavvaFace({ gazeTarget, blinkPhase, mouthCorner }) {
  const materials = useHavvaMaterials()

  return (
    <group>
      {/* Dark eyes - heavy-lidded, serene enigmatic */}
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 0.06, 1.83, 0.155]}>
          {/* Eye socket depth */}
          <mesh position={[0, 0.006, 0]} scale={[0.72, 0.62, 0.42]} material={new THREE.MeshPhysicalMaterial({ color: '#2a2030', transparent: true, opacity: 0.25, roughness: 0.5 })}>
            <sphereGeometry args={[0.03, 24, 20]} />
          </mesh>
          {/* Eye white - high poly */}
          <mesh scale={[0.64, 1.08, 0.5]} material={materials.eyeWhite}>
            <sphereGeometry args={[0.03, 28, 22]} />
          </mesh>
          {/* Heavy upper lid - creates enigmatic look */}
          <mesh position={[0, 0.024 + blinkPhase * 0.018, 0.007]} scale={[0.7, 0.52, 0.44]} material={new THREE.MeshPhysicalMaterial({ color: '#15101a', transparent: true, opacity: 0.8, roughness: 0.35 })}>
            <sphereGeometry args={[0.03, 28, 22]} />
          </mesh>
          {/* Upper lid edge highlight */}
          <mesh position={[0, 0.03 + blinkPhase * 0.018, 0.011]} scale={[0.62, 0.065, 0.38]} material={new THREE.MeshPhysicalMaterial({ color: '#2a2035', transparent: true, opacity: 0.45, roughness: 0.45 })}>
            <sphereGeometry args={[0.03, 20, 16]} />
          </mesh>
          {/* Iris - dark violet/black */}
          <mesh position={[gazeTarget.x * 0.003, -0.002 + gazeTarget.y * 0.002, 0.016]} scale={[0.4, 0.58, 0.44]} material={materials.eyeIris}>
            <sphereGeometry args={[0.03, 28, 22]} />
          </mesh>
          {/* Iris inner ring */}
          <mesh position={[gazeTarget.x * 0.003, -0.002 + gazeTarget.y * 0.002, 0.017]} scale={[0.26, 0.38, 0.38]} material={new THREE.MeshPhysicalMaterial({ color: '#2a1a4a', roughness: 0.18, metalness: 0.12, clearcoat: 0.3 })}>
            <sphereGeometry args={[0.03, 20, 16]} />
          </mesh>
          {/* Pupil */}
          <mesh position={[gazeTarget.x * 0.003, -0.002 + gazeTarget.y * 0.002, 0.021]} scale={[0.24, 0.32, 0.38]} material={materials.eyePupil}>
            <sphereGeometry args={[0.03, 20, 16]} />
          </mesh>
          {/* Main catchlight */}
          <mesh position={[side * 0.005 + gazeTarget.x * 0.001, 0.007 + blinkPhase * 0.002, 0.025]} scale={[0.1, 0.1, 0.045]} material={new THREE.MeshPhysicalMaterial({ color: '#fff8f0', roughness: 0.03, metalness: 0.95, clearcoat: 1.0 })}>
            <sphereGeometry args={[0.03, 14, 12]} />
          </mesh>
          {/* Secondary catchlight */}
          <mesh position={[side * -0.007 + gazeTarget.x * 0.001, -0.009 + gazeTarget.y * 0.001, 0.023]} scale={[0.055, 0.055, 0.035]} material={new THREE.MeshPhysicalMaterial({ color: '#e8e0f0', roughness: 0.12, metalness: 0.7 })}>
            <sphereGeometry args={[0.03, 12, 10]} />
          </mesh>
          {/* Tertiary micro-catchlight */}
          <mesh position={[side * 0.009 + gazeTarget.x * 0.001, -0.011 + gazeTarget.y * 0.001, 0.022]} scale={[0.028, 0.028, 0.022]} material={new THREE.MeshPhysicalMaterial({ color: '#fff0e8', roughness: 0.08, metalness: 0.8 })}>
            <sphereGeometry args={[0.03, 10, 8]} />
          </mesh>
          {/* Lower lash line */}
          <mesh position={[0, -0.02, 0.011]} scale={[0.58, 0.085, 0.28]} material={new THREE.MeshPhysicalMaterial({ color: '#2a1a35', roughness: 0.35 })}>
            <sphereGeometry args={[0.03, 20, 16]} />
          </mesh>
          {/* Lower lid highlight */}
          <mesh position={[0, -0.024, 0.013]} scale={[0.52, 0.045, 0.22]} material={new THREE.MeshPhysicalMaterial({ color: '#3a2a45', transparent: true, opacity: 0.38, roughness: 0.45 })}>
            <sphereGeometry args={[0.03, 16, 12]} />
          </mesh>
          {/* Tear duct */}
          <mesh position={[side * -0.037, 0.001, 0.009]} scale={[0.028, 0.032, 0.022]} material={new THREE.MeshPhysicalMaterial({ color: '#f0d8d0', roughness: 0.28, clearcoat: 0.2 })}>
            <sphereGeometry args={[0.03, 12, 10]} />
          </mesh>
          {/* Upper eyelashes - individual, 10 */}
          {Array.from({ length: 10 }).map((_, j) => {
            const lidPos = (j / 9 - 0.5) * 0.65
            return (
              <mesh key={j} position={[lidPos * side * 0.032, 0.032 + blinkPhase * 0.01, 0.02]} rotation={[0, 0, side * -0.35 + lidPos * 0.22]} scale={[0.0022, 0.028, 0.0022]} material={new THREE.MeshPhysicalMaterial({ color: '#0a050a', roughness: 0.25 })}>
                <cylinderGeometry args={[1, 0.15, 1, 8]} />
              </mesh>
            )
          })}
          {/* Lower eyelashes - 6 */}
          {Array.from({ length: 6 }).map((_, j) => {
            const lidPos = (j / 5 - 0.5) * 0.55
            return (
              <mesh key={j} position={[lidPos * side * 0.028, -0.024, 0.017]} rotation={[0, 0, side * 0.35 + lidPos * 0.18]} scale={[0.0018, 0.014, 0.0018]} material={new THREE.MeshPhysicalMaterial({ color: '#1a101a', roughness: 0.28 })}>
                <cylinderGeometry args={[1, 0.25, 1, 8]} />
              </mesh>
            )
          })}
        </group>
      ))}

      {/* Eyebrows - thin, elegant, dark, individual hairs */}
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 0.06, 1.898, 0.135]}>
          <mesh rotation={[0, 0, side * -0.12]} scale={[0.048, 0.0055, 0.0055]} material={new THREE.MeshPhysicalMaterial({ color: '#1a1020', roughness: 0.38 })}>
            <sphereGeometry args={[1, 12, 10]} />
          </mesh>
          {Array.from({ length: 8 }).map((_, j) => {
            const pos = (j / 7 - 0.5) * 0.85
            return (
              <mesh key={j} position={[pos * side * 0.042, 0, 0]} rotation={[0, 0, side * -0.12 + pos * 0.18]} scale={[0.009, 0.0035, 0.0035]} material={new THREE.MeshPhysicalMaterial({ color: '#15101a', roughness: 0.3 })}>
                <sphereGeometry args={[1, 8, 6]} />
              </mesh>
            )
          })}
        </group>
      ))}

      {/* Nose - small, delicate */}
      <group position={[0, 1.77, 0.18]}>
        <mesh scale={[0.012, 0.017, 0.017]} material={materials.skin}>
          <sphereGeometry args={[1, 18, 14]} />
        </mesh>
        <mesh position={[0, 0.009, 0.009]} scale={[0.0065, 0.0065, 0.0065]} material={new THREE.MeshPhysicalMaterial({ color: '#f8e8e0', roughness: 0.38, clearcoat: 0.15 })}>
          <sphereGeometry args={[1, 10, 8]} />
        </mesh>
        <mesh position={[0.0055, -0.009, 0.006]} scale={[0.0042, 0.0042, 0.0032]} material={new THREE.MeshPhysicalMaterial({ color: '#d8c8d0', roughness: 0.48 })}>
          <sphereGeometry args={[1, 10, 8]} />
        </mesh>
        <mesh position={[-0.0055, -0.009, 0.006]} scale={[0.0042, 0.0042, 0.0032]} material={new THREE.MeshPhysicalMaterial({ color: '#d8c8d0', roughness: 0.48 })}>
          <sphereGeometry args={[1, 10, 8]} />
        </mesh>
        <mesh position={[0, 0.022, -0.002]} scale={[0.0055, 0.022, 0.0035]} material={new THREE.MeshPhysicalMaterial({ color: '#d8c8c0', transparent: true, opacity: 0.09, roughness: 0.75 })}>
          <boxGeometry args={[1, 1, 1]} />
        </mesh>
      </group>

      {/* Serene enigmatic smile - subtle, slightly upturned corners */}
      <group position={[0, 1.71, 0.165]}>
        <mesh position={[0, 0, 0]} scale={[0.05, 0.0075, 0.013]} material={new THREE.MeshPhysicalMaterial({ color: '#8a7080', roughness: 0.42 })}>
          <sphereGeometry args={[1, 18, 14]} />
        </mesh>
        {/* Smile corners - slightly upturned */}
        {[-1, 1].map((side) => (
          <mesh key={side} position={[side * (0.025 + mouthCorner * 0.003), 0.003 + mouthCorner * 0.002, 0]} rotation={[0, 0, side * (0.28 + mouthCorner * 0.05)]} scale={[0.013, 0.0055, 0.009]} material={new THREE.MeshPhysicalMaterial({ color: '#8a7080', roughness: 0.42 })}>
            <sphereGeometry args={[1, 12, 10]} />
          </mesh>
        ))}
        {/* Cupid's bow */}
        <mesh position={[0, 0.0055, 0.0025]} scale={[0.016, 0.0045, 0.0065]} material={new THREE.MeshPhysicalMaterial({ color: '#9a7a8a', roughness: 0.38 })}>
          <sphereGeometry args={[1, 12, 10]} />
        </mesh>
      </group>

      {/* Philtrum */}
      <mesh position={[0, 1.748, 0.17]} scale={[0.0085, 0.019, 0.0055]} material={new THREE.MeshPhysicalMaterial({ color: '#e8d8d0', transparent: true, opacity: 0.28, roughness: 0.58 })}>
        <sphereGeometry args={[1, 10, 8]} />
      </mesh>

      {/* Blush - very subtle */}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 0.078, 1.792, 0.125]} scale={[0.038, 0.027, 0.011]} material={new THREE.MeshPhysicalMaterial({ color: '#d8a8a0', transparent: true, opacity: 0.13, roughness: 0.78 })}>
          <sphereGeometry args={[1, 18, 14]} />
        </mesh>
      ))}
    </group>
  )
}

// ============================================================================
// HAVVA HAIR - Extremely long, straight, silver-white, ribbon strands
// ============================================================================

function HavvaHair({ windTime }) {
  const materials = useHavvaMaterials()

  return (
    <group>
      {/* Side strands framing face - EXTREMELY long, reaching past thighs/calves */}
      {[-1, 1].map((side) => (
        <group key={side}>
          {/* Main long strands - 12 per side, reaching to calves */}
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => (
            <mesh
              key={i}
              position={[side * (0.23 + i * 0.005), 1.52 - i * 0.13, -0.06 + i * 0.01]}
              rotation={[0.02 * Math.sin(windTime * 0.3 + i), 0, side * (-0.07 + i * 0.006) + Math.sin(windTime * 0.25 + i) * 0.015]}
              scale={[0.048, 0.62 - i * 0.042, 0.058]}
              castShadow
              material={i % 2 === 0 ? materials.hair : materials.hairDeep}
            >
              <sphereGeometry args={[1, 24, 18]} />
            </mesh>
          ))}
          {/* Extra long strands reaching lower - 8 strands */}
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
            <mesh
              key={`extra-${i}`}
              position={[side * (0.27 + i * 0.007), 0.55 - i * 0.11, -0.02]}
              rotation={[0.03 * Math.sin(windTime * 0.35 + i), 0, side * (-0.11 + i * 0.012) + Math.sin(windTime * 0.3 + i) * 0.02]}
              scale={[0.04, 0.38 - i * 0.04, 0.05]}
              castShadow
              material={materials.hairDeep}
            >
              <sphereGeometry args={[1, 22, 16]} />
            </mesh>
          ))}
          {/* Front strands over shoulders - 5 per side */}
          {[0, 1, 2, 3, 4].map((i) => (
            <mesh
              key={`front-${i}`}
              position={[side * (0.18 + i * 0.018), 1.38 - i * 0.095, 0.11 + i * 0.025]}
              rotation={[0.18 + Math.sin(windTime * 0.4 + i) * 0.02, 0, side * (-0.2 + i * 0.07) + Math.sin(windTime * 0.3 + i) * 0.015]}
              scale={[0.048, 0.42 - i * 0.065, 0.058]}
              castShadow
              material={i % 2 === 0 ? materials.hair : materials.hairDeep}
            >
              <sphereGeometry args={[1, 22, 16]} />
            </mesh>
          ))}
          {/* Hair parting strands at crown - 3 */}
          {[0, 1, 2].map((i) => (
            <mesh
              key={`crown-${i}`}
              position={[side * (0.13 + i * 0.035), 1.97, -0.12]}
              rotation={[0.22, 0, side * (-0.12 + i * 0.15)]}
              scale={[0.032, 0.28, 0.042]}
              castShadow
              material={materials.hair}
            >
              <sphereGeometry args={[1, 16, 12]} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Back hair - very long, straight, flowing, layered */}
      <mesh position={[0, 1.55, -0.42]} scale={[0.31, 0.7, 0.19]} castShadow material={materials.hair}>
        <sphereGeometry args={[1, 36, 28]} />
      </mesh>
      <mesh position={[0, 0.88, -0.47]} scale={[0.28, 0.65, 0.16]} castShadow material={materials.hairDeep}>
        <sphereGeometry args={[1, 32, 24]} />
      </mesh>
      <mesh position={[0, 0.25, -0.5]} scale={[0.24, 0.55, 0.13]} castShadow material={materials.hairDeep}>
        <sphereGeometry args={[1, 28, 20]} />
      </mesh>
      {/* Hair tips at bottom - 10 strands */}
      {Array.from({ length: 10 }).map((_, i) => {
        const angle = (i / 10) * Math.PI * 2
        const sway = Math.sin(windTime * 0.4 + i) * 0.015
        return (
          <mesh key={i} position={[Math.sin(angle) * (0.19 + sway), -0.12, Math.cos(angle) * (0.19 + sway) - 0.5]} scale={[0.03, 0.18, 0.03]} material={materials.hairDeep}>
            <coneGeometry args={[1, 1, 10]} />
          </mesh>
        )
      })}
    </group>
  )
}

// ============================================================================
// HAVVA HEAD - Face, hair, hat, veil, butterfly
// ============================================================================

function HavvaHead({ gazeTarget, blinkPhase, mouthCorner, windTime }) {
  const materials = useHavvaMaterials()

  return (
    <group>
      {/* Base head shape - silver-white hair */}
      <mesh position={[0, 1.84, -0.16]} scale={[0.26, 0.34, 0.24]} castShadow material={materials.hair}>
        <sphereGeometry args={[1, 48, 38]} />
      </mesh>
      <mesh position={[0, 1.84, -0.16]} scale={[0.262, 0.342, 0.242]} material={materials.hairGloss}>
        <sphereGeometry args={[1, 40, 30]} />
      </mesh>

      {/* Face shape - pale skin, slightly pointed chin */}
      <mesh position={[0, 1.81, 0.02]} scale={[0.195, 0.25, 0.175]} castShadow material={materials.skin}>
        <sphereGeometry args={[1, 48, 38]} />
      </mesh>
      <mesh position={[0, 1.81, 0.02]} scale={[0.196, 0.251, 0.176]} material={materials.skinGloss}>
        <sphereGeometry args={[1, 40, 30]} />
      </mesh>

      {/* Ears - detailed */}
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 0.19, 1.805, -0.02]} rotation={[0, side * -0.22, 0]}>
          <mesh scale={[0.036, 0.058, 0.013]} material={materials.skin}>
            <sphereGeometry args={[1, 18, 14]} />
          </mesh>
          <mesh position={[0, 0, 0.006]} scale={[0.022, 0.038, 0.007]} material={new THREE.MeshPhysicalMaterial({ color: '#e8d8d0', roughness: 0.65, clearcoat: 0.1 })}>
            <sphereGeometry args={[1, 14, 10]} />
          </mesh>
          <mesh position={[0, -0.005, 0.009]} scale={[0.009, 0.011, 0.007]} material={new THREE.MeshPhysicalMaterial({ color: '#c8a8a0', roughness: 0.75 })}>
            <sphereGeometry args={[1, 10, 8]} />
          </mesh>
        </group>
      ))}

      {/* Hair */}
      <HavvaHair windTime={windTime} />

      {/* Small black butterfly hair ornament on RIGHT side (viewer's left) - detailed */}
      <group position={[-0.24, 1.95, -0.04]} rotation={[0, 0, -0.1]}>
        {/* Upper wings - 2 */}
        <mesh position={[0.075, 0.018, 0]} scale={[0.6, 0.52, 0.11]} material={materials.butterfly}>
          <sphereGeometry args={[1, 18, 14]} />
        </mesh>
        <mesh position={[-0.075, 0.018, 0]} scale={[0.6, 0.52, 0.11]} material={materials.butterfly}>
          <sphereGeometry args={[1, 18, 14]} />
        </mesh>
        {/* Lower wings - 2 */}
        <mesh position={[0.075, -0.05, 0]} scale={[0.5, 0.44, 0.11]} material={materials.butterfly}>
          <sphereGeometry args={[1, 18, 14]} />
        </mesh>
        <mesh position={[-0.075, -0.05, 0]} scale={[0.5, 0.44, 0.11]} material={materials.butterfly}>
          <sphereGeometry args={[1, 18, 14]} />
        </mesh>
        {/* Wing veins */}
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.075, 0.018, 0.025]} rotation={[0, 0, s * 0.32]} scale={[0.35, 0.009, 0.009]} material={new THREE.MeshPhysicalMaterial({ color: '#1a1018', roughness: 0.35 })}>
            <boxGeometry args={[1, 1, 1]} />
          </mesh>
        ))}
        {/* Body segments */}
        {[-0.09, 0, 0.09].map((y) => (
          <mesh key={y} position={[0, y, 0]} scale={[0.16, 0.09, 0.09]} material={materials.hairpin}>
            <sphereGeometry args={[1, 10, 8]} />
          </mesh>
        ))}
        {/* Antennae */}
        <mesh position={[0.025, 0.095, 0]} rotation={[0, 0, -0.32]} scale={[0.0035, 0.055, 0.0035]} material={materials.hairpin}>
          <cylinderGeometry args={[1, 0.4, 1, 10]} />
        </mesh>
        <mesh position={[-0.025, 0.095, 0]} rotation={[0, 0, 0.32]} scale={[0.0035, 0.055, 0.0035]} material={materials.hairpin}>
          <cylinderGeometry args={[1, 0.4, 1, 10]} />
        </mesh>
        {/* Antennae tips */}
        <mesh position={[0.025, 0.145, 0]} scale={[0.007, 0.007, 0.007]} material={materials.hairpin}>
          <sphereGeometry args={[1, 8, 6]} />
        </mesh>
        <mesh position={[-0.025, 0.145, 0]} scale={[0.007, 0.007, 0.007]} material={materials.hairpin}>
          <sphereGeometry args={[1, 8, 6]} />
        </mesh>
      </group>

      {/* Face */}
      <HavvaFace gazeTarget={gazeTarget} blinkPhase={blinkPhase} mouthCorner={mouthCorner} />

      {/* Broad-brim witch hat */}
      {/* Brim - wide, slightly curved up at edges */}
      <mesh position={[0, 2.14, -0.06]} castShadow material={materials.velvet}>
        <cylinderGeometry args={[0.5, 0.5, 0.055, 56, 5, false]} />
      </mesh>
      <mesh position={[0, 2.168, -0.06]} material={new THREE.MeshPhysicalMaterial({ color: '#0f0a12', roughness: 0.62, sheen: 0.15 })}>
        <cylinderGeometry args={[0.48, 0.48, 0.012, 56, 3, true]} />
      </mesh>
      <mesh position={[0, 2.14, -0.06]} castShadow material={new THREE.MeshPhysicalMaterial({ color: '#120d15', roughness: 0.48, sheen: 0.1 })}>
        <torusGeometry args={[0.5, 0.014, 14, 56]} />
      </mesh>
      <mesh position={[0, 2.112, -0.06]} material={new THREE.MeshPhysicalMaterial({ color: '#151018', roughness: 0.68, side: THREE.BackSide })}>
        <cylinderGeometry args={[0.48, 0.48, 0.012, 56, 3, true]} />
      </mesh>

      {/* Crown - tall, pointed */}
      <mesh position={[0, 2.38, -0.06]} castShadow material={materials.velvet}>
        <coneGeometry args={[0.24, 0.5, 36, 10, true]} />
      </mesh>
      <mesh position={[0, 2.38, -0.06]} material={new THREE.MeshPhysicalMaterial({ color: '#120a15', roughness: 0.68, side: THREE.BackSide })}>
        <coneGeometry args={[0.23, 0.49, 32, 8, true]} />
      </mesh>
      <mesh position={[0, 2.53, -0.06]} scale={[0.92, 1, 0.92]} material={new THREE.MeshPhysicalMaterial({ color: '#1a151d', roughness: 0.58, sheen: 0.1 })}>
        <coneGeometry args={[0.24, 0.09, 36, 3, true]} />
      </mesh>

      {/* Hat band - grey with silver trim */}
      <mesh position={[0, 2.195, 0.05]} material={materials.dressMidGrey}>
        <torusGeometry args={[0.24, 0.018, 12, 36]} />
      </mesh>
      <mesh position={[0, 2.195, 0.11]} material={materials.silver}>
        <torusGeometry args={[0.24, 0.009, 10, 36]} />
      </mesh>
      {/* Band buckle */}
      <mesh position={[-0.24, 2.195, 0.05]} scale={[0.022, 0.022, 0.016]} material={materials.gold}>
        <boxGeometry args={[1, 1, 1]} />
      </mesh>
      <mesh position={[-0.24, 2.195, 0.07]} scale={[0.014, 0.014, 0.009]} material={materials.diamond}>
        <octahedronGeometry args={[1, 1]} />
      </mesh>

      {/* Silver blossom on right side */}
      <group position={[0.295, 2.155, -0.01]}>
        <mesh material={materials.laceOpaque}>
          <sphereGeometry args={[0.06, 18, 14]} />
        </mesh>
        <mesh position={[0, 0, 0.018]} scale={[0.75, 0.75, 0.55]} material={materials.silver}>
          <octahedronGeometry args={[0.032, 1]} />
        </mesh>
        {Array.from({ length: 6 }).map((_, i) => {
          const angle = (i / 6) * Math.PI * 2
          return (
            <mesh key={i} position={[Math.sin(angle) * 0.035, 0, Math.cos(angle) * 0.035]} rotation={[0, angle, 0]} scale={[0.022, 0.045, 0.011]} material={materials.laceOpaque}>
              <sphereGeometry args={[1, 10, 8]} />
            </mesh>
          )
        })}
      </group>

      {/* Hat tip decoration */}
      <mesh position={[0, 2.88, -0.06]} material={materials.silver}>
        <sphereGeometry args={[0.02, 14, 12]} />
      </mesh>
      <mesh position={[0, 2.9, -0.06]} material={materials.diamond}>
        <octahedronGeometry args={[0.012, 1]} />
      </mesh>

      {/* Veil - draped behind hair, black semi-transparent, layered */}
      <mesh position={[0, 1.65, -0.5]} castShadow>
        <planeGeometry args={[0.55, 0.9, 10, 16]} />
        <meshPhysicalMaterial color="#08050a" transparent opacity={0.48} side={THREE.DoubleSide} roughness={0.88} depthWrite={false} transmission={0.1} />
      </mesh>
      <mesh position={[0, 1.2, -0.54]} rotation={[0.18, 0, 0]} castShadow>
        <planeGeometry args={[0.48, 0.75, 10, 14]} />
        <meshPhysicalMaterial color="#0a060c" transparent opacity={0.32} side={THREE.DoubleSide} roughness={0.88} depthWrite={false} transmission={0.1} />
      </mesh>
      <mesh position={[0, 0.72, -0.57]} rotation={[0.22, 0, 0]} castShadow>
        <planeGeometry args={[0.42, 0.65, 8, 12]} />
        <meshPhysicalMaterial color="#0c060e" transparent opacity={0.22} side={THREE.DoubleSide} roughness={0.88} depthWrite={false} transmission={0.1} />
      </mesh>
      <mesh position={[0, 1.65, -0.95]} rotation={[Math.PI / 2, 0, 0]} material={new THREE.MeshPhysicalMaterial({ color: '#1a1018', transparent: true, opacity: 0.42, roughness: 0.78 })}>
        <torusGeometry args={[0.55, 0.006, 10, 36]} />
      </mesh>
    </group>
  )
}

// ============================================================================
// MAIN HAVVA TEA PARTY COMPONENT
// ============================================================================

export default function HavvaTeaParty() {
  const body = useRef()
  const materials = useHavvaMaterials()
  const [gazeTarget, setGazeTarget] = useState({ x: 0, y: 0 })
  const [blinkPhase, setBlinkPhase] = useState(0)
  const [mouthCorner, setMouthCorner] = useState(0)
  const windTime = useRef(Math.random() * 100)
  const [idleTime, setIdleTime] = useState(0)

  // Breathing, blinking, gaze, subtle smile shift
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const dt = clock.getDelta()

    // Body subtle sway
    if (body.current) {
      body.current.rotation.z = Math.sin(t * 0.45) * 0.006
      body.current.position.y = Math.sin(t * 0.52) * 0.003
    }

    // Breathing cycle
    const breath = Math.sin(t * 1.5) * 0.5 + 0.5
    // (applied via shader or mesh scale in sub-components if needed)

    // Blink - random 3-6s, 0.15s duration
    const blinkCycle = (t * 0.2) % 1
    const nextBlink = Math.floor(t * 0.2)
    const blinkSeed = Math.sin(nextBlink * 12.9898) * 43758.5453
    const blinkInterval = 3 + (blinkSeed - Math.floor(blinkSeed)) * 3
    const blinkTimer = (t * 0.2) % (blinkInterval / 0.2)
    if (blinkTimer < 0.15 / 0.2) {
      setBlinkPhase(Math.sin(blinkTimer / (0.15 / 0.2) * Math.PI))
    } else {
      setBlinkPhase(0)
    }

    // Gaze tracking - look at camera when near
    // Camera position would come from context; for now subtle microsaccades
    const saccade = Math.sin(t * 0.7) * 0.5 + Math.sin(t * 1.3) * 0.3
    const microsaccade = Math.sin(t * 2.1) * 0.3
    setGazeTarget({
      x: Math.sin(t * 0.45) * 0.08 + saccade * 0.02 + microsaccade * 0.01,
      y: Math.sin(t * 0.38) * 0.05 + Math.sin(t * 0.9) * 0.02
    })

    // Subtle smile shift when dwelling
    setIdleTime(prev => prev + dt)
    setMouthCorner(Math.min(idleTime / 8, 1) * 0.5)

    // Wind time for hair/veil
    windTime.current += dt * 0.5
  })

  return (
    <group position={[HAVVA_PARTY_POSITION.x, HAVVA_PARTY_POSITION.y, HAVVA_PARTY_POSITION.z]} rotation={[0, HAVVA_PARTY_YAW, 0]}>
      {/* Large garden parasol on the left (viewer's left, Havva's right) */}
      <Parasol position={[-2.6, 0, 0.7]} />

      {/* Antique round tea table - dark ornate teal-grey wrought iron */}
      <mesh position={[0, 0.38, 0.5]} castShadow receiveShadow material={materials.tableTeal}>
        <cylinderGeometry args={[0.6, 0.64, 0.06, 56]} />
      </mesh>
      <mesh position={[0, 0.41, 0.5]} castShadow material={materials.tableAccent}>
        <torusGeometry args={[0.64, 0.024, 12, 56]} />
      </mesh>
      {/* Table stem - tapered */}
      <mesh position={[0, 0.1, 0.5]} castShadow material={materials.tableTeal}>
        <cylinderGeometry args={[0.07, 0.12, 0.75, 32, 5, false]} />
      </mesh>
      <mesh position={[0, -0.05, 0.5]} castShadow material={materials.tableTeal}>
        <cylinderGeometry args={[0.32, 0.36, 0.1, 36]} />
      </mesh>
      <mesh position={[0, -0.1, 0.5]} castShadow material={materials.tableTeal}>
        <cylinderGeometry args={[0.24, 0.32, 0.035, 36]} />
      </mesh>
      {/* Base */}
      <mesh position={[0, -0.13, 0.5]} castShadow receiveShadow material={materials.tableTeal}>
        <cylinderGeometry args={[0.4, 0.4, 0.045, 36]} />
      </mesh>

      {/* Table decorative band */}
      <mesh position={[0, 0.0, 0.5]} castShadow material={new THREE.MeshPhysicalMaterial({ color: '#2a3838', roughness: 0.48, metalness: 0.22, clearcoat: 0.1 })}>
        <torusGeometry args={[0.36, 0.016, 12, 56]} />
      </mesh>

      {/* Table lace doily */}
      <mesh position={[0, 0.44, 0.5]} rotation={[Math.PI / 2, 0, 0]} material={materials.lace}>
        <torusGeometry args={[0.57, 0.016, 12, 56]} />
      </mesh>
      <mesh position={[0, 0.442, 0.5]} rotation={[Math.PI / 2, 0, 0]} material={new THREE.MeshPhysicalMaterial({ color: '#e8e4ec', transparent: true, opacity: 0.58, roughness: 0.88, side: THREE.DoubleSide, transmission: 0.2 })}>
        <circleGeometry args={[0.54, 56]} />
      </mesh>

      {/* Teapot, cup, vase on tray */}
      <TeapotOnTray position={[0, 0.46, 0.5]} />

      {/* Vase with dark flowers - on table left */}
      <VaseWithFlowers position={[-0.34, 0.46, 0.32]} />

      {/* Two vintage wrought iron chairs with intricate openwork */}
      <VintageChair position={[-1.1, 0, 0.6]} rotation={[0, Math.PI / 5, 0]} />
      <VintageChair position={[0.4, 0, -0.8]} rotation={[0, -Math.PI / 3, 0]} />

      {/* Havva - Ultra-high-poly detailed anime style */}
      <group ref={body}>
        <HavvaBody />
        <HavvaArms />
        <HavvaHead
          gazeTarget={gazeTarget}
          blinkPhase={blinkPhase}
          mouthCorner={mouthCorner}
          windTime={windTime.current}
        />
      </group>

      {/* ===== LIGHTING ===== */}
      {/* Warm area light at tea service - simulates 1.2x1.8m rect at 2900K */}
      <rectAreaLight
        position={[0, 1.4, 1.2]}
        rotation={[-Math.PI / 2, 0, 0]}
        color="#ffc986"
        intensity={2.2}
        width={1.2}
        height={1.8}
      />
      {/* Subtle cool rim light on Havva */}
      <pointLight position={[-1.8, 2.8, -1.8]} color="#e8e0f0" intensity={0.1} distance={6} decay={2} />
      {/* Top hair sheen light */}
      <pointLight position={[0, 3.5, 0]} color="#f0e8ff" intensity={0.06} distance={7} decay={2} />
      {/* Fill from sky */}
      <hemisphereLight groundColor="#2a3a2a" skyColor="#e8f0e8" intensity={0.3} />
      {/* Key light for Havva - camera-left 45° */}
      <directionalLight position={[3, 4, 2]} color="#fff8f0" intensity={0.8} castShadow>
        <orthographicCamera args={[-4, 4, 4, -4, 0.1, 20]} />
      </directionalLight>

      <Html position={[0, 3.0, 0.02]} center distanceFactor={8} style={{ pointerEvents: 'none' }}>
        <div style={{ color: '#fff0db', font: '500 15px/1 Cormorant Garamond, Georgia, serif', letterSpacing: '.16em', textShadow: '0 2px 10px rgba(20, 12, 24, .95)', whiteSpace: 'nowrap' }}>HAVVA</div>
      </Html>
    </group>
  )
}