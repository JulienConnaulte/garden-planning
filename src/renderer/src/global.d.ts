import type { GardenApi } from '../../preload'

declare global {
  interface Window {
    gardenApi: GardenApi
  }
}

export {}
