<template>
  <section class="object-workspace-panel" aria-label="对象工作区">
    <div v-if="status === 'loading'" class="object-workspace-panel__state" role="status"><AircasLoading>正在加载对象…</AircasLoading></div>
    <div v-else-if="status === 'error'" class="object-workspace-panel__state" role="alert">
      <span>{{ error }}</span>
      <el-button type="primary" @click="load">重试</el-button>
    </div>
    <div v-else class="object-workspace-panel__layout">
      <ConceptHierarchyTree
        :write-disabled="writeDisabled"
        :browse-only="browseOnly"
        :tree="workspaceTree"
        :objects="inheritanceObjects"
        :space-name="spaceDisplayName"
        :selected-node-id="selectedNodeId"
        @select="selectNode"
        @select-object="locateObjectFromTree"
        @create="openCategoryTreeCreateDialog"
        @create-child="openCategoryChildDialog"
        @create-inherited="openInheritedOntologyObjectCreateDialog"
        @rename="openCategoryRenameDialog"
        @delete="openCategoryDeleteDialog"
      />
      <OntologyObjectList
        :write-disabled="writeDisabled"
        :browse-only="browseOnly"
        :sections="workspaceSections"
        :view-mode="viewMode"
        :location-target="locationTarget"
        @update:view-mode="viewMode = $event"
        @locate-parent="locateParent"
        @action="handleAction"
        @batch-export="exportSelectedObjects"
      />
    </div>
    <CategoryTreeCreateDialog
      v-model="categoryTreeDialogVisible"
      :submitting="categoryTreeSubmitting"
      :error="categoryTreeError"
      @submit="submitCreateOntologyCategoryTree"
    />
    <CategoryTreeChildDialog
      v-model="categoryChildDialogVisible"
      :submitting="categoryChildSubmitting"
      :error="categoryChildError"
      @submit="submitCreateOntologyCategoryChild"
    />
    <CategoryTreeRenameDialog
      v-model="categoryRenameVisible"
      :initial-name="categoryRenameName"
      :initial-parent-id="categoryRenameParentId"
      :parent-options="categoryParentOptions"
      :submitting="categoryRenameSubmitting"
      :error="categoryRenameError"
      @submit="confirmRenameCategory"
    />
    <CategoryTreeDeleteDialog
      v-model="categoryDeleteVisible"
      :category-name="categoryDeleteName"
      :submitting="categoryDeleteSubmitting"
      :error="categoryDeleteError"
      @confirm="confirmDeleteCategory"
    />
    <OntologyObjectCreateDialog
      v-model="objectCreateVisible"
      :space-id="spaceId"
      :category-tree="workspaceTree"
      :parent-options="parentOptions"
      :submitting="objectCreateSubmitting"
      :error="objectCreateError"
      :editing-item="editingObject"
      :initial-parent-id="initialParentId"
      :api-name-locked="objectApiNameLocked"
      :api-name-checking="objectApiNameChecking"
      @submit-manual="createOntologyObject"
      @submit-import="importOntologyObjects"
      @submit-edit="updateOntologyObject"
      @submit-datasource="createOntologyObjectFromDatasource"
      @asset-created="load"
      @open-llm="openOntologyLlmBuilder"
    />
    <OntologyObjectDeleteDialog
      v-model="objectDeleteVisible"
      :object-name="deletingObject?.displayName ?? ''"
      :submitting="objectDeleteSubmitting"
      :error="objectDeleteError"
      @confirm="confirmDeleteOntologyObject"
    />
    <OntologyObjectExportDialog
      v-model="objectExportVisible"
      :object-name="exportDialogObjectName"
      :selected-count="pendingBatchExportIds.length"
      :submitting="objectExporting"
      :error="objectExportError"
      @confirm="confirmExportOntologyObject"
    />
  </section>
</template>

<script setup lang="ts">
import { getLoginPermissions } from "@/utils/authToken";
import { resolveSpaceAccess } from "@/utils/spacePermissions";

import { computed, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { ElMessage } from "element-plus";
import { storeToRefs } from "pinia";
import type { OntologyConceptNode, OntologyConceptObjectRef, OntologyObjectItem, OntologyObjectLocationTarget, OntologyObjectViewMode } from "@/types";
import AircasLoading from "@/components/AircasLoading.vue";
import ConceptHierarchyTree from "./components/ConceptHierarchyTree.vue";
import CategoryTreeCreateDialog from "./components/CategoryTreeCreateDialog.vue";
import CategoryTreeChildDialog from "./components/CategoryTreeChildDialog.vue";
import CategoryTreeRenameDialog from "./components/CategoryTreeRenameDialog.vue";
import CategoryTreeDeleteDialog from "./components/CategoryTreeDeleteDialog.vue";
import OntologyObjectCreateDialog from "./components/OntologyObjectCreateDialog.vue";
import OntologyObjectDeleteDialog from "./components/OntologyObjectDeleteDialog.vue";
import OntologyObjectExportDialog from "./components/OntologyObjectExportDialog.vue";
import OntologyObjectList from "./components/OntologyObjectList.vue";
import { useObjectWorkspaceCategoryActions } from "./composables/useObjectWorkspaceCategoryActions";
import { useObjectWorkspaceObjectActions } from "./composables/useObjectWorkspaceObjectActions";
import { useOntologyObjectWorkspace } from "./composables/useOntologyObjectWorkspace";
import { useOntologySpaceDetailStore } from "@/stores/useOntologySpaceDetailStore";
import { makeCategoryLocationTarget, makeObjectLocationTarget } from "./utils/objectWorkspace";

const route = useRoute();
const browseOnly = computed(() => route.meta.browseOnly === true);
const router = useRouter();
const spaceId = computed(() => String(route.params.spaceId || ""));
const detailStore = useOntologySpaceDetailStore();
const { displayName: spaceDisplayName } = storeToRefs(detailStore);
const { status, error, workspace, load } = useOntologyObjectWorkspace(spaceId);
const workspaceTree = computed(() => workspace.value?.tree ?? []);
const workspaceSections = computed(() => workspace.value?.sections ?? []);
const workspaceObjects = computed(() => workspaceSections.value.flatMap((section) => section.items));
const inheritanceObjects = computed(() => workspace.value?.inheritanceObjects ?? workspaceObjects.value);
const categoryActions = useObjectWorkspaceCategoryActions({ spaceId, load, tree: workspaceTree });
const objectActions = useObjectWorkspaceObjectActions({ spaceId, workspace, load, onOpenLlmBuilder: openOntologyLlmBuilderPage });
const {
  categoryTreeDialogVisible,
  categoryChildDialogVisible,
  categoryChildSubmitting,
  categoryChildError,
  categoryRenameVisible,
  categoryRenameSubmitting,
  categoryRenameError,
  categoryRenameName,
  categoryRenameParentId,
  categoryParentOptions,
  categoryDeleteVisible,
  categoryDeleteSubmitting,
  categoryDeleteError,
  categoryDeleteName,
  categoryTreeSubmitting,
  categoryTreeError,
  openCategoryTreeCreateDialog,
  openCategoryChildDialog,
  openCategoryRenameDialog,
  confirmRenameCategory,
  openCategoryDeleteDialog,
  confirmDeleteCategory,
  submitCreateOntologyCategoryChild,
  submitCreateOntologyCategoryTree,
} = categoryActions;
const {
  objectCreateVisible,
  initialParentId,
  openInheritedOntologyObjectCreateDialog,
  objectCreateSubmitting,
  objectCreateError,
  editingObject,
  objectApiNameLocked,
  objectApiNameChecking,
  objectDeleteVisible,
  objectDeleteSubmitting,
  objectDeleteError,
  deletingObject,
  objectExportVisible,
  objectExporting,
  objectExportError,
  pendingBatchExportIds,
  exportDialogObjectName,
  parentOptions,
  openOntologyObjectCreateDialog,
  openOntologyObjectEditDialog,
  openOntologyObjectDeleteDialog,
  importOntologyObjects,
  createOntologyObject,
  createOntologyObjectFromDatasource,
  updateOntologyObject,
  confirmDeleteOntologyObject,
  openOntologyObjectExportDialog,
  openBatchOntologyObjectExportDialog,
  confirmExportOntologyObject,
  openOntologyLlmBuilder,
} = objectActions;
const selectedNodeId = ref("");
const viewMode = ref<OntologyObjectViewMode>("card");
const locationTarget = ref<OntologyObjectLocationTarget | null>(null);

/** @description 打开批量导出类型选择弹窗。 @param identifiers 对象唯一标识列表。 */
function exportSelectedObjects(identifiers: string[]) {
  openBatchOntologyObjectExportDialog(identifiers);
}
let locationRequestId = 0;

/**
 * @description 更新右侧对象列表的分类锚点定位请求。
 * @param categoryId 被选中的分类 id。
 */
function locateCategory(categoryId: string) {
  locationTarget.value = makeCategoryLocationTarget(categoryId, ++locationRequestId);
}

/**
 * @description 选择分类树节点并定位到对应的对象分区。
 * @param node 被选中的分类树节点。
 */
function selectNode(node: OntologyConceptNode) {
  selectedNodeId.value = node.id;
  if (node.targetCategoryId) locateCategory(node.targetCategoryId);
}

/**
 * @description 将对象卡片的父对象定位到其所属分类分区。
 * @param item 需要定位的对象。
 */
function locateParent(item: OntologyObjectItem) {
  selectedNodeId.value = item.categoryId;
  locateCategory(item.categoryId);
}

/**
 * @description 关闭对象创建弹窗并进入当前空间的大模型构建页。
 */
function openOntologyLlmBuilderPage() {
  void router.push({ name: "OntologyLlmBuilder", params: { spaceId: spaceId.value } });
}

/**
 * @description 从概念层级树点击对象节点时，在右侧列表定位并高亮该对象，不进入详情。
 * @param object 被点击的对象引用，含对象唯一标识与显示名称。
 */
function locateObjectFromTree(object: OntologyConceptObjectRef) {
  const objectId = object.uniqueIdentifier.trim();
  if (!objectId) {
    ElMessage.error("缺少对象唯一标识，无法定位对象。");
    return;
  }
  const item = workspaceObjects.value.find((candidate) => candidate.id === objectId);
  if (!item) {
    ElMessage.warning(`未在对象列表中找到“${object.displayName}”，无法定位。`);
    return;
  }
  selectedNodeId.value = item.categoryId;
  locationTarget.value = makeObjectLocationTarget(item.categoryId, item.id, ++locationRequestId);
}

/**
 * @description 根据对象列表动作打开弹窗、进入详情或提示未接入动作。
 * @param action 对象列表动作标识。
 * @param item 当前对象。
 */
function handleAction(action: string, item?: OntologyObjectItem) {
  if (browseOnly.value && action !== "view") return;
  if (action === "create") {
    openOntologyObjectCreateDialog();
    return;
  }
  if (action === "edit" && item) {
    openOntologyObjectEditDialog(item);
    return;
  }
  if (action === "delete" && item) {
    openOntologyObjectDeleteDialog(item);
    return;
  }
  if (action === "export" && item) {
    openOntologyObjectExportDialog(item);
    return;
  }
  if (action === "view" && item) {
    const query: Record<string, string> = {};
    if (spaceId.value) query.spaceId = spaceId.value;
    if (spaceDisplayName.value.trim()) query.spaceName = spaceDisplayName.value.trim();
    if (route.query.from === "theme-space-management") query.from = "theme-space-management";
    if (item.displayName.trim()) query.objectName = item.displayName.trim();
    if (item.source?.trim()) query.objectSource = item.source.trim();
    if (browseOnly.value) {
      void router.push({ name: "EntityBrowsingObjectProfile", params: { spaceId: spaceId.value, objectId: item.id }, query: { ...route.query, ...query } });
      return;
    }
    void router.push({ name: "OntologyObjectDetail", params: { objectId: item.id }, query });
    return;
  }
  const subject = item ? `“${item.displayName}”` : "对象";
  const labels: Record<string, string> = { create: "新建", edit: "编辑", export: "导出", delete: "删除" };
  ElMessage.info(`${subject}${labels[action] ?? "操作"}功能尚未接入。`);
}
const loginPermissions = getLoginPermissions();
const writeDisabled = computed(() => !resolveSpaceAccess(spaceId.value, "OBJECT", loginPermissions).write);
</script>

<style scoped lang="scss">
.object-workspace-panel {
  display: flex;
  width: 100%;
  min-width: 0;
  min-height: 0;
  height: 100%;
  flex-direction: column;
}
.object-workspace-panel__layout {
  display: grid;
  min-width: 0;
  min-height: 0;
  height: 100%;
  grid-template-columns: 320px minmax(0, 1fr);
  gap: 8px;
}
.object-workspace-panel__state {
  display: flex;
  min-height: 280px;
  flex: 1;
  align-items: center;
  justify-content: center;
  gap: 12px;
  border: 1px solid var(--aircas-color-border);
  border-radius: 8px;
  color: var(--aircas-color-text-secondary);
  background: linear-gradient(135deg, var(--aircas-color-panel-background), var(--aircas-color-panel-background-deep));
  box-shadow: inset 0 0 20px var(--aircas-color-effect-page-glow);
}
:root:not(.dark) .object-workspace-panel__state {
  background: linear-gradient(135deg, var(--aircas-color-card-background), var(--aircas-color-panel-background-deep));
}

@media (max-width: 1000px) {
  .object-workspace-panel {
    overflow-y: auto;
  }
  .object-workspace-panel__layout {
    height: auto;
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: minmax(280px, 38vh) minmax(520px, auto);
  }
}
</style>
