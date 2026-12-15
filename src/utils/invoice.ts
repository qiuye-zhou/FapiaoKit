import type { InvoiceType } from '@/types/electron'

export interface DateParts {
  y: number
  m: number
  d: number
}

export const TYPE_LABEL: Record<InvoiceType, string> = {
  railway: '高铁',
  flight: '飞机',
  hotel: '住宿',
  taxi: '打车',
  toll: '高速',
  express: '快递',
  other: '其他',
}

export function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

/** 本地时区的今天，格式 YYYY-MM-DD（避免 toISOString 的 UTC 偏移） */
export function todayIso(): string {
  const d = new Date()
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
}

/** 解析 9.28 / 9-28 / 09/28 */
export function parseMonthDay(s: string): { m: number; d: number } | null {
  const m = s.trim().match(/^(\d{1,2})[./-](\d{1,2})$/)
  return m ? { m: +m[1], d: +m[2] } : null
}

/** 解析日期输入框的 YYYY-MM-DD */
export function parseIsoDate(s: string): DateParts | null {
  const m = s.trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/)
  return m ? { y: +m[1], m: +m[2], d: +m[3] } : null
}

/** 解析表格行日期：支持 2026.9.28 与 9.28（省略年份时用 fallbackYear） */
export function parseRowDate(
  s: string,
  fallbackYear: number,
): DateParts | null {
  const full = s.trim().match(/^(\d{4})[./-](\d{1,2})[./-](\d{1,2})$/)
  if (full) return { y: +full[1], m: +full[2], d: +full[3] }
  const md = parseMonthDay(s)
  return md ? { y: fallbackYear, m: md.m, d: md.d } : null
}

export function formatIsoDate(p: DateParts): string {
  return `${p.y}-${pad2(p.m)}-${pad2(p.d)}`
}

/**
 * 从 PDF 中选中的文字解析日期，支持：
 * 2026年09月09日 / 2026-9-9 / 09月18日 / 9.18
 */
export function parseFillDate(
  text: string,
  fallbackYear: number,
): string | null {
  const t = text.replace(/\s+/g, '')
  let m = t.match(/(\d{4})\D{0,3}(\d{1,2})\D{0,3}(\d{1,2})/)
  if (m) return formatIsoDate({ y: +m[1], m: +m[2], d: +m[3] })
  m = t.match(/(\d{1,2})月(\d{1,2})日?/) ?? t.match(/(\d{1,2})[./-](\d{1,2})/)
  if (m) return formatIsoDate({ y: fallbackYear, m: +m[1], d: +m[2] })
  return null
}

/** 从含货币符号/千分位的文字中取金额 */
export function parseAmount(text: string): number | null {
  const m = text.replace(/[¥￥,]/g, '').match(/(\d+(?:\.\d+)?)/)
  return m ? parseFloat(m[1]) : null
}

const moneyFormatter = new Intl.NumberFormat('zh-CN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

export function formatMoney(n: number): string {
  return moneyFormatter.format(Number.isFinite(n) ? n : 0)
}
