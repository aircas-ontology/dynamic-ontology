<template>
  <el-dialog
    :model-value="modelValue"
    :title="dialogTitle"
    width="min(1100px, 94vw)"
    append-to-body
    destroy-on-close
    :close-on-click-modal="false"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <div class="object-profile-action-call-log-dialog__filters">
      <el-date-picker
        class="object-profile-action-call-log-dialog__date"
        :model-value="beginTime"
        type="datetime"
        value-format="YYYY-MM-DD HH:mm:ss"
        placeholder="开始时间"
        clearable
        :disabled="loading"
        @update:model-value="emit('update:begin-time', normalizeFilterTime($event))"
      />
      <el-date-picker
        class="object-profile-action-call-log-dialog__date"
        :model-value="endTime"
        type="datetime"
        value-format="YYYY-MM-DD HH:mm:ss"
        placeholder="结束时间"
        clearable
        :disabled="loading"
        @update:model-value="emit('update:end-time', normalizeFilterTime($event))"
      />
      <el-button class="aircas-button" type="primary" size="small" :disabled="loading" @click="emit('search')">查询</el-button>
      <el-button class="aircas-button" size="small" :disabled="loading" @click="emit('reset-filters')">重置</el-button>
    </div>
    <p v-if="loading" role="status">正在加载调用日志…</p>
    <div v-else-if="error" role="alert">
      {{ error }}
      <el-button class="aircas-button" size="small" @click="emit('retry')">重试</el-button>
    </div>
    <el-table v-else class="object-profile-action-call-log-dialog__table aircas-table" :data="tableLogs" height="360" stripe>
      <el-table-column type="expand" width="40">
        <template #default="{ row }">
          <div class="object-profile-action-call-log-dialog__detail">
            <h4>请求参数</h4>
            <pre>{{ row.requestParam || "—" }}</pre>
            <h4>执行结果</h4>
            <pre>{{ row.executeResult || "—" }}</pre>
          </div>
        </template>
      </el-table-column>
      <el-table-column prop="triggerTime" label="触发时间" width="168" show-overflow-tooltip>
        <template #default="{ row }">{{ row.triggerTime || "—" }}</template>
      </el-table-column>
      <el-table-column label="来源" width="88" show-overflow-tooltip>
        <template #default="{ row }">{{ formatActionHandleType(row.actionHandleType) }}</template>
      </el-table-column>
      <el-table-column prop="schedulingName" label="调度名称" min-width="120" show-overflow-tooltip>
        <template #default="{ row }">{{ row.schedulingName || "—" }}</template>
      </el-table-column>
      <el-table-column prop="executorDisplay" label="执行机器" width="140" show-overflow-tooltip />
      <el-table-column prop="executeStartTime" label="执行时间" width="168" show-overflow-tooltip>
        <template #default="{ row }">{{ row.executeStartTime || "—" }}</template>
      </el-table-column>
      <el-table-column prop="completeTime" label="完成时间" width="168" show-overflow-tooltip>
        <template #default="{ row }">{{ row.completeTime || "—" }}</template>
      </el-table-column>
      <el-table-column label="执行状态" width="88">
        <template #default="{ row }">
          <el-tag size="small" :type="row.taskStatus === 'COMPLETED' ? 'success' : row.taskStatus === 'FAILED' ? 'danger' : 'warning'">
            {{ formatTaskStatus(row.taskStatus) }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="msg" label="日志消息" min-width="120" show-overflow-tooltip>
        <template #default="{ row }">{{ row.msg || "—" }}</template>
      </el-table-column>
      <template #empty><el-empty description="暂无调用日志" :image-size="72" /></template>
    </el-table>
    <p class="object-profile-action-call-log-dialog__hint">展开记录可查看请求参数和执行结果</p>
    <el-pagination
      class="object-profile-action-call-log-dialog__pagination"
      background
      layout="total, sizes, prev, pager, next, jumper"
      :total="total"
      :current-page="page"
      :page-size="pageSize"
      :page-sizes="[10, 20, 50, 100]"
      :disabled="loading"
      @update:current-page="emit('change-page', $event)"
      @update:page-size="emit('change-page-size', $event)"
    />
  </el-dialog>
</template>

<script setup lang="ts">
import { computed } from "vue";
import type { GetOntologyActionLogListItem } from "@/types";

const props = defineProps<{
  modelValue: boolean;
  behaviorName: string;
  logs: readonly GetOntologyActionLogListItem[];
  loading: boolean;
  error: string;
  page: number;
  pageSize: number;
  total: number;
  beginTime: string;
  endTime: string;
}>();

const emit = defineEmits<{
  "update:modelValue": [value: boolean];
  "update:begin-time": [value: string];
  "update:end-time": [value: string];
  retry: [];
  search: [];
  "reset-filters": [];
  "change-page": [value: number];
  "change-page-size": [value: number];
}>();

const dialogTitle = computed(() => (props.behaviorName ? `调用日志 · ${props.behaviorName}` : "调用日志"));
const tableLogs = computed(() => props.logs.map((record) => ({ ...record, executorDisplay: formatExecutorIdentity(record) })));

/**
 * @description 将日期选择器取值规范为空串或时间字符串。
 * @param value 选择器当前值。
 * @returns 可写入筛选状态的字符串。
 */
function normalizeFilterTime(value: string | null | undefined): string {
  return typeof value === "string" ? value.trim() : "";
}

/**
 * @description 组合执行机主机名和 IP。
 * @param record 日志记录。
 * @returns 展示文案。
 */
function formatExecutorIdentity(record: GetOntologyActionLogListItem): string {
  const host = record.executorHost?.trim();
  const ip = record.executorIp?.trim();
  return host && ip ? `${host}（${ip}）` : host || ip || "—";
}

/**
 * @description 将来源枚举转为中文。
 * @param type 执行来源。
 * @returns 展示文案。
 */
function formatActionHandleType(type: string | null | undefined): string {
  if (type === "TASK") return "调度";
  if (type === "RULE") return "规则";
  if (type === "MANUAL") return "人工";
  return type?.trim() || "—";
}

/**
 * @description 将执行状态枚举转为中文。
 * @param status 执行状态。
 * @returns 展示文案。
 */
function formatTaskStatus(status: string | null | undefined): string {
  if (status === "COMPLETED") return "成功";
  if (status === "FAILED") return "失败";
  if (status === "PENDING") return "待执行";
  return status?.trim() || "未知状态";
}
</script>

<style scoped lang="scss">
.object-profile-action-call-log-dialog__filters {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
}

.object-profile-action-call-log-dialog__date {
  width: 220px;
}

.object-profile-action-call-log-dialog__table {
  width: 100%;
}

.object-profile-action-call-log-dialog__detail {
  display: grid;
  gap: 8px;
  padding: 8px 12px 12px;
}

.object-profile-action-call-log-dialog__detail h4 {
  margin: 0;
  font-size: 13px;
}

.object-profile-action-call-log-dialog__detail pre {
  margin: 0;
  max-height: 160px;
  overflow: auto;
  white-space: pre-wrap;
  word-break: break-word;
  font-size: 12px;
  color: var(--aircas-color-text-secondary);
}

.object-profile-action-call-log-dialog__hint {
  margin: 8px 0 0;
  color: var(--aircas-color-text-secondary);
  font-size: 12px;
}

.object-profile-action-call-log-dialog__pagination {
  display: flex;
  justify-content: flex-end;
  margin-top: 12px;
}
</style>
