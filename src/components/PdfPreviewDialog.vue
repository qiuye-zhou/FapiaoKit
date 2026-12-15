<script setup lang="ts">
import { ref, watch, onMounted, onBeforeUnmount } from 'vue'
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf'
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.js?url'

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl

type FillField = 'content' | 'date' | 'amount'

const props = defineProps<{
  filePaths: string[]
  rowId: string
  rowLabel: string
}>()

const emit = defineEmits<{
  close: []
  fill: [{ rowId: string; field: FillField; value: string }]
}>()

// ============ 弹框位置（可拖拽移动） ============
const pos = ref({ x: 90, y: 30 })

function startDrag(e: MouseEvent): void {
  const offsetX = e.clientX - pos.value.x
  const offsetY = e.clientY - pos.value.y
  const move = (ev: MouseEvent): void => {
    pos.value = {
      x: Math.max(0, ev.clientX - offsetX),
      y: Math.max(0, ev.clientY - offsetY),
    }
  }
  const up = (): void => {
    document.removeEventListener('mousemove', move)
    document.removeEventListener('mouseup', up)
  }
  document.addEventListener('mousemove', move)
  document.addEventListener('mouseup', up)
}

// ============ PDF 加载与渲染 ============
const canvasRef = ref<HTMLCanvasElement | null>(null)
const textLayerRef = ref<HTMLElement | null>(null)

const fileIdx = ref(0)
const pageNum = ref(1)
const pageCount = ref(0)
const scale = ref(1.4)
const loading = ref(false)
const errorMsg = ref('')
const hasText = ref(true)

let doc: PDFDocumentProxy | null = null
let renderTask: RenderTask | null = null

function baseName(p: string): string {
  return p.split(/[\\/]/).pop() ?? p
}

async function destroyDoc(): Promise<void> {
  renderTask?.cancel()
  renderTask = null
  if (doc) {
    try {
      await doc.destroy()
    } catch {
      /* ignore */
    }
    doc = null
  }
}

async function loadFile(): Promise<void> {
  loading.value = true
  errorMsg.value = ''
  await destroyDoc()
  try {
    const data = await window.electronAPI.readPdf(
      props.filePaths[fileIdx.value],
    )
    doc = await pdfjs.getDocument({
      data,
      cMapUrl: 'app-res://cmaps/',
      cMapPacked: true,
      standardFontDataUrl: 'app-res://fonts/',
    }).promise
    pageCount.value = doc.numPages
    pageNum.value = 1
    await renderPage()
  } catch (e) {
    errorMsg.value = `PDF 加载失败：${(e as Error).message}`
  } finally {
    loading.value = false
  }
}

async function renderPage(): Promise<void> {
  if (!doc || !canvasRef.value || !textLayerRef.value) return
  const page = await doc.getPage(pageNum.value)
  const viewport = page.getViewport({ scale: scale.value })

  const canvas = canvasRef.value
  canvas.width = viewport.width
  canvas.height = viewport.height
  const ctx = canvas.getContext('2d')!

  renderTask?.cancel()
  const task = page.render({ canvasContext: ctx, viewport })
  renderTask = task
  try {
    await task.promise
  } catch (e) {
    if ((e as Error).name !== 'RenderingCancelledException') throw e
  }

  // 文本层：透明文字覆盖在 canvas 上，可拖选
  const tl = textLayerRef.value
  tl.innerHTML = ''
  tl.style.width = `${viewport.width}px`
  tl.style.height = `${viewport.height}px`
  tl.style.setProperty('--scale-factor', String(viewport.scale))
  const textContent = await page.getTextContent()
  hasText.value = textContent.items.length > 0
  await pdfjs.renderTextLayer({
    textContentSource: textContent,
    container: tl,
    viewport,
    textDivs: [],
  }).promise
}

watch(() => props.filePaths, loadFile, { immediate: true })
watch(fileIdx, loadFile)
watch([pageNum, scale], () => {
  renderPage().catch((e) => (errorMsg.value = (e as Error).message))
})

onBeforeUnmount(() => {
  destroyDoc()
})

// ============ 右键填充菜单 ============
const menu = ref({ show: false, x: 0, y: 0, text: '' })

function onContextMenu(e: MouseEvent): void {
  const sel = (window.getSelection()?.toString() ?? '').replace(/\s+/g, '')
  if (!sel) return
  e.preventDefault()
  menu.value = {
    show: true,
    x: e.clientX,
    y: e.clientY,
    text: sel.slice(0, 60),
  }
}

function fillField(field: FillField): void {
  emit('fill', { rowId: props.rowId, field, value: menu.value.text })
  menu.value.show = false
}

const hideMenu = (): void => {
  menu.value.show = false
}
onMounted(() => document.addEventListener('click', hideMenu))
onBeforeUnmount(() => document.removeEventListener('click', hideMenu))
</script>

<template>
  <div class="pdf-preview" :style="{ left: `${pos.x}px`, top: `${pos.y}px` }">
    <header class="drag-bar" @mousedown="startDrag">
      <span class="title">
        <svg
          viewBox="0 0 24 24"
          width="14"
          height="14"
          fill="none"
          stroke="currentColor"
          stroke-width="1.8"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M6 2.75h8L18.25 7v14.25H6z" />
          <path d="M14 2.75V7h4.25M8.8 12h6.4M8.8 15.5h6.4M8.8 19h3.6" />
        </svg>
        PDF 预览
      </span>
      <div class="file-tabs">
        <button
          v-for="(f, i) in filePaths"
          :key="f"
          :class="{ active: i === fileIdx }"
          :title="f"
          @mousedown.stop
          @click="fileIdx = i"
        >
          {{ baseName(f) }}
        </button>
      </div>
      <button
        class="close-btn"
        title="关闭"
        @mousedown.stop
        @click="emit('close')"
      >
        <svg
          viewBox="0 0 24 24"
          width="14"
          height="14"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
        >
          <path d="M6 6l12 12M18 6 6 18" />
        </svg>
      </button>
    </header>

    <div class="toolbar">
      <div class="seg">
        <button :disabled="pageNum <= 1" title="上一页" @click="pageNum--">
          ‹
        </button>
        <span class="page-no">{{ pageNum }} / {{ pageCount }}</span>
        <button
          :disabled="pageNum >= pageCount"
          title="下一页"
          @click="pageNum++"
        >
          ›
        </button>
      </div>
      <div class="seg">
        <button
          title="缩小"
          @click="scale = Math.max(0.6, +(scale - 0.2).toFixed(1))"
        >
          －
        </button>
        <span class="page-no">{{ Math.round(scale * 100) }}%</span>
        <button
          title="放大"
          @click="scale = Math.min(3, +(scale + 0.2).toFixed(1))"
        >
          ＋
        </button>
      </div>
      <span v-if="!hasText && !loading" class="no-text"
        >此 PDF 无文本层（扫描件），请对照图片手动填写</span
      >
    </div>

    <div class="body" @contextmenu="onContextMenu">
      <div v-if="loading" class="hint">加载中…</div>
      <div v-else-if="errorMsg" class="hint error">{{ errorMsg }}</div>
      <div v-show="!loading && !errorMsg" class="page-wrap">
        <canvas ref="canvasRef"></canvas>
        <div ref="textLayerRef" class="text-layer"></div>
      </div>
    </div>

    <footer>
      当前行：{{ rowLabel }} ｜ 在文字上拖选 → 右键 → 选择要填充的字段
    </footer>

    <teleport to="body">
      <div
        v-if="menu.show"
        class="fill-menu"
        :style="{ left: `${menu.x}px`, top: `${menu.y}px` }"
      >
        <div class="menu-tip" :title="menu.text">「{{ menu.text }}」填充为</div>
        <button @click="fillField('content')">报销内容</button>
        <button @click="fillField('date')">费用日期</button>
        <button @click="fillField('amount')">金额</button>
      </div>
    </teleport>
  </div>
</template>

<style scoped>
.pdf-preview {
  position: fixed;
  z-index: 1000;
  width: 780px;
  height: 88vh;
  display: flex;
  flex-direction: column;
  background: var(--bg-card);
  color: var(--text-1);
  border: 1px solid var(--border);
  border-radius: 14px;
  box-shadow: var(--shadow-pop);
  overflow: hidden;
}

/* 顶部拖拽栏：与应用工具栏同一套中性色 */
.drag-bar {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  background: var(--bg-card);
  border-bottom: 1px solid var(--border-soft);
  color: var(--text-1);
  cursor: move;
  user-select: none;
}
.drag-bar .title {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  font-weight: 600;
  white-space: nowrap;
}
.file-tabs {
  flex: 1;
  display: flex;
  gap: 4px;
  overflow-x: auto;
}
.file-tabs button {
  border: 1px solid transparent;
  background: var(--bg-subtle);
  color: var(--text-2);
  border-radius: 7px;
  padding: 4px 9px;
  font-size: 11.5px;
  max-width: 220px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  cursor: pointer;
  transition:
    background-color 0.15s ease,
    color 0.15s ease;
}
.file-tabs button:hover {
  color: var(--text-1);
  background: var(--bg-hover);
}
.file-tabs button.active {
  background: var(--primary-soft);
  color: var(--primary-soft-text);
  font-weight: 500;
}
.close-btn {
  width: 26px;
  height: 26px;
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: none;
  border-radius: 50%;
  background: transparent;
  color: var(--text-2);
  cursor: pointer;
  transition:
    background-color 0.15s ease,
    color 0.15s ease;
}
.close-btn:hover {
  background: var(--bg-subtle);
  color: var(--text-1);
}

.toolbar {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border-bottom: 1px solid var(--border-soft);
  background: var(--bg-card);
  font-size: 12px;
}
.seg {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 2px;
  border-radius: 8px;
  background: var(--bg-subtle);
}
.seg button {
  min-width: 24px;
  height: 22px;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: var(--text-1);
  font-size: 13px;
  line-height: 1;
  cursor: pointer;
  transition: background-color 0.15s ease;
}
.seg button:hover:not(:disabled) {
  background: var(--bg-card);
}
.seg button:disabled {
  opacity: 0.35;
  cursor: default;
}
.page-no {
  min-width: 54px;
  text-align: center;
  font-size: 12px;
  color: var(--text-2);
  font-variant-numeric: tabular-nums;
}
.no-text {
  margin-left: auto;
  padding: 3px 9px;
  border-radius: 6px;
  color: var(--warn-text);
  background: var(--warn-soft-bg);
  font-size: 11.5px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.body {
  flex: 1;
  overflow: auto;
  background: var(--bg-subtle);
  padding: 14px;
}
.page-wrap {
  position: relative;
  margin: 0 auto;
  width: fit-content;
  /* PDF 页本身是票据图像，任何主题下都保持白底 */
  background: #fff;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.2);
}
.page-wrap canvas {
  display: block;
}

/* pdfjs 文本层（精简自官方 pdf_viewer.css） */
.text-layer {
  position: absolute;
  inset: 0;
  overflow: hidden;
  line-height: 1;
  text-align: initial;
  text-size-adjust: none;
  forced-color-adjust: none;
  transform-origin: 0 0;
}
.text-layer :deep(span) {
  position: absolute;
  white-space: pre;
  cursor: text;
  transform-origin: 0 0;
  color: transparent;
}
.text-layer ::selection {
  background: color-mix(in srgb, var(--primary) 30%, transparent);
  color: transparent;
}

.hint {
  text-align: center;
  color: var(--text-3);
  padding: 40px 0;
  font-size: 12.5px;
}
.hint.error {
  color: var(--error);
}

footer {
  padding: 8px 12px;
  font-size: 11.5px;
  color: var(--text-3);
  background: var(--bg-card);
  border-top: 1px solid var(--border-soft);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.fill-menu {
  position: fixed;
  z-index: 1100;
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: 10px;
  box-shadow: var(--shadow-pop);
  padding: 5px;
  min-width: 180px;
}
.menu-tip {
  font-size: 11.5px;
  color: var(--text-3);
  padding: 5px 9px;
  max-width: 260px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  border-bottom: 1px solid var(--border-softer);
  margin-bottom: 4px;
}
.fill-menu button {
  display: block;
  width: 100%;
  text-align: left;
  border: none;
  background: transparent;
  color: var(--text-1);
  padding: 7px 10px;
  border-radius: 6px;
  font-size: 12.5px;
  cursor: pointer;
}
.fill-menu button:hover {
  background: var(--primary-soft);
  color: var(--primary-soft-text);
}
</style>
