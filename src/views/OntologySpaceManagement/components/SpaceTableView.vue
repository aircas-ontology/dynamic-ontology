<template>
  <el-table
    class="aircas-table--accent-header space-table-view"
    :class="{ 'is-clickable': browseOnly }"
    height="100%"
    :data="spaces"
    stripe
    row-key="id"
    @row-click="openBrowseSpaceFromRow"
  >
    <el-table-column label="空间名称" min-width="200">
      <template #default="{ row }">
        <div class="space-table-view__name">
          <span class="space-table-view__icon">
            <img v-if="spaceRow(row).iconUrl" :src="spaceRow(row).iconUrl" alt="" />
            <el-icon v-else :size="22">
              <Box />
            </el-icon>
          </span>
          <div>
            <strong>{{ spaceRow(row).displayName }}</strong
            ><small>{{ spaceRow(row).apiName }}</small>
          </div>
        </div>
      </template>
    </el-table-column>
    <el-table-column prop="description" label="描述" min-width="300" show-overflow-tooltip />
    <el-table-column v-if="!browseOnly" label="用户类型" width="110" align="center">
      <template #default="{ row }">{{ resolveSpaceUserType(spaceRow(row).id, loginPermissions) }}</template>
    </el-table-column>
    <el-table-column label="对象" width="90" align="center">
      <template #default="{ row }">{{ spaceRow(row).metrics.ontology }}</template>
    </el-table-column>
    <el-table-column label="行为" width="90" align="center">
      <template #default="{ row }">{{ spaceRow(row).metrics.behavior }}</template>
    </el-table-column>
    <el-table-column label="关系" width="90" align="center">
      <template #default="{ row }">{{ spaceRow(row).metrics.relation }}</template>
    </el-table-column>
    <el-table-column label="属性" width="90" align="center">
      <template #default="{ row }">{{ spaceRow(row).metrics.rule }}</template>
    </el-table-column>
    <el-table-column prop="createdTime" label="创建时间" width="180" />
    <el-table-column prop="updatedTime" label="更新时间" width="180" />
    <el-table-column v-if="!browseOnly" label="操作" width="230" fixed="right">
      <template #default="{ row }">
        <SpaceActions :browse-only="browseOnly" :space="spaceRow(row)" @action="emit('action', $event, spaceRow(row))" />
      </template>
    </el-table-column>
  </el-table>
</template>

<script setup lang="ts">
import { Box } from "@element-plus/icons-vue";
import type { OntologySpaceAction, OntologySpaceItem } from "@/types";
import { getLoginPermissions } from "@/utils/authToken";
import { resolveSpaceUserType } from "@/utils/spacePermissions";
import SpaceActions from "./SpaceActions.vue";

const loginPermissions = getLoginPermissions();
const props = defineProps<{ browseOnly?: boolean; spaces: OntologySpaceItem[] }>();
const emit = defineEmits<{ action: [action: OntologySpaceAction, space: OntologySpaceItem] }>();

/**
 * @description 浏览态点击空间表格行进入空间，并忽略行内按钮点击。
 * @param row 表格行数据。
 * @param _column 当前列，行点击时不使用。
 * @param event 行点击事件。
 */
function openBrowseSpaceFromRow(row: unknown, _column: unknown, event: Event): void {
  if (!props.browseOnly) return;
  const target = event.target;
  if (target instanceof Element && target.closest("button, a, .el-button")) return;
  emit("action", "enter", spaceRow(row));
}

/**
 * @description 将表格行还原为页面空间模型，找不到对应 id 时视为无效行。
 * @param row 表格当前行。
 * @returns 匹配到的对象空间项。
 */
function spaceRow(row: unknown): OntologySpaceItem {
  if (row && typeof row === "object" && "id" in row) {
    const space = props.spaces.find((item) => item.id === row.id);
    if (space) return space;
  }
  throw new Error("无效的空间数据行。");
}
</script>

<style scoped lang="scss">
.space-table-view.is-clickable :deep(.el-table__body tr) {
  cursor: pointer;
}
.space-table-view {
  flex: 1;
  min-height: 320px;
  border: 1px solid var(--aircas-color-effect-primary-border);
  border-radius: 8px;
  overflow: hidden;
  background: linear-gradient(160deg, var(--aircas-color-panel-background), var(--aircas-color-panel-background-deep));
  box-shadow:
    inset 0 0 28px var(--aircas-color-effect-page-glow),
    0 0 18px var(--aircas-color-effect-blue-soft);
}

:root:not(.dark) .space-table-view {
  background: linear-gradient(160deg, var(--aircas-color-card-background), var(--aircas-color-panel-background-deep));
}

.space-table-view :deep(.el-table__header-wrapper th.el-table__cell) {
  background: linear-gradient(180deg, var(--aircas-color-section-header), var(--aircas-color-panel-background-deep));
  color: var(--aircas-color-text-primary);
  font-size: 13px;
  font-weight: 700;
}

.space-table-view__name {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 12px;
}

.space-table-view__icon {
  display: grid;
  place-items: center;
  width: 48px;
  height: 48px;
  overflow: hidden;
  border: 1px solid var(--aircas-color-effect-primary-border);
  border-radius: 8px;
  background: var(--aircas-color-section-header);
  box-shadow: 0 0 12px var(--aircas-color-effect-primary-soft);
  color: var(--aircas-color-primary);
  flex-shrink: 0;
}

.space-table-view__icon img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.space-table-view__name div {
  min-width: 0;
}

.space-table-view__name strong {
  display: block;
  overflow: hidden;
  color: var(--aircas-color-text-primary);
  font-size: 14px;
  font-weight: 650;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.space-table-view__name small {
  display: block;
  margin-top: 4px;
  overflow-wrap: anywhere;
  color: var(--aircas-color-text-secondary);
  font-size: 12px;
}
</style>
