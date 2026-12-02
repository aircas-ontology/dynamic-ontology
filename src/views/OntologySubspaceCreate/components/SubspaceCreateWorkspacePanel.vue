<template>
  <main class="subspace-create-workspace" aria-label="子空间创建内容">
    <header class="subspace-create-workspace__header subspace-create-workspace__panel">
      <el-button class="aircas-button" @click="emit('back')">返回</el-button>
      <span>对象空间：{{ parentSpaceName }}</span>
      <div class="subspace-create-workspace__header-actions">
        <el-button v-if="currentStepIndex > 0" class="aircas-button" @click="emit('previous')">上一步</el-button>
        <el-button
          v-if="currentStepIndex < flowSteps.length - 1"
          class="aircas-button"
          type="primary"
          data-onboarding="subspace-create-next"
          @click="emit('next')"
          >下一步</el-button
        >
        <el-button v-else class="aircas-button" type="primary" :loading="creating" data-onboarding="subspace-create-create" @click="emit('create')"
          >创建</el-button
        >
      </div>
    </header>

    <el-form class="aircas-form subspace-create-workspace__form" label-position="left" label-width="88px">
      <el-form-item label="主题名称">
        <el-input :model-value="spaceName" class="aircas-input" ariaLabel="主题名称" @update:model-value="emit('update:spaceName', String($event ?? ''))" />
      </el-form-item>
      <el-form-item label="API 名称">
        <el-input :model-value="apiName" class="aircas-input" ariaLabel="API 名称" @update:model-value="emit('update:apiName', String($event ?? ''))" />
        <ApiNameSuggestHint :api-name="suggestedApiName" :truncated="apiNameSuggestTruncated" @apply="applySuggestedApiName" />
      </el-form-item>
    </el-form>

    <ol class="subspace-create-workspace__steps subspace-create-workspace__panel" aria-label="子空间创建步骤">
      <li
        v-for="(step, index) in flowSteps"
        :key="step"
        :class="`is-${resolveStepStatus(index)}`"
        :aria-current="resolveStepStatus(index) === 'process' ? 'step' : undefined"
      >
        <span class="subspace-create-workspace__step-index" aria-hidden="true"></span>
        {{ step }}
        <i v-if="index < flowSteps.length - 1" class="subspace-create-workspace__step-arrow" aria-hidden="true"></i>
      </li>
    </ol>

    <section class="subspace-create-workspace__empty subspace-create-workspace__panel" aria-live="polite">
      <header class="subspace-create-workspace__empty-header">
        <div>
          <h2>{{ stepPanelCopy.title }}</h2>
          <p>{{ stepPanelCopy.description }}</p>
        </div>
        <div v-if="currentStepIndex === 2" class="subspace-create-workspace__property-actions">
          <el-button class="aircas-button" size="small" @click="emit('selectAllProperties')">全选属性</el-button>
          <el-button class="aircas-button" size="small" @click="emit('clearProperties')">取消全选</el-button>
        </div>
        <strong v-else>{{ stepPanelCopy.summary }}</strong>
      </header>
      <div v-if="currentStepIndex === 0 && selectedObjects.length" class="subspace-create-workspace__cards" data-onboarding="subspace-create-selected-cards">
        <article v-for="item in selectedObjects" :key="item.id" class="subspace-create-workspace__card" :aria-label="`${item.label}，${item.apiName}`">
          <el-icon class="subspace-create-workspace__card-icon"><Ship /></el-icon>
          <div class="subspace-create-workspace__card-body">
            <strong :title="item.label">{{ item.label }}</strong>
            <small :title="item.apiName">{{ item.apiName }}</small>
          </div>
        </article>
      </div>
      <div v-else-if="currentStepIndex === 1 && instanceLoadStatus === 'loading'" class="subspace-create-workspace__state" role="status">正在加载对象实例…</div>
      <div v-else-if="currentStepIndex === 1 && instanceLoadStatus === 'error' && !instanceGroups.length" class="subspace-create-workspace__state" role="alert">
        <span>{{ instanceLoadError }}</span>
        <el-button class="aircas-button" @click="retryInstanceLoading">重试</el-button>
      </div>
      <SubspaceCreateInstancePanel
        v-else-if="currentStepIndex === 1 && instanceGroups.length"
        data-onboarding="subspace-create-instance-panel"
        :instance-groups="instanceGroups"
        :selected-instance-ids="selectedInstanceIds"
        @update:selected-instance-ids="emit('update:selectedInstanceIds', $event)"
        @update:keyword-draft="handleInstanceKeywordDraft"
        @search="handleInstanceSearch"
        @reset-search="handleInstanceResetSearch"
        @page-change="handleInstancePageChange"
        @page-size-change="handleInstancePageSizeChange"
        @retry="handleInstanceRetry"
      />
      <div v-if="currentStepIndex === 1 && propertyLoadStatus === 'error'" class="subspace-create-workspace__state" role="alert">
        <span>{{ propertyLoadError }}</span>
        <el-button class="aircas-button" @click="emit('property-retry')">重试属性查询</el-button>
      </div>
      <div v-else-if="currentStepIndex === 2 && propertyLoadStatus === 'loading'" class="subspace-create-workspace__state" role="status">正在加载对象属性…</div>
      <div v-else-if="currentStepIndex === 2 && propertyLoadStatus === 'error'" class="subspace-create-workspace__state" role="alert">
        <span>{{ propertyLoadError }}</span>
        <el-button class="aircas-button" @click="emit('property-retry')">重试</el-button>
      </div>
      <div
        v-else-if="currentStepIndex === 2 && propertyGroups.some((group) => group.properties.length)"
        class="subspace-create-workspace__properties"
        data-onboarding="subspace-create-property-panel"
      >
        <section v-for="group in propertyGroups" :key="group.objectId" class="subspace-create-workspace__property-group">
          <header class="subspace-create-workspace__property-group-header">
            <div class="subspace-create-workspace__property-group-title">
              <button
                type="button"
                class="subspace-create-workspace__property-group-toggle"
                :aria-expanded="isPropertyGroupExpanded(group.objectId)"
                :aria-label="`${isPropertyGroupExpanded(group.objectId) ? '折叠' : '展开'} ${group.objectLabel}`"
                @click="togglePropertyGroupCollapse(group.objectId)"
              >
                <el-icon>
                  <ArrowDown v-if="isPropertyGroupExpanded(group.objectId)" />
                  <ArrowRight v-else />
                </el-icon>
              </button>
              <strong>{{ group.objectLabel }}</strong>
              <span>{{ countSelectedObjectProperties(group.objectId) }} / {{ group.properties.length }} 个属性</span>
            </div>
            <el-button class="aircas-button" size="small" @click="selectObjectProperties(group.objectId)">全选</el-button>
          </header>
          <el-table
            v-show="isPropertyGroupExpanded(group.objectId)"
            class="aircas-table aircas-table--flat subspace-create-workspace__property-table"
            :data="group.properties"
            row-key="id"
            stripe
          >
            <el-table-column label="选择" width="72">
              <template v-slot:default="{ row }">
                <el-checkbox
                  class="aircas-checkbox"
                  :model-value="isObjectPropertySelected(row)"
                  ariaLabel="选择属性"
                  @change="toggleObjectProperty(row, $event)"
                />
              </template>
            </el-table-column>
            <el-table-column label="属性名称" min-width="180">
              <template v-slot:default="{ row }">
                <div class="subspace-create-workspace__property-name">
                  <strong>{{ readObjectProperty(row).displayName }}</strong>
                  <small>{{ readObjectProperty(row).apiName }}</small>
                </div>
              </template>
            </el-table-column>
            <el-table-column label="数据类型" width="140">
              <template v-slot:default="{ row }">
                <el-tag class="aircas-tag" size="small">{{ readObjectProperty(row).dataType }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="筛选条件" min-width="280">
              <template v-slot:default="{ row }">
                <el-date-picker
                  v-if="resolvePropertyFilterKind(row) === 'dateRange' || resolvePropertyFilterKind(row) === 'dateTimeRange'"
                  :model-value="readPropertyDateRange(row)"
                  class="aircas-input subspace-create-workspace__property-filter"
                  popper-class="aircas-picker"
                  :type="resolvePropertyFilterKind(row) === 'dateTimeRange' ? 'datetimerange' : 'daterange'"
                  :value-format="resolvePropertyFilterKind(row) === 'dateTimeRange' ? 'YYYY-MM-DD HH:mm:ss' : 'YYYY-MM-DD'"
                  range-separator="至"
                  start-placeholder="开始时间"
                  end-placeholder="结束时间"
                  @update:model-value="updatePropertyDateRange(row, $event)"
                />
                <div v-else-if="resolvePropertyFilterKind(row) === 'numberRange'" class="subspace-create-workspace__number-range">
                  <el-input-number
                    :model-value="readPropertyFilterNumberRangeValue(row, 0)"
                    class="subspace-create-workspace__property-filter"
                    controls-position="right"
                    placeholder="最小值"
                    ariaLabel="最小值"
                    @update:model-value="updatePropertyFilterNumberRange(row, 0, $event)"
                  />
                  <span>至</span>
                  <el-input-number
                    :model-value="readPropertyFilterNumberRangeValue(row, 1)"
                    class="subspace-create-workspace__property-filter"
                    controls-position="right"
                    placeholder="最大值"
                    ariaLabel="最大值"
                    @update:model-value="updatePropertyFilterNumberRange(row, 1, $event)"
                  />
                </div>
                <el-select
                  v-else-if="resolvePropertyFilterKind(row) === 'boolean'"
                  :model-value="readPropertyFilterBoolean(row)"
                  class="aircas-select subspace-create-workspace__property-filter"
                  popper-class="aircas-select-popper"
                  clearable
                  placeholder="请选择"
                  @update:model-value="updatePropertyFilterBoolean(row, $event)"
                >
                  <el-option label="是" :value="true" />
                  <el-option label="否" :value="false" />
                </el-select>
                <el-input
                  v-else
                  :model-value="readPropertyFilterText(row)"
                  class="aircas-input subspace-create-workspace__property-filter"
                  clearable
                  placeholder="请输入筛选内容"
                  ariaLabel="筛选条件"
                  @update:model-value="updatePropertyFilterText(row, String($event ?? ''))"
                />
              </template>
            </el-table-column>
          </el-table>
        </section>
      </div>
      <div v-else-if="currentStepIndex === 3 && relationLoadStatus === 'loading'" class="subspace-create-workspace__state" role="status">
        正在加载父空间关系…
      </div>
      <div v-else-if="currentStepIndex === 3 && relationLoadStatus === 'error'" class="subspace-create-workspace__state" role="alert">
        <span>{{ relationLoadError }}</span>
        <el-button class="aircas-button" @click="emit('relation-retry')">重试</el-button>
      </div>
      <el-table
        v-else-if="currentStepIndex === 3 && relationRows.length"
        ref="relationTableRef"
        data-onboarding="subspace-create-relation-panel"
        class="aircas-table aircas-table--flat subspace-create-workspace__table"
        :data="relationRows"
        row-key="id"
        stripe
        height="100%"
        @selection-change="syncSelectedRelationRows"
      >
        <el-table-column type="selection" width="48" reserve-selection />
        <el-table-column prop="displayName" label="关系名称" min-width="180" show-overflow-tooltip />
        <el-table-column prop="sourceLabel" label="源对象" min-width="220" show-overflow-tooltip />
        <el-table-column prop="targetLabel" label="目标对象" min-width="220" show-overflow-tooltip />
      </el-table>
      <SubspaceCreateFunctionPanel
        v-else-if="currentStepIndex === 4"
        :rows="functionRows"
        :selected-function-apis="selectedFunctionApis"
        :load-status="functionLoadStatus"
        :load-error="functionLoadError"
        :page="functionPage"
        :page-size="functionPageSize"
        :total="functionTotal"
        @update:selected-function-apis="emit('update:selectedFunctionApis', $event)"
        @page-change="emit('function-page-change', $event)"
        @page-size-change="emit('function-page-size-change', $event)"
        @retry="emit('function-retry')"
      />
      <SubspaceCreateActionPanel
        v-else-if="currentStepIndex === 5"
        :rows="actionRows"
        :selected-action-ids="selectedActionIds"
        :load-status="actionLoadStatus"
        :load-error="actionLoadError"
        @update:selected-action-ids="emit('update:selectedActionIds', $event)"
        @retry="emit('action-retry')"
      />
      <SubspaceCreateActionTreePanel
        v-else-if="currentStepIndex === 6"
        :rows="actionTreeRows"
        :selected-action-tree-ids="selectedActionTreeIds"
        :load-status="actionTreeLoadStatus"
        :load-error="actionTreeLoadError"
        @update:selected-action-tree-ids="emit('update:selectedActionTreeIds', $event)"
        @retry="emit('action-tree-retry')"
      />
      <el-empty
        v-else-if="shouldShowStepEmpty()"
        class="aircas-empty"
        :data-onboarding="currentStepIndex === 3 ? 'subspace-create-relation-panel' : undefined"
        :description="resolveEmptyDescription()"
      />
    </section>
  </main>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from "vue";
import { ArrowDown, ArrowRight, Ship } from "@element-plus/icons-vue";
import type { CheckboxValueType, TableInstance } from "element-plus";
import type { SubspaceCreateObjectProperty, SubspaceCreateObjectPropertyGroup } from "../utils/mapSubspaceCreateObjectProperty";
import { resolveSubspaceCreatePropertyFilterKind } from "../utils/resolveSubspaceCreatePropertyFilterKind";
import type { SubspaceCreatePropertyFilterKind } from "../utils/resolveSubspaceCreatePropertyFilterKind";
import SubspaceCreateInstancePanel from "./SubspaceCreateInstancePanel.vue";
import SubspaceCreateFunctionPanel from "./SubspaceCreateFunctionPanel.vue";
import SubspaceCreateActionPanel from "./SubspaceCreateActionPanel.vue";
import SubspaceCreateActionTreePanel from "./SubspaceCreateActionTreePanel.vue";
import type { SubspaceCreateInstanceGroup } from "../utils/mapSubspaceCreateSelectedInstance";
import type { SubspaceCreateSelectedRelation } from "../utils/mapSubspaceCreateSelectedRelation";
import type { SubspaceCreateSelectedObject } from "../utils/mapSubspaceCreateSelectedObject";
import type { SubspaceCreatePropertyFilterState } from "../utils/mapSubspaceCreateRequest";
import type { GetOntologyActionSelectableItem, GetOntologyActionTreesReferencingItem, GetOntologyFunctionListItem } from "@/types";
import ApiNameSuggestHint from "@/components/ApiNameSuggestHint/ApiNameSuggestHint.vue";
import { useApiNameSuggest } from "@/composables/shared/useApiNameSuggest";

const props = defineProps<{
  spaceName: string;
  apiName: string;
  parentSpaceName: string;
  selectedCount: number;
  selectedObjects: SubspaceCreateSelectedObject[];
  currentStepIndex: number;
  instanceGroups: SubspaceCreateInstanceGroup[];
  instanceLoadStatus: "idle" | "loading" | "success" | "empty" | "error";
  instanceLoadError: string;
  selectedInstanceIds: string[];
  propertyGroups: SubspaceCreateObjectPropertyGroup[];
  propertyLoadStatus: "idle" | "loading" | "success" | "empty" | "error";
  propertyLoadError: string;
  selectedPropertyIds: string[];
  propertyFilters: Record<string, SubspaceCreatePropertyFilterState>;
  relationRows: SubspaceCreateSelectedRelation[];
  selectedRelationIds: string[];
  relationLoadStatus: "idle" | "loading" | "success" | "empty" | "error";
  relationLoadError: string;
  functionRows: GetOntologyFunctionListItem[];
  selectedFunctionApis: string[];
  functionLoadStatus: "idle" | "loading" | "success" | "empty" | "error";
  functionLoadError: string;
  functionPage: number;
  functionPageSize: number;
  functionTotal: number;
  actionRows: GetOntologyActionSelectableItem[];
  selectedActionIds: number[];
  actionLoadStatus: "idle" | "loading" | "success" | "empty" | "error";
  actionLoadError: string;
  actionTreeRows: GetOntologyActionTreesReferencingItem[];
  selectedActionTreeIds: number[];
  actionTreeLoadStatus: "idle" | "loading" | "success" | "empty" | "error";
  actionTreeLoadError: string;
  creating: boolean;
}>();

const emit = defineEmits<{
  "update:spaceName": [value: string];
  "update:apiName": [value: string];
  "update:selectedInstanceIds": [value: string[]];
  "update:selectedRelationIds": [value: string[]];
  "update:selectedFunctionApis": [value: string[]];
  "update:selectedActionIds": [value: number[]];
  "update:selectedActionTreeIds": [value: number[]];
  "instance-page-change": [objectId: string, page: number];
  "instance-page-size-change": [objectId: string, pageSize: number];
  "instance-retry": [objectId: string];
  "instance-keyword-draft": [objectId: string, keywordDraft: string];
  "instance-search": [objectId: string];
  "instance-reset-search": [objectId: string];
  selectObjectProperties: [objectId: string];
  selectAllProperties: [];
  clearProperties: [];
  toggleProperty: [propertyId: string, checked: boolean];
  "property-retry": [];
  "relation-retry": [];
  "function-page-change": [page: number];
  "function-page-size-change": [pageSize: number];
  "function-retry": [];
  "action-retry": [];
  "action-tree-retry": [];
  "update:propertyFilters": [value: Record<string, SubspaceCreatePropertyFilterState>];
  back: [];
  previous: [];
  next: [];
  create: [];
}>();

const {
  suggestedApiName,
  truncated: apiNameSuggestTruncated,
  scheduleApiNameSuggest,
  resetApiNameSuggest,
} = useApiNameSuggest({
  kind: "SPACE",
});

/**
 * @description 将建议的 apiName 回写到父组件。
 * @param value 建议值。
 */
function applySuggestedApiName(value: string): void {
  emit("update:apiName", value);
}

watch(
  () => props.spaceName,
  (spaceName) => {
    scheduleApiNameSuggest(spaceName);
  },
  { immediate: true },
);

watch(
  () => props.apiName,
  () => {
    if (!props.spaceName.trim()) resetApiNameSuggest();
  },
);

const flowSteps = ["选择对象", "选择实例", "配置属性", "配置关系", "选择函数", "选择行为", "选择行为树"];
const relationTableRef = ref<TableInstance>();
let isApplyingRelationSelection = false;
const stepPanelCopy = computed(() => resolveStepPanelCopy());
const propertyFilters = ref<Record<string, SubspaceCreatePropertyFilterState>>({ ...props.propertyFilters });
const collapsedPropertyObjectIds = ref<Set<string>>(new Set());

watch(propertyFilters, (filters) => emit("update:propertyFilters", filters), { deep: true });

watch(
  () => props.propertyGroups.map((group) => group.objectId),
  (objectIds) => {
    const validIds = new Set(objectIds);
    const next = new Set<string>();
    collapsedPropertyObjectIds.value.forEach((objectId) => {
      if (validIds.has(objectId)) next.add(objectId);
    });
    collapsedPropertyObjectIds.value = next;
  },
);

/**
 * @description 判断对象属性卡片是否展开。
 * @param objectId 对象标识。
 * @returns 未折叠时为 true。
 */
function isPropertyGroupExpanded(objectId: string): boolean {
  return !collapsedPropertyObjectIds.value.has(objectId);
}

/**
 * @description 切换对象属性卡片的展开或折叠状态。
 * @param objectId 对象标识。
 */
function togglePropertyGroupCollapse(objectId: string): void {
  const next = new Set(collapsedPropertyObjectIds.value);
  if (next.has(objectId)) next.delete(objectId);
  else next.add(objectId);
  collapsedPropertyObjectIds.value = next;
}

/** @description 转发对象实例分页变化。 @param objectId 对象标识。 @param page 目标页码。 */
function handleInstancePageChange(objectId: string, page: number) {
  emit("instance-page-change", objectId, page);
}

/** @description 转发对象实例每页条数变化。 @param objectId 对象标识。 @param pageSize 每页条数。 */
function handleInstancePageSizeChange(objectId: string, pageSize: number) {
  emit("instance-page-size-change", objectId, pageSize);
}

/** @description 转发对象实例重试操作。 @param objectId 对象标识。 */
function handleInstanceRetry(objectId: string) {
  emit("instance-retry", objectId);
}

/** @description 转发对象实例搜索草稿。 @param objectId 对象标识。 @param keywordDraft 搜索草稿。 */
function handleInstanceKeywordDraft(objectId: string, keywordDraft: string) {
  emit("instance-keyword-draft", objectId, keywordDraft);
}

/** @description 转发对象实例关键字查询。 @param objectId 对象标识。 */
function handleInstanceSearch(objectId: string) {
  emit("instance-search", objectId);
}

/** @description 转发对象实例搜索重置。 @param objectId 对象标识。 */
function handleInstanceResetSearch(objectId: string) {
  emit("instance-reset-search", objectId);
}

/**
 * @description 按当前进行步骤计算节点状态：已完成、进行中或等待。
 * @param index 步骤序号，从 0 起。
 * @returns 步骤状态。
 */
function resolveStepStatus(index: number) {
  if (index < props.currentStepIndex) {
    return "finish";
  }
  if (index === props.currentStepIndex) {
    return "process";
  }
  return "wait";
}

/**
 * @description 按当前步骤返回标题、说明和数量文案。
 * @returns 步骤内容区文案。
 */
function resolveStepPanelCopy() {
  if (props.currentStepIndex <= 0) {
    return {
      title: "第一步：选择对象",
      description: "请先在左侧分类体系树下勾选需要纳入子空间的对象。",
      summary: `${props.selectedCount} 个对象`,
    };
  }
  if (props.currentStepIndex === 1) {
    return {
      title: "第二步：选择实例",
      description: "选择纳入子空间的对象实例。",
      summary: `${props.selectedInstanceIds.length} 个实例`,
    };
  }
  if (props.currentStepIndex === 2) {
    return {
      title: "第三步：配置对象属性",
      description: "按不同对象配置筛选条件，不修改属性本身。",
      summary: "",
    };
  }
  if (props.currentStepIndex === 3) {
    return {
      title: "第四步：选择关系",
      description: "选择纳入子空间的对象关系。",
      summary: `${props.selectedRelationIds.length} 个关系`,
    };
  }
  if (props.currentStepIndex === 4) {
    return {
      title: "第五步：选择函数",
      description: "选择纳入主题的函数，可多选，也可以跳过本步。",
      summary: `${props.selectedFunctionApis.length} 个函数`,
    };
  }
  if (props.currentStepIndex === 5) {
    return {
      title: "第六步：选择行为",
      description: "选择纳入主题的已发布行为，可多选，也可以跳过本步。",
      summary: `${props.selectedActionIds.length} 个行为`,
    };
  }
  return {
    title: "第七步：选择行为树",
    description: "选择纳入主题的已发布行为树，可多选，也可以跳过本步。草稿行为树不可选。",
    summary: `${props.selectedActionTreeIds.length} 个行为树`,
  };
}

/**
 * @description 判断当前步骤是否应展示空状态，避免实例分组已存在时仍占满剩余高度。
 * @returns 是否展示空状态。
 */
function shouldShowStepEmpty() {
  if (props.currentStepIndex <= 0) {
    return props.selectedObjects.length === 0;
  }
  if (props.currentStepIndex === 1) {
    return props.instanceGroups.length === 0 && props.instanceLoadStatus !== "loading" && props.instanceLoadStatus !== "error";
  }
  if (props.currentStepIndex === 2) {
    return !props.propertyGroups.some((group) => group.properties.length) && props.propertyLoadStatus !== "loading" && props.propertyLoadStatus !== "error";
  }
  if (props.currentStepIndex === 3) {
    return props.relationRows.length === 0 && props.relationLoadStatus !== "loading" && props.relationLoadStatus !== "error";
  }
  return false;
}

/**
 * @description 返回当前步骤没有可展示内容时的空状态说明。
 * @returns 空状态文案。
 */
function resolveEmptyDescription() {
  if (props.currentStepIndex <= 0) {
    return "请在左侧勾选对象";
  }
  if (props.currentStepIndex === 1) {
    return "暂无对象实例";
  }
  if (props.currentStepIndex === 2) {
    return "暂无对象属性";
  }
  return "暂无对象关系";
}

/** @description 重试当前对象的实例查询。 */
function retryInstanceLoading() {
  const firstGroup = props.instanceGroups[0];
  if (firstGroup) emit("instance-retry", firstGroup.objectId);
}

/**
 * @description 统计某个对象已勾选的属性数量。
 * @param objectId 对象 id。
 * @returns 已选属性数。
 */
function countSelectedObjectProperties(objectId: string) {
  const ids = new Set(props.propertyGroups.find((group) => group.objectId === objectId)?.properties.map((item) => item.id) ?? []);
  return props.selectedPropertyIds.filter((id) => ids.has(id)).length;
}

/**
 * @description 通知父级勾选某个对象下的全部属性。
 * @param objectId 对象 id。
 */
function selectObjectProperties(objectId: string) {
  emit("selectObjectProperties", objectId);
}

/**
 * @description 从表格行读取属性字段，无法识别时返回空属性。
 * @param row 表格当前行。
 * @returns 属性行。
 */
function readObjectProperty(row: unknown): SubspaceCreateObjectProperty {
  const propertyId = row && typeof row === "object" && "id" in row && typeof row.id === "string" ? row.id : "";
  const property = props.propertyGroups.flatMap((group) => group.properties).find((item) => item.id === propertyId);
  return (
    property ?? {
      id: "",
      objectId: "",
      objectLabel: "",
      displayName: "",
      apiName: "",
      dataType: "",
    }
  );
}

/**
 * @description 判断属性行是否已勾选。
 * @param row 表格当前行。
 * @returns 是否选中。
 */
function isObjectPropertySelected(row: unknown) {
  return props.selectedPropertyIds.includes(readObjectProperty(row).id) && readObjectProperty(row).id.length > 0;
}

/**
 * @description 将单条属性勾选变化通知父级。
 * @param row 表格当前行。
 * @param checked 复选框当前值。
 */
function toggleObjectProperty(row: unknown, checked: CheckboxValueType) {
  const propertyId = readObjectProperty(row).id;
  if (!propertyId) {
    return;
  }
  emit("toggleProperty", propertyId, checked === true);
}

/**
 * @description 读取属性行对应的筛选控件类型。
 * @param row 表格当前行。
 * @returns 筛选控件类型。
 */
function resolvePropertyFilterKind(row: unknown): SubspaceCreatePropertyFilterKind {
  return resolveSubspaceCreatePropertyFilterKind(readObjectProperty(row).dataType);
}

/**
 * @description 读取或初始化某条属性的筛选值。
 * @param propertyId 属性 id。
 * @returns 筛选值。
 */
function ensurePropertyFilter(propertyId: string) {
  const current = propertyFilters.value[propertyId];
  if (current) {
    return current;
  }
  const created: SubspaceCreatePropertyFilterState = {
    text: "",
    number: null,
    numberRange: [null, null],
    dateRange: undefined,
    booleanValue: undefined,
  };
  propertyFilters.value = { ...propertyFilters.value, [propertyId]: created };
  return created;
}

/**
 * @description 读取字符串筛选内容。
 * @param row 表格当前行。
 * @returns 文本。
 */
function readPropertyFilterText(row: unknown) {
  return propertyFilters.value[readObjectProperty(row).id]?.text ?? "";
}

/**
 * @description 写入字符串筛选内容。
 * @param row 表格当前行。
 * @param value 输入文本。
 */
function updatePropertyFilterText(row: unknown, value: string) {
  const propertyId = readObjectProperty(row).id;
  if (!propertyId) {
    return;
  }
  const current = ensurePropertyFilter(propertyId);
  propertyFilters.value = { ...propertyFilters.value, [propertyId]: { ...current, text: value } };
}

/**
 * @description 读取数字区间某一端的筛选值。
 * @param row 表格当前行。
 * @param index 0 为最小值，1 为最大值。
 * @returns 数值，未填写时为空。
 */
function readPropertyFilterNumberRangeValue(row: unknown, index: 0 | 1) {
  return propertyFilters.value[readObjectProperty(row).id]?.numberRange?.[index] ?? null;
}

/**
 * @description 写入数字区间某一端的筛选值，另一端保持原值或空。
 * @param row 表格当前行。
 * @param index 0 为最小值，1 为最大值。
 * @param value 数字输入值。
 */
function updatePropertyFilterNumberRange(row: unknown, index: 0 | 1, value: number | undefined) {
  const propertyId = readObjectProperty(row).id;
  if (!propertyId) {
    return;
  }
  const current = ensurePropertyFilter(propertyId);
  const nextRange: [number | null, number | null] = [current.numberRange?.[0] ?? null, current.numberRange?.[1] ?? null];
  nextRange[index] = typeof value === "number" ? value : null;
  propertyFilters.value = { ...propertyFilters.value, [propertyId]: { ...current, numberRange: nextRange } };
}

/**
 * @description 读取时间段筛选内容。
 * @param row 表格当前行。
 * @returns 开始和结束时间。
 */
function readPropertyDateRange(row: unknown) {
  return propertyFilters.value[readObjectProperty(row).id]?.dateRange;
}

/**
 * @description 写入时间段筛选内容。
 * @param row 表格当前行。
 * @param value 日期范围选择值。
 */
function updatePropertyDateRange(row: unknown, value: unknown) {
  const propertyId = readObjectProperty(row).id;
  if (!propertyId) {
    return;
  }
  const range =
    Array.isArray(value) && value.length === 2 && value.every((item) => typeof item === "string") ? ([value[0], value[1]] as [string, string]) : undefined;
  const current = ensurePropertyFilter(propertyId);
  propertyFilters.value = { ...propertyFilters.value, [propertyId]: { ...current, dateRange: range } };
}

/**
 * @description 读取布尔筛选内容。
 * @param row 表格当前行。
 * @returns 是否值。
 */
function readPropertyFilterBoolean(row: unknown) {
  return propertyFilters.value[readObjectProperty(row).id]?.booleanValue;
}

/**
 * @description 写入布尔筛选内容。
 * @param row 表格当前行。
 * @param value 下拉选择值。
 */
function updatePropertyFilterBoolean(row: unknown, value: unknown) {
  const propertyId = readObjectProperty(row).id;
  if (!propertyId) {
    return;
  }
  const current = ensurePropertyFilter(propertyId);
  propertyFilters.value = { ...propertyFilters.value, [propertyId]: { ...current, booleanValue: typeof value === "boolean" ? value : undefined } };
}

/**
 * @description 把父级已选关系 id 同步到表格勾选状态。
 */
function applyRelationTableSelection() {
  const table = relationTableRef.value;
  if (!table || props.currentStepIndex !== 3) {
    return;
  }
  const selectedIds = new Set(props.selectedRelationIds);
  isApplyingRelationSelection = true;
  props.relationRows.forEach((row) => {
    table.toggleRowSelection(row, selectedIds.has(row.id));
  });
  void nextTick(() => {
    isApplyingRelationSelection = false;
  });
}

/**
 * @description 将表格勾选行同步为父级已选关系 id。
 * @param rows 当前勾选的关系行。
 */
function syncSelectedRelationRows(rows: unknown[]) {
  if (isApplyingRelationSelection) {
    return;
  }
  emit(
    "update:selectedRelationIds",
    rows.flatMap((row) => {
      if (row && typeof row === "object" && "id" in row && typeof row.id === "string") {
        return [row.id];
      }
      return [];
    }),
  );
}

watch(
  () => [props.currentStepIndex, props.relationRows, props.selectedRelationIds] as const,
  async () => {
    if (props.currentStepIndex !== 3) {
      return;
    }
    await nextTick();
    applyRelationTableSelection();
  },
  { immediate: true },
);
</script>

<style scoped lang="scss">
.subspace-create-workspace {
  display: flex;
  width: 100%;
  min-width: 0;
  min-height: 0;
  height: 100%;
  flex: 1;
  flex-direction: column;
  gap: 8px;
}

.subspace-create-workspace__panel {
  border: 1px solid var(--aircas-color-accent-cyan-border);
  border-radius: 8px;
  background: var(--aircas-color-panel-background);
}

:root:not(.dark) .subspace-create-workspace__panel {
  background: var(--aircas-color-card-background);
}

.subspace-create-workspace__header {
  display: grid;
  width: 100%;
  height: 61.33px;
  flex-shrink: 0;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 8px;
  padding: 0 16px;
}

.subspace-create-workspace__header-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.subspace-create-workspace__header span {
  min-width: 0;
  overflow: hidden;
  color: var(--aircas-color-text-secondary);
  font-size: 13px;
  text-align: center;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.subspace-create-workspace__form {
  display: grid;
  width: 100%;
  flex-shrink: 0;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 12px;
}

.subspace-create-workspace__form :deep(.el-form-item) {
  margin-bottom: 0;
}

.subspace-create-workspace__steps {
  display: flex;
  width: 100%;
  height: 47.33px;
  flex-shrink: 0;
  align-items: center;
  margin: 0;
  padding: 0 16px;
  list-style: none;
}

.subspace-create-workspace__steps li {
  position: relative;
  display: flex;
  min-width: 0;
  flex: 1;
  align-items: center;
  justify-content: center;
  gap: 8px;
  color: var(--aircas-color-text-secondary);
  font-size: 13px;
}

.subspace-create-workspace__steps li.is-finish {
  color: var(--aircas-color-title);
}

.subspace-create-workspace__steps li.is-process {
  color: var(--aircas-color-text-primary);
}

.subspace-create-workspace__steps li.is-wait {
  color: var(--aircas-color-text-muted);
}

.subspace-create-workspace__step-index {
  display: grid;
  width: 16px;
  height: 16px;
  flex-shrink: 0;
  place-items: center;
  border: 1px solid var(--aircas-color-text-muted);
  border-radius: 50%;
  background: var(--aircas-color-transparent);
}

.subspace-create-workspace__steps li.is-finish .subspace-create-workspace__step-index {
  border-color: var(--aircas-color-accent-cyan);
  background: var(--aircas-color-accent-cyan);
}

.subspace-create-workspace__steps li.is-finish .subspace-create-workspace__step-index::after {
  content: "";
  width: 4px;
  height: 7px;
  margin-bottom: 2px;
  border-right: 2px solid var(--aircas-color-page-background);
  border-bottom: 2px solid var(--aircas-color-page-background);
  transform: rotate(45deg);
}

.subspace-create-workspace__steps li.is-process .subspace-create-workspace__step-index {
  border-color: var(--aircas-color-text-primary);
}

.subspace-create-workspace__steps li.is-process .subspace-create-workspace__step-index::after {
  content: "";
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--aircas-color-accent-cyan);
}

.subspace-create-workspace__step-arrow {
  position: absolute;
  right: 0;
  width: 8px;
  height: 8px;
  border-top: 1px solid var(--aircas-color-text-muted);
  border-right: 1px solid var(--aircas-color-text-muted);
  transform: rotate(45deg);
}

.subspace-create-workspace__empty {
  display: flex;
  min-height: 0;
  flex: 1;
  flex-direction: column;
  padding: 16px;
  overflow: hidden;
}

.subspace-create-workspace__empty-header {
  display: flex;
  flex-shrink: 0;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.subspace-create-workspace__empty-header h2 {
  margin: 0 0 8px;
  color: var(--aircas-color-text-primary);
  font-size: 16px;
}

.subspace-create-workspace__empty-header p {
  margin: 0;
  color: var(--aircas-color-text-secondary);
  font-size: 13px;
}

.subspace-create-workspace__empty-header strong {
  color: var(--aircas-color-text-muted);
  font-size: 12px;
  font-weight: 400;
}

.subspace-create-workspace__empty :deep(.aircas-empty) {
  min-height: 0;
  flex: 1;
}

.subspace-create-workspace__cards {
  display: grid;
  min-height: 0;
  flex: 1;
  align-content: start;
  grid-template-columns: repeat(auto-fill, minmax(320px, 380px));
  gap: 12px;
  margin-top: 16px;
  overflow: auto;
}

.subspace-create-workspace__card {
  display: grid;
  min-width: 0;
  min-height: 100px;
  box-sizing: border-box;
  grid-template-columns: 56px minmax(0, 1fr);
  align-items: center;
  gap: 16px;
  padding: 16px;
  border: 1px solid var(--aircas-color-border-soft);
  border-radius: 8px;
  background: var(--aircas-color-input-background);
  transition:
    border-color 160ms ease,
    background-color 160ms ease;
}

.subspace-create-workspace__card:hover {
  border-color: var(--aircas-color-border-highlight);
  background: var(--aircas-color-selected-background);
}

.subspace-create-workspace__card:focus-visible {
  outline: 2px solid var(--aircas-color-accent-cyan);
  outline-offset: 2px;
}

.subspace-create-workspace__card-icon {
  display: grid;
  width: 56px;
  height: 40px;
  place-items: center;
  color: var(--aircas-color-accent-cyan);
  font-size: 40px;
}

.subspace-create-workspace__card-body {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 4px;
}

.subspace-create-workspace__card-body strong,
.subspace-create-workspace__card-body small {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.subspace-create-workspace__card-body strong {
  color: var(--aircas-color-text-primary);
  font-size: 16px;
  font-weight: 600;
}

.subspace-create-workspace__card-body small {
  color: var(--aircas-color-text-muted);
  font-size: 14px;
}

.subspace-create-workspace__table {
  width: 100%;
  min-height: 0;
  flex: 1;
  margin-top: 16px;
}

.subspace-create-workspace__property-actions {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: 8px;
}

.subspace-create-workspace__properties {
  display: flex;
  min-height: 0;
  flex: 1;
  flex-direction: column;
  gap: 16px;
  margin-top: 16px;
  overflow: auto;
}

.subspace-create-workspace__property-group {
  flex: 0 0 auto;
  overflow: hidden;
  border: 1px solid var(--aircas-color-border-soft);
  border-radius: 8px;
}

.subspace-create-workspace__property-group-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 12px;
  background: var(--aircas-color-card-background-active);
}

.subspace-create-workspace__property-group-title {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 6px;
}

.subspace-create-workspace__property-group-toggle {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  padding: 0;
  border: 0;
  color: var(--aircas-color-text-secondary);
  background: transparent;
  font-size: 14px;
  line-height: 1;
  cursor: pointer;
}

.subspace-create-workspace__property-group-toggle:hover,
.subspace-create-workspace__property-group-toggle:focus-visible {
  color: var(--aircas-color-primary);
  outline: none;
}

.subspace-create-workspace__property-group-header strong {
  overflow: hidden;
  color: var(--aircas-color-text-primary);
  font-size: 14px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.subspace-create-workspace__property-group-header span {
  flex-shrink: 0;
  color: var(--aircas-color-text-muted);
  font-size: 12px;
}

.subspace-create-workspace__property-table {
  width: 100%;
}

.subspace-create-workspace__property-name {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 2px;
}

.subspace-create-workspace__property-name strong,
.subspace-create-workspace__property-name small {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.subspace-create-workspace__property-name strong {
  color: var(--aircas-color-text-primary);
  font-size: 14px;
}

.subspace-create-workspace__property-name small {
  color: var(--aircas-color-text-muted);
  font-size: 12px;
}

.subspace-create-workspace__property-filter {
  width: 100%;
}

.subspace-create-workspace__number-range {
  display: flex;
  align-items: center;
  gap: 8px;
}

.subspace-create-workspace__number-range span {
  flex-shrink: 0;
  color: var(--aircas-color-text-muted);
  font-size: 13px;
}

.subspace-create-workspace__number-range .subspace-create-workspace__property-filter {
  min-width: 0;
  flex: 1;
}

.subspace-create-workspace__property-filter.el-date-editor {
  --el-input-text-color: var(--aircas-color-text-primary);
  --el-input-bg-color: var(--aircas-color-input-background);
  --el-input-border-color: var(--aircas-color-border);
  --el-input-hover-border-color: var(--aircas-color-border-highlight);
  --el-input-focus-border-color: var(--aircas-color-focus-border);
  --el-input-placeholder-color: var(--aircas-color-text-placeholder);
  --el-input-icon-color: var(--aircas-color-text-muted);

  :deep(.el-input__wrapper) {
    background-color: var(--aircas-color-input-background);
    box-shadow: 0 0 0 1px var(--aircas-color-border) inset;
  }

  :deep(.el-input__wrapper:hover:not(.is-disabled)) {
    box-shadow: 0 0 0 1px var(--aircas-color-border-highlight) inset;
  }

  :deep(.el-input__wrapper.is-focus) {
    box-shadow: 0 0 0 1px var(--aircas-color-focus-border) inset;
  }

  :deep(.el-range-input) {
    background-color: var(--aircas-color-transparent);
    color: var(--aircas-color-text-primary);
  }

  :deep(.el-range-input::placeholder),
  :deep(.el-range-separator),
  :deep(.el-input__icon) {
    color: var(--aircas-color-text-muted);
  }

  &.is-disabled {
    :deep(.el-input__wrapper),
    :deep(.el-range-input) {
      background-color: var(--aircas-color-panel-background);
      color: var(--aircas-color-text-disabled);
      -webkit-text-fill-color: var(--aircas-color-text-disabled);
    }
  }
}

.subspace-create-workspace__property-filter.el-input-number {
  --el-input-text-color: var(--aircas-color-text-primary);
  --el-input-bg-color: var(--aircas-color-input-background);
  --el-input-border-color: var(--aircas-color-border);
  --el-input-hover-border-color: var(--aircas-color-border-highlight);
  --el-input-focus-border-color: var(--aircas-color-focus-border);
  --el-input-icon-color: var(--aircas-color-text-muted);

  width: 100%;

  :deep(.el-input__wrapper) {
    background-color: var(--aircas-color-input-background);
    box-shadow: 0 0 0 1px var(--aircas-color-border) inset;
  }

  :deep(.el-input__wrapper:hover:not(.is-disabled)) {
    box-shadow: 0 0 0 1px var(--aircas-color-border-highlight) inset;
  }

  :deep(.el-input__wrapper.is-focus) {
    box-shadow: 0 0 0 1px var(--aircas-color-focus-border) inset;
  }

  :deep(.el-input__inner) {
    color: var(--aircas-color-text-primary);
  }

  :deep(.el-input-number__increase),
  :deep(.el-input-number__decrease) {
    background-color: var(--aircas-color-panel-background);
    border-color: var(--aircas-color-border-soft);
    color: var(--aircas-color-text-muted);
  }

  :deep(.el-input-number__increase:hover),
  :deep(.el-input-number__decrease:hover) {
    background-color: var(--aircas-color-hover-background);
    color: var(--aircas-color-title);
  }

  :deep(.el-input-number__increase.is-disabled),
  :deep(.el-input-number__decrease.is-disabled) {
    background-color: var(--aircas-color-panel-background);
    color: var(--aircas-color-text-disabled);
    cursor: not-allowed;
  }

  &.is-disabled {
    :deep(.el-input__wrapper),
    :deep(.el-input-number__increase),
    :deep(.el-input-number__decrease) {
      background-color: var(--aircas-color-panel-background);
      border-color: var(--aircas-color-border-soft);
      color: var(--aircas-color-text-disabled);
    }

    :deep(.el-input__inner) {
      color: var(--aircas-color-text-disabled);
      -webkit-text-fill-color: var(--aircas-color-text-disabled);
    }
  }
}
</style>
