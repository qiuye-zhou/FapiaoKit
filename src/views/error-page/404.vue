<script setup lang="ts">
import { useRouter } from 'vue-router'

const router = useRouter()

const goHome = () => {
  router.push('/')
}

const goBack = () => {
  router.go(-1)
}
</script>

<template>
  <div class="not-found">
    <div class="panel">
      <span class="code">404</span>
      <h1>页面未找到</h1>
      <p>抱歉，您访问的页面不存在或已被移除。</p>
      <div class="actions">
        <button class="btn" @click="goBack">返回</button>
        <button class="btn primary" @click="goHome">回到首页</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.not-found {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: var(--bg-page);
}
.panel {
  width: 100%;
  max-width: 380px;
  padding: 40px 32px;
  text-align: center;
  background: var(--bg-card);
  border: 1px solid var(--border-softer);
  border-radius: 18px;
  box-shadow: var(--shadow-card);
}
.code {
  display: block;
  margin-bottom: 8px;
  font-size: 56px;
  font-weight: 700;
  line-height: 1;
  letter-spacing: -0.04em;
  color: var(--primary);
  font-variant-numeric: tabular-nums;
}
h1 {
  margin: 0 0 8px;
  font-size: 18px;
  font-weight: 600;
  color: var(--text-1);
}
p {
  margin: 0 0 24px;
  font-size: 13px;
  color: var(--text-2);
}
.actions {
  display: flex;
  justify-content: center;
  gap: 10px;
}
.btn {
  height: 34px;
  padding: 0 18px;
  border: 1px solid var(--border);
  border-radius: 9px;
  background: var(--bg-card);
  color: var(--text-1);
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition:
    background-color 0.18s ease,
    border-color 0.18s ease;
}
.btn:hover {
  background: var(--bg-subtle);
}
.btn.primary {
  border-color: transparent;
  background: var(--primary);
  color: #fff;
  font-weight: 600;
}
.btn.primary:hover {
  background: var(--primary-hover);
}
</style>
