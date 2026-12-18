import { create } from 'zustand'

// tiny shared state for UI <-> 3D. Per-frame values live in refs/uniforms, never here.
export const useValley = create((set) => ({
  started: false,           // intro flight finished
  scrolled: 0,              // 0..1 journey progress (coarse, for the UI)
  focus: null,              // { id, name, latin, position } while exploring a flower
  sound: false,
  collected: [],            // gathered flower details, used to brew garden tea
  collectedIds: new Set(),
  teasBrewed: 0,
  // Tea party progression
  atTeaParty: false,        // whether player has chosen to attend tea party
  drankTeaAtParty: false,   // whether player has drunk tea at the party
  spaceTransition: 0,       // 0..1 transition progress to space skybox
  pickFlower: (flower) => set((state) => {
    if (!flower?.id || state.collectedIds.has(flower.id)) return state
    const collectedIds = new Set(state.collectedIds)
    collectedIds.add(flower.id)
    return {
      collectedIds,
      collected: [...state.collected, { id: flower.id, name: flower.name, latin: flower.latin }],
    }
  }),
  brewTea: () => set((state) => {
    if (state.collected.length < 3) return state
    return { collected: state.collected.slice(3), teasBrewed: state.teasBrewed + 1 }
  }),
  attendTeaParty: () => set({ atTeaParty: true }),
  drinkTeaAtParty: () => set({ drankTeaAtParty: true, spaceTransition: 0.01 }), // start transition
  setSpaceTransition: (v) => set({ spaceTransition: v }),
  set: (p) => set(p),
}))

// per-frame shared values (no React re-renders)
export const live = {
  time: 0,
  pointer: { x: 0, y: -100, z: 0, active: 0 },
  flowerHeads: [],     // [{ x, y, z, type, scale }] — butterflies land on these, clicks pick them
  headSets: {},        // flowerHeads is the union of these (3D flowers + photo flowers)
}
export function setHeads(key, list) {
  live.headSets[key] = list.map((head, index) => ({ ...head, id: head.id ?? `${key}-${index}` }))
  live.flowerHeads = Object.values(live.headSets).flat()
}
