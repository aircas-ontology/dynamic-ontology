import { getLoginPermissions } from "@/utils/authToken";
import { canCreateOntologySpace, canEnterSpace, resolveSpaceMembership } from "@/utils/spacePermissions";
import { computed, ref, type Ref } from "vue";
import { useRouter } from "vue-router";
import { ElMessage } from "element-plus";
import type {
  OntologySpaceAction,
  OntologySpaceCommandStatus,
  OntologySpaceDraft,
  OntologySpaceExportFormat,
  OntologySpaceExportType,
  OntologySpaceItem,
} from "@/types";
import { createOntologySpaceInterface, deleteOntologySpaceInterface, getExportOntologySpaceInterface, updateOntologySpaceInterface } from "@/apis";
import { downloadSpaceFile } from "../utils/downloadSpaceJson";
import { resolveExportOntologySpaceFileName } from "../utils/resolveExportOntologySpaceFileName";

interface SpaceManagementActionOptions {
  keyword: Ref<string>;
  saveOntologySpace: (draft: OntologySpaceDraft, id?: string) => void;
  removeOntologySpace: (id: string) => void;
  loadOntologySpaces: () => Promise<void> | void;
  browseOnly: () => boolean;
  embeddedUserName: () => string;
}

/**
 * @description 编排对象空间页的进入、表单、删除与导出等命令操作。
 * @param options 关键词与空间增删回调。
 * @returns 弹窗状态与命令处理方法。
 */
export function useSpaceManagementActions(options: SpaceManagementActionOptions) {
  const router = useRouter();
  const activeSpace = ref<OntologySpaceItem | null>(null);
  const formVisible = ref(false);
  const deleteVisible = ref(false);
  const exportVisible = ref(false);
  const actionStatus = ref<OntologySpaceCommandStatus>("idle");
  const actionError = ref("");
  const actionBusy = computed(() => actionStatus.value === "submitting");

  /**
   * @description 重置命令操作状态为 idle，并清空错误信息。
   */
  function resetOntologySpaceCommandState() {
    actionStatus.value = "idle";
    actionError.value = "";
  }

  /**
   * @description 打开新建或编辑对象空间表单；传入 space 为编辑，缺省为新建。
   * @param space 待编辑空间；新建时传 null。
   */
  function openOntologySpaceForm(space: OntologySpaceItem | null = null) {
    if (space === null && !canCreateOntologySpace(getLoginPermissions())) {
      actionStatus.value = "error";
      actionError.value = "仅平台管理员可以新建空间。";
      return;
    }
    activeSpace.value = space;
    resetOntologySpaceCommandState();
    formVisible.value = true;
  }

  /**
   * @description 处理空间列表行操作：进入、编辑、概念构建、删除、导出或进入子空间构建页。
   * @param action 操作类型。
   * @param space 目标空间。
   */
  function handleOntologySpaceAction(action: OntologySpaceAction, space: OntologySpaceItem) {
    if (action === "enter" && !canEnterSpace(space.id, getLoginPermissions())) return;
    if ((action === "export" || action === "conceptual-model") && !resolveSpaceMembership(space.id, getLoginPermissions()).isAdmin) {
      actionStatus.value = "error";
      actionError.value = "仅平台管理员或空间管理员可以使用该功能。";
      return;
    }
    activeSpace.value = space;
    resetOntologySpaceCommandState();
    if (action === "enter") {
      void router.push(
        options.browseOnly()
          ? {
              name: "EntityBrowsingObject",
              params: { spaceId: space.id },
              query: {
                spaceName: space.displayName,
                spaceType: "0",
                from: "ontology-space-browse",
                ...(options.embeddedUserName() ? { userName: options.embeddedUserName() } : {}),
              },
            }
          : { name: "OntologySpaceManagementDetailObject", params: { spaceId: space.id } },
      );
    } else if (action === "edit") {
      openOntologySpaceForm(space);
    } else if (action === "delete") {
      deleteVisible.value = true;
    } else if (action === "export") {
      exportVisible.value = true;
    } else if (action === "conceptual-model") {
      void router.push({
        name: "OntologyConceptualModelCreate",
        query: { spaceId: space.id, spaceName: space.displayName, spaceApiName: space.apiName },
      });
    } else {
      void router.push({
        name: "OntologySubspaceCreate",
        params: { spaceId: space.id },
        query: { spaceName: space.displayName },
      });
    }
  }

  /**
   * @description 提交对象空间表单草稿：新建走创建接口，编辑走编辑接口；失败时保留弹窗并展示错误。
   * @param draft 表单草稿。
   */
  async function submitOntologySpaceForm(draft: OntologySpaceDraft) {
    if (actionBusy.value) return;
    if (activeSpace.value == null && !canCreateOntologySpace(getLoginPermissions())) {
      actionStatus.value = "error";
      actionError.value = "仅平台管理员可以新建空间。";
      return;
    }
    actionStatus.value = "submitting";
    actionError.value = "";
    if (activeSpace.value == null) {
      try {
        const response = await createOntologySpaceInterface({
          displayName: draft.displayName,
          apiName: draft.apiName,
          iconUrl: draft.iconUrl,
          description: draft.description,
        });
        if (response.code === 200) {
          formVisible.value = false;
          actionError.value = "";
          actionStatus.value = "success";
          ElMessage.success("创建成功");
          await options.loadOntologySpaces();
          options.keyword.value = "";
          return;
        }
        actionStatus.value = "error";
        actionError.value = response.message;
      } catch (cause) {
        actionStatus.value = "error";
        actionError.value = cause instanceof Error ? cause.message : "创建失败，请重试。";
      }
      return;
    }
    try {
      const response = await updateOntologySpaceInterface({
        spaceId: Number(activeSpace.value!.id),
        displayName: draft.displayName,
        iconUrl: draft.iconUrl,
        description: draft.description,
      });
      if (response.code === 200) {
        formVisible.value = false;
        actionError.value = "";
        actionStatus.value = "success";
        ElMessage.success("更新成功");
        await options.loadOntologySpaces();
        options.keyword.value = "";
        return;
      }
      actionStatus.value = "error";
      actionError.value = response.message;
    } catch (cause) {
      actionStatus.value = "error";
      actionError.value = cause instanceof Error ? cause.message : "更新失败，请重试。";
    }
  }

  /**
   * @description 确认删除当前选中的对象空间。
   */
  async function confirmDeleteOntologySpace() {
    if (!activeSpace.value || actionBusy.value) return;
    actionStatus.value = "submitting";
    actionError.value = "";
    try {
      const response = await deleteOntologySpaceInterface({ spaceId: Number(activeSpace.value.id) });
      if (response.code === 200) {
        deleteVisible.value = false;
        actionError.value = "";
        actionStatus.value = "success";
        ElMessage.success("删除成功");
        await options.loadOntologySpaces();
        return;
      }
      actionStatus.value = "error";
      actionError.value = response.message;
    } catch (cause) {
      actionStatus.value = "error";
      actionError.value = cause instanceof Error ? cause.message : "删除失败，请重试。";
    }
  }

  /**
   * @description 确认导出当前选中对象空间，按所选类型下载接口返回的文件。
   * @param exportType 导出类型。SCHEMA 表示仅结构，INSTANCE 表示含实例数据。
   * @param format 文件格式。JSON 或 OWL。
   */
  async function confirmExportOntologySpace(exportType: OntologySpaceExportType, format: OntologySpaceExportFormat) {
    if (!activeSpace.value || actionBusy.value) return;
    if (!resolveSpaceMembership(activeSpace.value.id, getLoginPermissions()).isAdmin) {
      actionStatus.value = "error";
      actionError.value = "仅平台管理员或空间管理员可以导出空间。";
      return;
    }
    const spaceId = Number(activeSpace.value.id);
    if (!Number.isInteger(spaceId)) {
      actionStatus.value = "error";
      actionError.value = "缺少空间 id，无法导出。";
      return;
    }
    actionStatus.value = "submitting";
    actionError.value = "";
    try {
      const file = await getExportOntologySpaceInterface({ spaceId, exportType, format });
      const fileName = resolveExportOntologySpaceFileName({
        contentDisposition: file.contentDisposition,
        contentType: file.contentType,
        apiName: activeSpace.value.apiName,
        spaceId,
        format,
      });
      downloadSpaceFile(fileName, file.blob);
      exportVisible.value = false;
      actionStatus.value = "success";
      ElMessage.success("导出文件已生成");
    } catch (cause) {
      actionStatus.value = "error";
      actionError.value = cause instanceof Error && cause.message.trim() ? cause.message : "导出失败，请重试。";
    }
  }

  /**
   * @description 导入接口成功后关闭新建弹窗并刷新对象空间列表。
   */
  function completeOntologySpaceImport() {
    formVisible.value = false;
    actionError.value = "";
    actionStatus.value = "success";
    ElMessage.success("导入成功");
    options.keyword.value = "";
    void options.loadOntologySpaces();
  }

  return {
    activeSpace,
    formVisible,
    deleteVisible,
    exportVisible,
    actionBusy,
    actionError,
    openOntologySpaceForm,
    handleOntologySpaceAction,
    submitOntologySpaceForm,
    confirmDeleteOntologySpace,
    confirmExportOntologySpace,
    completeOntologySpaceImport,
  };
}
