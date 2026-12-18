import { useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { PATH } from '../world/terrain'
import { useValley } from '../store'

// Place the black hole high in the sky directly ahead of Havva's tea party
const PARTY_PT = PATH.getPointAt(0.64)
const PARTY_FWD = PATH.getTangentAt(0.62).setY(0).normalize()
const BLACK_HOLE_POS = new THREE.Vector3(
  PARTY_PT.x + PARTY_FWD.x * 115,
  PARTY_PT.y + 42,
  PARTY_PT.z + PARTY_FWD.z * 115
)

/**
 * Outer space skybox with a Gargantua-style black hole:
 * - Deep cosmic void sky dome (replaces daytime sky completely)
 * - 8,000 parallax twinkling stars + subtle nebula clouds
 * - Pure black Event Horizon + razor-thin Photon Ring
 * - Camera-facing Gravitational Lensing Halo (warped upper/lower Einstein arches)
 * - Tilted relativistic Accretion Disk with Doppler beaming
 */
export function SpaceSkybox({ active = true }) {
  const { scene } = useThree()
  const lensingRef = useRef()
  const diskRef = useRef()
  const skyDomeMatRef = useRef()

  const geos = useMemo(() => {
    // Stars
    const starGeo = new THREE.BufferGeometry()
    const count = 8000
    const pos = new Float32Array(count * 3)
    const col = new Float32Array(count * 3)
    const size = new Float32Array(count)
    const twinkle = new Float32Array(count)

    for (let i = 0; i < count; i++) {
      const theta = Math.acos(2 * Math.random() - 1)
      const phi = Math.random() * Math.PI * 2
      const r = 650 + Math.random() * 450
      pos[i * 3] = r * Math.sin(theta) * Math.cos(phi)
      pos[i * 3 + 1] = Math.abs(r * Math.cos(theta)) * 0.85 + 20 // Mostly above horizon
      pos[i * 3 + 2] = r * Math.sin(theta) * Math.sin(phi)

      const roll = Math.random()
      if (roll < 0.6) {
        col[i * 3] = 0.88 + Math.random() * 0.12
        col[i * 3 + 1] = 0.9 + Math.random() * 0.1
        col[i * 3 + 2] = 1.0
      } else if (roll < 0.88) {
        col[i * 3] = 1.0
        col[i * 3 + 1] = 0.82 + Math.random() * 0.15
        col[i * 3 + 2] = 0.58 + Math.random() * 0.25
      } else {
        col[i * 3] = 1.0
        col[i * 3 + 1] = 0.45 + Math.random() * 0.25
        col[i * 3 + 2] = 0.25 + Math.random() * 0.2
      }
      size[i] = 1.2 + Math.random() * 2.6
      twinkle[i] = Math.random() * Math.PI * 2
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    starGeo.setAttribute('color', new THREE.BufferAttribute(col, 3))
    starGeo.setAttribute('size', new THREE.BufferAttribute(size, 1))
    starGeo.setAttribute('twinkle', new THREE.BufferAttribute(twinkle, 1))

    return {
      skyDome: new THREE.SphereGeometry(1400, 48, 32),
      stars: starGeo,
      horizon: new THREE.SphereGeometry(6.8, 64, 64),
      photonRing: new THREE.SphereGeometry(7.25, 64, 64),
      lensingPlane: new THREE.PlaneGeometry(58, 58),
      disk: new THREE.RingGeometry(8.6, 32, 160, 12),
    }
  }, [])

  const mats = useMemo(() => {
    const skyDome = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
      fog: false,
      toneMapped: false,
      uniforms: { uIntensity: { value: 0 }, uTime: { value: 0 } },
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uIntensity;
        uniform float uTime;
        varying vec3 vDir;
        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float noise(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y);
        }
        float fbm(vec2 p) {
          float v = 0.0, a = 0.5;
          for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.05; a *= 0.5; }
          return v;
        }
        void main() {
          vec3 d = normalize(vDir);
          // Deep cosmic void
          vec3 voidCol = vec3(0.008, 0.010, 0.025);
          // Subtle galactic dust band tilted across the sky
          float band = exp(-pow((d.y * 0.65 - d.x * 0.45 + 0.12) * 3.2, 2.0));
          float dust = fbm(vec2(atan(d.z, d.x) * 3.0 + uTime * 0.003, d.y * 5.0));
          vec3 nebula = mix(vec3(0.03, 0.02, 0.08), vec3(0.08, 0.04, 0.14), dust);
          vec3 col = voidCol + nebula * band * (0.45 + 0.55 * dust);
          gl_FragColor = vec4(col, uIntensity);
        }
      `,
    })

    const stars = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      fog: false,
      toneMapped: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uIntensity: { value: 0 } },
      vertexShader: /* glsl */ `
        attribute float size;
        attribute float twinkle;
        attribute vec3 color;
        varying vec3 vColor;
        varying float vTwinkle;
        void main() {
          vColor = color;
          vTwinkle = twinkle;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = clamp(size * (520.0 / max(1.0, -mv.z)), 1.0, 6.0);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uIntensity;
        varying vec3 vColor;
        varying float vTwinkle;
        void main() {
          float r = length(gl_PointCoord - 0.5) * 2.0;
          if (r > 1.0) discard;
          float tw = 0.68 + 0.32 * sin(uTime * 1.8 + vTwinkle);
          float falloff = pow(1.0 - r, 2.2);
          gl_FragColor = vec4(vColor * tw, falloff * uIntensity);
        }
      `,
    })

    const horizon = new THREE.MeshBasicMaterial({
      color: '#000000',
      fog: false,
      toneMapped: false,
    })

    const photonRing = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      fog: false,
      toneMapped: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uIntensity: { value: 0 }, uTime: { value: 0 } },
      vertexShader: /* glsl */ `
        varying vec3 vNormal;
        varying vec3 vViewDir;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vNormal = normalize(mat3(modelMatrix) * normal);
          vViewDir = normalize(cameraPosition - wp.xyz);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uIntensity;
        uniform float uTime;
        varying vec3 vNormal;
        varying vec3 vViewDir;
        void main() {
          float ndv = clamp(abs(dot(vNormal, vViewDir)), 0.0, 1.0);
          float rim = pow(1.0 - ndv, 4.5);
          float pulse = 0.92 + 0.08 * sin(uTime * 1.4);
          vec3 col = mix(vec3(1.0, 0.55, 0.15), vec3(1.0, 0.96, 0.86), rim);
          gl_FragColor = vec4(col * 1.4 * pulse, rim * uIntensity * 0.95);
        }
      `,
    })

    // Billboarded Gravitational Lensing Halo (Interstellar / Gargantua upper & lower warped arches)
    const lensing = new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      transparent: true,
      depthWrite: false,
      fog: false,
      toneMapped: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uIntensity: { value: 0 } },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv * 2.0 - 1.0; // -1..1
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uIntensity;
        varying vec2 vUv;

        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float noise(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y);
        }
        float fbm(vec2 p) {
          float v = 0.0, a = 0.5;
          for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.0; a *= 0.5; }
          return v;
        }

        void main() {
          // Plane is 58x58, radius 29. Event horizon radius is 6.8 => normalized 6.8/29 = 0.234
          float r = length(vUv);
          if (r < 0.225 || r > 0.98) discard;

          float angle = atan(vUv.y, vUv.x);
          float turb = fbm(vec2(angle * 6.0 + uTime * 0.12, r * 14.0 - uTime * 0.25));

          // Primary Einstein ring / bent upper & lower disk light
          float ring1 = exp(-pow((r - 0.275) * 18.0, 2.0));
          // Secondary warped halo arch (stronger top & bottom, pinched at sides)
          float archWeight = 0.45 + 0.55 * abs(sin(angle));
          float ring2 = exp(-pow((r - 0.34) * 10.0, 2.0)) * archWeight;
          // Soft outer cosmic glow
          float glow = exp(-pow((r - 0.28) * 3.8, 2.0)) * 0.32;

          // Subtle Doppler asymmetry (left side brighter)
          float doppler = 0.72 + 0.45 * (-vUv.x / max(0.001, r));

          float intensity = (ring1 * 1.15 + ring2 * 0.75 + glow) * (0.78 + 0.38 * turb) * doppler;
          vec3 hot = vec3(1.0, 0.95, 0.85);
          vec3 amber = vec3(1.0, 0.52, 0.14);
          vec3 deep = vec3(0.75, 0.22, 0.05);
          vec3 col = mix(hot, amber, smoothstep(0.24, 0.36, r));
          col = mix(col, deep, smoothstep(0.36, 0.68, r));

          float fade = smoothstep(0.98, 0.65, r);
          gl_FragColor = vec4(col * intensity, clamp(intensity * fade * uIntensity, 0.0, 1.0));
        }
      `,
    })

    // Tilted Accretion Disk with swirling filaments & Doppler beaming
    const disk = new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      transparent: true,
      depthWrite: false,
      fog: false,
      toneMapped: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uIntensity: { value: 0 },
        uBlackHolePos: { value: BLACK_HOLE_POS },
      },
      vertexShader: /* glsl */ `
        varying vec3 vLocalPos;
        varying vec3 vWorldPos;
        void main() {
          vLocalPos = position;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uIntensity;
        varying vec3 vLocalPos;
        varying vec3 vWorldPos;

        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float noise(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y);
        }
        float fbm(vec2 p) {
          float v = 0.0, a = 0.5;
          for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.05; a *= 0.5; }
          return v;
        }

        void main() {
          float dist = length(vLocalPos.xy);
          float innerR = 8.6;
          float outerR = 32.0;
          float r = clamp((dist - innerR) / (outerR - innerR), 0.0, 1.0);
          float angle = atan(vLocalPos.y, vLocalPos.x);

          // Differential Keplerian rotation (inner orbits faster)
          float speed = 0.55 / (0.35 + r);
          float swirlAngle = angle + uTime * speed * 0.45 + (1.0 - r) * 5.0;

          float filaments = fbm(vec2(cos(swirlAngle) * 3.0 + r * 6.0, sin(swirlAngle) * 3.0 - uTime * 0.18));
          float rings = 0.55 + 0.45 * sin(r * 38.0 - uTime * 1.4 + filaments * 3.0);

          // Smooth inner/outer edges
          float edge = smoothstep(0.0, 0.07, r) * (1.0 - smoothstep(0.55, 1.0, r));

          // Doppler beaming: approaching side (left) is brighter and whiter
          float doppler = clamp(0.75 + 0.55 * (-cos(angle)), 0.3, 1.45);

          vec3 innerCol = vec3(1.0, 0.96, 0.86);
          vec3 midCol = vec3(1.0, 0.56, 0.14);
          vec3 outerCol = vec3(0.72, 0.14, 0.03);
          vec3 col = mix(innerCol, midCol, smoothstep(0.0, 0.35, r));
          col = mix(col, outerCol, smoothstep(0.45, 0.95, r));

          float alpha = edge * (0.45 + 0.55 * filaments) * rings * doppler * uIntensity;
          gl_FragColor = vec4(col * (0.9 + 0.4 * doppler), clamp(alpha * 0.95, 0.0, 1.0));
        }
      `,
    })

    return { skyDome, stars, horizon, photonRing, lensing, disk }
  }, [])

  useFrame(({ clock, camera }) => {
    const t = clock.elapsedTime
    const inten = useValley.getState().spaceTransition

    if (skyDomeMatRef.current) {
      skyDomeMatRef.current.uniforms.uIntensity.value = inten
      skyDomeMatRef.current.uniforms.uTime.value = t
    }
    mats.stars.uniforms.uTime.value = t
    mats.stars.uniforms.uIntensity.value = inten
    mats.photonRing.uniforms.uTime.value = t
    mats.photonRing.uniforms.uIntensity.value = inten
    mats.lensing.uniforms.uTime.value = t
    mats.lensing.uniforms.uIntensity.value = inten
    mats.disk.uniforms.uTime.value = t
    mats.disk.uniforms.uIntensity.value = inten

    if (lensingRef.current) {
      lensingRef.current.lookAt(camera.position)
    }
    if (diskRef.current) {
      diskRef.current.rotation.z = t * 0.04
    }

    // Keep scene background dark once space fades in
    if (inten > 0.01) {
      if (!scene.background || !scene.background.isColor) {
        scene.background = new THREE.Color('#020308')
      }
      scene.background.set('#e9c59a').lerp(new THREE.Color('#020308'), inten)
    }
  })

  if (!active) return null

  return (
    <group>
      {/* Deep Space Sky Dome */}
      <mesh geometry={geos.skyDome} renderOrder={-200}>
        <primitive object={mats.skyDome} ref={skyDomeMatRef} attach="material" />
      </mesh>

      {/* Star Field */}
      <points geometry={geos.stars} material={mats.stars} renderOrder={-150} />

      {/* Gargantua Black Hole high in the sky ahead of Havva's tea party */}
      <group position={BLACK_HOLE_POS}>
        {/* Gravitational Lensing Halo (billboarded Einstein ring + warped arches) */}
        <mesh ref={lensingRef} geometry={geos.lensingPlane} material={mats.lensing} renderOrder={-60} />

        {/* Tilted Accretion Disk */}
        <mesh
          ref={diskRef}
          geometry={geos.disk}
          material={mats.disk}
          rotation={[-Math.PI / 2 + 0.36, 0.12, -0.18]}
          renderOrder={-40}
        />

        {/* Photon Ring */}
        <mesh geometry={geos.photonRing} material={mats.photonRing} renderOrder={-30} />

        {/* Event Horizon (pure black sphere) */}
        <mesh geometry={geos.horizon} material={mats.horizon} renderOrder={-20} />
      </group>
    </group>
  )
}
