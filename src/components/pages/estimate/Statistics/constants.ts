import dayjs from 'dayjs'

// `import type` (not `import { type ... }`): the inline form still emits a
// bare runtime import of ./utils, and utils imports values back from this
// module — a circular init that throws "Cannot access 'X' before
// initialization" and crashed /estimate into its error boundary.
import type { WidgetsData } from './utils'

type MonthDateFormat = 'YYYY-MM' | 'MMM YYYY'

const formatMonth = (date: dayjs.Dayjs, format: MonthDateFormat) =>
  date.format(format)

export type MonthData = {
  date: string
  label: string
}

// Lives here (not utils.ts) because this module consumes it at init time;
// utils.ts re-exports it for existing call sites.
export const getLastMonthes = (): MonthData[] => {
  const months = new Array(4).fill(null)

  return months.reduce((acc, _, index) => {
    const date = dayjs().subtract(index, 'month')
    acc[index] = {
      date: formatMonth(date, 'YYYY-MM'),
      label: formatMonth(date, 'MMM YYYY')
    }
    return acc
  }, [])
}

const lastMonthes = getLastMonthes()

export const dropCurrentMonth = dayjs().date() <= 20 ? 1 : 0
export const labels = lastMonthes.map((month) => month.label)
export const dates = lastMonthes.map((month) => month.date)

export const defaultWidgetData: WidgetsData = {
  activeListings: {
    values: [0],
    dates: dates.slice(0, 1),
    labels: labels.slice(0, 1)
  },
  soldPrices: {
    values: [0, 0, 0],
    dates: dates.slice(dropCurrentMonth),
    labels: labels.slice(dropCurrentMonth)
  },
  newListings: {
    values: [0, 0, 0],
    dates: dates.slice(0, 3),
    labels: labels.slice(0, 3)
  },
  soldListings: {
    values: [0, 0, 0],
    dates: dates.slice(dropCurrentMonth),
    labels: labels.slice(dropCurrentMonth)
  },
  daysOnMarket: {
    values: [0, 0, 0],
    dates: dates.slice(dropCurrentMonth),
    labels: labels.slice(dropCurrentMonth)
  }
}
