import * as THREE from 'three'
import { PATH, heightAt } from '../world/terrain'

// A small clearing ahead of the middle of the route, so it appears in the walking camera's view.
const routeT = 0.64
const along = PATH.getPointAt(routeT)
const tangent = PATH.getTangentAt(routeT).setY(0).normalize()
const side = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize()
const offset = 1.8
const x = along.x + side.x * offset
const z = along.z + side.z * offset
const approach = PATH.getPointAt(routeT - 0.035)
const towardWalker = new THREE.Vector3(approach.x - x, 0, approach.z - z).normalize()

export const HAVVA_PARTY_POSITION = Object.freeze({ x, y: heightAt(x, z), z })
// Local +Z faces the approaching camera, keeping Havva and her tea service in view.
export const HAVVA_PARTY_YAW = Math.atan2(towardWalker.x, towardWalker.z)
export const HAVVA_CLEARING_RADIUS = 1.55

export function isInHavvaClearing(px, pz, margin = 0) {
  return Math.hypot(px - x, pz - z) < HAVVA_CLEARING_RADIUS + margin
}
