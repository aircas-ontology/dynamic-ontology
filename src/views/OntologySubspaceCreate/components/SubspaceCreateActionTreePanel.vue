<template>
  <div class="subspace-create-action-tree-panel" data-onboarding="subspace-create-action-tree-panel">
    <div v-if="loadStatus === 'loading'" class="subspace-create-action-tree-panel__state" role="status">正在加载行为树列表…</div>
    <div v-else-if="loadStatus === 'error'" class="subspace-create-action-tree-panel__state" role="alert">
      <span>{{ loadError || "行为树列表加载失败" }}</span>
      <el-button class="aircas-button" size="small" @click="emit('retry')">重试</el-button>
    </div>
    <div v-else-if="loadStatus === 'empty' || !rows.length" class="subspace-create-action-tree-panel__state">暂无行为树</div>
    <template v-else>
      <el-table
        ref="tableRef"
        class="aircas-table aircas-table--flat subspace-create-action-tree-panel__table"
        :data="rows"
        row-key="id"
        stripe
        height="100%"
        @selection-change="syncSelectedActionTreeRows"
      >
        <el-table-column type="selection" width="48" reserve-selection :selectable="isActionTreeRowSelectable" />
        <el-table-column prop="displayName" label="行为树名称" min-width="180" show-overflow-tooltip />
        <el-table-column prop="actionApi" label="API 名称" min-width="180" show-overflow-tooltip />
        <el-table-column label="状态" width="120" show-overflow-tooltip>
          <template #default="{ row }">{{ resolveActionTreeStatusLabel(row.status) }}</template>
        </el-table-column>
        <el-table-column label="命中行为 API" min-width="200" show-overflow-tooltip>
          <template #default="{ row }">{{ formatReferencedActionApis(row.referencedActionApis) }}</template>
        </el-table-column>
        <el-table-column prop="description" label="说明" min-width="200" show-overflow-tooltip />
      </el-table>
    </template>
  </div>
</template>

<script setup lang="ts">
import { nextTick, ref, watch } from "vue";
import type { TableInstance } from "element-plus";
import type { GetOntologyActionTreesReferencingItem } from "@/types";

const props = defineProps<{
  rows: GetOntologyActionTreesReferencingItem[];
  selectedActionTreeIds: number[];
  loadStatus: "idle" | "loading" | "success" | "empty" | "error";
  loadError: string;
}>();

const emit = defineEmits<{
  "update:selectedActionTreeIds": [value: number[]];
  retry: [];
}>();

const tableRef = ref<TableInstance>();
let isApplyingSelection = false;

/**
 * @description 判断行为树是否可选：仅已发布（status=1）可选。
 * @param row 行为树行。
 * @returns 是否允许勾选。
 */
function isActionTreeRowSelectable(row: GetOntologyActionTreesReferencingItem): boolean {
  return row.status === 1;
}

/**
 * @description 将行为树状态码转为展示文案。
 * @param status 状态码。
 * @returns 中文标签。
 */
function resolveActionTreeStatusLabel(status: number | null | undefined): string {
  if (status === 1) return "已发布";
  if (status === 2) return "草稿";
  return status === null || status === undefined ? "" : String(status);
}

/**
 * @description 格式化命中的行为 api 列表。
 * @param apis 行为 api 列表。
 * @returns 展示文案。
 */
function formatReferencedActionApis(apis: string[] | null | undefined): string {
  if (!Array.isArray(apis) || !apis.length) return "";
  return apis
    .map((item) => item.trim())
    .filter(Boolean)
    .join("、");
}

/**
 * @description 将表格勾选同步为已选行为树 id。
 * @param selection 当前勾选行。
 */
function syncSelectedActionTreeRows(selection: GetOntologyActionTreesReferencingItem[]): void {
  if (isApplyingSelection) return;
  const selected = selection
    .filter((row) => isActionTreeRowSelectable(row))
    .map((row) => row.id)
    .filter((id): id is number => typeof id === "number" && Number.isFinite(id));
  emit("update:selectedActionTreeIds", [...new Set(selected)]);
}

/**
 * @description 按已选 id 回显表格勾选。
 */
async function applyActionTreeTableSelection(): Promise<void> {
  const table = tableRef.value;
  if (!table) return;
  isApplyingSelection = true;
  table.clearSelection();
  const selected = new Set(props.selectedActionTreeIds);
  for (const row of props.rows) {
    if (typeof row.id === "number" && selected.has(row.id) && isActionTreeRowSelectable(row)) {
      table.toggleRowSelection(row, true);
    }
  }
  await nextTick();
  isApplyingSelection = false;
}

watch(
  () => [props.rows, props.selectedActionTreeIds] as const,
  () => {
    void applyActionTreeTableSelection();
  },
  { deep: true, immediate: true },
);
</script>

<style scoped lang="scss">
.subspace-create-action-tree-panel {
  display: flex;
  min-height: 0;
  flex: 1;
  flex-direction: column;
  gap: 12px;
  margin-top: 16px;
  overflow: hidden;
}

.subspace-create-action-tree-panel__table {
  min-height: 0;
  flex: 1;
}

.subspace-create-action-tree-panel__state {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 16px;
  color: var(--aircas-color-text-secondary);
}
</style>
