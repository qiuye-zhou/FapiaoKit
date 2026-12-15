import { computed, ref } from 'vue'
import type {
  CustomItem,
  InvoiceRecord,
  OrganizeResult,
} from '@/types/electron'
import {
  formatIsoDate,
  parseAmount,
  parseFillDate,
  parseIsoDate,
  parseRowDate,
  todayIso,
} from '@/utils/invoice'

export interface RowVM extends InvoiceRecord {
  /** 表格中编辑的日期，统一 YYYY-MM-DD */
  dateStr: string
}

export interface CustomItemVM {
  id: string
  content: string
  amount: number | null
  note: string
}

export type FillField = 'content' | 'date' | 'amount'

export interface FillPayload {
  rowId: string
  field: FillField
  value: string
}

export interface PreviewTarget {
  rowId: string
  files: string[]
  label: string
}

function sumAmount(items: Array<{ amount: number | null }>): number {
  return items.reduce((sum, it) => {
    const v = Number(it.amount)
    return sum + (Number.isFinite(v) ? v : 0)
  }, 0)
}

function toRowVM(rec: InvoiceRecord): RowVM {
  return {
    ...rec,
    dateStr:
      rec.month && rec.day
        ? formatIsoDate({ y: rec.year, m: rec.month, d: rec.day })
        : '',
  }
}

/**
 * 发票整理工作流：文件夹扫描、表格编辑、自定义条目、报销信息与执行。
 * 页面组件只负责展示，业务状态集中在这里维护。
 */
export function useInvoiceWorkflow() {
  // ============ 文件夹与扫描 ============
  const folderPath = ref('')
  const scanning = ref(false)
  const rows = ref<RowVM[]>([])
  const warnings = ref<string[]>([])

  // ============ 自定义条目（补贴等） ============
  const customItems = ref<CustomItemVM[]>([])
  let customSeq = 0

  // ============ 报销信息 ============
  const projectCategory = ref('应急警报')
  const orgName = ref('')
  const tripStart = ref('')
  const tripEnd = ref('')
  const ticketYear = ref(new Date().getFullYear())
  const reportDateStr = ref(todayIso())
  const reportNameInput = ref('')
  const renameFolderEnabled = ref(true)
  const folderNameInput = ref('')

  // ============ 执行状态 ============
  const organizing = ref(false)
  const result = ref<OrganizeResult | null>(null)
  const errorMsg = ref('')

  // ============ PDF 预览 ============
  const preview = ref<PreviewTarget | null>(null)

  // ============ 派生状态 ============
  const tripRange = computed(() => {
    const s = parseIsoDate(tripStart.value)
    const e = parseIsoDate(tripEnd.value)
    return s && e ? `${s.m}.${s.d}-${e.m}.${e.d}` : ''
  })

  const defaultReportName = computed(() =>
    orgName.value && tripRange.value
      ? `${orgName.value}${tripRange.value}.xlsx`
      : '',
  )
  const defaultFolderName = computed(() =>
    orgName.value && tripRange.value
      ? `${orgName.value}${tripRange.value}`
      : '',
  )

  // 用户填写优先，否则用自动生成的名字
  const finalReportName = computed(
    () => reportNameInput.value.trim() || defaultReportName.value,
  )
  const finalFolderName = computed(
    () => folderNameInput.value.trim() || defaultFolderName.value,
  )

  const fileCount = computed(() =>
    rows.value.reduce((sum, r) => sum + r.files.length, 0),
  )
  const totalAmount = computed(() => sumAmount(rows.value))
  const customTotal = computed(() => sumAmount(customItems.value))
  const grandTotal = computed(() => totalAmount.value + customTotal.value)

  const hasEntries = computed(
    () => rows.value.length > 0 || customItems.value.length > 0,
  )

  const canOrganize = computed(
    () =>
      Boolean(folderPath.value) &&
      hasEntries.value &&
      projectCategory.value.trim() !== '' &&
      defaultReportName.value !== '' &&
      !organizing.value,
  )

  /** 当前所处步骤：1 选择文件夹 / 2 核对发票 / 3 报销信息 / 4 生成完成 */
  const step = computed(() => {
    if (result.value) return 4
    if (hasEntries.value) return 3
    if (folderPath.value) return 2
    return 1
  })

  // ============ 文件夹与扫描 ============
  async function selectFolder(): Promise<void> {
    errorMsg.value = ''
    result.value = null
    preview.value = null
    const path = await window.electronAPI.selectFolder()
    if (!path) return
    folderPath.value = path
    await scan()
  }

  async function scan(): Promise<void> {
    if (!folderPath.value) return
    scanning.value = true
    warnings.value = []
    rows.value = []
    preview.value = null
    try {
      const res = await window.electronAPI.scanFolder(folderPath.value)
      warnings.value = res.warnings
      rows.value = res.records.map(toRowVM)
    } catch (e) {
      errorMsg.value = `扫描失败：${(e as Error).message}`
    } finally {
      scanning.value = false
    }
  }

  function moveRow(i: number, dir: -1 | 1): void {
    const j = i + dir
    if (j < 0 || j >= rows.value.length) return
    const arr = [...rows.value]
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
    rows.value = arr
  }

  // ============ 自定义条目 ============
  function addCustomItem(): void {
    customItems.value.push({
      id: `custom-${++customSeq}`,
      content: '',
      amount: null,
      note: '',
    })
  }

  function removeCustomItem(i: number): void {
    customItems.value.splice(i, 1)
  }

  // ============ PDF 预览与右键填充 ============
  function openPreview(row: RowVM): void {
    preview.value = {
      rowId: row.id,
      files: row.files.map((f) => `${folderPath.value}/${f}`),
      label: row.content || row.files[0],
    }
  }

  function applyFill(p: FillPayload): void {
    const row = rows.value.find((r) => r.id === p.rowId)
    if (!row) return
    const text = p.value.trim()
    if (p.field === 'content') {
      row.content = text
    } else if (p.field === 'amount') {
      const amount = parseAmount(text)
      if (amount !== null) row.amount = amount
    } else {
      const date = parseFillDate(text, ticketYear.value)
      if (date) row.dateStr = date
    }
    clearConfirmIfReady(row)
  }

  /** 三项齐全后自动取消「需核对」标记 */
  function clearConfirmIfReady(row: RowVM): void {
    const complete =
      row.content.trim() &&
      row.amount > 0 &&
      parseRowDate(row.dateStr, ticketYear.value)
    if (!complete) return
    row.needConfirm = false
    if (row.note && /手动|扫描件|核对/.test(row.note)) row.note = undefined
  }

  // ============ 执行整理 ============
  function buildRecords(): InvoiceRecord[] | string {
    const records: InvoiceRecord[] = []
    for (const [i, row] of rows.value.entries()) {
      const dt = parseRowDate(row.dateStr, ticketYear.value)
      if (!dt) {
        return `第 ${i + 1} 行日期格式不正确（应为 9.28 或 2026.9.28）`
      }
      const content = row.content.trim()
      if (!content) return `第 ${i + 1} 行报销内容不能为空`
      if (!(row.amount > 0)) return `第 ${i + 1} 行金额不正确`
      // 传纯对象：reactive proxy 无法通过 IPC 结构化克隆
      records.push({
        id: row.id,
        type: row.type,
        content,
        year: dt.y,
        month: dt.m,
        day: dt.d,
        amount: Number(row.amount),
        files: [...row.files],
        needConfirm: row.needConfirm,
        note: row.note,
      })
    }
    return records
  }

  function buildCustomItems(): CustomItem[] | string {
    const items: CustomItem[] = []
    for (const [i, it] of customItems.value.entries()) {
      const content = it.content.trim()
      if (!content) return `自定义条目第 ${i + 1} 条名称不能为空`
      if (!(Number(it.amount) > 0)) {
        return `自定义条目第 ${i + 1} 条金额不正确`
      }
      items.push({
        content,
        amount: Number(it.amount),
        note: it.note.trim() || undefined,
      })
    }
    return items
  }

  async function startOrganize(): Promise<void> {
    errorMsg.value = ''
    const records = buildRecords()
    if (typeof records === 'string') {
      errorMsg.value = records
      return
    }
    const customs = buildCustomItems()
    if (typeof customs === 'string') {
      errorMsg.value = customs
      return
    }
    const reportDate = parseIsoDate(reportDateStr.value)
    if (!reportDate) {
      errorMsg.value = '报销日期格式不正确'
      return
    }

    organizing.value = true
    try {
      const res = await window.electronAPI.organize({
        folderPath: folderPath.value,
        records,
        customItems: customs,
        projectCategory: projectCategory.value.trim(),
        reportName: finalReportName.value,
        reportDate: { y: reportDate.y, m: reportDate.m, d: reportDate.d },
        renameFolder: renameFolderEnabled.value ? finalFolderName.value : '',
      })
      result.value = res
      warnings.value.push(...res.warnings)
    } catch (e) {
      errorMsg.value = `整理失败：${(e as Error).message}`
    } finally {
      organizing.value = false
    }
  }

  function openResultFolder(): void {
    if (result.value) window.electronAPI.openFolder(result.value.newFolderPath)
  }

  function reset(): void {
    folderPath.value = ''
    rows.value = []
    customItems.value = []
    warnings.value = []
    preview.value = null
    result.value = null
    errorMsg.value = ''
  }

  return {
    // 状态
    folderPath,
    scanning,
    rows,
    warnings,
    customItems,
    projectCategory,
    orgName,
    tripStart,
    tripEnd,
    ticketYear,
    reportDateStr,
    reportNameInput,
    renameFolderEnabled,
    folderNameInput,
    organizing,
    result,
    errorMsg,
    preview,
    // 派生
    defaultReportName,
    defaultFolderName,
    finalReportName,
    finalFolderName,
    fileCount,
    totalAmount,
    customTotal,
    grandTotal,
    hasEntries,
    canOrganize,
    step,
    // 操作
    selectFolder,
    moveRow,
    addCustomItem,
    removeCustomItem,
    openPreview,
    applyFill,
    startOrganize,
    openResultFolder,
    reset,
  }
}
