<script setup lang="ts">
const props = defineProps<{
  /** 当前步骤，1 起 */
  active: number
  /** 整个流程是否已完成 */
  done?: boolean
}>()

const STEPS = ['选择文件夹', '核对发票', '报销信息', '生成报销单']

function stateOf(index: number): 'done' | 'active' | 'todo' {
  if (props.done || index + 1 < props.active) return 'done'
  return index + 1 === props.active ? 'active' : 'todo'
}
</script>

<template>
  <ol class="steps">
    <li v-for="(title, i) in STEPS" :key="title" :class="stateOf(i)">
      <span class="dot">
        <svg
          v-if="stateOf(i) === 'done'"
          viewBox="0 0 16 16"
          width="11"
          height="11"
          fill="none"
          stroke="currentColor"
          stroke-width="2.2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="M3 8.5 6.2 12 13 4.5" />
        </svg>
        <template v-else>{{ i + 1 }}</template>
      </span>
      <span class="label">{{ title }}</span>
      <span
        v-if="i < STEPS.length - 1"
        class="line"
        :class="{ done: stateOf(i) === 'done' }"
        aria-hidden="true"
      />
    </li>
  </ol>
</template>

<style scoped>
.steps {
  display: flex;
  align-items: center;
  list-style: none;
  margin: 0;
  padding: 0;
}
.steps li {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 8px;
}
.steps li:last-child {
  flex: 0 0 auto;
}
.dot {
  width: 22px;
  height: 22px;
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  font-size: 11px;
  font-weight: 600;
  background: var(--bg-subtle);
  border: 1px solid var(--border);
  color: var(--text-3);
  transition:
    background-color 0.2s ease,
    color 0.2s ease,
    box-shadow 0.2s ease;
}
.label {
  font-size: 12.5px;
  color: var(--text-3);
  white-space: nowrap;
  transition: color 0.2s ease;
}
.line {
  flex: 1;
  height: 1px;
  margin: 0 6px;
  background: var(--border-soft);
  transition: background-color 0.2s ease;
}
.line.done {
  background: color-mix(in srgb, var(--primary) 45%, transparent);
}
li.done .dot {
  background: var(--primary);
  border-color: transparent;
  color: #fff;
}
li.done .label {
  color: var(--text-2);
}
li.active .dot {
  background: var(--primary);
  border-color: transparent;
  color: #fff;
  box-shadow: 0 0 0 4px color-mix(in srgb, var(--primary) 16%, transparent);
}
li.active .label {
  color: var(--text-1);
  font-weight: 600;
}

@media (max-width: 720px) {
  .label {
    display: none;
  }
  li.active .label {
    display: inline;
  }
}
</style>
