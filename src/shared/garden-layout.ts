export const gardenMapSize = { width: 760, height: 760 } as const
export const gardenMapMaxHeight = 3000
export const gardenMapGroups = ['1', '2', '3', '4', 'Jardin des simples'] as const

export type GardenMapPosition = {
  mapX: number
  mapY: number
  mapWidth: number
  mapHeight: number
}

const groupOneOrder = [
  '18', '17', '16', '15', '14', '13', '12bis',
  '12', '11', '10', '9', '8', '7', '6', '5', '4', '3', '2',
]

export function getSeedParcelMapPosition(
  group: string,
  name: string,
): GardenMapPosition | null {
  if (group === 'Jardin des simples' && name === 'Jardin des simples') {
    return { mapX: 81, mapY: 35, mapWidth: 135, mapHeight: 170 }
  }

  if (group === '1') {
    const row = groupOneOrder.indexOf(name)
    if (row < 0) return null
    return { mapX: 524, mapY: 30 + row * 35, mapWidth: 188, mapHeight: 22 }
  }

  const number = Number(name)
  if (!Number.isInteger(number) || number < 1) {
    if (group === '4' && name === 'Tonnelle') {
      return { mapX: 293, mapY: 359, mapWidth: 89, mapHeight: 131 }
    }
    return null
  }

  if (group === '2' && number <= 7) {
    return { mapX: 286, mapY: 45 + (number - 1) * 25, mapWidth: 210, mapHeight: 18 }
  }
  if (group === '2' && number === 8) {
    return { mapX: 234, mapY: 45, mapWidth: 28, mapHeight: 168 }
  }
  if (group === '3' && number <= 13) {
    return { mapX: 82 + (number - 1) * 32, mapY: 292, mapWidth: 23, mapHeight: 150 }
  }
  if (group === '4' && number === 12) {
    return { mapX: 294, mapY: 713, mapWidth: 184, mapHeight: 18 }
  }
  if (group === '4' && number <= 4) {
    return { mapX: 478 - (number - 1) * 30, mapY: 507, mapWidth: 22, mapHeight: 190 }
  }
  if (group === '4' && number >= 5 && number <= 11) {
    return { mapX: 267 - (number - 5) * 32, mapY: 507, mapWidth: 22, mapHeight: 190 }
  }

  return null
}
