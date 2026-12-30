<template>
  <el-dialog v-model="visible" title="日志详情" width="min(720px, 94vw)" :close-on-click-modal="true" destroy-on-close>
    <dl v-if="log" class="system-log-detail-dialog__fields">
      <div class="system-log-detail-dialog__field">
        <dt>用户名</dt>
        <dd>{{ log.username ?? "" }}</dd>
      </div>
      <div class="system-log-detail-dialog__field">
        <dt>状态</dt>
        <dd>
          <el-tag v-if="formatSystemLogStatusLabel(log.status)" size="small" :type="resolveSystemLogStatusTagType(log.status)">
            {{ formatSystemLogStatusLabel(log.status) }}
          </el-tag>
        </dd>
      </div>
      <div class="system-log-detail-dialog__field">
        <dt>操作角色</dt>
        <dd>{{ log.operatorRole ?? "" }}</dd>
      </div>
      <div class="system-log-detail-dialog__field">
        <dt>空间名称</dt>
        <dd>{{ log.spaceName ?? "" }}</dd>
      </div>
      <div class="system-log-detail-dialog__field">
        <dt>客户端IP</dt>
        <dd>{{ log.clientIp ?? "" }}</dd>
      </div>
      <div class="system-log-detail-dialog__field">
        <dt>操作时间</dt>
        <dd>{{ formatSystemLogCreateTime(log.createTime) }}</dd>
      </div>
      <div class="system-log-detail-dialog__field">
        <dt>请求接口</dt>
        <dd>{{ log.requestUri ?? "" }}</dd>
      </div>
      <div class="system-log-detail-dialog__field">
        <dt>请求参数</dt>
        <dd class="system-log-detail-dialog__params">{{ log.requestParams ?? "" }}</dd>
      </div>
    </dl>
    <template #footer>
      <el-button type="primary" @click="visible = false">关闭</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import type { OntologyLog } from "@/types";
import { formatSystemLogCreateTime } from "../utils/formatSystemLogCreateTime";
import { formatSystemLogStatusLabel, resolveSystemLogStatusTagType } from "../utils/formatSystemLogStatus";

const visible = defineModel<boolean>({ required: true });
defineProps<{ log: OntologyLog | null }>();
</script>

<style scoped lang="scss">
.system-log-detail-dialog__fields {
  display: flex;
  flex-direction: column;
  gap: 16px;
  margin: 0;
}

.system-log-detail-dialog__field {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}

.system-log-detail-dialog__field dt {
  color: var(--aircas-color-text-secondary);
  font-size: 12px;
}

.system-log-detail-dialog__field dd {
  margin: 0;
  color: var(--aircas-color-text-primary);
  font-size: 14px;
  word-break: break-all;
  white-space: pre-wrap;
}

.system-log-detail-dialog__params {
  max-height: 240px;
  overflow: auto;
  padding: 8px 10px;
  border: 1px solid var(--aircas-color-border);
  border-radius: 4px;
  background: var(--aircas-color-section-background);
  font-family: monospace;
}
</style>
