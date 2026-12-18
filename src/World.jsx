import { useFrame } from '@react-three/fiber'
import { EffectComposer, Bloom, Vignette, DepthOfField } from '@react-three/postprocessing'
import { useRef } from 'react'
import { Terrain, Grass, SpriteFlowers, LeafSprites, SpriteScale, Sky, Clouds, SUN, FOG, spriteUniforms } from './world/Landscape'
import { Pollen, DriftingPetals, LightRays } from './world/Atmosphere'
import Flowers from './flowers/Flowers'
import PhotoFlowers from './garden/PhotoFlowers'
import HavvaTeaParty from './garden/HavvaTeaParty'
import { SpaceSkybox } from './garden/SpaceSkybox'
import Butterflies from './creatures/Butterflies'
import Rabbits from './creatures/Rabbits'
import CameraDirector from './camera/CameraDirector'
import { windUniforms } from './shaders/wind'
import { live, useValley } from './store'
import { REEL, reel, tod } from './night/tod'
import { NightGrade } from './night/NightGrade'
import Fireflies from './night/Fireflies'
import NightFlowers from './night/NightFlowers'
import FireflyHearts from './night/FireflyHearts'
import DayNightFlowers from './night/DayNightFlowers'
import RealGrass from './night/RealGrass'
import { ReelDriver, ReelCamera, updateOverlay } from './night/Reel'
import * as THREE from 'three'

const QUALITY = {
  low: { flowers: 0.45, grass: 60000, sprites: 160000, leaves: 90000, butterflies: 14, shadows: 1024, dof: false },
  medium: { flowers: 0.7, grass: 100000, sprites: 260000, leaves: 160000, butterflies: 18, shadows: 2048, dof: false },
  high: { flowers: 1, grass: 140000, sprites: 380000, leaves: 240000, butterflies: 24, shadows: 2048, dof: true },
}

function Clock() {
  useFrame((_, dt) => {
    live.time = REEL ? 40 + reel.t : live.time + Math.min(dt, 0.05)   // reel mode: time comes from the frame number
    windUniforms.uTime.value = live.time
    if (REEL) updateOverlay(reel.t)
  }, -10)
  return null
}

const SUNSET_C = new THREE.Color('#ff7a4a'), MOON_C = new THREE.Color('#bcd0ff')
/** warm sun whose shadow frustum follows the camera (rabbits and butterflies cast soft shadows) */
function Sun({ mapSize }) {
  const light = useRef()
  useFrame(({ camera }) => {
    const l = light.current
    if (!l) return
    l.target.position.set(camera.position.x, camera.position.y - 1, camera.position.z - 6)
    l.position.copy(l.target.position).addScaledVector(SUN, 40)
    l.target.updateMatrixWorld()
    const n = tod.uNight.value, d = tod.uDusk.value
    l.intensity = 2.3 * (1 - 0.35 * d) * (1 - 0.25 * n)
    l.color.set('#ffb877').lerp(SUNSET_C, d).lerp(MOON_C, n)
  })
  return (
    <directionalLight
      ref={light} intensity={2.3} color="#ffb877" castShadow
      shadow-mapSize={[mapSize, mapSize]} shadow-bias={-0.0004} shadow-normalBias={0.02}
      shadow-camera-left={-14} shadow-camera-right={14} shadow-camera-top={14} shadow-camera-bottom={-14} shadow-camera-near={1} shadow-camera-far={90}
    />
  )
}

const FX = new URLSearchParams(window.location.search).get('fx') !== '0' // ?fx=0 turns off post effects (debugging)

const DAY_FOG_C = new THREE.Color('#e9c59a')
const SPACE_FOG_C = new THREE.Color('#020308')

function SkyboxWrapper() {
  const spaceTransition = useValley((s) => s.spaceTransition)
  const drankTeaAtParty = useValley((s) => s.drankTeaAtParty)
  const showSpace = drankTeaAtParty

  return (
    <>
      {(!showSpace || spaceTransition < 0.98) && <Sky />}
      {showSpace && <SpaceSkybox active />}
      {(!showSpace || spaceTransition < 0.98) && <Clouds />}
    </>
  )
}

// Animate space transition from 0 to 1 over ~4 seconds and darken sprite/grass fog
function SpaceTransitionAnimator() {
  useFrame((_, dt) => {
    const state = useValley.getState()
    if (state.drankTeaAtParty && state.spaceTransition < 1) {
      const next = Math.min(1, state.spaceTransition + Math.min(dt, 0.05) * 0.25)
      state.setSpaceTransition(next)
      spriteUniforms.uFog.value.copy(DAY_FOG_C).lerp(SPACE_FOG_C, next)
    } else if (!state.drankTeaAtParty) {
      spriteUniforms.uFog.value.copy(DAY_FOG_C)
    }
  })
  return null
}

export default function World({ quality = 'high' }) {
  const q = QUALITY[quality] || QUALITY.high
  const spaceTransition = useValley((s) => s.spaceTransition)
  const drankTeaAtParty = useValley((s) => s.drankTeaAtParty)
  const showSpace = drankTeaAtParty

  // Smooth fog transition
  const fogColor = showSpace
    ? DAY_FOG_C.clone().lerp(SPACE_FOG_C, spaceTransition)
    : FOG.color
  const fogNear = showSpace ? 10 + spaceTransition * 8 : FOG.near
  const fogFar = showSpace ? 260 + spaceTransition * 640 : FOG.far

  return (
    <>
      <Clock />
      <SpriteScale />
      <fog attach="fog" args={[fogColor, fogNear, fogFar]} />
      <hemisphereLight args={showSpace && spaceTransition > 0.5 ? ['#1a1830', '#06050a', 0.55] : ['#ffd9b4', '#4f6a2a', 1.05]} />
      {(!showSpace || spaceTransition < 0.85) && <Sun mapSize={q.shadows} />}
      <SkyboxWrapper />
      <SpaceTransitionAnimator />
      <Terrain />
      <Grass count={REEL ? Math.round(q.grass * 0.5) : q.grass} />
      {REEL && !location.search.includes('nog') && <RealGrass />}
      <LeafSprites count={q.leaves} />
      <SpriteFlowers count={q.sprites} />
      {/* hand-built 3D species are now a supporting cast; the photo library leads */}
      {!REEL && <Flowers density={q.flowers * 0.5} />}
      <PhotoFlowers quality={quality} />
      {!REEL && <HavvaTeaParty />}
      {!REEL && <Rabbits />}
      {!location.search.includes('nob') && <Butterflies count={q.butterflies} />}
      <Pollen />
      <DriftingPetals />
      <LightRays />
      {REEL ? <><ReelDriver /><ReelCamera /></> : <CameraDirector />}
      {REEL && <DayNightFlowers />}
      <NightFlowers />
      <Fireflies />
      {REEL && <FireflyHearts />}
      {FX && <EffectComposer multisampling={4}>
        {q.dof ? <DepthOfField worldFocusDistance={4.5} worldFocusRange={9} bokehScale={2.2} /> : <></>}
        <NightGrade />
        <Bloom mipmapBlur luminanceThreshold={0.82} luminanceSmoothing={0.25} intensity={0.45} radius={0.65} />
        <Vignette eskil={false} offset={0.35} darkness={0.42} />
      </EffectComposer>}
    </>
  )
}
