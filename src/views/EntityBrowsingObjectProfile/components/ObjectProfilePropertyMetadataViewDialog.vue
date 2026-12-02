<template>
  <el-dialog
    title="查看元数据"
    width="min(860px, 94vw)"
    append-to-body
    destroy-on-close
    :close-on-click-modal="false"
    :model-value="modelValue"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <p v-if="parseError" class="object-profile-property-metadata-view__error" role="alert">{{ parseError }}</p>
    <el-empty v-else-if="!treeData.length" description="暂无元数据" />
    <div v-else class="object-profile-property-metadata-view__layout">
      <div class="object-profile-property-metadata-view__tree-pane">
        <el-tree
          ref="treeRef"
          class="object-profile-property-metadata-view__tree"
          node-key="id"
          show-checkbox
          check-strictly
          default-expand-all
          :data="treeData"
          :props="treeProps"
          :default-checked-keys="checkedIds"
        >
          <template #default="{ data }">
            <div class="object-profile-property-metadata-view__node">
              <span class="object-profile-property-metadata-view__name">{{ data.name }}</span>
              <span class="object-profile-property-metadata-view__type">{{ resolveMetadataValueTypeLabel(data.valueType) }}</span>
            </div>
          </template>
        </el-tree>
      </div>
      <div class="object-profile-property-metadata-view__selected-pane">
        <el-empty v-if="!selectedLeafRecords.length" description="当前属性未配置元数据取值" />
        <ul v-else class="object-profile-property-metadata-view__selected-list" aria-label="已选元数据">
          <li v-for="item in selectedLeafRecords" :key="item.id" class="object-profile-property-metadata-view__selected-item">
            <span class="object-profile-property-metadata-view__selected-key">{{ item.name }}</span>
            <span class="object-profile-property-metadata-view__selected-sep" aria-hidden="true">:</span>
            <div class="object-profile-property-metadata-view__selected-value">
              <el-input v-if="item.valueType === 'input'" :model-value="readInputValue(item)" disabled />
              <el-select
                v-else-if="item.valueType === 'enum'"
                class="object-profile-property-metadata-view__enum-select"
                multiple
                disabled
                :model-value="readEnumValue(item)"
                style="width: 100%"
              >
                <el-option v-for="option in listEnumOptions(item)" :key="option" :label="option" :value="option" />
              </el-select>
              <div v-else class="object-profile-property-metadata-view__range">
                <el-input-number :model-value="readRangeBound(item, 'min')" :controls="false" disabled />
                <span>~</span>
                <el-input-number :model-value="readRangeBound(item, 'max')" :controls="false" disabled />
              </div>
            </div>
          </li>
        </ul>
      </div>
    </div>
    <template #footer>
      <el-button @click="emit('update:modelValue', false)">关闭</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from "vue";
import type { OntologyAttributeMetadataRecord, OntologyAttributeMetadataTreeNode } from "@/types";
import { resolveAttributeMetadataSelectionEcho } from "@/utils/metadata/attributeMetadataSelection";
import { buildMetadataTree, resolveMetadataValueTypeLabel } from "@/utils/metadata/metadataOperations";
import { parseMetadataSchema } from "@/utils/metadata/metadataSchemaAdapter";

/** 查看弹窗树节点：目录节点禁用勾选。 */
type PropertyMetadataViewTreeNode = OntologyAttributeMetadataTreeNode & {
  disabled: boolean;
  children: PropertyMetadataViewTreeNode[];
};

const props = defineProps<{
  modelValue: boolean;
  metadataSchema: unknown;
  metadata: unknown;
}>();

const emit = defineEmits<{ "update:modelValue": [value: boolean] }>();

const treeProps = { label: "name", children: "children", disabled: "disabled" };
const treeRef = ref<{ setCheckedKeys: (keys: Array<string | number>, leafOnly?: boolean) => void } | null>(null);
const catalog = ref<OntologyAttributeMetadataRecord[]>([]);
const checkedIds = ref<string[]>([]);
const selectedRecords = ref<OntologyAttributeMetadataRecord[]>([]);
const parseError = ref("");

/**
 * @description 为树节点标记目录不可勾选（有子节点则 disabled）。
 * @param nodes 原始树节点。
 * @returns 带 disabled 的查看树。
 */
function mapViewTreeNodes(nodes: OntologyAttributeMetadataTreeNode[]): PropertyMetadataViewTreeNode[] {
  return nodes.map((node) => {
    const children = mapViewTreeNodes(node.children);
    return {
      ...node,
      children,
      disabled: true,
    };
  });
}

const treeData = computed(() => mapViewTreeNodes(buildMetadataTree(catalog.value)));

/**
 * @description 判断元数据 id 是否为叶子。
 * @param id 元数据 id。
 * @returns 是否为叶子。
 */
function isLeafMetadataId(id: string): boolean {
  return !catalog.value.some((item) => item.parentId === id);
}

/**
 * @description 按勾选 id 顺序解析已选叶子记录。
 */
const selectedLeafRecords = computed(() => {
  const byId = new Map(selectedRecords.value.map((item) => [item.id, item]));
  return checkedIds.value.flatMap((id) => {
    if (!isLeafMetadataId(id)) return [];
    const item = byId.get(id);
    return item ? [item] : [];
  });
});

/**
 * @description 读取枚举可选值；优先已选记录，回退目录定义。
 * @param record 元数据记录。
 * @returns 枚举选项。
 */
function listEnumOptions(record: OntologyAttributeMetadataRecord): string[] {
  if (record.valueType !== "enum") return [];
  const catalogItem = catalog.value.find((item) => item.id === record.id);
  const source = catalogItem && catalogItem.valueType === "enum" ? catalogItem.value : record.value;
  return source.map((item) => item.trim()).filter(Boolean);
}

/**
 * @description 读取输入值展示文本。
 * @param record 元数据记录。
 * @returns 输入文本。
 */
function readInputValue(record: OntologyAttributeMetadataRecord): string {
  return record.valueType === "input" ? record.value : "";
}

/**
 * @description 读取枚举已选值。
 * @param record 元数据记录。
 * @returns 枚举选中项。
 */
function readEnumValue(record: OntologyAttributeMetadataRecord): string[] {
  return record.valueType === "enum" ? [...record.value] : [];
}

/**
 * @description 读取范围最小值或最大值。
 * @param record 元数据记录。
 * @param field 字段。
 * @returns 数值或 null。
 */
function readRangeBound(record: OntologyAttributeMetadataRecord, field: "min" | "max"): number | null {
  if (record.valueType !== "range" || !record.value) return null;
  return field === "min" ? record.value.min : record.value.max;
}

/**
 * @description 根据 schema 与属性 metadata 解析只读回显状态。
 */
function syncMetadataViewState(): void {
  catalog.value = [];
  checkedIds.value = [];
  selectedRecords.value = [];
  parseError.value = "";
  if (!props.modelValue) return;
  try {
    catalog.value = parseMetadataSchema(props.metadataSchema);
    const echoed = resolveAttributeMetadataSelectionEcho(props.metadata, catalog.value);
    selectedRecords.value = echoed;
    checkedIds.value = echoed.map((item) => item.id).filter((id) => isLeafMetadataId(id));
    void nextTick(() => {
      treeRef.value?.setCheckedKeys(checkedIds.value, true);
    });
  } catch (cause) {
    catalog.value = [];
    parseError.value = cause instanceof Error && cause.message.trim() ? cause.message : "元数据解析失败";
  }
}

watch(
  () => [props.modelValue, props.metadataSchema, props.metadata] as const,
  () => {
    syncMetadataViewState();
  },
  { immediate: true },
);
</script>

<style scoped lang="scss">
.object-profile-property-metadata-view__error {
  margin: 0;
  color: var(--aircas-color-danger);
  font-size: 12px;
}

.object-profile-property-metadata-view__layout {
  display: grid;
  grid-template-columns: minmax(240px, 1fr) minmax(280px, 1.15fr);
  gap: 16px;
  min-height: min(52vh, 420px);
}

.object-profile-property-metadata-view__tree-pane,
.object-profile-property-metadata-view__selected-pane {
  min-width: 0;
  min-height: 0;
  overflow: auto;
  padding: 12px;
  border: 1px solid var(--aircas-color-border);
  border-radius: 8px;
  background: var(--aircas-color-panel-background);
}

.object-profile-property-metadata-view__tree :deep(.el-tree-node__content) {
  height: auto;
  min-height: 32px;
  align-items: center;
  padding-top: 4px;
  padding-bottom: 4px;
}

.object-profile-property-metadata-view__node {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.object-profile-property-metadata-view__name {
  min-width: 0;
  color: var(--aircas-color-text-primary);
  font-size: 13px;
}

.object-profile-property-metadata-view__type {
  color: var(--aircas-color-text-secondary);
  font-size: 12px;
}

.object-profile-property-metadata-view__selected-list {
  display: grid;
  gap: 12px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.object-profile-property-metadata-view__selected-item {
  display: grid;
  grid-template-columns: auto auto minmax(0, 1fr);
  gap: 8px;
  align-items: start;
}

.object-profile-property-metadata-view__selected-key {
  color: var(--aircas-color-text-primary);
  font-size: 13px;
  font-weight: 600;
}

.object-profile-property-metadata-view__selected-sep {
  color: var(--aircas-color-text-secondary);
}

.object-profile-property-metadata-view__selected-value {
  min-width: 0;
}

.object-profile-property-metadata-view__enum-select :deep(.el-select__selection) {
  flex-wrap: wrap;
}

.object-profile-property-metadata-view__enum-select :deep(.el-select__selected-item) {
  max-width: 100%;
}

.object-profile-property-metadata-view__range {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  gap: 8px;
  align-items: center;
}

.object-profile-property-metadata-view__range :deep(.el-input-number) {
  width: 100%;
}
</style>
