<template>
  <el-dialog
    :model-value="modelValue"
    class="property-datasource-mapping-dialog"
    title="关联数据源"
    width="92vw"
    append-to-body
    destroy-on-close
    :close-on-click-modal="false"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <div class="property-datasource-mapping-dialog__body">
      <header class="mapping-toolbar">
        <div class="mapping-toolbar__inputs">
          <div class="mapping-toolbar__source-group" data-onboarding="associate-select-datasource">
            <label>
              选择数据源
              <el-select
                v-model="selectedTableKeys"
                multiple
                collapse-tags
                collapse-tags-tooltip
                filterable
                placeholder="选择数据表（多选）"
                :loading="tableLoading"
              >
                <el-option
                  v-for="table in flatTables"
                  :key="manualTableKey(table.databaseId, table.table.id)"
                  :label="`${table.databaseName}.${table.table.name}`"
                  :value="manualTableKey(table.databaseId, table.table.id)"
                />
              </el-select>
            </label>
          </div>
          <div class="mapping-toolbar__mapping-group" data-onboarding="associate-fields">
            <label data-onboarding="associate-map-datasource">
              关联数据源
              <el-select
                :model-value="manualSelectedTable"
                filterable
                clearable
                placeholder="选择数据表"
                :loading="tableLoading"
                @update:model-value="handleManualTableChange"
              >
                <el-option
                  v-for="table in selectedTables"
                  :key="manualTableKey(table.databaseId, table.table.id)"
                  :label="`${table.databaseName}.${table.table.name}`"
                  :value="manualTableKey(table.databaseId, table.table.id)"
                />
              </el-select>
            </label>
            <label>
              关联数据源字段
              <el-select v-model="manualSelectedField" filterable :disabled="!manualSelectedTable" placeholder="选择字段" :loading="fieldLoading">
                <el-option
                  v-for="field in manualFieldOptions"
                  :key="field.id"
                  :label="`${field.name}${formatDatasourceKeyMarks({ isPrimary: field.isPrimary })}`"
                  :value="field.id"
                />
              </el-select>
            </label>
            <el-icon class="mapping-toolbar__connection"><Connection /></el-icon>
            <label>
              关联对象字段
              <el-select v-model="manualSelectedProperty" filterable placeholder="选择对象属性">
                <el-option
                  v-for="property in availableManualProperties"
                  :key="property.id"
                  :label="`${property.displayName}${formatDatasourceKeyMarks(property)} (${property.apiName})`"
                  :value="property.id"
                />
              </el-select>
            </label>
            <el-button type="primary" data-onboarding="associate-link" :disabled="!canAddManualBind || loading" @click="addManualBind">关联</el-button>
          </div>
        </div>
        <p v-if="tableError || fieldError" class="mapping-toolbar__error" role="alert">{{ tableError || fieldError }}</p>
        <div class="mapping-toolbar__actions">
          <el-button type="danger" :disabled="loading || autoAssociateLoading || !mappedCount" @click="removeAllBinds">全部删除</el-button>
          <el-button
            data-onboarding="associate-auto"
            :loading="autoAssociateLoading"
            :disabled="loading || autoAssociateLoading"
            @click="emit('auto-associate')"
            >自动关联数据源</el-button
          >
          <span title="暂未开放"><el-button disabled>跳转到数据管道</el-button></span>
        </div>
      </header>
      <div class="mapping-layout" :class="{ 'mapping-layout--saving': loading }">
        <div class="property-datasource-mapping-dialog__workspace-container">
          <div ref="workspaceRef" class="property-datasource-mapping-dialog__workspace" data-onboarding="associate-drag" @scroll="scheduleLineRefresh">
            <div class="property-datasource-mapping-dialog__panels">
              <aside class="property-datasource-mapping-dialog__source">
                <template v-for="table in displayTables" :key="manualTableKey(table.databaseId, table.table.id)">
                  <div
                    class="mind-node mind-node-table"
                    :class="{
                      'mind-node-has-maps':
                        !isExpanded(tableNodeId(table.databaseId, table.table.id)) && parentMappedCount(tableNodeId(table.databaseId, table.table.id)) > 0,
                    }"
                  >
                    <button
                      type="button"
                      class="mind-node__toggle"
                      :aria-label="isExpanded(tableNodeId(table.databaseId, table.table.id)) ? `收起 ${table.table.name}` : `展开 ${table.table.name}`"
                      @click="toggleCollapse(tableNodeId(table.databaseId, table.table.id))"
                    >
                      {{ isExpanded(tableNodeId(table.databaseId, table.table.id)) ? "−" : "+" }}
                    </button>
                    <span class="mind-node__badge">{{ tableRoleLabel(table.table) }}</span>
                    <strong :title="table.table.name">{{ table.table.name }}</strong>
                    <span class="mind-node__description" :title="table.table.description || undefined">{{ table.table.description || "—" }}</span>
                    <label
                      v-for="group in childForeignKeyGroupsForTable(table.databaseId, table.table.id)"
                      :key="group.storageGroup"
                      class="mind-node__foreign-key"
                      data-onboarding="associate-child-foreign-keys"
                      @pointerdown.stop
                      @click.stop
                    >
                      <span :title="`子表外键 · ${group.storageGroup}`">外键</span>
                      <el-select
                        :model-value="childForeignKeyByGroup[group.storageGroup] ?? ''"
                        filterable
                        clearable
                        placeholder="选择外键列"
                        :disabled="loading || !group.fields.length"
                        @update:model-value="updateChildForeignKey(group.storageGroup, $event)"
                      >
                        <el-option
                          v-for="field in group.fields"
                          :key="field.id"
                          :label="`${field.name}${formatDatasourceKeyMarks({ isPrimary: field.isPrimary })}`"
                          :value="field.name"
                        />
                      </el-select>
                    </label>
                    <span
                      v-if="!isExpanded(tableNodeId(table.databaseId, table.table.id)) && parentMappedCount(tableNodeId(table.databaseId, table.table.id)) > 0"
                      class="mind-node__map-count"
                    >
                      {{ parentMappedCount(tableNodeId(table.databaseId, table.table.id)) }}
                    </span>
                    <span class="mapping-anchor mapping-anchor-parent" :id="parentAnchorId(table.databaseId, table.table.id)" aria-hidden="true" />
                  </div>

                  <div v-if="isExpanded(tableNodeId(table.databaseId, table.table.id))" class="mind-children-fields">
                    <div class="field-list">
                      <div class="field-list__header">
                        <span>字段名称</span>
                        <span>数据类型</span>
                        <span>说明</span>
                        <span class="field-list__anchor-col" aria-hidden="true" />
                      </div>
                      <div
                        v-for="field in table.table.fields"
                        :key="field.id"
                        class="field-list__row"
                        :class="{ 'field-list__row-mapped': isFieldMapped(table.databaseId, table.table.id, field.id) }"
                      >
                        <span :title="`${field.name}${formatDatasourceKeyMarks({ isPrimary: field.isPrimary })}`">
                          {{ field.name }}{{ formatDatasourceKeyMarks({ isPrimary: field.isPrimary }) }}
                        </span>
                        <span>{{ field.dataType || "—" }}</span>
                        <span :title="field.comment || undefined">{{ field.comment || "—" }}</span>
                        <button
                          type="button"
                          class="mapping-anchor mapping-anchor-source"
                          :id="fieldAnchorId(table.databaseId, table.table.id, field.id)"
                          :aria-label="`关联字段 ${field.name}`"
                          @pointerdown.prevent="startDrag(table.databaseId, table.table.id, field.id, $event)"
                        />
                      </div>
                      <div v-if="!table.table.fields.length" class="field-list__empty">暂无字段</div>
                    </div>
                  </div>
                </template>
              </aside>

              <section class="property-datasource-mapping-dialog__target">
                <div class="property-list">
                  <div class="property-list__header">
                    <span class="property-list__anchor-col" aria-hidden="true" />
                    <span>名称</span>
                    <span>API 名称</span>
                    <span>分类</span>
                  </div>
                  <div
                    v-for="property in properties"
                    :key="property.id"
                    class="property-list__row"
                    :class="{ 'property-list__row-mapped': Boolean(draftBinds.get(property.id)) }"
                    :id="propRowId(property.id)"
                  >
                    <button
                      type="button"
                      class="mapping-anchor mapping-anchor-target"
                      :id="propAnchorId(property.id)"
                      :aria-label="`关联属性 ${property.displayName}`"
                    />
                    <span :title="`${property.displayName}${formatDatasourceKeyMarks(property)}`">
                      {{ property.displayName }}{{ formatDatasourceKeyMarks(property) }}
                    </span>
                    <span :title="property.apiName">{{ property.apiName }}</span>
                    <span :title="property.categoryName">{{ property.categoryName }}</span>
                  </div>
                  <div v-if="!properties.length" class="property-list__empty">暂无属性</div>
                </div>
              </section>
            </div>

            <svg class="property-datasource-mapping-dialog__svg" :width="svgSize.width" :height="svgSize.height">
              <path
                v-for="line in visibleLines"
                :key="line.id"
                class="mapping-line"
                :class="{
                  'mapping-line-active': selectedLineId === line.id || hoveredLineId === line.id,
                  'mapping-line-dimmed': hoveredLineId !== '' && hoveredLineId !== line.id,
                }"
                :d="line.path"
                :style="{ stroke: line.color }"
                fill="none"
                @click.stop="selectedLineId = line.id"
                @dblclick.stop="removeBind(line.id)"
                @mouseenter="hoveredLineId = line.id"
                @mouseleave="hoveredLineId = ''"
              />
              <path v-if="dragPreviewPath" class="mapping-line mapping-line-preview" :d="dragPreviewPath" fill="none" />
            </svg>
          </div>
        </div>

        <aside class="mapping-pending">
          <header>
            <strong>操作缓存</strong>
            <span>{{ pendingSubmitCount }} 项待提交</span>
          </header>
          <p class="mapping-pending__hint">图中双击连线可临时删除，提交后保存；修改子表外键后也可重新提交。</p>
          <div class="mapping-pending__list">
            <div
              v-for="operation in pendingOperations"
              :key="operation.key"
              class="mapping-pending__item"
              :class="{ 'is-remove': operation.kind === 'remove' }"
            >
              <b :aria-label="operation.kind === 'add' ? '添加' : '删除'">{{ operation.kind === "add" ? "+" : "−" }}</b>
              <span>{{ operation.source }} — {{ operation.target }}</span>
              <button
                type="button"
                class="mapping-pending__undo"
                :disabled="loading"
                :aria-label="`回退${operation.source}到${operation.target}的${operation.kind === 'add' ? '添加' : '删除'}操作`"
                @click="undoOperation(operation.propertyId, operation.kind)"
              >
                ×
              </button>
            </div>
            <div v-for="operation in pendingForeignKeyOperations" :key="operation.key" class="mapping-pending__item is-foreign-key">
              <b aria-label="修改外键">~</b>
              <span>{{ operation.label }}</span>
              <button
                type="button"
                class="mapping-pending__undo"
                :disabled="loading"
                :aria-label="`回退子表外键 ${operation.storageGroup}`"
                @click="undoChildForeignKey(operation.storageGroup)"
              >
                ×
              </button>
            </div>
            <el-empty v-if="!pendingSubmitCount" description="暂无待提交操作" :image-size="60" />
          </div>
          <div class="mapping-pending__footer">
            <span>已关联 {{ mappedCount }} / {{ properties.length }}</span>
            <div class="mapping-pending__footer-actions">
              <el-button type="warning" :disabled="loading || !pendingSubmitCount" @click="undoAllOperations">全部撤销</el-button>
              <el-button type="primary" data-onboarding="associate-submit" :loading="loading" :disabled="!pendingSubmitCount" @click="handleConfirm">
                提交
              </el-button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from "vue";
import { Connection } from "@element-plus/icons-vue";
import { ElMessage } from "element-plus";
import type { BatchUpdateStorageGroupRelation, OntologyTableFieldMapping } from "@/types";
import { collectBoundChildStorageGroups, type BoundChildStorageGroupOption } from "../utils/collectBoundChildStorageGroups";
import { resolveChildForeignKeysFromMappings } from "../utils/resolveChildForeignKeysFromMappings";
import { resolveDatasourceTableRole } from "../utils/resolveDatasourceTableRole";

interface OntologyDataSourceField {
  id: string;
  name: string;
  dataType: string;
  comment: string;
  isPrimary: boolean;
}

interface OntologyDataSourceTable {
  id: string;
  name: string;
  schemaName: string;
  description: string;
  fields: OntologyDataSourceField[];
}

interface OntologyDataSourceDatabase {
  id: string;
  name: string;
  tables: OntologyDataSourceTable[];
}

interface OntologyPropertyDataSourceBind {
  databaseId: string;
  databaseName: string;
  schemaName: string;
  tableId: string;
  tableName: string;
  fieldId: string;
  fieldName: string;
}

interface OntologyPropertyClass {
  id: string;
  displayName: string;
  apiName: string;
  categoryName: string;
  storageGroup: string;
  isPrimary: boolean;
  isNameKey: boolean;
  dataSource: OntologyPropertyDataSourceBind | null;
}

interface PropertyDataSourceBindPayload {
  id: string;
  dataSource: OntologyPropertyDataSourceBind | null;
}

/** 关联弹窗提交给父组件的载荷。 */
interface DataSourceAssociateSubmitPayload {
  propertyPayloads: PropertyDataSourceBindPayload[];
  storageGroupRelations: BatchUpdateStorageGroupRelation[];
}

interface MappingLine {
  id: string;
  path: string;
  color: string;
}

interface DragState {
  databaseId: string;
  tableId: string;
  fieldId: string;
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
}

interface FlatTable {
  databaseId: string;
  databaseName: string;
  table: OntologyDataSourceTable;
}

const LINE_COLOR_VARS = [
  "var(--aircas-color-primary)",
  "var(--aircas-color-category-blue)",
  "var(--aircas-color-category-purple)",
  "var(--aircas-color-warning)",
  "var(--aircas-color-success)",
] as const;

const props = defineProps<{
  modelValue: boolean;
  catalog: OntologyDataSourceDatabase[];
  properties: OntologyPropertyClass[];
  autoAssociateLoading: boolean;
  tableLoading: boolean;
  fieldLoading: boolean;
  tableError: string;
  fieldError: string;
  /** 主子表字段映射，用于回填子表外键。 */
  tableFieldMappings?: OntologyTableFieldMapping[];
}>();

const emit = defineEmits<{
  "update:modelValue": [value: boolean];
  "auto-associate": [];
  "table-change": [databaseId: string, tableId: string];
  submit: [payload: DataSourceAssociateSubmitPayload];
}>();

const workspaceRef = ref<HTMLElement | null>(null);
const loading = ref(false);
const collapsedIds = ref<Set<string>>(new Set());
const savedBinds = ref<Map<string, OntologyPropertyDataSourceBind | null>>(new Map());
const draftBinds = ref<Map<string, OntologyPropertyDataSourceBind | null>>(new Map());
const selectedLineId = ref("");
const hoveredLineId = ref("");
const visibleLines = ref<MappingLine[]>([]);
const svgSize = ref({ width: 0, height: 0 });
const dragState = ref<DragState | null>(null);
const lineRefreshRaf = ref<number | null>(null);

/** 子表存储分组 → 已选外键列名。 */
const childForeignKeyByGroup = reactive<Record<string, string>>({});
/** 已保存/回显基线的子表外键，用于识别外键脏状态。 */
const savedChildForeignKeyByGroup = reactive<Record<string, string>>({});
const manualSelectedTable = ref("");
const manualSelectedField = ref("");
const manualSelectedProperty = ref("");
const selectedTableKeys = ref<string[]>([]);
const selectedTables = computed(() => flatTables.value.filter((table) => selectedTableKeys.value.includes(manualTableKey(table.databaseId, table.table.id))));
const displayTables = computed(() =>
  flatTables.value.filter(
    (table) =>
      selectedTableKeys.value.includes(manualTableKey(table.databaseId, table.table.id)) ||
      [...draftBinds.value.values()].some((bind) => bind?.databaseId === table.databaseId && bind.tableId === table.table.id),
  ),
);
const pendingOperations = computed(() =>
  props.properties.flatMap((property) => {
    const before = savedBinds.value.get(property.id) ?? null;
    const after = draftBinds.value.get(property.id) ?? null;
    if (sameBind(before, after)) return [];
    return (
      [
        { kind: "remove" as const, bind: before },
        { kind: "add" as const, bind: after },
      ] as const
    )
      .filter((item) => item.bind)
      .map((item) => ({
        key: `${property.id}-${item.kind}`,
        propertyId: property.id,
        kind: item.kind,
        source: `${item.bind!.tableName}.${item.bind!.fieldName}`,
        target: property.apiName,
      }));
  }),
);

/** @description 回退指定属性的添加或删除操作。 */
function undoOperation(propertyId: string, kind: "add" | "remove"): void {
  if (loading.value) return;
  const property = props.properties.find((item) => item.id === propertyId);
  if (!property) return;
  const next = new Map(draftBinds.value);
  const restored = kind === "remove" ? (savedBinds.value.get(propertyId) ?? null) : null;
  if (restored) {
    next.forEach((bind, id) => {
      if (id !== propertyId && sameBind(bind, restored)) next.set(id, null);
    });
  }
  next.set(propertyId, restored);
  draftBinds.value = next;
  selectedLineId.value = "";
  void nextTick(scheduleLineRefresh);
}

watch(selectedTableKeys, () => {
  if (!selectedTableKeys.value.includes(manualSelectedTable.value)) handleManualTableChange("");
  void nextTick(scheduleLineRefresh);
});

const mappedCount = computed(() => {
  let count = 0;
  draftBinds.value.forEach((bind) => {
    if (bind) count += 1;
  });
  return count;
});

const flatTables = computed<FlatTable[]>(() =>
  props.catalog.flatMap((database) =>
    database.tables.map((table) => ({
      databaseId: database.id,
      databaseName: database.name,
      table,
    })),
  ),
);

/** @description 提交后仍绑定的子表存储分组及可选外键列。 */
const boundChildStorageGroups = computed(() =>
  collectBoundChildStorageGroups(
    props.properties.map((property) => ({ id: property.id, storageGroup: property.storageGroup })),
    draftBinds.value,
    flatTables.value,
  ),
);

/** @description 相对已保存基线发生变更的子表外键操作。 */
const pendingForeignKeyOperations = computed(() =>
  boundChildStorageGroups.value.flatMap((group) => {
    const current = (childForeignKeyByGroup[group.storageGroup] ?? "").trim();
    const saved = (savedChildForeignKeyByGroup[group.storageGroup] ?? "").trim();
    if (current === saved) return [];
    const fromLabel = saved || "（未选）";
    const toLabel = current || "（未选）";
    return [
      {
        key: `fk-${group.storageGroup}`,
        storageGroup: group.storageGroup,
        label: `外键 · ${group.tableName}（${group.storageGroup}）：${fromLabel} → ${toLabel}`,
      },
    ];
  }),
);

/** @description 连线变更与外键变更合计的待提交数量。 */
const pendingSubmitCount = computed(() => pendingOperations.value.length + pendingForeignKeyOperations.value.length);

/**
 * @description 清空并重写外键字典。
 * @param target 目标字典。
 * @param source 源字典。
 */
function replaceForeignKeyRecord(target: Record<string, string>, source: Record<string, string>): void {
  Object.keys(target).forEach((key) => {
    delete target[key];
  });
  Object.entries(source).forEach(([key, value]) => {
    const trimmed = value.trim();
    if (trimmed) target[key] = trimmed;
  });
}

/**
 * @description 将当前外键选择同步为已保存基线。
 */
function snapshotSavedChildForeignKeys(): void {
  replaceForeignKeyRecord(savedChildForeignKeyByGroup, { ...childForeignKeyByGroup });
}

watch(
  [boundChildStorageGroups, () => props.tableFieldMappings],
  ([groups, mappings]) => {
    const active = new Set(groups.map((group) => group.storageGroup));
    Object.keys(childForeignKeyByGroup).forEach((storageGroup) => {
      if (!active.has(storageGroup)) delete childForeignKeyByGroup[storageGroup];
    });
    Object.keys(savedChildForeignKeyByGroup).forEach((storageGroup) => {
      if (!active.has(storageGroup)) delete savedChildForeignKeyByGroup[storageGroup];
    });
    for (const group of groups) {
      const selected = childForeignKeyByGroup[group.storageGroup];
      if (selected && !group.fields.some((field) => field.name === selected)) {
        childForeignKeyByGroup[group.storageGroup] = "";
      }
    }
    const resolved = resolveChildForeignKeysFromMappings(groups, Array.isArray(mappings) ? mappings : []);
    for (const [storageGroup, columnName] of Object.entries(resolved)) {
      if (!(childForeignKeyByGroup[storageGroup] ?? "").trim()) {
        childForeignKeyByGroup[storageGroup] = columnName;
        if (!(savedChildForeignKeyByGroup[storageGroup] ?? "").trim()) {
          savedChildForeignKeyByGroup[storageGroup] = columnName;
        }
      }
    }
  },
  { immediate: true },
);

/**
 * @description 更新子表存储分组的外键列选择。
 * @param storageGroup 存储分组。
 * @param value 外键列名。
 */
function updateChildForeignKey(storageGroup: string, value: string | number | boolean | undefined): void {
  childForeignKeyByGroup[storageGroup] = typeof value === "string" ? value : "";
}

/**
 * @description 将指定子表外键回退到已保存基线。
 * @param storageGroup 存储分组。
 */
function undoChildForeignKey(storageGroup: string): void {
  if (loading.value) return;
  const saved = (savedChildForeignKeyByGroup[storageGroup] ?? "").trim();
  if (saved) childForeignKeyByGroup[storageGroup] = saved;
  else delete childForeignKeyByGroup[storageGroup];
}

/**
 * @description 返回挂在指定数据源表上的子表外键分组。
 * @param databaseId 数据源库 id。
 * @param tableId 数据源表 id。
 * @returns 绑定到该表的子表存储分组列表。
 */
function childForeignKeyGroupsForTable(databaseId: string, tableId: string): BoundChildStorageGroupOption[] {
  return boundChildStorageGroups.value.filter((group) => group.databaseId === databaseId && group.tableId === tableId);
}

const manualFieldOptions = computed(() => {
  if (!manualSelectedTable.value) return [];
  const { databaseId, tableId } = parseManualTableKey(manualSelectedTable.value);
  const entry = flatTables.value.find((t) => t.databaseId === databaseId && t.table.id === tableId);
  return (entry?.table.fields ?? []).filter((field) => !isFieldMapped(databaseId, tableId, field.id));
});
const availableManualProperties = computed(() => props.properties.filter((property) => !draftBinds.value.get(property.id)));

watch(manualFieldOptions, (fields) => {
  if (!fields.some((field) => field.id === manualSelectedField.value)) manualSelectedField.value = "";
});

watch(availableManualProperties, (items) => {
  if (!items.some((property) => property.id === manualSelectedProperty.value)) manualSelectedProperty.value = "";
});

const canAddManualBind = computed(() => {
  if (!manualSelectedTable.value || !manualSelectedField.value || !manualSelectedProperty.value) {
    return false;
  }
  const current = draftBinds.value.get(manualSelectedProperty.value);
  if (current) {
    const { databaseId, tableId } = parseManualTableKey(manualSelectedTable.value);
    return !(current.databaseId === databaseId && current.tableId === tableId && current.fieldId === manualSelectedField.value);
  }
  return true;
});

/**
 * @description 按主键和名称键生成字段名称后的标识。
 * @param flags 主键与名称键标记。
 * @returns （主）、（名）或两者拼接；都未标记时为空。
 */
function formatDatasourceKeyMarks(flags: { isPrimary?: boolean; isNameKey?: boolean }): string {
  const marks: string[] = [];
  if (flags.isPrimary) marks.push("（主）");
  if (flags.isNameKey) marks.push("（名）");
  return marks.join("");
}

/**
 * @description 按当前草稿绑定与属性存储分组反推左侧表主/子角色徽章。
 * @param table 数据源表。
 * @returns 主表、子表或表。
 */
function tableRoleLabel(table: OntologyDataSourceTable): string {
  return resolveDatasourceTableRole(
    { id: table.id, name: table.name },
    props.properties.map((property) => {
      const bind = draftBinds.value.get(property.id) ?? null;
      return {
        storageGroup: property.storageGroup ?? "",
        boundTableId: bind?.tableId ?? null,
      };
    }),
  );
}

function manualTableKey(databaseId: string, tableId: string): string {
  return `${databaseId}::${tableId}`;
}

function parseManualTableKey(key: string): { databaseId: string; tableId: string } {
  const [databaseId = "", tableId = ""] = key.split("::");
  return { databaseId, tableId };
}

function handleManualTableChange(value: string | number | boolean | undefined): void {
  manualSelectedTable.value = typeof value === "string" ? value : "";
  manualSelectedField.value = "";
  if (!manualSelectedTable.value) return;
  const { databaseId, tableId } = parseManualTableKey(manualSelectedTable.value);
  emit("table-change", databaseId, tableId);
}

function addManualBind(): void {
  if (!canAddManualBind.value) return;
  const { databaseId, tableId } = parseManualTableKey(manualSelectedTable.value);
  const property = props.properties.find((item) => item.id === manualSelectedProperty.value);
  const bind = resolveBind(databaseId, tableId, manualSelectedField.value);
  if (!bind || !property) return;
  const next = new Map(draftBinds.value);
  next.forEach((value, key) => {
    if (value && value.databaseId === bind.databaseId && value.tableId === bind.tableId && value.fieldId === bind.fieldId && key !== property.id) {
      next.set(key, null);
    }
  });
  next.set(property.id, bind);
  draftBinds.value = next;
  manualSelectedTable.value = "";
  manualSelectedField.value = "";
  manualSelectedProperty.value = "";
  void nextTick(() => refreshLines());
}

function removeBind(propertyId: string): void {
  const next = new Map(draftBinds.value);
  next.set(propertyId, null);
  draftBinds.value = next;
  selectedLineId.value = "";
  void nextTick(() => refreshLines());
}

/** @description 临时移除所有属性的当前数据源关联，保留已保存的基线供回退和提交。 */
function removeAllBinds(): void {
  if (loading.value || props.autoAssociateLoading || !mappedCount.value) return;
  const next = new Map(draftBinds.value);
  props.properties.forEach((property) => {
    if (next.get(property.id)) next.set(property.id, null);
  });
  draftBinds.value = next;
  selectedLineId.value = "";
  hoveredLineId.value = "";
  void nextTick(() => refreshLines());
}

const dragPreviewPath = computed(() => {
  const drag = dragState.value;
  if (!drag) return "";
  return buildCurve(drag.startX, drag.startY, drag.currentX, drag.currentY);
});

function tableNodeId(databaseId: string, tableId: string): string {
  return `table:${databaseId}::${tableId}`;
}

function fieldKey(databaseId: string, tableId: string, fieldId: string): string {
  return `${databaseId}::${tableId}::${fieldId}`;
}

function parentAnchorId(databaseId: string, tableId: string): string {
  return `parent-anchor-${tableNodeId(databaseId, tableId)}`;
}

function fieldAnchorId(databaseId: string, tableId: string, fieldId: string): string {
  return `field-anchor-${fieldKey(databaseId, tableId, fieldId)}`;
}

function propAnchorId(propertyId: string): string {
  return `prop-anchor-${propertyId}`;
}

function propRowId(propertyId: string): string {
  return `prop-row-${propertyId}`;
}

function isExpanded(nodeId: string): boolean {
  return !collapsedIds.value.has(nodeId);
}

function toggleCollapse(nodeId: string): void {
  const next = new Set(collapsedIds.value);
  if (next.has(nodeId)) next.delete(nodeId);
  else next.add(nodeId);
  collapsedIds.value = next;
  selectedLineId.value = "";
  hoveredLineId.value = "";
  void nextTick(() => refreshLines());
}

function isFieldMapped(databaseId: string, tableId: string, fieldId: string): boolean {
  for (const bind of draftBinds.value.values()) {
    if (!bind) continue;
    if (bind.databaseId === databaseId && bind.tableId === tableId && bind.fieldId === fieldId) {
      return true;
    }
  }
  return false;
}

function colorForTable(databaseId: string, tableId: string): string {
  const tableIndex = flatTables.value.findIndex((item) => item.databaseId === databaseId && item.table.id === tableId);
  const colorIndex = tableIndex >= 0 ? tableIndex % LINE_COLOR_VARS.length : 0;
  return LINE_COLOR_VARS[colorIndex] ?? "var(--aircas-color-primary)";
}

function parentMappedCount(parentId: string): number {
  let count = 0;
  draftBinds.value.forEach((bind) => {
    if (!bind) return;
    if (parentId === tableNodeId(bind.databaseId, bind.tableId)) {
      count += 1;
    }
  });
  return count;
}

function resolveSourceSelector(bind: OntologyPropertyDataSourceBind): string {
  if (isExpanded(tableNodeId(bind.databaseId, bind.tableId))) {
    return fieldAnchorId(bind.databaseId, bind.tableId, bind.fieldId);
  }
  return parentAnchorId(bind.databaseId, bind.tableId);
}

function resolveBind(databaseId: string, tableId: string, fieldId: string): OntologyPropertyDataSourceBind | null {
  const database = props.catalog.find((item) => item.id === databaseId);
  const table = database?.tables.find((item) => item.id === tableId);
  const field = table?.fields.find((item) => item.id === fieldId);
  if (!database || !table || !field) return null;
  return {
    databaseId: database.id,
    databaseName: database.name,
    schemaName: table.schemaName,
    tableId: table.id,
    tableName: table.name,
    fieldId: field.id,
    fieldName: field.name,
  };
}

function initDraftBinds(): void {
  const next = new Map<string, OntologyPropertyDataSourceBind | null>();
  props.properties.forEach((property) => {
    next.set(property.id, property.dataSource ? { ...property.dataSource } : null);
  });
  savedBinds.value = new Map(next);
  draftBinds.value = next;
}

function buildCurve(x1: number, y1: number, x2: number, y2: number): string {
  const dx = Math.max(Math.abs(x2 - x1) * 0.45, 48);
  return `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`;
}

function pointInWorkspace(clientX: number, clientY: number): { x: number; y: number } | null {
  const workspace = workspaceRef.value;
  if (!workspace) return null;
  const rect = workspace.getBoundingClientRect();
  return {
    x: clientX - rect.left + workspace.scrollLeft,
    y: clientY - rect.top + workspace.scrollTop,
  };
}

function anchorCenter(elementId: string): { x: number; y: number } | null {
  const workspace = workspaceRef.value;
  if (!workspace) return null;
  const el = workspace.querySelector(`[id="${elementId}"]`);
  if (!(el instanceof HTMLElement)) return null;
  const workspaceRect = workspace.getBoundingClientRect();
  const rect = el.getBoundingClientRect();
  return {
    x: rect.left + rect.width / 2 - workspaceRect.left + workspace.scrollLeft,
    y: rect.top + rect.height / 2 - workspaceRect.top + workspace.scrollTop,
  };
}

function refreshLines(): void {
  const workspace = workspaceRef.value;
  if (!workspace) {
    visibleLines.value = [];
    return;
  }

  svgSize.value = {
    width: Math.max(workspace.scrollWidth, workspace.clientWidth),
    height: Math.max(workspace.scrollHeight, workspace.clientHeight),
  };

  const nextLines: MappingLine[] = [];
  draftBinds.value.forEach((bind, propertyId) => {
    if (!bind) return;
    const source = anchorCenter(resolveSourceSelector(bind));
    const target = anchorCenter(propAnchorId(propertyId));
    if (!source || !target) return;
    nextLines.push({
      id: propertyId,
      path: buildCurve(source.x, source.y, target.x, target.y),
      color: colorForTable(bind.databaseId, bind.tableId),
    });
  });
  visibleLines.value = nextLines;
}

function scheduleLineRefresh(): void {
  if (lineRefreshRaf.value !== null) return;
  lineRefreshRaf.value = window.requestAnimationFrame(() => {
    lineRefreshRaf.value = null;
    refreshLines();
  });
}

function startDrag(databaseId: string, tableId: string, fieldId: string, event: PointerEvent): void {
  const start = pointInWorkspace(event.clientX, event.clientY);
  if (!start) return;
  selectedLineId.value = "";
  dragState.value = {
    databaseId,
    tableId,
    fieldId,
    startX: start.x,
    startY: start.y,
    currentX: start.x,
    currentY: start.y,
  };
  window.addEventListener("pointermove", onDragMove);
  window.addEventListener("pointerup", onDragEnd, true);
}

function onDragMove(event: PointerEvent): void {
  if (!dragState.value) return;
  const point = pointInWorkspace(event.clientX, event.clientY);
  if (!point) return;
  dragState.value = {
    ...dragState.value,
    currentX: point.x,
    currentY: point.y,
  };
}

function clearDragListeners(): void {
  window.removeEventListener("pointermove", onDragMove);
  window.removeEventListener("pointerup", onDragEnd, true);
}

function onDragEnd(event: PointerEvent): void {
  const drag = dragState.value;
  clearDragListeners();
  dragState.value = null;
  if (!drag) return;

  const target = event.target;
  if (!(target instanceof Element)) return;

  const anchor = target.closest("[id^='prop-anchor-']");
  const row = target.closest("[id^='prop-row-']");
  const anchorMatch = anchor instanceof HTMLElement ? anchor.id.match(/^prop-anchor-(.+)$/) : null;
  const rowMatch = row instanceof HTMLElement ? row.id.match(/^prop-row-(.+)$/) : null;
  const propertyId = anchorMatch?.[1] ?? rowMatch?.[1] ?? "";
  if (!propertyId) return;

  const bind = resolveBind(drag.databaseId, drag.tableId, drag.fieldId);
  if (!bind) return;

  const next = new Map(draftBinds.value);
  next.forEach((value, key) => {
    if (value && value.databaseId === bind.databaseId && value.tableId === bind.tableId && value.fieldId === bind.fieldId && key !== propertyId) {
      next.set(key, null);
    }
  });
  next.set(propertyId, bind);
  draftBinds.value = next;
  selectedLineId.value = propertyId;
  void nextTick(() => refreshLines());
}

function removeSelectedLine(): void {
  if (!selectedLineId.value) return;
  const next = new Map(draftBinds.value);
  next.set(selectedLineId.value, null);
  draftBinds.value = next;
  selectedLineId.value = "";
  void nextTick(() => refreshLines());
}

/** @description 撤销当前弹窗内全部未提交的数据源关联与外键操作。 */
function undoAllOperations(): void {
  if (loading.value || !pendingSubmitCount.value) return;
  draftBinds.value = new Map(savedBinds.value);
  replaceForeignKeyRecord(childForeignKeyByGroup, { ...savedChildForeignKeyByGroup });
  selectedLineId.value = "";
  hoveredLineId.value = "";
  void nextTick(() => refreshLines());
}

function handleKeydown(event: KeyboardEvent): void {
  if (!props.modelValue || loading.value) return;
  if (event.key !== "Delete" && event.key !== "Backspace") return;
  const target = event.target as HTMLElement | null;
  if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
  removeSelectedLine();
}

function sameBind(left: OntologyPropertyDataSourceBind | null, right: OntologyPropertyDataSourceBind | null): boolean {
  if (!left && !right) return true;
  if (!left || !right) return false;
  return left.databaseId === right.databaseId && left.tableId === right.tableId && left.fieldId === right.fieldId;
}

function handleConfirm(): void {
  if (loading.value || !pendingSubmitCount.value) return;
  const payloads: PropertyDataSourceBindPayload[] = [];
  props.properties.forEach((property) => {
    const nextBind = draftBinds.value.get(property.id) ?? null;
    const savedBind = savedBinds.value.get(property.id) ?? null;
    if (sameBind(savedBind, nextBind)) return;
    payloads.push({ id: property.id, dataSource: nextBind });
  });
  const storageGroupRelations: BatchUpdateStorageGroupRelation[] = [];
  for (const group of boundChildStorageGroups.value) {
    const childColumnName = (childForeignKeyByGroup[group.storageGroup] ?? "").trim();
    if (!childColumnName) {
      ElMessage.warning(`请为子表存储分组「${group.storageGroup}」选择外键列`);
      return;
    }
    storageGroupRelations.push({ storageGroup: group.storageGroup, childColumnName });
  }
  loading.value = true;
  emit("submit", { propertyPayloads: payloads, storageGroupRelations });
}

defineExpose({
  /** @description 将当前草稿标记为已由后端保存，并恢复可操作状态。 */
  completeSubmit() {
    savedBinds.value = new Map(draftBinds.value);
    snapshotSavedChildForeignKeys();
    loading.value = false;
  },
  /** @description 用父组件重新查询到的服务端数据重置映射基线并刷新连线。 */
  syncServerMappings() {
    initDraftBinds();
    selectedLineId.value = "";
    hoveredLineId.value = "";
    manualSelectedTable.value = "";
    manualSelectedField.value = "";
    manualSelectedProperty.value = "";
    selectedTableKeys.value = [
      ...new Set(
        props.properties.flatMap((property) => (property.dataSource ? [manualTableKey(property.dataSource.databaseId, property.dataSource.tableId)] : [])),
      ),
    ];
    void nextTick(() => {
      refreshLines();
      window.setTimeout(() => refreshLines(), 50);
    });
  },
  /** @description 设置批量提交加载状态。 */
  setLoading(value: boolean) {
    loading.value = value;
  },
});

watch(
  () => props.modelValue,
  (visible) => {
    if (!visible) {
      loading.value = false;
      selectedLineId.value = "";
      hoveredLineId.value = "";
      dragState.value = null;
      manualSelectedTable.value = "";
      manualSelectedField.value = "";
      manualSelectedProperty.value = "";
      clearDragListeners();
      return;
    }
    collapsedIds.value = new Set();
    initDraftBinds();
    selectedTableKeys.value = [
      ...new Set(
        props.properties.flatMap((property) => (property.dataSource ? [manualTableKey(property.dataSource.databaseId, property.dataSource.tableId)] : [])),
      ),
    ];
    void nextTick(() => {
      refreshLines();
      window.setTimeout(() => refreshLines(), 50);
    });
  },
);

onMounted(() => {
  window.addEventListener("keydown", handleKeydown);
  window.addEventListener("resize", scheduleLineRefresh);
});

onBeforeUnmount(() => {
  window.removeEventListener("keydown", handleKeydown);
  window.removeEventListener("resize", scheduleLineRefresh);
  clearDragListeners();
  if (lineRefreshRaf.value !== null) {
    window.cancelAnimationFrame(lineRefreshRaf.value);
  }
});
</script>

<style lang="scss" scoped>
.property-datasource-mapping-dialog__body {
  display: flex;
  flex-direction: column;
  gap: 12px;
  height: 100%;
  min-height: 0;
}

.mapping-toolbar {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  padding: 12px;
  border: 1px solid var(--aircas-color-border);
  border-radius: 8px;
  background: var(--aircas-color-panel-background);
}
.mapping-toolbar__inputs {
  display: flex;
  align-items: flex-end;
  flex-wrap: wrap;
  flex: 1;
  gap: 10px;
}
.mapping-toolbar__source-group,
.mapping-toolbar__mapping-group {
  display: flex;
  align-items: flex-end;
  flex-wrap: wrap;
  gap: 10px;
  margin-left: 2px;
  padding: 8px;
  border-radius: 6px;
}
.mapping-toolbar__source-group {
  background: var(--aircas-color-section-header);
}
.mapping-toolbar__mapping-group {
  background: var(--aircas-color-section-header);
}
.mapping-toolbar__source-group label,
.mapping-toolbar__mapping-group label {
  display: flex;
  flex-direction: column;
  gap: 6px;
  color: var(--aircas-color-text-secondary);
  font-size: 12px;
}
.mapping-toolbar__source-group label {
  width: 210px;
}
.mapping-toolbar__mapping-group label {
  width: 170px;
}
.mapping-toolbar__inputs > label {
  display: flex;
  flex-direction: column;
  gap: 6px;
  width: 170px;
  min-width: 0;
  color: var(--aircas-color-text-secondary);
  font-size: 12px;
}
.mapping-toolbar__inputs label :deep(.el-select) {
  width: 100%;
}
.mapping-toolbar__inputs > label:first-child {
  width: 210px;
}
.mapping-toolbar__connection {
  align-self: flex-end;
  height: 32px;
  color: var(--aircas-color-primary);
  font-size: 24px;
  line-height: 32px;
}
.mapping-toolbar__actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}
.mapping-toolbar__error {
  flex-basis: 100%;
  margin: 0;
  color: var(--aircas-color-danger);
  font-size: 12px;
}
.mapping-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 280px;
  gap: 12px;
  min-height: 0;
  flex: 1;
}
.mapping-layout--saving {
  pointer-events: none;
}
.mapping-pending {
  display: flex;
  flex-direction: column;
  min-height: 0;
  padding: 14px;
  border: 1px solid var(--aircas-color-border);
  border-radius: 8px;
  background: var(--aircas-color-panel-background);
}
.mapping-pending header {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  color: var(--aircas-color-text-primary);
}
.mapping-pending header span {
  font-size: 12px;
  color: var(--aircas-color-primary);
}
.mapping-pending__hint {
  font-size: 12px;
  line-height: 1.6;
  color: var(--aircas-color-text-secondary);
}
.mapping-pending__list {
  flex: 1;
  min-height: 0;
  overflow: auto;
}
.mapping-pending__item {
  display: flex;
  gap: 10px;
  padding: 12px 0;
  border-bottom: 1px solid var(--aircas-color-border-light);
  color: var(--aircas-color-text-secondary);
  font-size: 13px;
  overflow-wrap: anywhere;
}
.mapping-pending__item b {
  color: var(--aircas-color-success);
  font-size: 18px;
}
.mapping-pending__item.is-remove b {
  color: var(--aircas-color-warning);
}
.mapping-pending__item.is-foreign-key b {
  color: var(--aircas-color-primary);
}
.mapping-pending__item > span {
  flex: 1;
  min-width: 0;
}
.mapping-pending__undo {
  flex-shrink: 0;
  align-self: flex-start;
  width: 24px;
  height: 24px;
  padding: 0;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: var(--aircas-color-text-secondary);
  font-size: 20px;
  cursor: pointer;
}
.mapping-pending__undo:hover,
.mapping-pending__undo:focus-visible {
  color: var(--aircas-color-primary);
  background: var(--aircas-color-effect-primary-soft);
}
.mapping-pending__footer {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding-top: 12px;
  color: var(--aircas-color-text-secondary);
  font-size: 13px;
}
.mapping-pending__footer-actions {
  display: flex;
  gap: 8px;
}

.property-datasource-mapping-dialog__workspace-container {
  position: relative;
  display: flex;
  min-width: 0;
  min-height: 0;
}

.property-datasource-mapping-dialog__workspace {
  position: relative;
  min-height: 0;
  flex: 1;
  overflow: auto;
  border: 1px solid var(--aircas-color-border);
  border-radius: 8px;
  background:
    radial-gradient(circle at 18% 0, var(--aircas-color-effect-primary-soft), transparent 42%),
    radial-gradient(circle at 82% 12%, var(--aircas-color-effect-purple-soft), transparent 36%),
    linear-gradient(160deg, var(--aircas-color-panel-background), var(--aircas-color-panel-background-deep));
}

.property-datasource-mapping-dialog__panels {
  position: relative;
  display: grid;
  grid-template-columns: minmax(280px, 360px) minmax(320px, 380px);
  justify-content: space-between;
  gap: 80px;
  align-items: start;
  min-width: 720px;
  padding: 16px;
}

.property-datasource-mapping-dialog__source,
.property-datasource-mapping-dialog__target {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.property-datasource-mapping-dialog__source {
  gap: 12px;
}

.property-datasource-mapping-dialog__target {
  gap: 12px;
}

.property-datasource-mapping-dialog__svg {
  position: absolute;
  top: 0;
  left: 0;
  z-index: 2;
  overflow: visible;
  pointer-events: none;
}

.mind-children-fields {
  min-width: 220px;
}

.mind-node {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  position: relative;
  min-height: 34px;
  margin: 4px 0;
  padding: 6px 10px;
  border: 1px solid var(--aircas-color-border);
  border-radius: 8px;
  background: var(--aircas-color-card-background);
  box-shadow: inset 0 0 12px var(--aircas-color-border-light);
}

.mind-node-has-maps {
  border-color: var(--aircas-color-primary);
  box-shadow: 0 0 10px var(--aircas-color-effect-primary-soft);
}

.mind-node__map-count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 18px;
  height: 18px;
  padding: 0 4px;
  border-radius: 9px;
  color: var(--aircas-color-text-primary);
  background: var(--aircas-color-category-blue);
  font-size: 11px;
  font-weight: 700;
}

.mapping-anchor-parent {
  margin-left: 2px;
  cursor: default;
  pointer-events: none;
}

.mind-node-table {
  max-width: 100%;
  flex-wrap: wrap;
  border-color: var(--aircas-color-primary);
}

.mind-node__foreign-key {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-left: auto;
  color: var(--aircas-color-text-secondary);
  font-size: 12px;
}

.mind-node__foreign-key > span {
  flex: none;
  white-space: nowrap;
}

.mind-node__foreign-key :deep(.el-select) {
  width: 160px;
}

.mapping-line {
  pointer-events: stroke;
  cursor: pointer;
  stroke-width: 2;
  opacity: 1;
  transition:
    opacity 0.15s ease,
    stroke-width 0.15s ease;
}

.mapping-line-dimmed {
  opacity: 0.16;
  stroke-width: 1.5;
}

.mapping-line-active {
  opacity: 1;
  stroke-width: 3;
}

.mapping-line-preview {
  pointer-events: none;
  stroke: var(--aircas-color-category-blue);
  stroke-dasharray: 6 4;
}

.mind-node__toggle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  padding: 0;
  border: 1px solid var(--aircas-color-border);
  border-radius: 4px;
  color: var(--aircas-color-primary);
  background: var(--aircas-color-panel-background-deep);
  font-size: 12px;
  line-height: 1;
  font-family: inherit;
  cursor: pointer;
}

.mind-node__toggle:hover {
  border-color: var(--aircas-color-primary);
  background: var(--aircas-color-effect-primary-soft);
}

.mind-node__badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 22px;
  height: 22px;
  padding: 0 4px;
  border-radius: 4px;
  color: var(--aircas-color-text-primary);
  background: var(--aircas-color-effect-blue-fill);
  font-size: 11px;
  font-weight: 700;
  white-space: nowrap;
}

.mind-node strong {
  flex-shrink: 0;
  max-width: 55%;
  overflow: hidden;
  color: var(--aircas-color-text-primary);
  font-size: 13px;
  font-weight: 650;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.mind-node__description {
  min-width: 0;
  overflow: hidden;
  color: var(--aircas-color-text-secondary);
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.field-list,
.property-list {
  overflow: hidden;
  border: 1px solid var(--aircas-color-border);
  border-radius: 8px;
  background: var(--aircas-color-card-background);
}

.field-list__header,
.field-list__row {
  display: grid;
  grid-template-columns: 1.2fr 0.9fr 1.1fr 20px;
  gap: 8px;
  align-items: center;
  min-height: 34px;
  padding: 6px 10px;
}

.property-list__header,
.property-list__row {
  display: grid;
  grid-template-columns: 20px 1.1fr 1.2fr 0.9fr;
  gap: 8px;
  align-items: center;
  min-height: 34px;
  padding: 6px 10px;
}

.field-list__header,
.property-list__header {
  border-bottom: 1px solid var(--aircas-color-border-light);
  background: var(--aircas-color-section-header);
  color: var(--aircas-color-text-secondary);
  font-size: 12px;
  font-weight: 650;
}

.field-list__row,
.property-list__row {
  border-top: 1px solid var(--aircas-color-border-light);
  color: var(--aircas-color-text-primary);
  font-size: 12px;
}

.field-list__row span,
.property-list__row span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.field-list__row-mapped,
.property-list__row-mapped {
  background: var(--aircas-color-effect-primary-soft);
}

.field-list__empty,
.property-list__empty {
  padding: 16px 12px;
  color: var(--aircas-color-text-secondary);
  font-size: 12px;
  text-align: center;
}

.mapping-anchor {
  position: relative;
  z-index: 3;
  width: 12px;
  height: 12px;
  padding: 0;
  border: 1px solid var(--aircas-color-primary);
  border-radius: 50%;
  background: var(--aircas-color-category-blue);
  cursor: crosshair;
}

.mapping-anchor:hover {
  box-shadow: 0 0 8px var(--aircas-color-effect-primary-shadow);
}

.field-list__anchor-col,
.property-list__anchor-col {
  width: 12px;
}

:global(.property-datasource-mapping-dialog.el-dialog) {
  margin: 2vh auto !important;
  height: 96vh;
  max-height: 96vh;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  border: 1px solid var(--aircas-color-effect-primary-border);
  border-radius: 10px;
  background: linear-gradient(160deg, var(--aircas-color-panel-background), var(--aircas-color-panel-background-deep));
  box-shadow: 0 0 28px var(--aircas-color-effect-blue-soft);
  overflow: hidden;
}

:global(.property-datasource-mapping-dialog .el-dialog__header) {
  flex-shrink: 0;
  margin: 0;
  padding: 16px 20px 12px;
}

:global(.property-datasource-mapping-dialog .el-dialog__title) {
  font-size: 16px;
  font-weight: 650;
}

:global(.property-datasource-mapping-dialog .el-dialog__body) {
  flex: 1;
  min-height: 0;
  overflow: hidden;
  padding: 12px 16px;
}

:global(.property-datasource-mapping-dialog .el-dialog__footer) {
  padding: 12px 20px 16px;
}
</style>
