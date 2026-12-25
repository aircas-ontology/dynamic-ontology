<template>
  <div class="space-behavior-workspace">
    <BehaviorCategoryPanel
      :write-disabled="writeDisabled"
      :tree-data="categoryTree"
      :selected-node-id="selectedCategoryId"
      @select-node="selectBehaviorCategory"
      @create="openCategoryCreate"
      @edit="openCategoryEdit"
      @delete="openCategoryDelete"
    />

    <section class="space-behavior-workspace__main">
      <div v-if="status === 'loading'" class="space-behavior-workspace__state" role="status"><AircasLoading>正在加载行为…</AircasLoading></div>
      <div v-else-if="status === 'error'" class="space-behavior-workspace__state space-behavior-workspace__state--error" role="alert">
        <span>{{ errorMessage || "行为工作区加载失败" }}</span>
        <el-button @click="loadSpaceBehaviorWorkspace">重试</el-button>
      </div>
      <BehaviorListPanel
        :write-disabled="writeDisabled"
        v-else
        :category-label="selectedCategoryLabel"
        :items="pagedBehaviors"
        :total="total"
        :page="page"
        :page-size="pageSize"
        :keyword="keyword"
        :status-filter="statusFilter"
        :kind-filter="kindFilter"
        @update:keyword="keyword = $event"
        @update:status-filter="statusFilter = $event"
        @update:kind-filter="kindFilter = $event"
        @query="applyBehaviorFilters"
        @reset="resetBehaviorFilters"
        @create="openBehaviorCreate"
        @view="openBehaviorView"
        @edit="openBehaviorEdit"
        @test="openBehaviorTest"
        @status="openBehaviorStatus"
        @delete="openBehaviorDelete"
        @page-change="changeBehaviorPage"
        @page-size-change="changeBehaviorPageSize"
      />
    </section>

    <BehaviorCategoryFormDialog
      ref="categoryFormRef"
      v-model="categoryFormVisible"
      :mode="categoryFormMode"
      :parent-id="categoryParentId"
      :parent-options="behaviorCategoryParentOptions"
      :initial-name="categoryFormMode === 'edit' ? categoryActionName : ''"
      @submit="handleCategorySubmit"
    />
    <BehaviorCategoryDeleteDialog
      v-model="categoryDeleteVisible"
      :category-name="categoryActionName"
      :blocked="categoryDeleteBlocked"
      :loading="actionLoading"
      @confirm="handleCategoryDelete"
    />
    <BehaviorFormDialog
      ref="behaviorFormRef"
      v-model="behaviorFormVisible"
      :mode="behaviorFormMode"
      :space-id="spaceId"
      :locked-ontology-id="ontologyId"
      :category-tree="categoryTree"
      :default-category-id="selectedCategoryId || ROOT_SPACE_BEHAVIOR_CATEGORY_ID"
      :behavior="activeBehavior"
      @submit="handleBehaviorSubmit"
      @save-copy="handleBehaviorSaveCopy"
      @tree-persisted="handleBehaviorTreePersisted"
    />
    <BehaviorDetailDrawer v-model="behaviorDetailVisible" :space-id="spaceId" :behavior="activeBehavior" />
    <BehaviorTestDialog :apis="behaviorTestApis" v-model="behaviorTestVisible" :space-id="spaceId" :behavior="activeBehavior" />
    <BehaviorTreeTestDialog
      :query-object-catalog="getOntologyCategoryTreeInterface"
      v-model="behaviorTreeTestVisible"
      :space-id="spaceId"
      :behavior="activeBehavior"
      :action-write-allowed="!writeDisabled"
    />
    <BehaviorStatusDialog v-model="behaviorStatusVisible" :behavior="activeBehavior" :loading="actionLoading" @confirm="handleBehaviorStatusSubmit" />
    <BehaviorDeleteDialog
      v-model="behaviorDeleteVisible"
      :behavior-name="activeBehavior?.displayName ?? ''"
      :loading="actionLoading"
      @confirm="handleBehaviorDelete"
    />
  </div>
</template>

<script setup lang="ts">
import { getLoginPermissions } from "@/utils/authToken";
import { resolveSpaceAccess } from "@/utils/spacePermissions";

import { computed, ref } from "vue";
import { ElMessage } from "element-plus";
import { getOntologyCategoryTreeInterface } from "@/apis";
import BehaviorTreeTestDialog from "@/components/BehaviorTreeTestDialog.vue";
import type { SpaceBehaviorDraft, SpaceBehaviorItem, SpaceBehaviorStatusChangeDraft } from "@/types";
import { ROOT_SPACE_BEHAVIOR_CATEGORY_ID } from "@/types";
import AircasLoading from "@/components/AircasLoading.vue";
import { buildCategoryParentTree, type CategoryParentOption } from "@/utils/categoryParentTree";
import { useSpaceBehaviorWorkspace } from "./composables/useSpaceBehaviorWorkspace";
import { findSpaceBehaviorCategoryNode, findSpaceBehaviorCategoryParentId, omitActionLeavesFromCategoryTree } from "./utils/spaceBehaviorOperations";
import BehaviorCategoryPanel from "./components/BehaviorCategoryPanel.vue";
import BehaviorListPanel from "./components/BehaviorListPanel.vue";
import BehaviorCategoryFormDialog from "./components/BehaviorCategoryFormDialog.vue";
import BehaviorCategoryDeleteDialog from "./components/BehaviorCategoryDeleteDialog.vue";
import BehaviorFormDialog from "./components/BehaviorFormDialog.vue";
import BehaviorDetailDrawer from "@/components/BehaviorDetailDrawer.vue";
import BehaviorTestDialog from "@/components/BehaviorTestDialog/BehaviorTestDialog.vue";
import * as behaviorTestApis from "@/apis";
import BehaviorStatusDialog from "./components/BehaviorStatusDialog.vue";
import BehaviorDeleteDialog from "./components/BehaviorDeleteDialog.vue";

const {
  status,
  spaceId,
  ontologyId,
  errorMessage,
  categoryTree,
  selectedCategoryId,
  selectedCategoryLabel,
  keyword,
  statusFilter,
  kindFilter,
  page,
  pageSize,
  total,
  pagedBehaviors,
  actionLoading,
  loadSpaceBehaviorWorkspace,
  selectBehaviorCategory,
  applyBehaviorFilters,
  resetBehaviorFilters,
  changeBehaviorPage,
  changeBehaviorPageSize,
  createBehaviorCategory,
  renameBehaviorCategory,
  deleteBehaviorCategory,
  createBehavior,
  updateBehavior,
  changeBehaviorStatus,
  deleteBehavior,
} = useSpaceBehaviorWorkspace();

const categoryFormRef = ref<{ setLoading: (value: boolean) => void } | null>(null);
const behaviorFormRef = ref<{ setLoading: (value: boolean) => void } | null>(null);
const categoryFormVisible = ref(false);
const categoryFormMode = ref<"create" | "edit">("create");
const categoryParentId = ref(ROOT_SPACE_BEHAVIOR_CATEGORY_ID);
const categoryActionId = ref("");
const categoryActionName = ref("");
const categoryDeleteVisible = ref(false);
const categoryDeleteBlocked = ref(false);
const behaviorFormVisible = ref(false);
const behaviorFormMode = ref<"create" | "edit">("create");
const behaviorDetailVisible = ref(false);
const behaviorTestVisible = ref(false);
const behaviorTreeTestVisible = ref(false);
const behaviorStatusVisible = ref(false);
const behaviorDeleteVisible = ref(false);
const activeBehavior = ref<SpaceBehaviorItem | null>(null);

/**
 * @description 将行为分类树裁剪为父分类选择器节点（去掉行为叶子）。
 * @param nodes 分类树。
 * @returns 父分类选项树。
 */
function mapBehaviorCategoryParentOptions(nodes: ReturnType<typeof omitActionLeavesFromCategoryTree>): CategoryParentOption[] {
  return nodes.map((node) => ({
    id: node.id,
    label: node.label,
    children: mapBehaviorCategoryParentOptions(node.children),
  }));
}

const behaviorCategoryParentOptions = computed(() => {
  const excludedId = categoryFormMode.value === "edit" ? categoryActionId.value : "";
  const tree = buildCategoryParentTree(mapBehaviorCategoryParentOptions(omitActionLeavesFromCategoryTree(categoryTree.value)), excludedId);
  return tree.length || categoryFormMode.value === "edit" ? tree : [{ id: ROOT_SPACE_BEHAVIOR_CATEGORY_ID, label: "根分类", children: [] }];
});

/**
 * @description 打开新建子分类弹窗。
 * @param parentId 父分类 id。
 */
function openCategoryCreate(parentId: string): void {
  categoryFormMode.value = "create";
  categoryParentId.value = parentId || ROOT_SPACE_BEHAVIOR_CATEGORY_ID;
  categoryActionName.value = "";
  categoryFormVisible.value = true;
}

/**
 * @description 打开编辑分类弹窗。
 * @param categoryId 分类 id。
 */
function openCategoryEdit(categoryId: string): void {
  const node = findSpaceBehaviorCategoryNode(categoryTree.value, categoryId);
  if (!node) return;
  categoryFormMode.value = "edit";
  categoryActionId.value = categoryId;
  categoryActionName.value = node.label;
  categoryParentId.value = findSpaceBehaviorCategoryParentId(categoryTree.value, categoryId) || ROOT_SPACE_BEHAVIOR_CATEGORY_ID;
  categoryFormVisible.value = true;
}

/**
 * @description 打开删除分类确认弹窗；含子分类或行为时禁止确认。
 * @param categoryId 分类 id。
 */
function openCategoryDelete(categoryId: string): void {
  const node = findSpaceBehaviorCategoryNode(categoryTree.value, categoryId);
  if (!node) return;
  categoryActionId.value = categoryId;
  categoryActionName.value = node.label;
  categoryDeleteBlocked.value =
    node.children.some((child) => child.kind === "category") || node.count > 0 || node.children.some((child) => child.kind === "action");
  categoryDeleteVisible.value = true;
}

/**
 * @description 提交分类新建或重命名（可调整父分类）。
 * @param name 分类名称。
 * @param parentId 父分类 id。
 */
async function handleCategorySubmit(name: string, parentId: string): Promise<void> {
  const ok =
    categoryFormMode.value === "create" ? await createBehaviorCategory(parentId, name) : await renameBehaviorCategory(categoryActionId.value, name, parentId);
  categoryFormRef.value?.setLoading(false);
  if (!ok) {
    ElMessage.error("分类保存失败");
    return;
  }
  categoryFormVisible.value = false;
  ElMessage.success(categoryFormMode.value === "create" ? "分类已创建" : "分类已更新");
}

/**
 * @description 确认删除空分类。
 */
async function handleCategoryDelete(): Promise<void> {
  const result = await deleteBehaviorCategory(categoryActionId.value);
  if (!result.ok) {
    categoryDeleteBlocked.value = result.reason === "has-children" || result.reason === "has-behaviors";
    ElMessage.error(result.reason === "root" ? "根分类不可删除" : "分类删除失败");
    return;
  }
  categoryDeleteVisible.value = false;
  ElMessage.success("分类已删除");
}

/**
 * @description 打开新建行为弹窗。
 */
function openBehaviorCreate(): void {
  behaviorFormMode.value = "create";
  activeBehavior.value = null;
  behaviorFormVisible.value = true;
}

/**
 * @description 打开查看行为抽屉。
 * @param item 行为记录。
 */
function openBehaviorView(item: SpaceBehaviorItem): void {
  activeBehavior.value = item;
  behaviorDetailVisible.value = true;
}

/**
 * @description 打开编辑行为弹窗；已发布/失效时弹框内只读查看。
 * @param item 行为记录。
 */
function openBehaviorEdit(item: SpaceBehaviorItem): void {
  behaviorFormMode.value = "edit";
  activeBehavior.value = item;
  behaviorFormVisible.value = true;
}

/**
 * @description 打开行为测试弹窗；支持行为树、应用行为，以及基础行为的属性值/基础函数算子/关系实例。
 * @param item 行为记录。
 */
function openBehaviorTest(item: SpaceBehaviorItem): void {
  if (writeDisabled.value) {
    ElMessage.warning("当前空间没有行为写权限，无法测试");
    return;
  }
  if (item.kind === "behaviorTree") {
    if (!item.behaviorApiName.trim()) {
      ElMessage.warning("当前行为缺少 api 名称，无法读取执行要求");
      return;
    }
    activeBehavior.value = item;
    behaviorTreeTestVisible.value = true;
    return;
  }
  const isApplicationTest = item.kind === "application";
  const isSupportedBasicTest =
    item.kind === "basic" && (item.valueType === "attributeValue" || item.valueType === "basicFunctionOperator" || item.valueType === "relationInstance");
  if (!isApplicationTest && !isSupportedBasicTest) {
    ElMessage.info("当前仅支持行为树、应用行为，以及基础行为-属性值/基础函数算子/关系实例测试");
    return;
  }
  if (!isApplicationTest && item.valueType !== "basicFunctionOperator" && !item.ontologyUniqIdentifier.trim()) {
    ElMessage.warning("当前行为缺少对象标识，无法加载实体列表");
    return;
  }
  activeBehavior.value = item;
  behaviorTestVisible.value = true;
}

/**
 * @description 打开行为状态管理弹窗。
 * @param item 行为记录。
 */
function openBehaviorStatus(item: SpaceBehaviorItem): void {
  activeBehavior.value = item;
  behaviorStatusVisible.value = true;
}

/**
 * @description 打开删除行为确认弹窗；已发布行为不允许删除。
 * @param item 行为记录。
 */
function openBehaviorDelete(item: SpaceBehaviorItem): void {
  if (item.status === "published") {
    ElMessage.warning("已发布行为不可删除，请先改为草稿后再操作");
    return;
  }
  activeBehavior.value = item;
  behaviorDeleteVisible.value = true;
}

/**
 * @description 行为树编排保存成功后刷新工作区列表，不关闭表单。
 */
async function handleBehaviorTreePersisted(): Promise<void> {
  await loadSpaceBehaviorWorkspace();
}

/**
 * @description 提交行为新建或就地编辑；创建时属性值基础行为走真实接口。
 * @param draft 行为草稿。
 */
async function handleBehaviorSubmit(draft: SpaceBehaviorDraft): Promise<void> {
  if (behaviorFormMode.value === "create") {
    const result = await createBehavior({ ...draft, status: "draft" });
    behaviorFormRef.value?.setLoading(false);
    if (!result.ok) {
      ElMessage.error(result.message || "行为创建失败");
      return;
    }
    behaviorFormVisible.value = false;
    ElMessage.success("行为已创建");
    return;
  }
  if (!activeBehavior.value || activeBehavior.value.status === "disabled") {
    behaviorFormRef.value?.setLoading(false);
    return;
  }
  const result = await updateBehavior(activeBehavior.value.id, draft);
  behaviorFormRef.value?.setLoading(false);
  if (!result.ok) {
    ElMessage.error(result.message || "行为保存失败");
    return;
  }
  behaviorFormVisible.value = false;
  ElMessage.success("行为已更新");
}

/**
 * @description 将已发布行为另存为独立草稿副本，不修改原行为；本轮仍仅写本地 Mock。
 * @param draft 行为草稿。
 */
async function handleBehaviorSaveCopy(draft: SpaceBehaviorDraft): Promise<void> {
  const result = await createBehavior({ ...draft, status: "draft" }, { useRemotePropertyValueAction: false });
  behaviorFormRef.value?.setLoading(false);
  if (!result.ok) {
    ElMessage.error(result.message || "另存草稿失败");
    return;
  }
  behaviorFormVisible.value = false;
  ElMessage.success("已另存为草稿副本");
}

/**
 * @description 确认行为状态变更。
 * @param draft 状态变更草稿。
 */
async function handleBehaviorStatusSubmit(draft: SpaceBehaviorStatusChangeDraft): Promise<void> {
  if (!activeBehavior.value) return;
  const result = await changeBehaviorStatus(activeBehavior.value.id, draft);
  if (!result.ok) {
    ElMessage.error(result.message || "状态变更失败");
    return;
  }
  behaviorStatusVisible.value = false;
  ElMessage.success(draft.operation === "publish" ? "发布成功" : "撤销发布成功");
}

/**
 * @description 确认删除行为。
 */
async function handleBehaviorDelete(): Promise<void> {
  if (!activeBehavior.value) return;
  const ok = await deleteBehavior(activeBehavior.value.id);
  if (!ok) {
    ElMessage.error("行为删除失败");
    return;
  }
  behaviorDeleteVisible.value = false;
  ElMessage.success("行为已删除");
}
const loginPermissions = getLoginPermissions();
const writeDisabled = computed(() => !resolveSpaceAccess(spaceId.value, "ACTION", loginPermissions).write);
</script>

<style scoped lang="scss">
.space-behavior-workspace {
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
.space-behavior-workspace__main {
  display: flex;
  min-width: 0;
  min-height: 0;
  flex-direction: column;
  overflow: hidden;
}
.space-behavior-workspace__state {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  min-height: 160px;
  color: var(--aircas-color-text-secondary);
  font-size: 14px;
}
.space-behavior-workspace__state--error {
  color: var(--aircas-color-warning);
}
</style>
