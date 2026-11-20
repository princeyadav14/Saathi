import { format } from 'date-fns'

/** Helpers for <input type="date"> and <input type="datetime-local"> values (local time). */
export const ymd = (d: Date): string => format(d, 'yyyy-MM-dd')
export const addDays = (d: Date, n: number): Date => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)
export const minToInput = (min: number): string => format(new Date(min * 60_000), "yyyy-MM-dd'T'HH:mm")
export const inputToMin = (value: string): number => Date.parse(value) / 60_000
