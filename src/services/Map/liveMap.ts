import { type Map } from 'mapbox-gl'

// Tiny registry for the live map singleton, kept free of any runtime
// mapbox-gl / MarkerExtension imports (the Map type import above is erased at
// compile time). Consumers that only need "the map, if one is mounted" —
// Search, Autosuggestion — read from here instead of importing the
// 'services/Map' barrel. Importing that barrel (even dynamically) from code
// reachable by server components makes Next.js register the map runtime as a
// client entry on every route, shipping ~450KB of mapbox-gl site-wide.
let liveMap: Map | null = null

export const setLiveMap = (map: Map | null) => {
  liveMap = map
}

export const getLiveMap = () => liveMap
