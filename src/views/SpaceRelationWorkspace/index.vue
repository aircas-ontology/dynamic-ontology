<template>
  <div class="space-relation-workspace">
    <RelationCategoryPanel
      :write-disabled="writeDisabled"
      :tree-data="categoryPanelTreeData"
      :selected-node-id="selectedRelationCategoryId"
      :relations="categoryPanelRelations"
      :can-create="!browseOnly"
      :can-update="!browseOnly"
      :can-delete="!browseOnly"
      @select-node="selectRelationCategory"
      @edit-relation="openRelationFromTree"
      @create="openCategoryCreate"
      @edit="openCategoryEdit"
      @delete="openCategoryDelete"
    />

    <section class="space-relation-workspace__main">
      <header class="space-relation-workspace__header">
        <div class="space-relation-workspace__title">
          <h2>{{ selectedRelationCategoryLabel }}</h2>
          <span>
            空间内多对象关系 · {{ visibleSpaceRelations.length }} 条
            <template v-if="relationFilter.applied"> （中心对象：{{ graphSeedNames[0] }}） </template>
          </span>
        </div>
        <div class="space-relation-workspace__actions">
          <div v-if="!isObjectRelationPage" class="space-relation-workspace__filter">
            <el-select
              v-model="draftSeedName"
              filterable
              clearable
              placeholder="筛选对象（单选，结果以该对象为中心）"
              class="space-relation-workspace__filter-objects"
              @change="handleSeedChange"
            >
              <el-option v-for="item in relationObjectOptions" :key="item.value" :label="item.label" :value="item.value" />
            </el-select>
            <el-button @click="resetFilter">重置</el-button>
          </div>
          <el-radio-group
            v-if="relationFilter.applied"
            :model-value="relationFilter.maxHop"
            class="space-relation-workspace__hop-switch"
            ariaLabel="关系跳数"
            @update:model-value="handleMaxHopChange"
          >
            <el-radio-button :value="1">1跳</el-radio-button>
            <el-radio-button :value="2">2跳</el-radio-button>
          </el-radio-group>
          <el-button v-if="!browseOnly" :icon="Plus" data-onboarding="relation-create-open" :disabled="writeDisabled" @click="openRelationCreate"
            >添加</el-button
          >
          <el-radio-group
            :model-value="relationViewMode"
            class="space-relation-workspace__view-switch"
            ariaLabel="展示方式"
            @update:model-value="handleRelationViewModeChange"
          >
            <el-tooltip content="三维关系图" placement="top">
              <el-radio-button value="graph">
                <svg class="space-relation-workspace__view-icon" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 3 20 7.5v9L12 21 4 16.5v-9L12 3Z" />
                  <path d="M12 12 20 7.5M12 12v9M12 12 4 7.5" />
                </svg>
                <span class="space-relation-workspace__visually-hidden">三维关系图视图</span>
              </el-radio-button>
            </el-tooltip>
            <el-tooltip content="二维关系图" placement="top">
              <el-radio-button value="graph2d">
                <svg class="space-relation-workspace__view-icon" viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="5" cy="6" r="1.8" />
                  <circle cx="19" cy="6" r="1.8" />
                  <circle cx="12" cy="18" r="1.8" />
                  <path d="M6.6 7.2 11 16.4M17.4 7.2 13 16.4M6.8 6h10.4" />
                </svg>
                <span class="space-relation-workspace__visually-hidden">二维关系图视图</span>
              </el-radio-button>
            </el-tooltip>
            <el-tooltip content="列表" placement="top">
              <el-radio-button value="list">
                <svg class="space-relation-workspace__view-icon" viewBox="0 0 24 24" aria-hidden="true">
                  <rect x="3" y="4" width="18" height="16" rx="2" />
                  <path d="M3 9h18M3 14h18M9 9v11M15 9v11" />
                </svg>
                <span class="space-relation-workspace__visually-hidden">列表视图</span>
              </el-radio-button>
            </el-tooltip>
          </el-radio-group>
        </div>
      </header>

      <div v-if="status === 'loading'" class="space-relation-workspace__state" role="status"><AircasLoading>加载中...</AircasLoading></div>
      <div v-else-if="status === 'error'" class="space-relation-workspace__state space-relation-workspace__state-error" role="alert">
        <span>{{ errorMessage }}</span>
        <el-button @click="loadSpaceRelationWorkspace">重试</el-button>
      </div>
      <template v-else>
        <RelationGraphView
          v-if="relationViewMode === 'graph'"
          :readonly="browseOnly"
          :write-disabled="writeDisabled"
          layout-mode="network"
          :items="visibleSpaceRelations"
          :seed-names="graphSeedNames"
          :max-hop="graphMaxHop"
          @edit="openRelationEdit"
          @delete="openRelationDelete"
        />
        <RelationGraph2dView
          v-else-if="relationViewMode === 'graph2d'"
          :readonly="browseOnly"
          :write-disabled="writeDisabled"
          :items="visibleSpaceRelations"
          :seed-names="graphSeedNames"
          @edit="openRelationEdit"
          @delete="openRelationDelete"
        />
        <template v-else>
          <div v-if="visibleSpaceRelations.length" class="space-relation-workspace__table-wrap">
            <el-table :data="visibleSpaceRelations" stripe height="100%" class="aircas-table--accent-header space-relation-workspace__table">
              <el-table-column prop="sourceName" label="源对象" min-width="140" show-overflow-tooltip />
              <el-table-column prop="targetName" label="目标对象" min-width="120" show-overflow-tooltip />
              <el-table-column label="关系名称" min-width="140" show-overflow-tooltip>
                <template #default="{ row }"
                  ><span class="space-relation-workspace__name">{{ row.displayName }}</span></template
                >
              </el-table-column>
              <el-table-column prop="categoryName" label="类型" min-width="110" show-overflow-tooltip />
              <el-table-column prop="description" label="描述" min-width="180" show-overflow-tooltip />
              <el-table-column prop="apiName" label="API 名称" min-width="140" show-overflow-tooltip />
              <el-table-column label="操作" width="180" fixed="right">
                <template #default="scope">
                  <div class="space-relation-workspace__row-actions">
                    <el-button v-if="browseOnly" size="small" @click="openRelationDetail(asRelation(scope.row))">查看</el-button>
                    <template v-else>
                      <el-button size="small" :disabled="writeDisabled" @click="openRelationEdit(asRelation(scope.row))">编辑</el-button>
                      <el-button type="danger" size="small" :disabled="writeDisabled" @click="openRelationDelete(asRelation(scope.row))">删除</el-button>
                    </template>
                  </div>
                </template>
              </el-table-column>
            </el-table>
          </div>
          <el-empty v-else class="space-relation-workspace__empty" description="暂无关系类" :image-size="72" />
        </template>
      </template>
    </section>

    <RelationCategoryFormDialog
      ref="categoryFormRef"
      v-model="categoryFormVisible"
      :mode="categoryFormMode"
      :parent-label="categoryParentLabel"
      :initial-name="categoryFormMode === 'edit' ? categoryActionName : ''"
      :parent-id="categoryParentId"
      :parent-options="relationCategoryParentOptions"
      @submit="handleCategorySubmit"
    />
    <RelationCategoryDeleteDialog
      v-model="categoryDeleteVisible"
      :category-name="categoryActionName"
      :blocked="categoryDeleteBlocked"
      :loading="actionLoading"
      @confirm="handleCategoryDelete"
    />
    <SpaceRelationFormDialog
      ref="relationFormRef"
      v-model="relationFormVisible"
      :mode="relationFormMode"
      :space-id="spaceId"
      :category-options="relationCategoryOptions"
      :object-options="relationObjectOptions"
      :default-category-id="selectedRelationCategoryId || ROOT_RELATION_CATEGORY_ID"
      :relation="activeRelation"
      @submit="handleRelationSubmit"
    />
    <RelationDetailDialog v-model="relationDetailVisible" :relation="activeRelation" />
    <RelationDeleteDialog
      v-model="relationDeleteVisible"
      :display-name="activeRelation?.displayName || ''"
      :loading="actionLoading"
      @confirm="handleRelationDelete"
    />
  </div>
</template>

<script setup lang="ts">
import { getLoginPermissions } from "@/utils/authToken";
import { resolveSpaceAccess } from "@/utils/spacePermissions";

import { computed, ref, watch } from "vue";
import { useRoute } from "vue-router";
import { ElMessage } from "element-plus";
import { Plus } from "@element-plus/icons-vue";
import type { CreateOntologyLinkParams, OntologyRelationClass, RelationClassWritePayload, UpdateOntologyLinkParams } from "@/types";
import { ROOT_RELATION_CATEGORY_ID } from "@/types";
import {
  deleteOntologyLinkInterface,
  deleteOntologyRelationCategoryTreeInterface,
  postCreateOntologyLinkInterface,
  postCreateOntologyRelationCategoryTreeInterface,
  putUpdateOntologyLinkInterface,
  putUpdateOntologyRelationCategoryNameInterface,
} from "@/apis";
import AircasLoading from "@/components/AircasLoading.vue";
import { useSpaceRelationWorkspace } from "./composables/useSpaceRelationWorkspace";
import { collectCategoryIds, findRelationCategoryNode } from "./utils/relationOperations";
import { buildCategoryParentTree } from "@/utils/categoryParentTree";
import RelationCategoryPanel from "./components/RelationCategoryPanel.vue";
import RelationGraphView from "@/components/OntologyRelationGraph3d.vue";
import RelationCategoryFormDialog from "./components/RelationCategoryFormDialog.vue";
import RelationCategoryDeleteDialog from "./components/RelationCategoryDeleteDialog.vue";
import RelationDeleteDialog from "./components/RelationDeleteDialog.vue";
import RelationGraph2dView from "./components/RelationGraph2dView.vue";
import SpaceRelationFormDialog from "./components/SpaceRelationFormDialog.vue";
import RelationDetailDialog from "./components/RelationDetailDialog.vue";

const route = useRoute();
const browseOnly = computed(() => route.meta.browseOnly === true);

const {
  status,
  errorMessage,
  spaceId,
  isObjectRelationPage,
  relationCategoryTree,
  relations,
  relationObjectOptions,
  selectedRelationCategoryId,
  selectedRelationCategoryLabel,
  relationCategoryOptions,
  visibleSpaceRelations,
  categoryPanelRelations,
  categoryPanelTreeData,
  relationViewMode,
  relationFilter,
  graphSeedNames,
  graphMaxHop,
  loadSpaceRelationWorkspace,
  selectRelationCategory,
  setRelationViewMode,
  setRelationFilterMaxHop,
  applyRelationFilter,
  findRelationCategoryLabel,
} = useSpaceRelationWorkspace();

const categoryFormRef = ref<InstanceType<typeof RelationCategoryFormDialog> | null>(null);
const relationFormRef = ref<InstanceType<typeof SpaceRelationFormDialog> | null>(null);
const categoryFormVisible = ref(false);
const categoryFormMode = ref<"create" | "edit">("create");
const categoryDeleteVisible = ref(false);
const categoryActionId = ref("");
const categoryParentId = ref(ROOT_RELATION_CATEGORY_ID);
const categoryParentLabel = ref("全部关系");
const categoryActionName = ref("");
const relationCategoryParentOptions = computed(() => {
  const excludedId = categoryFormMode.value === "edit" ? categoryActionId.value : "";
  const tree = buildCategoryParentTree(relationCategoryTree.value, excludedId);
  return tree.length || categoryFormMode.value === "edit" ? tree : [{ id: ROOT_RELATION_CATEGORY_ID, label: "根分类", children: [] }];
});
const relationFormVisible = ref(false);
const relationFormMode = ref<"create" | "edit">("create");
const relationDeleteVisible = ref(false);
const relationDetailVisible = ref(false);
const activeRelation = ref<OntologyRelationClass | null>(null);
const actionLoading = ref(false);
const draftSeedName = ref("");

const categoryDeleteBlocked = computed(() => {
  const node = findRelationCategoryNode(relationCategoryTree.value, categoryActionId.value);
  if (!node) return true;
  const ids = new Set(collectCategoryIds(node));
  return relations.value.some((item) => ids.has(item.categoryId));
});

watch(
  relationFilter,
  (value) => {
    draftSeedName.value = value.seedNames[0] ?? "";
  },
  { immediate: true, deep: true },
);

function asRelation(row: unknown): OntologyRelationClass {
  return row as OntologyRelationClass;
}

/**
 * @description 处理关系视图切换，校验值合法后再更新视图模式
 * @param value 单选按钮组抛出的原始值
 * @returns
 */
function handleRelationViewModeChange(value: unknown) {
  if (value === "graph" || value === "graph2d" || value === "list") setRelationViewMode(value);
}

function handleSeedChange(value: string | number | boolean | undefined) {
  const seed = typeof value === "string" ? value.trim() : "";
  draftSeedName.value = seed;
  applyRelationFilter(seed ? [seed] : []);
}

/**
 * @description 处理关系跳数切换，仅接受 1 跳与 2 跳。
 * @param value 单选按钮组抛出的原始值。
 */
function handleMaxHopChange(value: unknown) {
  if (value === 1 || value === 2) setRelationFilterMaxHop(value);
}

function resetFilter() {
  applyRelationFilter([]);
  setRelationFilterMaxHop(1);
  draftSeedName.value = "";
}

function openCategoryCreate(parentId: string) {
  categoryFormMode.value = "create";
  categoryParentId.value = parentId || ROOT_RELATION_CATEGORY_ID;
  categoryParentLabel.value = parentId ? findRelationCategoryLabel(parentId) || "全部关系" : "根分类";
  categoryActionName.value = "";
  categoryFormVisible.value = true;
}

function openCategoryEdit(categoryId: string) {
  categoryFormMode.value = "edit";
  categoryActionId.value = categoryId;
  categoryActionName.value = findRelationCategoryLabel(categoryId);
  categoryParentId.value = findParentCategoryId(relationCategoryTree.value, categoryId);
  categoryFormVisible.value = true;
}

function openCategoryDelete(categoryId: string) {
  categoryActionId.value = categoryId;
  categoryActionName.value = findRelationCategoryLabel(categoryId);
  categoryDeleteVisible.value = true;
}

/**
 * @description 创建或修改关系分类名称：创建走 POST，修改走 PUT；成功后刷新分类树。
 * @param name 分类名称。
 */
function findParentCategoryId(nodes: typeof relationCategoryTree.value, id: string, parent = ROOT_RELATION_CATEGORY_ID): string {
  for (const node of nodes) {
    if (node.id === id) return parent;
    const found = findParentCategoryId(node.children, id, node.id);
    if (found) return found;
  }
  return "";
}

async function handleCategorySubmit(name: string, parentId: string) {
  const space = spaceId.value;
  const numericSpaceId = Number(space);

  if (categoryFormMode.value === "edit") {
    const numericCategoryId = Number(categoryActionId.value);
    if (!space || !Number.isInteger(numericSpaceId) || !Number.isInteger(numericCategoryId)) {
      ElMessage.error("缺少空间或分类 id，无法修改关系分类名称。");
      categoryFormRef.value?.setLoading(false);
      return;
    }
    actionLoading.value = true;
    categoryFormRef.value?.setLoading(true);
    try {
      const response = await putUpdateOntologyRelationCategoryNameInterface({
        spaceId: numericSpaceId,
        categoryId: numericCategoryId,
        parentId: Number(parentId) || 0,
        name,
      });
      if (response.code !== 200) {
        throw new Error(response.message || "修改关系分类名称失败");
      }
      categoryFormVisible.value = false;
      ElMessage.success("分类已更新");
      await loadSpaceRelationWorkspace();
    } catch (cause) {
      ElMessage.error(cause instanceof Error && cause.message.trim() ? cause.message : "修改关系分类名称失败，请重试。");
      categoryFormRef.value?.setLoading(false);
    } finally {
      actionLoading.value = false;
    }
    return;
  }

  const numericParentId = parentId === ROOT_RELATION_CATEGORY_ID ? 0 : Number(parentId);
  if (!space || !Number.isInteger(numericSpaceId) || !Number.isInteger(numericParentId)) {
    ElMessage.error("缺少空间或父分类 id，无法创建关系分类。");
    categoryFormRef.value?.setLoading(false);
    return;
  }

  actionLoading.value = true;
  categoryFormRef.value?.setLoading(true);
  try {
    const response = await postCreateOntologyRelationCategoryTreeInterface({
      spaceId: numericSpaceId,
      parentId: numericParentId,
      name,
    });
    if (response.code !== 200) {
      throw new Error(response.message || "创建关系分类失败");
    }
    categoryFormVisible.value = false;
    ElMessage.success("分类已添加");
    await loadSpaceRelationWorkspace();
  } catch (cause) {
    ElMessage.error(cause instanceof Error && cause.message.trim() ? cause.message : "创建关系分类失败，请重试。");
    categoryFormRef.value?.setLoading(false);
  } finally {
    actionLoading.value = false;
  }
}

/**
 * @description 删除关系分类：提交 spaceId 与 categoryId；成功后关闭弹框并刷新分类树。
 */
async function handleCategoryDelete() {
  if (categoryDeleteBlocked.value) return;
  const space = spaceId.value;
  const numericSpaceId = Number(space);
  const numericCategoryId = Number(categoryActionId.value);
  if (!space || !Number.isInteger(numericSpaceId) || !Number.isInteger(numericCategoryId)) {
    ElMessage.error("缺少空间或分类 id，无法删除关系分类。");
    return;
  }
  actionLoading.value = true;
  try {
    const response = await deleteOntologyRelationCategoryTreeInterface({
      spaceId: numericSpaceId,
      categoryId: numericCategoryId,
    });
    if (response.code !== 200) {
      throw new Error(response.message || "删除关系分类失败");
    }
    categoryDeleteVisible.value = false;
    ElMessage.success("分类已删除");
    await loadSpaceRelationWorkspace();
  } catch (cause) {
    ElMessage.error(cause instanceof Error && cause.message.trim() ? cause.message : "删除关系分类失败，请重试。");
  } finally {
    actionLoading.value = false;
  }
}

function openRelationCreate() {
  relationFormMode.value = "create";
  activeRelation.value = null;
  relationFormVisible.value = true;
}

function openRelationEdit(item: OntologyRelationClass) {
  if (browseOnly.value) return;
  relationFormMode.value = "edit";
  activeRelation.value = item;
  relationFormVisible.value = true;
}

/**
 * @description 在浏览模式下查看关系详情。
 * @param item 当前关系。
 */
function openRelationDetail(item: OntologyRelationClass) {
  activeRelation.value = item;
  relationDetailVisible.value = true;
}

/**
 * @description 将分类树关系叶子转为列表项并打开只读关系详情弹窗；编辑入口仅保留表格"编辑"按钮。
 * @param relationId 关系 id。
 */
function openRelationFromTree(relationId: string) {
  const item = relations.value.find((relation) => relation.id === relationId);
  if (!item) return;
  activeRelation.value = item;
  relationDetailVisible.value = true;
}

function openRelationDelete(item: OntologyRelationClass) {
  activeRelation.value = item;
  relationDeleteVisible.value = true;
}

/**
 * @description 将表单分类 id 转为接口可选的数字 categoryId；根常量或非法值时省略。
 * @param categoryId 表单分类 id。
 * @returns 可提交的分类 id，或 undefined。
 */
function resolveCreateLinkCategoryId(categoryId: string | undefined): number | undefined {
  const trimmed = categoryId?.trim() ?? "";
  if (!trimmed || trimmed === ROOT_RELATION_CATEGORY_ID) return undefined;
  const numericCategoryId = Number(trimmed);
  return Number.isInteger(numericCategoryId) ? numericCategoryId : undefined;
}

/**
 * @description 将表单分类 id 转为更新关系接口必填的数字 categoryId。
 * @param categoryId 表单分类 id。
 * @returns 可提交的分类 id，非法时为 undefined。
 */
function resolveUpdateLinkCategoryId(categoryId: string | undefined): number | undefined {
  const trimmed = categoryId?.trim() ?? "";
  if (!trimmed) return undefined;
  const numericCategoryId = Number(trimmed);
  return Number.isInteger(numericCategoryId) ? numericCategoryId : undefined;
}

/**
 * @description 提交关系表单：创建走 POST `/ontology/link`；编辑走 PUT `/ontology/link`；成功后刷新关系树。
 * @param payload 关系写载荷；create 时 sourceName/targetName 为对象 uniqueIdentifier。
 */
async function handleRelationSubmit(payload: RelationClassWritePayload) {
  if (relationFormMode.value === "edit") {
    const uniqueIdentifier = activeRelation.value?.id?.trim() ?? "";
    const categoryId = resolveUpdateLinkCategoryId(payload.categoryId);
    const description = payload.description.trim();
    if (!uniqueIdentifier || categoryId === undefined || !payload.displayName.trim() || !description) {
      ElMessage.error("请填写关系名称、分类和描述后再保存。");
      relationFormRef.value?.setLoading(false);
      return;
    }

    const requestBody: UpdateOntologyLinkParams = {
      uniqueIdentifier,
      name: payload.displayName.trim(),
      categoryId,
      description,
    };

    actionLoading.value = true;
    relationFormRef.value?.setLoading(true);
    try {
      const response = await putUpdateOntologyLinkInterface(requestBody);
      if (response.code !== 200) {
        throw new Error(response.message || "修改关系失败");
      }
      relationFormVisible.value = false;
      ElMessage.success("关系已更新");
      await loadSpaceRelationWorkspace();
    } catch (cause) {
      ElMessage.error(cause instanceof Error && cause.message.trim() ? cause.message : "修改关系失败，请重试。");
    } finally {
      actionLoading.value = false;
      relationFormRef.value?.setLoading(false);
    }
    return;
  }

  const space = spaceId.value;
  const numericSpaceId = Number(space);
  if (!space || !Number.isInteger(numericSpaceId)) {
    ElMessage.error("缺少空间 id，无法创建关系。");
    relationFormRef.value?.setLoading(false);
    return;
  }

  const requestBody: CreateOntologyLinkParams = {
    name: payload.displayName,
    ontologyUniqueIdentifierFrom: payload.sourceName,
    ontologyUniqueIdentifierTo: payload.targetName,
    apiName: payload.apiName,
    spaceId: numericSpaceId,
  };
  const categoryId = resolveCreateLinkCategoryId(payload.categoryId);
  if (categoryId !== undefined) requestBody.categoryId = categoryId;
  const description = payload.description.trim();
  if (description) requestBody.description = description;

  actionLoading.value = true;
  relationFormRef.value?.setLoading(true);
  try {
    const response = await postCreateOntologyLinkInterface(requestBody);
    if (response.code !== 200) {
      throw new Error(response.message || "创建关系失败");
    }
    relationFormVisible.value = false;
    ElMessage.success("关系已添加");
    await loadSpaceRelationWorkspace();
  } catch (cause) {
    ElMessage.error(cause instanceof Error && cause.message.trim() ? cause.message : "创建关系失败，请重试。");
  } finally {
    actionLoading.value = false;
    relationFormRef.value?.setLoading(false);
  }
}

/**
 * @description 删除关系：提交关系唯一标识；表格与三维图删除共用此确认逻辑；成功后关闭弹框并刷新关系树。
 */
async function handleRelationDelete() {
  if (!activeRelation.value) return;
  const linkUniqIdentifier = activeRelation.value.id.trim();
  if (!linkUniqIdentifier) {
    ElMessage.error("缺少关系唯一标识，无法删除。");
    return;
  }
  actionLoading.value = true;
  try {
    const response = await deleteOntologyLinkInterface({ linkUniqIdentifier });
    if (response.code !== 200) {
      throw new Error(response.message || "删除关系失败");
    }
    relationDeleteVisible.value = false;
    activeRelation.value = null;
    ElMessage.success("关系已删除");
    await loadSpaceRelationWorkspace();
  } catch (cause) {
    ElMessage.error(cause instanceof Error && cause.message.trim() ? cause.message : "删除关系失败，请重试。");
  } finally {
    actionLoading.value = false;
  }
}
const loginPermissions = getLoginPermissions();
const writeDisabled = computed(() => !resolveSpaceAccess(spaceId.value, "RELATION", loginPermissions).write);
</script>

<style scoped lang="scss">
.space-relation-workspace {
  display: grid;
  grid-template-columns: 360px minmax(0, 1fr);
  gap: 8px;
  min-width: 0;
  min-height: 0;
  flex: 1;
  width: 100%;
  height: 100%;
  overflow: hidden;
}
.space-relation-workspace__main {
  display: flex;
  min-width: 0;
  min-height: 0;
  flex-direction: column;
  gap: 8px;
  overflow: hidden;
}
.space-relation-workspace__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 52px;
  padding: 8px 12px;
  border: 1px solid var(--aircas-color-border);
  border-radius: 8px;
  background: linear-gradient(135deg, var(--aircas-color-panel-background), var(--aircas-color-panel-background-deep));
  box-shadow: inset 0 0 18px var(--aircas-color-effect-page-glow);
}

:root:not(.dark) .space-relation-workspace__header {
  background: linear-gradient(135deg, var(--aircas-color-card-background), var(--aircas-color-panel-background-deep));
}
.space-relation-workspace__title {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 2px;
}
.space-relation-workspace__title h2 {
  margin: 0;
  color: var(--aircas-color-text-primary);
  font-size: 16px;
  font-weight: 600;
}
.space-relation-workspace__title span {
  color: var(--aircas-color-text-secondary);
  font-size: 12px;
}
.space-relation-workspace__actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  flex: 1;
  min-width: 0;
  gap: 8px;
}
.space-relation-workspace__filter {
  display: flex;
  align-items: center;
  min-width: 0;
  gap: 8px;
}
.space-relation-workspace__view-switch {
  display: inline-flex;
  gap: 4px;
}
.space-relation-workspace__view-switch :deep(.el-radio-button__inner),
.space-relation-workspace__view-switch :deep(.el-radio-button:first-child .el-radio-button__inner),
.space-relation-workspace__view-switch :deep(.el-radio-button:last-child .el-radio-button__inner) {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  padding: 0;
}
.space-relation-workspace__view-icon {
  width: 14px;
  height: 14px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.6;
}
.space-relation-workspace__visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
  border: 0;
}
.space-relation-workspace__filter-objects {
  width: min(320px, 36vw);
}
.space-relation-workspace__state {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  min-height: 160px;
  color: var(--aircas-color-text-secondary);
  font-size: 14px;
}
.space-relation-workspace__state-error {
  color: var(--aircas-color-warning);
}
.space-relation-workspace__empty {
  flex: 1;
  min-height: 0;
}
.space-relation-workspace__table-wrap {
  min-width: 0;
  min-height: 0;
  flex: 1;
  overflow: hidden;
  border: 1px solid var(--aircas-color-border);
  border-radius: 8px;
}
.space-relation-workspace__name {
  color: var(--aircas-color-text-primary);
  font-weight: 600;
}
.space-relation-workspace__row-actions {
  display: inline-flex;
  gap: 8px;
}
</style>
