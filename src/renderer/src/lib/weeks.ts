export type WeekColumn = {
  start: string
  isoYear: number
  weekNumber: number
}

const millisecondsPerWeek = 7 * 24 * 60 * 60 * 1000

function getFirstIsoWeekMonday(year: number) {
  const januaryFourth = new Date(Date.UTC(year, 0, 4))
  const weekday = januaryFourth.getUTCDay() || 7
  januaryFourth.setUTCDate(januaryFourth.getUTCDate() - weekday + 1)
  return januaryFourth
}

export function getWeeksForYearWindow(startYear: number, yearCount: number): WeekColumn[] {
  const weeks: WeekColumn[] = []

  for (let isoYear = startYear; isoYear < startYear + yearCount; isoYear += 1) {
    const firstMonday = getFirstIsoWeekMonday(isoYear)
    const nextYearMonday = getFirstIsoWeekMonday(isoYear + 1)
    let weekNumber = 1

    for (
      let timestamp = firstMonday.getTime();
      timestamp < nextYearMonday.getTime();
      timestamp += millisecondsPerWeek
    ) {
      weeks.push({
        start: new Date(timestamp).toISOString().slice(0, 10),
        isoYear,
        weekNumber,
      })
      weekNumber += 1
    }
  }

  return weeks
}

export function getWeekSpan(
  weeks: WeekColumn[],
  weekStart: string,
  weekEnd: string,
): { startIndex: number; length: number } | null {
  if (weeks.length === 0 || weekEnd < weeks[0].start || weekStart > weeks[weeks.length - 1].start) {
    return null
  }

  const firstVisibleWeek = weeks.findIndex((week) => week.start >= weekStart)
  const firstWeekAfterEnd = weeks.findIndex((week) => week.start > weekEnd)
  const startIndex = firstVisibleWeek === -1 ? weeks.length - 1 : firstVisibleWeek
  const endIndex = firstWeekAfterEnd === -1 ? weeks.length - 1 : firstWeekAfterEnd - 1

  return {
    startIndex,
    length: endIndex - startIndex + 1,
  }
}

export function getCurrentWeekStart() {
  const now = new Date()
  const today = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()))
  return getWeekStartForDate(today.toISOString().slice(0, 10))
}

export function getWeekStartForDate(date: string) {
  const dateValue = new Date(`${date}T00:00:00.000Z`)
  const weekday = dateValue.getUTCDay() || 7
  dateValue.setUTCDate(dateValue.getUTCDate() - weekday + 1)
  return dateValue.toISOString().slice(0, 10)
}

export function getWeekEndDateForWeek(weekStart: string) {
  const date = new Date(`${weekStart}T00:00:00.000Z`)
  date.setUTCDate(date.getUTCDate() + 6)
  return date.toISOString().slice(0, 10)
}
