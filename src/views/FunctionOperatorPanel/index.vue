<template>
  <section class="function-operator-panel">
    <FunctionOperatorContainerRuntimePanel v-if="runtimePanelVisible" :active="runtimePanelVisible" :space-id="spaceId" @back="runtimePanelVisible = false" />
    <template v-else>
      <div class="function-operator-panel__filters">
        <div class="function-operator-panel__filter-fields">
          <el-input v-model="filters.keyword" class="function-operator-panel__keyword" clearable placeholder="按函数名称搜索" />
          <el-select v-model="filters.type" class="function-operator-panel__filter" clearable placeholder="函数类型">
            <el-option v-for="item in FUNCTION_OPERATOR_PUBLIC_TYPE_OPTIONS" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
          <el-select v-model="filters.creator" class="function-operator-panel__filter" clearable placeholder="创建人">
            <el-option v-for="item in creatorOptions" :key="item" :label="item" :value="item" />
          </el-select>
          <el-select v-model="filters.status" class="function-operator-panel__filter" clearable placeholder="状态">
            <el-option v-for="item in FUNCTION_OPERATOR_PUBLISH_STATUS_OPTIONS" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
          <el-date-picker
            v-model="updatedRange"
            class="function-operator-panel__date"
            type="daterange"
            value-format="YYYY-MM-DD"
            range-separator="至"
            start-placeholder="开始日期(创建)"
            end-placeholder="结束日期(创建)"
          />
        </div>

        <div class="function-operator-panel__filter-actions">
          <el-button v-if="!browseOnly" @click="runtimeTemplateVisible = true">运行配置模板</el-button>
          <el-button v-if="!browseOnly" @click="runtimePanelVisible = true">运行配置</el-button>
          <el-button v-if="!browseOnly" type="primary" data-onboarding="function-create-open" :disabled="writeDisabled" @click="openCreate">新建函数</el-button>
          <el-button type="primary" @click="applyFilters">查询</el-button>
          <el-button @click="resetFilters">重置</el-button>
        </div>
      </div>

      <div class="function-operator-panel__toolbar">
        <span class="function-operator-panel__count">共 {{ total }} 个函数算子</span>
        <div class="function-operator-panel__toolbar-actions">
          <el-select v-model="sortValue" style="width: 170px" @change="loadOperators">
            <el-option label="更新时间（倒序）" value="updatedAt-desc" />
            <el-option label="更新时间（正序）" value="updatedAt-asc" />
            <el-option label="名称（正序）" value="name-asc" />
            <el-option label="名称（倒序）" value="name-desc" />
          </el-select>
          <el-radio-group :model-value="viewMode" class="function-operator-panel__view" ariaLabel="展示方式" @update:model-value="setViewMode">
            <el-radio-button value="card">
              <svg class="function-operator-panel__view-icon" viewBox="0 0 24 24" aria-hidden="true">
                <rect x="3" y="3" width="8" height="8" rx="1.5" />
                <rect x="13" y="3" width="8" height="8" rx="1.5" />
                <rect x="3" y="13" width="8" height="8" rx="1.5" />
                <rect x="13" y="13" width="8" height="8" rx="1.5" />
              </svg>
              <span class="function-operator-panel__view-label">卡片视图</span>
            </el-radio-button>
            <el-radio-button value="table">
              <svg class="function-operator-panel__view-icon" viewBox="0 0 24 24" aria-hidden="true">
                <rect x="3" y="4" width="18" height="16" rx="2" />
                <path d="M3 9h18M3 14h18M9 9v11M15 9v11" />
              </svg>
              <span class="function-operator-panel__view-label">表格视图</span>
            </el-radio-button>
          </el-radio-group>
        </div>
      </div>

      <div v-if="loading" class="function-operator-panel__state">正在加载函数算子...</div>
      <div v-else-if="errorMessage" class="function-operator-panel__state function-operator-panel__state--error">
        <span>{{ errorMessage }}</span>
        <el-button size="small" @click="loadOperators">重试</el-button>
      </div>
      <el-empty v-else-if="!operators.length" class="function-operator-panel__empty" description="当前空间暂无函数算子" :image-size="72" />
      <div v-else-if="viewMode === 'card'" class="function-operator-panel__cards">
        <article v-for="operator in operators" :key="operator.id" class="function-operator-card" @click="openDetail(operator)">
          <div class="function-operator-card__header">
            <div class="function-operator-card__name">{{ operator.name }}</div>
            <el-tag size="small" :type="statusTagType(operator.status)">{{ statusLabel(operator.status) }}</el-tag>
          </div>
          <div class="function-operator-card__meta">
            <el-tag size="small" effect="plain">{{ typeLabel(operator) }}</el-tag>
            <span>v{{ operator.version }}</span>
          </div>
          <p class="function-operator-card__description">{{ operator.description || "暂无说明" }}</p>
          <div class="function-operator-card__footer">
            <span>创建时间<br />{{ operator.createdAt || "-" }}</span>
            <span>更新时间<br />{{ operator.updatedAt || "-" }}</span>
          </div>
          <div class="function-operator-card__actions" @click.stop>
            <el-button type="primary" text size="small" :disabled="functionWriteDisabled" @click="handleFunctionOperatorTest(operator)">测试</el-button>
            <el-button v-if="!browseOnly && operator.status !== 'published'" text size="small" :disabled="writeDisabled" @click="openEdit(operator)"
              >编辑</el-button
            >
            <el-button v-if="!browseOnly" type="warning" text size="small" :disabled="writeDisabled" @click="togglePublish(operator)">
              {{ operator.status === "published" ? "下线" : "发布" }}
            </el-button>
            <el-button v-if="!browseOnly" type="danger" text size="small" :disabled="writeDisabled" @click="openDeleteOperator(operator)">删除</el-button>
          </div>
        </article>
      </div>
      <el-table
        v-else
        :data="operators"
        class="aircas-table--accent-header function-operator-panel__table"
        height="100%"
        @row-click="(row) => openDetail(asOperator(row))"
      >
        <el-table-column prop="name" label="函数名称" min-width="180" show-overflow-tooltip />
        <el-table-column label="类型" width="120">
          <template #default="{ row }">
            <el-tag size="small" effect="plain">{{ typeLabel(asOperator(row)) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="protocol" label="协议" width="90" />
        <el-table-column prop="version" label="版本" width="100" />
        <el-table-column prop="description" label="说明" min-width="180" show-overflow-tooltip />
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <el-tag size="small" :type="statusTagType(asOperator(row).status)">{{ statusLabel(asOperator(row).status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="createdAt" label="创建时间" width="160" />
        <el-table-column prop="updatedAt" label="最后更新" width="160" />
        <el-table-column label="操作" :width="browseOnly ? 100 : 260" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" :disabled="functionWriteDisabled" @click.stop="handleFunctionOperatorTest(asOperator(row))">测试</el-button>
            <el-button v-if="!browseOnly && asOperator(row).status !== 'published'" link :disabled="writeDisabled" @click.stop="openEdit(asOperator(row))"
              >编辑</el-button
            >
            <el-button v-if="!browseOnly" link :disabled="writeDisabled" @click.stop="togglePublish(asOperator(row))">{{
              asOperator(row).status === "published" ? "下线" : "发布"
            }}</el-button>
            <el-button v-if="!browseOnly" link type="danger" :disabled="writeDisabled" @click.stop="openDeleteOperator(asOperator(row))">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <el-pagination
        background
        v-if="total > 0"
        v-model:current-page="page"
        v-model:page-size="pageSize"
        class="function-operator-panel__pagination"
        layout="total, sizes, prev, pager, next"
        :total="total"
        :page-sizes="[8, 16, 32]"
        @current-change="loadOperators"
        @size-change="loadOperators"
      />
    </template>

    <FunctionOperatorDetailDrawer
      :write-disabled="writeDisabled"
      :browse-only="browseOnly"
      v-model="detailVisible"
      :operator="selectedOperator"
      :loading="detailLoading"
      :versions="detailVersions"
      :detail-version="detailVersion"
      :versions-loading="detailVersionsLoading"
      @change-version="changeDetailVersion"
      @edit="onDetailEdit"
      @toggle-publish="onDetailTogglePublish"
      @delete="onDetailDelete"
      @test="onDetailTest"
    />
    <FunctionOperatorFormDialog
      v-model="formVisible"
      :operator="editingOperator"
      :draft="formDraft"
      :space-id="spaceId"
      :loading="actionLoading"
      @submit="saveOperator"
      @save-script="saveScriptOperator"
      @save-external="saveExternalApiOperator"
      @save-container="saveContainerOperator"
      @save-composite="saveCompositeOperator"
    />
    <FunctionOperatorDeleteDialog
      v-model="deleteVisible"
      :operator-name="deletingOperator?.name ?? ''"
      :submitting="deleteSubmitting"
      :error="deleteError"
      @confirm="confirmDeleteOperator"
    />

    <el-dialog v-model="testVisible" class="function-operator-test" title="函数算子测试" width="960px" append-to-body destroy-on-close>
      <p class="function-operator-panel__test-title">{{ testingOperator?.name }}</p>
      <div class="function-operator-test__body">
        <p v-if="testDetailLoading" class="function-operator-test__state" role="status"><AircasLoading>正在加载函数详情...</AircasLoading></p>
        <el-form v-else label-position="top" class="function-operator-test__form">
          <el-form-item label="选择对象">
            <el-select
              :model-value="testSelectedOntologyId"
              filterable
              clearable
              :loading="testObjectLoading"
              placeholder="请选择当前空间下的对象"
              @update:model-value="selectTestOntology(String($event ?? ''))"
            >
              <el-option v-for="item in testObjectOptions" :key="item.value" :label="item.label" :value="item.value" />
            </el-select>
          </el-form-item>
          <el-form-item v-for="row in testBindingRows" :key="row.paramName" :label="`参数 ${row.paramName}`">
            <p class="function-operator-test__param-meta">类型：{{ row.paramType || "—" }}；描述：{{ row.description || "—" }}</p>
            <el-select
              :model-value="testPropertyBindings[row.paramName] ?? ''"
              filterable
              clearable
              :disabled="!testSelectedOntologyId"
              :loading="testPropertyLoading"
              placeholder="请选择属性 apiName"
              @update:model-value="updateTestPropertyBinding(row.paramName, String($event ?? ''))"
            >
              <el-option
                v-for="item in testPropertyOptions"
                :key="`${row.paramName}-${item.value}`"
                :label="`${item.label}（${item.value}）`"
                :value="item.value"
              />
            </el-select>
          </el-form-item>
          <div class="function-operator-test__io">
            <el-form-item label="请求参数" class="function-operator-test__io-item">
              <el-input v-model="testInput" type="textarea" :rows="12" placeholder="完整测试请求 JSON" />
            </el-form-item>
            <el-form-item label="输出结果" class="function-operator-test__io-item">
              <el-input :model-value="testOutput" type="textarea" :rows="12" readonly placeholder="运行测试后展示接口响应" />
            </el-form-item>
          </div>
        </el-form>
      </div>
      <template #footer>
        <el-button @click="testVisible = false">取消</el-button>
        <el-button type="primary" :loading="testing" :disabled="testDetailLoading" @click="runTest">运行测试</el-button>
      </template>
    </el-dialog>

    <FunctionOperatorScriptTestDialog
      v-model="scriptTestVisible"
      :operator-name="scriptTestingOperator?.name ?? ''"
      :function-type="scriptTestingOperator?.type ?? ''"
      :detail-loading="scriptTestDetailLoading"
      :submitting="scriptTesting"
      :input-rows="scriptTestInputRows"
      :output="scriptTestOutput"
      @update-param="updateScriptTestParamValue"
      @add-list-item="addScriptTestListItem"
      @remove-list-item="removeScriptTestListItem"
      @run="runScriptTest"
    />
    <RuntimeConfigTemplateDialog v-model="runtimeTemplateVisible" />
  </section>
</template>

<script setup lang="ts">
import { getLoginPermissions } from "@/utils/authToken";
import { resolveSpaceAccess } from "@/utils/spacePermissions";

import type { TagProps } from "element-plus";

import type { FunctionOperator, FunctionOperatorStatus } from "@/types";
import {
  FUNCTION_OPERATOR_PUBLIC_TYPE_OPTIONS,
  FUNCTION_OPERATOR_PUBLISH_STATUS_OPTIONS,
  FUNCTION_OPERATOR_STATUS_LABELS,
  FUNCTION_OPERATOR_TYPE_LABELS,
} from "@/types";
import AircasLoading from "@/components/AircasLoading.vue";

import { computed, ref } from "vue";
import { useRoute } from "vue-router";

import { useFunctionOperatorWorkspace } from "./composables/useFunctionOperatorWorkspace";
import FunctionOperatorContainerRuntimePanel from "./components/FunctionOperatorContainerRuntimePanel.vue";
import RuntimeConfigTemplateDialog from "./components/RuntimeConfigTemplateDialog.vue";
import FunctionOperatorDeleteDialog from "./components/FunctionOperatorDeleteDialog.vue";
import FunctionOperatorDetailDrawer from "@/components/FunctionOperatorDetailDrawer/FunctionOperatorDetailDrawer.vue";
import FunctionOperatorFormDialog from "./components/FunctionOperatorFormDialog.vue";
import FunctionOperatorScriptTestDialog from "./components/FunctionOperatorScriptTestDialog.vue";

const runtimePanelVisible = ref(false);
const route = useRoute();
const browseOnly = computed(() => route.meta.browseOnly === true);
const runtimeTemplateVisible = ref(false);

const {
  spaceId,
  operators,
  total,
  page,
  pageSize,
  loading,
  errorMessage,
  actionLoading,
  viewMode,
  sortValue,
  updatedRange,
  filters,
  creatorOptions,
  selectedOperator,
  detailVisible,
  detailLoading,
  detailVersions,
  detailVersion,
  detailVersionsLoading,
  editingOperator,
  formDraft,
  formVisible,
  testVisible,
  testingOperator,
  testInput,
  testOutput,
  testing,
  testDetailLoading,
  testObjectLoading,
  testPropertyLoading,
  testBindingRows,
  testObjectOptions,
  testPropertyOptions,
  testSelectedOntologyId,
  testPropertyBindings,
  scriptTestVisible,
  scriptTestingOperator,
  scriptTestInputRows,
  scriptTestOutput,
  scriptTesting,
  scriptTestDetailLoading,
  deleteVisible,
  deleteSubmitting,
  deleteError,
  deletingOperator,
  loadOperators,
  resetFilters,
  applyFilters,
  openDetail,
  changeDetailVersion,
  openCreate,
  openEdit,
  saveOperator,
  saveScriptOperator,
  saveExternalApiOperator,
  saveContainerOperator,
  saveCompositeOperator,
  openDeleteOperator,
  confirmDeleteOperator,
  togglePublish,
  openTest,
  selectTestOntology,
  updateTestPropertyBinding,
  runTest,
  updateScriptTestParamValue,
  addScriptTestListItem,
  removeScriptTestListItem,
  runScriptTest,
} = useFunctionOperatorWorkspace();

/**
 * @description 将表格行收窄为函数算子业务类型。
 * @param row 表格行。
 * @returns 函数算子。
 */
function asOperator(row: unknown): FunctionOperator {
  return row as FunctionOperator;
}

/**
 * @description 详情抽屉编辑：基于当前选中版本打开编辑。
 */
function onDetailEdit(): void {
  if (!selectedOperator.value) {
    return;
  }
  void openEdit(selectedOperator.value);
}

/**
 * @description 详情抽屉发布/下线：基于当前选中版本。
 */
function onDetailTogglePublish(): void {
  if (!selectedOperator.value) {
    return;
  }
  void togglePublish(selectedOperator.value);
}

/**
 * @description 详情抽屉删除：打开删除确认（按 functionApi）。
 */
function onDetailDelete(): void {
  if (!selectedOperator.value) {
    return;
  }
  openDeleteOperator(selectedOperator.value);
}

/**
 * @description 详情抽屉测试：基于当前选中版本打开测试弹框。
 */
function onDetailTest(): void {
  if (!selectedOperator.value) {
    return;
  }
  handleFunctionOperatorTest(selectedOperator.value);
}

/**
 * @description 按当前空间函数写权限打开函数测试，阻止无权限用户执行测试。
 * @param operator 目标函数算子。
 */
function handleFunctionOperatorTest(operator: FunctionOperator): void {
  if (functionWriteDisabled.value) return;
  void openTest(operator);
}

/**
 * @description 仅接受卡片或表格视图值，忽略非法切换输入。
 * @param value 视图切换控件提交的未知值。
 */
function setViewMode(value: unknown): void {
  if (value === "table" || value === "card") {
    viewMode.value = value;
  }
}

/**
 * @description 获取函数类型展示文案，与筛选下拉 FUNCTION_OPERATOR_TYPE_LABELS 一致。
 * @param operator 算子。
 * @returns 中文标签或空字符串。
 */
function typeLabel(operator: FunctionOperator): string {
  return FUNCTION_OPERATOR_TYPE_LABELS[operator.type] ?? "";
}

/**
 * @description 获取状态展示文案；缺省状态展示空。
 * @param status 状态。
 * @returns 中文标签或空字符串。
 */
function statusLabel(status: FunctionOperatorStatus): string {
  if (!status) {
    return "";
  }
  return FUNCTION_OPERATOR_STATUS_LABELS[status];
}

/**
 * @description 映射状态到 Tag 类型。
 * @param status 状态。
 * @returns Tag type。
 */
function statusTagType(status: FunctionOperatorStatus): TagProps["type"] {
  if (status === "published") return "success";
  if (status === "testing") return "warning";
  if (status === "disabled") return "info";
  return undefined;
}
const loginPermissions = getLoginPermissions();
const functionWriteDisabled = computed(() => !resolveSpaceAccess(spaceId.value, "FUNCTION", loginPermissions).write);
const writeDisabled = functionWriteDisabled;
</script>

<style scoped lang="scss">
.function-operator-panel {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 12px;
  width: 100%;
  min-width: 0;
  min-height: 0;
  height: 100%;
  padding: 12px;
  overflow: hidden;
  background: linear-gradient(135deg, var(--aircas-color-panel-background), var(--aircas-color-panel-background-deep));
  border: 1px solid var(--aircas-color-border);
  border-radius: 8px;
}

.function-operator-panel__filters {
  min-width: 1250px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  padding: 10px;
  border: 1px solid var(--aircas-color-border-light);
  border-radius: 8px;
  background: var(--aircas-color-panel-background);
}

.function-operator-panel__filter-fields,
.function-operator-panel__filter-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.function-operator-panel__keyword {
  width: 200px;
}

.function-operator-panel__filter {
  width: 140px;
}

.function-operator-panel :deep(.function-operator-panel__date .el-icon) {
  color: var(--aircas-color-text-secondary);
}

.function-operator-panel__toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.function-operator-panel__count {
  color: var(--aircas-color-text-secondary);
  font-size: 12px;
}

.function-operator-panel__toolbar-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.function-operator-panel__view {
  display: inline-flex;
  gap: 4px;
}

.function-operator-panel__view :deep(.el-radio-button__inner),
.function-operator-panel__view :deep(.el-radio-button:first-child .el-radio-button__inner),
.function-operator-panel__view :deep(.el-radio-button:last-child .el-radio-button__inner) {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  padding: 0;
}

.function-operator-panel__view-icon {
  width: 14px;
  height: 14px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.6;
}

.function-operator-panel__view-label {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

.function-operator-panel__state {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  gap: 8px;
  color: var(--aircas-color-text-secondary);
}

.function-operator-panel__empty {
  flex: 1;
  min-height: 0;
}

.function-operator-panel__state--error {
  color: var(--aircas-color-danger);
}

.function-operator-panel__cards {
  display: grid;
  flex: 1;
  align-items: start;
  align-content: start;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 12px;
  min-width: 0;
  min-height: 0;
  overflow: auto;
}

.function-operator-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
  padding: 12px;
  border: 1px solid var(--aircas-color-border-light);
  border-radius: 8px;
  background: var(--aircas-color-card-background);
  cursor: pointer;
}

.function-operator-card:hover {
  border-color: var(--aircas-color-primary);
}

.function-operator-card__header,
.function-operator-card__meta,
.function-operator-card__footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.function-operator-card__actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  flex-wrap: wrap;
}

.function-operator-card__name {
  color: var(--aircas-color-text-primary);
  font-size: 14px;
  font-weight: 600;
}

.function-operator-card__description {
  margin: 0;
  overflow: hidden;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  min-height: calc(1.6em * 2);
  height: calc(1.6em * 2);
  color: var(--aircas-color-text-secondary);
  font-size: 12px;
  line-height: 1.6;
}

.function-operator-card__footer {
  margin: 0;
  color: var(--aircas-color-text-secondary);
  font-size: 12px;
}

.function-operator-panel__table {
  flex: 1;
  min-height: 0;
}

.function-operator-panel__pagination {
  display: flex;
  justify-content: flex-end;
}

.function-operator-panel__test-title {
  margin: 0 0 8px;
  color: var(--aircas-color-text-primary);
  font-size: 14px;
}

.function-operator-test__body {
  min-height: 120px;
}

.function-operator-test__state {
  margin: 0;
  color: var(--aircas-color-text-secondary);
  font-size: 13px;
}

.function-operator-test__param-meta {
  margin: 0 0 8px;
  color: var(--aircas-color-text-secondary);
  font-size: 12px;
  line-height: 1.6;
}

.function-operator-test__form {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.function-operator-test__io {
  display: flex;
  gap: 12px;
  align-items: stretch;
}

.function-operator-test__io-item {
  flex: 1 1 0;
  min-width: 0;
  margin-bottom: 0;
}
</style>
