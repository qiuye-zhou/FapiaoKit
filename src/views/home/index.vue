<script setup lang="ts">
import PdfPreviewDialog from '@/components/PdfPreviewDialog.vue'
import StepIndicator from '@/components/StepIndicator.vue'
import ThemeSwitch from '@/components/ThemeSwitch.vue'
import { useInvoiceWorkflow } from '@/composables/useInvoiceWorkflow'
import { formatMoney, TYPE_LABEL } from '@/utils/invoice'

const {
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
  selectFolder,
  moveRow,
  addCustomItem,
  removeCustomItem,
  openPreview,
  applyFill,
  startOrganize,
  openResultFolder,
  reset,
} = useInvoiceWorkflow()
</script>

<template>
  <div class="app">
    <header class="topbar">
      <div class="topbar-inner">
        <div class="brand">
          <span class="brand-logo" aria-hidden="true">
            <svg
              viewBox="0 0 24 24"
              width="15"
              height="15"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <path d="M6 2.75h8L18.25 7v14.25H6z" />
              <path d="M14 2.75V7h4.25M8.8 12h6.4M8.8 15.5h6.4M8.8 19h3.6" />
            </svg>
          </span>
          <span class="brand-name">FapiaoKit</span>
          <span class="brand-sub">差旅发票整理</span>
        </div>
        <ThemeSwitch />
      </div>
    </header>

    <main class="page" :class="{ 'with-action-bar': hasEntries }">
      <section class="hero">
        <h1>差旅发票整理</h1>
        <p>选择出差文件夹，核对发票信息，一键重命名并生成 Excel 报销单。</p>
        <StepIndicator :active="step" :done="Boolean(result)" />
      </section>

      <!-- 1. 选择文件夹 -->
      <section class="card">
        <header class="card-head">
          <div class="card-heading">
            <h2><span class="step-no">1</span>选择出差文件夹</h2>
            <p>自动解析其中的 PDF 发票，识别类型、日期与金额</p>
          </div>
        </header>

        <button
          class="folder-zone"
          type="button"
          :disabled="scanning"
          @click="selectFolder"
        >
          <span class="folder-icon">
            <svg
              viewBox="0 0 24 24"
              width="20"
              height="20"
              fill="none"
              stroke="currentColor"
              stroke-width="1.7"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <path
                d="M3.5 7.5a2 2 0 0 1 2-2h3.6l1.8 2h7.6a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"
              />
            </svg>
          </span>
          <span class="folder-info">
            <span class="folder-title">{{
              scanning
                ? '正在解析发票…'
                : folderPath
                  ? '重新选择文件夹'
                  : '点击选择发票文件夹'
            }}</span>
            <span class="folder-path">{{
              folderPath || '支持高铁、机票、住宿、打车、高速、快递等票据'
            }}</span>
          </span>
          <span v-if="scanning" class="spinner" aria-hidden="true"></span>
          <span v-else class="folder-action">浏览…</span>
        </button>

        <p v-if="errorMsg && !hasEntries" class="error">{{ errorMsg }}</p>
      </section>

      <!-- 2. 核对发票 -->
      <section v-if="rows.length" class="card">
        <header class="card-head">
          <div class="card-heading">
            <h2><span class="step-no">2</span>核对发票</h2>
            <p>
              {{ rows.length }} 条记录 · {{ fileCount }} 个文件 ·
              顺序即报销单行序，黄色行需人工核对
            </p>
          </div>
          <span class="amount-pill">合计 ¥{{ formatMoney(totalAmount) }}</span>
        </header>

        <div class="table-wrap">
          <table class="invoice-table">
            <thead>
              <tr>
                <th class="col-seq">序号</th>
                <th>文件</th>
                <th class="col-type">类型</th>
                <th class="col-content">报销内容</th>
                <th class="col-date">日期</th>
                <th class="col-amount">金额</th>
                <th class="col-preview">预览</th>
                <th class="col-move">排序</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="(row, i) in rows"
                :key="row.id"
                :class="{ confirm: row.needConfirm }"
              >
                <td class="seq">{{ String(i + 1).padStart(2, '0') }}</td>
                <td class="files">
                  <div v-for="f in row.files" :key="f" class="file-name">
                    {{ f }}
                  </div>
                  <div v-if="row.note" class="note">
                    <svg
                      viewBox="0 0 24 24"
                      width="11"
                      height="11"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M12 3.5 21 20H3z" />
                      <path d="M12 9.5v4.5M12 17.2v.1" />
                    </svg>
                    {{ row.note }}
                  </div>
                </td>
                <td>
                  <span class="tag" :class="row.type">{{
                    TYPE_LABEL[row.type]
                  }}</span>
                </td>
                <td><input v-model="row.content" class="cell-input" /></td>
                <td>
                  <input
                    v-model="row.dateStr"
                    type="date"
                    class="cell-input center"
                  />
                </td>
                <td>
                  <input
                    v-model.number="row.amount"
                    type="number"
                    min="0"
                    step="0.01"
                    class="cell-input center"
                  />
                </td>
                <td class="center">
                  <button
                    class="icon-btn"
                    type="button"
                    title="预览 PDF，可选中文字右键填充字段"
                    @click="openPreview(row)"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      width="15"
                      height="15"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="1.8"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    >
                      <circle cx="11" cy="11" r="6.5" />
                      <path d="m16.2 16.2 4 4" />
                    </svg>
                  </button>
                </td>
                <td class="move">
                  <button
                    class="icon-btn"
                    type="button"
                    :disabled="i === 0"
                    title="上移"
                    @click="moveRow(i, -1)"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      width="14"
                      height="14"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    >
                      <path d="m6 14.5 6-5 6 5" />
                    </svg>
                  </button>
                  <button
                    class="icon-btn"
                    type="button"
                    :disabled="i === rows.length - 1"
                    title="下移"
                    @click="moveRow(i, 1)"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      width="14"
                      height="14"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    >
                      <path d="m6 9.5 6 5 6-5" />
                    </svg>
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <footer class="card-foot">
          <span class="foot-label">票据统一年份</span>
          <input
            v-model.number="ticketYear"
            type="number"
            class="cell-input mini-input"
          />
          <span class="hint-inline"
            >日期省略年份时使用（如 9.28），也可直接填写 2026.9.28</span
          >
        </footer>
      </section>

      <!-- 自定义条目 -->
      <section v-if="folderPath" class="card">
        <header class="card-head">
          <div class="card-heading">
            <h2><span class="step-no plus">＋</span>自定义条目</h2>
            <p>补贴等不关联 PDF 的项目，会直接写入报销单</p>
          </div>
          <span v-if="customItems.length" class="amount-pill"
            >小计 ¥{{ formatMoney(customTotal) }}</span
          >
        </header>

        <div v-if="customItems.length" class="table-wrap">
          <table class="invoice-table">
            <thead>
              <tr>
                <th>名称</th>
                <th class="col-custom-amount">金额</th>
                <th>备注</th>
                <th class="col-preview">操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(item, i) in customItems" :key="item.id">
                <td>
                  <input
                    v-model="item.content"
                    class="cell-input"
                    placeholder="如：差旅补贴"
                  />
                </td>
                <td>
                  <input
                    v-model.number="item.amount"
                    type="number"
                    min="0"
                    step="0.01"
                    class="cell-input center"
                  />
                </td>
                <td>
                  <input
                    v-model="item.note"
                    class="cell-input"
                    placeholder="可选"
                  />
                </td>
                <td class="center">
                  <button
                    class="icon-btn danger"
                    type="button"
                    title="删除该条目"
                    @click="removeCustomItem(i)"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      width="14"
                      height="14"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    >
                      <path d="M6 6l12 12M18 6 6 18" />
                    </svg>
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p v-else class="empty-hint">暂无自定义条目</p>

        <footer class="card-foot">
          <button class="btn btn-ghost" type="button" @click="addCustomItem">
            <svg
              viewBox="0 0 24 24"
              width="13"
              height="13"
              fill="none"
              stroke="currentColor"
              stroke-width="2.2"
              stroke-linecap="round"
            >
              <path d="M12 5v14M5 12h14" />
            </svg>
            添加一条
          </button>
          <span class="hint-inline"
            >名称与金额写入报销单，备注写入「备注」列</span
          >
        </footer>
      </section>

      <!-- 3. 报销信息 -->
      <section v-if="hasEntries" class="card">
        <header class="card-head">
          <div class="card-heading">
            <h2><span class="step-no">3</span>报销信息</h2>
            <p>用于生成报销单、发票与文件夹命名</p>
          </div>
        </header>

        <div class="form-grid">
          <div class="field span-2">
            <label for="f-category">项目类别</label>
            <div class="inline">
              <input
                id="f-category"
                v-model="projectCategory"
                class="text-input"
                placeholder="应急警报 / 叉车"
              />
              <button
                class="chip"
                type="button"
                @click="projectCategory = '应急警报'"
              >
                应急警报
              </button>
              <button
                class="chip"
                type="button"
                @click="projectCategory = '叉车'"
              >
                叉车
              </button>
            </div>
          </div>

          <div class="field">
            <label for="f-org">船厂简写</label>
            <input
              id="f-org"
              v-model="orgName"
              class="text-input"
              placeholder="如：武汉青山船厂"
            />
          </div>

          <div class="field">
            <label for="f-report-date">报销日期</label>
            <input
              id="f-report-date"
              v-model="reportDateStr"
              type="date"
              class="text-input"
            />
          </div>

          <div class="field span-2">
            <label>行程起止</label>
            <div class="inline">
              <input v-model="tripStart" type="date" class="text-input" />
              <span class="tilde">至</span>
              <input v-model="tripEnd" type="date" class="text-input" />
            </div>
          </div>

          <div class="field span-2">
            <label for="f-report-name">报销单文件名</label>
            <input
              id="f-report-name"
              v-model="reportNameInput"
              class="text-input"
              :placeholder="defaultReportName || '填写船厂简写与行程后自动生成'"
            />
          </div>

          <div class="field span-2">
            <div class="switch-row">
              <label class="switch">
                <input v-model="renameFolderEnabled" type="checkbox" />
                <span class="track" aria-hidden="true"></span>
              </label>
              <span class="switch-text">
                <strong>同时重命名文件夹</strong>
                <span>按「船厂简写 + 行程日期」命名</span>
              </span>
            </div>
            <input
              v-model="folderNameInput"
              class="text-input"
              :disabled="!renameFolderEnabled"
              :placeholder="defaultFolderName || '自动生成'"
            />
          </div>
        </div>

        <p v-if="defaultReportName" class="generate-preview">
          将生成 <strong>{{ finalReportName }}</strong>
          <template v-if="renameFolderEnabled && finalFolderName">
            · 文件夹 <strong>{{ finalFolderName }}</strong>
          </template>
        </p>
      </section>

      <!-- 警告 -->
      <section v-if="warnings.length" class="card card-warn">
        <div v-for="(w, i) in warnings" :key="i" class="warn-line">
          <svg
            viewBox="0 0 24 24"
            width="13"
            height="13"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M12 3.5 21 20H3z" />
            <path d="M12 9.5v4.5M12 17.2v.1" />
          </svg>
          {{ w }}
        </div>
      </section>

      <!-- 结果 -->
      <section v-if="result" class="card card-result">
        <div class="result-head">
          <span class="result-check">
            <svg
              viewBox="0 0 16 16"
              width="15"
              height="15"
              fill="none"
              stroke="currentColor"
              stroke-width="2.2"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <path d="M3 8.5 6.2 12 13 4.5" />
            </svg>
          </span>
          <div>
            <h2>整理完成</h2>
            <p>
              {{ rows.length }} 条发票 · {{ fileCount }} 个文件<template
                v-if="customItems.length"
              >
                · {{ customItems.length }} 条自定义</template
              >
              · 合计 ¥{{ formatMoney(grandTotal) }}
            </p>
          </div>
        </div>

        <div class="result-path">
          <span class="hint-inline">报销单</span>
          <code>{{ result.reportPath }}</code>
        </div>

        <details>
          <summary>重命名清单（{{ result.renamed.length }} 个文件）</summary>
          <div class="rename-list">
            <div v-for="(r, i) in result.renamed" :key="i" class="rename-line">
              <span class="from">{{ r.from }}</span>
              <span class="arrow">→</span>
              <span class="to">{{ r.to }}</span>
            </div>
          </div>
        </details>

        <div class="result-actions">
          <button
            class="btn btn-primary"
            type="button"
            @click="openResultFolder"
          >
            打开文件夹
          </button>
          <button class="btn btn-ghost" type="button" @click="reset">
            整理下一个
          </button>
        </div>
      </section>
    </main>

    <!-- 底部操作栏 -->
    <transition name="rise">
      <div v-if="hasEntries" class="action-bar">
        <div class="action-summary">
          <span class="action-total">¥{{ formatMoney(grandTotal) }}</span>
          <span class="action-detail"
            >{{ rows.length }} 条发票<template v-if="customItems.length">
              · {{ customItems.length }} 条自定义</template
            ></span
          >
        </div>
        <div class="action-right">
          <span v-if="errorMsg" class="action-error">{{ errorMsg }}</span>
          <span v-else-if="!canOrganize && !organizing" class="action-hint"
            >请填写项目类别、船厂简写与行程日期</span
          >
          <button
            class="btn btn-primary btn-lg"
            type="button"
            :disabled="!canOrganize"
            @click="startOrganize"
          >
            {{ organizing ? '整理中…' : '开始整理' }}
          </button>
        </div>
      </div>
    </transition>

    <!-- PDF 预览弹框（可移动、非模态，选中文字右键填充当前行） -->
    <PdfPreviewDialog
      v-if="preview"
      :file-paths="preview.files"
      :row-id="preview.rowId"
      :row-label="preview.label"
      @close="preview = null"
      @fill="applyFill"
    />
  </div>
</template>

<style scoped>
/* ============ 布局骨架 ============ */
.app {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  color: var(--text-1);
}

/* 顶部工具栏：半透明毛玻璃 */
.topbar {
  position: sticky;
  top: 0;
  z-index: 100;
  background: var(--bg-glass);
  -webkit-backdrop-filter: saturate(180%) blur(20px);
  backdrop-filter: saturate(180%) blur(20px);
  border-bottom: 1px solid var(--border-softer);
}
.topbar-inner {
  max-width: 1080px;
  height: 54px;
  margin: 0 auto;
  padding: 0 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}
.brand {
  display: flex;
  align-items: center;
  gap: 9px;
  min-width: 0;
}
.brand-logo {
  width: 26px;
  height: 26px;
  flex: none;
  border-radius: 7px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  background: linear-gradient(135deg, var(--primary), var(--primary-grad-end));
  box-shadow: 0 1px 3px color-mix(in srgb, var(--primary) 35%, transparent);
}
.brand-name {
  font-size: 13.5px;
  font-weight: 600;
  letter-spacing: -0.01em;
}
.brand-sub {
  font-size: 12px;
  color: var(--text-3);
  padding-left: 9px;
  border-left: 1px solid var(--border-soft);
  white-space: nowrap;
}

.page {
  width: 100%;
  max-width: 1080px;
  margin: 0 auto;
  padding: 26px 24px 48px;
}
.page.with-action-bar {
  padding-bottom: 118px;
}

/* ============ 页头 ============ */
.hero {
  margin: 2px 0 20px;
}
.hero h1 {
  margin: 0 0 6px;
  font-size: 28px;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--text-1);
}
.hero p {
  margin: 0 0 18px;
  font-size: 13.5px;
  color: var(--text-2);
}

/* ============ 卡片 ============ */
.card {
  background: var(--bg-card);
  border: 1px solid var(--border-softer);
  border-radius: 16px;
  padding: 20px 22px;
  margin-bottom: 14px;
  box-shadow: var(--shadow-card);
}
.card-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 16px;
}
.card-heading {
  min-width: 0;
}
.card-heading h2 {
  display: flex;
  align-items: center;
  gap: 9px;
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  letter-spacing: -0.01em;
}
.card-heading p {
  margin: 5px 0 0 31px;
  font-size: 12px;
  color: var(--text-3);
}
.step-no {
  width: 22px;
  height: 22px;
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: var(--primary-soft);
  color: var(--primary-soft-text);
  font-size: 11px;
  font-weight: 600;
}
.amount-pill {
  flex: none;
  padding: 5px 12px;
  border-radius: 999px;
  background: var(--primary-soft);
  color: var(--primary-soft-text);
  font-size: 13px;
  font-weight: 600;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

/* ============ 文件夹选择 ============ */
.folder-zone {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 15px 17px;
  text-align: left;
  background: var(--bg-subtle);
  border: 1px dashed var(--border);
  border-radius: 12px;
  color: var(--text-1);
  transition:
    background-color 0.18s ease,
    border-color 0.18s ease;
}
.folder-zone:hover:not(:disabled) {
  background: var(--primary-soft);
  border-color: var(--primary);
}
.folder-zone:disabled {
  opacity: 0.75;
  cursor: default;
}
.folder-icon {
  width: 40px;
  height: 40px;
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 10px;
  background: var(--bg-card);
  border: 1px solid var(--border-softer);
  color: var(--primary);
}
.folder-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.folder-title {
  font-size: 13.5px;
  font-weight: 600;
}
.folder-path {
  font-size: 12px;
  color: var(--text-3);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.folder-action {
  flex: none;
  font-size: 12.5px;
  font-weight: 500;
  color: var(--primary);
}
.spinner {
  width: 16px;
  height: 16px;
  flex: none;
  border: 2px solid var(--border);
  border-top-color: var(--primary);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
.error {
  margin: 12px 0 0;
  font-size: 12.5px;
  color: var(--error);
}

/* ============ 表格 ============ */
.table-wrap {
  overflow-x: auto;
  margin: 0 -8px;
  padding: 0 8px;
}
.invoice-table {
  width: 100%;
  table-layout: fixed;
  border-collapse: separate;
  border-spacing: 0;
  font-size: 13px;
}
.invoice-table th {
  text-align: left;
  padding: 0 8px 8px;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.02em;
  color: var(--text-3);
  white-space: nowrap;
  border-bottom: 1px solid var(--border-soft);
}
.invoice-table td {
  padding: 5px 8px;
  border-bottom: 1px solid var(--border-softer);
  vertical-align: middle;
}
.invoice-table tbody tr {
  transition: background-color 0.15s ease;
}
.invoice-table tbody tr:last-child td {
  border-bottom: none;
}
.invoice-table tbody tr:hover {
  background: var(--bg-hover);
}
.invoice-table tr.confirm {
  background: color-mix(in srgb, var(--warn-text) 7%, transparent);
}
.invoice-table tr.confirm:hover {
  background: color-mix(in srgb, var(--warn-text) 11%, transparent);
}
.invoice-table tr.confirm td:first-child {
  box-shadow: inset 3px 0 0 var(--warn-text);
}
.col-seq {
  width: 44px;
}
.col-type {
  width: 60px;
}
.col-content {
  width: 200px;
}
.col-date {
  width: 140px;
}
.col-amount {
  width: 96px;
}
.col-preview {
  width: 52px;
}
.col-move {
  width: 68px;
}
.col-custom-amount {
  width: 120px;
}
.center {
  text-align: center;
}
.seq {
  font-size: 12px;
  font-weight: 600;
  color: var(--text-3);
  font-variant-numeric: tabular-nums;
}
.files {
  min-width: 140px;
  font-size: 12px;
  color: var(--text-2);
}
.file-name {
  line-height: 1.5;
  word-break: break-all;
}
.note {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-top: 3px;
  font-size: 11px;
  color: var(--warn-text);
}
.note svg {
  flex: none;
}

/* 类型标签（颜色变量见 style.css，暗色自动切换） */
.tag {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 500;
  line-height: 1.5;
  white-space: nowrap;
  background: var(--tag-bg);
  color: var(--tag-text);
}
.tag.railway {
  background: var(--tag-railway-bg);
  color: var(--tag-railway-text);
}
.tag.flight {
  background: var(--tag-flight-bg);
  color: var(--tag-flight-text);
}
.tag.hotel {
  background: var(--tag-hotel-bg);
  color: var(--tag-hotel-text);
}
.tag.taxi {
  background: var(--tag-taxi-bg);
  color: var(--tag-taxi-text);
}
.tag.toll {
  background: var(--tag-toll-bg);
  color: var(--tag-toll-text);
}
.tag.express {
  background: var(--tag-express-bg);
  color: var(--tag-express-text);
}
.tag.other {
  background: var(--tag-bg);
  color: var(--tag-text);
}

/* ============ 表格内输入框（无边框，聚焦时显示） ============ */
.cell-input {
  width: 100%;
  box-sizing: border-box;
  height: 30px;
  border: 1px solid transparent;
  border-radius: 7px;
  padding: 0 8px;
  font-size: 12.5px;
  background: transparent;
  color: var(--text-1);
  transition:
    border-color 0.15s ease,
    background-color 0.15s ease,
    box-shadow 0.15s ease;
}
.cell-input:hover:not(:focus) {
  border-color: var(--border);
  background: var(--bg-card);
}
.cell-input:focus {
  outline: none;
  border-color: var(--primary);
  background: var(--bg-card);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--primary) 16%, transparent);
}
.cell-input.center {
  text-align: center;
}
.mini-input {
  width: 80px;
}
.icon-btn {
  width: 28px;
  height: 26px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: var(--text-2);
  cursor: pointer;
  transition:
    background-color 0.15s ease,
    color 0.15s ease;
}
.icon-btn:hover:not(:disabled) {
  background: var(--bg-subtle);
  color: var(--primary);
}
.icon-btn.danger:hover:not(:disabled) {
  background: color-mix(in srgb, var(--error) 12%, transparent);
  color: var(--error);
}
.icon-btn:disabled {
  opacity: 0.3;
  cursor: default;
}
.move {
  white-space: nowrap;
}
.move .icon-btn + .icon-btn {
  margin-left: 2px;
}
.card-foot {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  margin-top: 14px;
  padding-top: 14px;
  border-top: 1px solid var(--border-softer);
}
.foot-label {
  font-size: 12px;
  color: var(--text-2);
}
.hint-inline {
  font-size: 11.5px;
  color: var(--text-3);
}
.empty-hint {
  margin: 0;
  padding: 14px;
  text-align: center;
  font-size: 12px;
  color: var(--text-3);
  background: var(--bg-subtle);
  border-radius: 10px;
}

/* ============ 按钮 ============ */
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 34px;
  padding: 0 16px;
  border: 1px solid var(--border);
  border-radius: 9px;
  background: var(--bg-card);
  color: var(--text-1);
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition:
    background-color 0.18s ease,
    border-color 0.18s ease,
    color 0.18s ease,
    opacity 0.18s ease;
}
.btn:hover:not(:disabled) {
  background: var(--bg-subtle);
}
.btn-ghost {
  border-color: transparent;
  background: var(--bg-subtle);
}
.btn-ghost:hover:not(:disabled) {
  background: var(--bg-hover);
}
.btn-primary {
  border-color: transparent;
  background: var(--primary);
  color: #fff;
  font-weight: 600;
}
.btn-primary:hover:not(:disabled) {
  background: var(--primary-hover);
  color: #fff;
}
.btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
.btn-lg {
  height: 38px;
  padding: 0 26px;
  border-radius: 10px;
  font-size: 13.5px;
}

/* ============ 报销信息表单 ============ */
.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px 18px;
}
.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}
.field.span-2 {
  grid-column: 1 / -1;
}
.field > label {
  font-size: 12px;
  font-weight: 500;
  color: var(--text-2);
}
.text-input {
  width: 100%;
  box-sizing: border-box;
  height: 36px;
  padding: 0 11px;
  border: 1px solid var(--border);
  border-radius: 9px;
  background: var(--bg-card);
  color: var(--text-1);
  font-size: 13px;
  transition:
    border-color 0.18s ease,
    box-shadow 0.18s ease,
    background-color 0.18s ease;
}
.text-input:hover:not(:disabled) {
  border-color: color-mix(in srgb, var(--border) 45%, var(--text-3));
}
.text-input:focus {
  outline: none;
  border-color: var(--primary);
  box-shadow: 0 0 0 3.5px color-mix(in srgb, var(--primary) 16%, transparent);
}
.text-input:disabled {
  background: var(--bg-subtle);
  color: var(--text-3);
}
.inline {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.inline .text-input {
  flex: 1;
  min-width: 150px;
}
.tilde {
  font-size: 12px;
  color: var(--text-3);
}
.chip {
  flex: none;
  height: 30px;
  padding: 0 12px;
  border: 1px solid var(--border);
  border-radius: 999px;
  background: var(--bg-card);
  color: var(--text-2);
  font-size: 12px;
  cursor: pointer;
  white-space: nowrap;
  transition:
    border-color 0.18s ease,
    color 0.18s ease,
    background-color 0.18s ease;
}
.chip:hover {
  border-color: var(--primary);
  color: var(--primary);
  background: var(--primary-soft);
}

/* 开关（Apple 风格） */
.switch-row {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 8px;
}
.switch {
  position: relative;
  width: 38px;
  height: 22px;
  flex: none;
  display: inline-block;
}
.switch input {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  margin: 0;
  opacity: 0;
  cursor: pointer;
  z-index: 2;
}
.track {
  position: absolute;
  inset: 0;
  border-radius: 999px;
  background: var(--switch-track);
  transition: background-color 0.2s ease;
}
.track::after {
  content: '';
  position: absolute;
  top: 2px;
  left: 2px;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: #fff;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.25);
  transition: transform 0.2s cubic-bezier(0.22, 0.61, 0.36, 1);
}
.switch input:checked + .track {
  background: var(--primary);
}
.switch input:checked + .track::after {
  transform: translateX(16px);
}
.switch input:focus-visible + .track {
  box-shadow: 0 0 0 3.5px color-mix(in srgb, var(--primary) 20%, transparent);
}
.switch-text {
  display: flex;
  flex-direction: column;
  gap: 1px;
}
.switch-text strong {
  font-size: 13px;
  font-weight: 500;
  color: var(--text-1);
}
.switch-text span {
  font-size: 11.5px;
  color: var(--text-3);
}
.generate-preview {
  margin: 16px 0 0;
  padding: 10px 12px;
  border-radius: 10px;
  background: var(--bg-subtle);
  font-size: 12px;
  color: var(--text-2);
  word-break: break-all;
}
.generate-preview strong {
  font-weight: 600;
  color: var(--text-1);
}

/* ============ 警告 / 结果 ============ */
.card-warn {
  background: var(--warn-bg);
  border-color: color-mix(in srgb, var(--warn-text) 22%, transparent);
}
.warn-line {
  display: flex;
  align-items: flex-start;
  gap: 7px;
  font-size: 12.5px;
  line-height: 1.5;
  color: var(--warn-text);
}
.warn-line + .warn-line {
  margin-top: 6px;
}
.warn-line svg {
  flex: none;
  margin-top: 2px;
}
.card-result {
  border-color: var(--success-border);
}
.result-head {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 14px;
}
.result-check {
  width: 34px;
  height: 34px;
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  border: 1px solid var(--success-border);
  background: var(--success-bg);
  color: var(--success-text);
}
.result-head h2 {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
}
.result-head p {
  margin: 3px 0 0;
  font-size: 12px;
  color: var(--text-3);
}
.result-path {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  border-radius: 10px;
  background: var(--bg-subtle);
  min-width: 0;
}
.result-path code {
  font-family: 'SF Mono', 'Cascadia Mono', 'Consolas', monospace;
  font-size: 12px;
  color: var(--text-2);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
details {
  margin-top: 12px;
}
summary {
  cursor: pointer;
  font-size: 12.5px;
  color: var(--text-2);
}
summary:hover {
  color: var(--text-1);
}
.rename-list {
  margin-top: 8px;
  max-height: 220px;
  overflow: auto;
  padding-right: 4px;
}
.rename-line {
  display: flex;
  gap: 8px;
  padding: 3px 0;
  font-size: 11.5px;
  color: var(--text-3);
  word-break: break-all;
}
.rename-line .arrow {
  flex: none;
  color: var(--text-3);
}
.rename-line .to {
  color: var(--success-text);
}
.result-actions {
  display: flex;
  gap: 10px;
  margin-top: 16px;
}

/* ============ 底部操作栏 ============ */
.action-bar {
  position: fixed;
  left: 24px;
  right: 24px;
  bottom: 16px;
  z-index: 80;
  max-width: 1032px;
  margin: 0 auto;
  padding: 10px 14px 10px 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  border: 1px solid var(--border-soft);
  border-radius: 16px;
  background: var(--bg-glass-strong);
  -webkit-backdrop-filter: saturate(180%) blur(20px);
  backdrop-filter: saturate(180%) blur(20px);
  box-shadow: var(--shadow-pop);
}
.action-summary {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.action-total {
  font-size: 19px;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--text-1);
  font-variant-numeric: tabular-nums;
}
.action-detail {
  font-size: 11.5px;
  color: var(--text-3);
}
.action-right {
  display: flex;
  align-items: center;
  gap: 14px;
  min-width: 0;
}
.action-error {
  max-width: 420px;
  font-size: 12px;
  color: var(--error);
  text-align: right;
}
.action-hint {
  font-size: 12px;
  color: var(--text-3);
}
.rise-enter-active,
.rise-leave-active {
  transition:
    opacity 0.2s ease,
    transform 0.22s cubic-bezier(0.22, 0.61, 0.36, 1);
}
.rise-enter-from,
.rise-leave-to {
  opacity: 0;
  transform: translateY(14px);
}

/* ============ 窄屏适配 ============ */
@media (max-width: 860px) {
  .topbar-inner,
  .page {
    padding-left: 16px;
    padding-right: 16px;
  }
  .form-grid {
    grid-template-columns: 1fr;
  }
  .field.span-2 {
    grid-column: auto;
  }
  .action-bar {
    left: 16px;
    right: 16px;
    padding: 10px 12px 10px 16px;
  }
  .action-hint {
    display: none;
  }
}
@media (max-width: 720px) {
  .brand-sub {
    display: none;
  }
  .hero h1 {
    font-size: 24px;
  }
  .card {
    padding: 16px;
  }
  .action-error {
    display: none;
  }
}
</style>
