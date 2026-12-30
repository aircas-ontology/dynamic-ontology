<template>
  <section class="system-log" aria-label="系统日志">
    <form class="system-log__search" @submit.prevent="handleSystemLogSearch">
      <el-input v-model="usernameDraft" class="system-log__username" clearable placeholder="请输入用户名" @clear="handleSystemLogSearch" />
      <el-select v-model="statusDraft" class="system-log__status" clearable placeholder="请选择状态" ariaLabel="状态">
        <el-option v-for="item in statusOptions" :key="item.value" :label="item.label" :value="item.value" />
      </el-select>
      <el-select
        v-model="spaceIdDraft"
        class="system-log__space"
        clearable
        filterable
        placeholder="请选择空间"
        ariaLabel="空间"
        :loading="spaceListStatus === 'loading'"
      >
        <el-option v-for="item in spaceOptions" :key="item.spaceId" :label="item.displayName" :value="item.spaceId" />
      </el-select>
      <el-date-picker v-model="startTimeDraft" class="system-log__time" type="datetime" value-format="YYYY-MM-DD HH:mm:ss" placeholder="开始时间" clearable />
      <el-date-picker v-model="endTimeDraft" class="system-log__time" type="datetime" value-format="YYYY-MM-DD HH:mm:ss" placeholder="结束时间" clearable />
      <el-button type="primary" native-type="submit">查询</el-button>
    </form>
    <p v-if="searchError" class="system-log__search-error" role="alert">{{ searchError }}</p>
    <p v-if="spaceListStatus === 'error'" class="system-log__search-error" role="alert">{{ spaceListError }}</p>
    <div v-if="listStatus === 'loading'" class="system-log__state" role="status">
      <AircasLoading>正在加载系统日志…</AircasLoading>
    </div>
    <div v-else-if="listStatus === 'error'" class="system-log__state" role="alert">
      <span>{{ listError }}</span>
      <el-button type="primary" @click="loadSystemLogs(true)">重试</el-button>
    </div>
    <div v-else-if="listStatus === 'empty'" class="system-log__state">暂无日志</div>
    <el-table v-else class="aircas-table--accent-header system-log__table" :data="records" stripe row-key="id" height="100%">
      <el-table-column prop="username" label="用户名" min-width="140" show-overflow-tooltip />
      <el-table-column label="状态" min-width="120">
        <template #default="{ row }">
          <el-tag v-if="formatSystemLogStatusLabel(row.status)" size="small" :type="resolveSystemLogStatusTagType(row.status)">
            {{ formatSystemLogStatusLabel(row.status) }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="operatorRole" label="操作角色" min-width="160" show-overflow-tooltip />
      <el-table-column prop="spaceName" label="空间名称" min-width="160" show-overflow-tooltip />
      <el-table-column prop="clientIp" label="客户端IP" min-width="140" show-overflow-tooltip />
      <el-table-column label="操作时间" min-width="180" show-overflow-tooltip>
        <template #default="{ row }">{{ formatSystemLogCreateTime(row.createTime) }}</template>
      </el-table-column>
      <el-table-column label="操作" width="100" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" @click.stop="openSystemLogDetailDialog(asSystemLogItem(row))">查看</el-button>
        </template>
      </el-table-column>
    </el-table>
    <SystemLogDetailDialog v-model="detailVisible" :log="detailLog" />
    <el-pagination
      v-if="listStatus === 'success' || listStatus === 'empty'"
      class="system-log__pagination"
      background
      layout="total, sizes, prev, pager, next, jumper"
      :current-page="pageNum"
      :page-size="pageSize"
      :page-sizes="[10, 20, 50, 100]"
      :total="total"
      @update:current-page="changeSystemLogPage"
      @update:page-size="changeSystemLogPageSize"
    />
  </section>
</template>

<script setup lang="ts">
import { onMounted, ref } from "vue";
import AircasLoading from "@/components/AircasLoading.vue";
import type { OntologyLog } from "@/types";
import SystemLogDetailDialog from "./components/SystemLogDetailDialog.vue";
import { useSystemLog } from "./composables/useSystemLog";
import { formatSystemLogCreateTime } from "./utils/formatSystemLogCreateTime";
import { formatSystemLogStatusLabel, resolveSystemLogStatusTagType } from "./utils/formatSystemLogStatus";

const statusOptions = [
  { label: "成功", value: "SUCCESS" },
  { label: "失败", value: "FAIL" },
  { label: "拒绝", value: "DENIED" },
];
const usernameDraft = ref("");
const statusDraft = ref("");
const spaceIdDraft = ref<number | "">("");
const startTimeDraft = ref("");
const endTimeDraft = ref("");
const detailVisible = ref(false);
const detailLog = ref<OntologyLog | null>(null);
const {
  records,
  total,
  pageNum,
  pageSize,
  listStatus,
  listError,
  searchError,
  spaceOptions,
  spaceListStatus,
  spaceListError,
  loadSystemLogs,
  loadSystemLogSpaces,
  searchSystemLogs,
  changeSystemLogPage,
  changeSystemLogPageSize,
} = useSystemLog();

/**
 * @description 将日期选择器的空值规范为空字符串。
 * @param value 日期选择器当前值。
 * @returns 可提交的时间文本。
 */
function normalizeSystemLogTime(value: string | null | undefined): string {
  return typeof value === "string" ? value : "";
}

/**
 * @description 将表格行还原为系统日志记录。
 * @param row 表格当前行。
 * @returns 匹配到的日志记录。
 */
function asSystemLogItem(row: unknown): OntologyLog {
  if (row && typeof row === "object" && "id" in row) {
    const log = records.value.find((item) => item.id === row.id);
    if (log) return log;
  }
  throw new Error("无效的系统日志数据行。");
}

/**
 * @description 打开当前行的日志详情弹窗，直接使用列表数据。
 * @param log 当前日志记录。
 * @returns 无返回值。
 */
function openSystemLogDetailDialog(log: OntologyLog): void {
  detailLog.value = log;
  detailVisible.value = true;
}

/**
 * @description 按当前筛选条件查询系统日志。
 * @returns 无返回值。
 */
function handleSystemLogSearch(): void {
  void searchSystemLogs({
    username: usernameDraft.value,
    status: statusDraft.value,
    spaceId: spaceIdDraft.value,
    startTime: normalizeSystemLogTime(startTimeDraft.value),
    endTime: normalizeSystemLogTime(endTimeDraft.value),
  });
}

onMounted(() => {
  void loadSystemLogSpaces();
  void loadSystemLogs();
});
</script>

<style scoped lang="scss">
.system-log {
  display: flex;
  flex-direction: column;
  gap: 12px;
  height: 100%;
  min-width: 0;
  min-height: 0;
  padding: 16px 20px;
}

.system-log__search {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.system-log__username,
.system-log__status,
.system-log__space {
  width: 180px;
}

.system-log__time {
  width: 220px;
}

.system-log__search-error {
  margin: 0;
  color: var(--aircas-color-danger);
}

.system-log__state {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  gap: 12px;
  min-height: 120px;
  color: var(--aircas-color-text-secondary);
}

.system-log__table {
  flex: 1;
  min-width: 0;
  min-height: 0;
}

.system-log__pagination {
  justify-content: flex-end;
}
</style>
