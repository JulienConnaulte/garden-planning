import { contextBridge, ipcRenderer } from 'electron'
import type { IpcRendererEvent } from 'electron'
import type { Plant } from '../main/plant-ipc'
import type { NewParcel, Parcel } from '../shared/parcels'
import type { NewPlant } from '../shared/plants'
import type { NewPlanting, Planting } from '../shared/plantings'
import type { UpdaterStatus } from '../shared/updater'

const gardenApi = {
  getUpdaterStatus: (): Promise<UpdaterStatus | null> =>
    ipcRenderer.invoke('updater:get-status'),
  onUpdaterStatus: (listener: (status: UpdaterStatus) => void): (() => void) => {
    const handler = (_event: IpcRendererEvent, status: UpdaterStatus) => listener(status)
    ipcRenderer.on('updater:status', handler)

    return () => ipcRenderer.removeListener('updater:status', handler)
  },
  listParcels: (): Promise<Parcel[]> => ipcRenderer.invoke('parcels:list'),
  createParcel: (parcel: NewParcel): Promise<Parcel> =>
    ipcRenderer.invoke('parcels:create', parcel),
  updateParcel: (id: number, parcel: NewParcel): Promise<Parcel> =>
    ipcRenderer.invoke('parcels:update', id, parcel),
  deleteParcel: (id: number): Promise<void> =>
    ipcRenderer.invoke('parcels:delete', id),
  listPlants: (): Promise<Plant[]> => ipcRenderer.invoke('plants:list'),
  createPlant: (plant: NewPlant): Promise<Plant> =>
    ipcRenderer.invoke('plants:create', plant),
  updatePlant: (id: number, plant: NewPlant): Promise<Plant> =>
    ipcRenderer.invoke('plants:update', id, plant),
  deletePlant: (id: number): Promise<void> =>
    ipcRenderer.invoke('plants:delete', id),
  listPlantings: (): Promise<Planting[]> => ipcRenderer.invoke('plantings:list'),
  createPlanting: (planting: NewPlanting): Promise<Planting> =>
    ipcRenderer.invoke('plantings:create', planting),
  updatePlanting: (id: number, planting: NewPlanting): Promise<Planting> =>
    ipcRenderer.invoke('plantings:update', id, planting),
  deletePlanting: (id: number): Promise<void> =>
    ipcRenderer.invoke('plantings:delete', id),
}

contextBridge.exposeInMainWorld('gardenApi', gardenApi)

export type GardenApi = typeof gardenApi
