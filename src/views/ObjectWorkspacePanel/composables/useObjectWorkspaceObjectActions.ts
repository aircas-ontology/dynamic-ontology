import { computed, ref, type Ref } from "vue";
import { ElMessage } from "element-plus";
import {
  postBuildObjectFromDatasourceInterface,
  createOntologyObjectInterface,
  deleteOntologyObjectInterface,
  getExportOntologyInterface,
  getOntologyPropertyDetailByOntologyIdInterface,
  postImportOntologiesInterface,
  updateOntologyObjectInterface,
} from "@/apis";
import type {
  BuildObjectFromDatasourceForeignKey,
  BuildObjectFromDatasourceParams,
  ExportOntologyParams,
  OntologyExportType,
  OntologyObjectCreateDraft,
  OntologyObjectItem,
  OntologyObjectWorkspace,
  DatasourceBuildSelection,
} from "@/types";
import { downloadOntologyFile } from "../utils/downloadOntologyFile";
import { isOntologyObjectDatasourceBound } from "../utils/isOntologyObjectDatasourceBound";
import { collectCategoryOptions } from "../utils/objectWorkspace";
import { resolveExportOntologyFileName } from "../utils/resolveExportOntologyFileName";

/**
 * @description 对象工作区对象交互：创建、导入、编辑、导出与删除。
 * @param options.spaceId 当前空间 id
 * @param options.workspace 当前工作区数据
 * @param options.load 成功后刷新分类树与对象列表
 * @param options.onOpenLlmBuilder 可选的大模型构建页面跳转回调
 * @returns 对象弹窗状态与操作方法
 */
export function useObjectWorkspaceObjectActions(options: {
  spaceId: Ref<string>;
  workspace: Ref<OntologyObjectWorkspace | undefined>;
  load: () => Promise<void>;
  onOpenLlmBuilder?: () => void;
}) {
  const { spaceId, workspace, load, onOpenLlmBuilder } = options;
  const objectCreateVisible = ref(false);
  const objectCreateSubmitting = ref(false);
  const objectCreateError = ref("");
  const editingObject = ref<OntologyObjectItem | null>(null);
  const objectApiNameLocked = ref(false);
  const objectApiNameChecking = ref(false);
  let objectApiNameCheckSerial = 0;
  const initialParentObject = ref<OntologyObjectItem | null>(null);
  const initialParentId = computed(() => initialParentObject.value?.id);
  const objectDeleteVisible = ref(false);
  const objectDeleteSubmitting = ref(false);
  const objectDeleteError = ref("");
  const deletingObject = ref<OntologyObjectItem | null>(null);
  const objectExportVisible = ref(false);
  const objectExporting = ref(false);
  const objectExportError = ref("");
  const exportingObject = ref<OntologyObjectItem | null>(null);
  const pendingBatchExportIds = ref<string[]>([]);
  const exportDialogObjectName = computed(() => {
    if (pendingBatchExportIds.value.length > 0) return `已选的 ${pendingBatchExportIds.value.length} 个对象`;
    return exportingObject.value?.displayName ?? "";
  });

  const categoryOptions = computed(() => collectCategoryOptions(workspace.value?.tree ?? []));
  const parentOptions = computed(() => {
    const items = (workspace.value?.sections ?? []).flatMap((section) => section.items);
    const parent = initialParentObject.value;
    return parent && !items.some((item) => item.id === parent.id) ? [...items, parent] : items;
  });

  /** @description 打开对象创建弹框并清理上次提交错误。 */
  function openOntologyObjectCreateDialog() {
    initialParentObject.value = null;
    objectCreateError.value = "";
    editingObject.value = null;
    objectApiNameLocked.value = false;
    objectApiNameChecking.value = false;
    objectApiNameCheckSerial += 1;
    objectCreateVisible.value = true;
  }

  /**
   * @description 从继承树打开手动创建，保留当前对象作为初始继承对象。
   * @param item 当前继承树对象。
   */
  function openInheritedOntologyObjectCreateDialog(item: OntologyObjectItem) {
    openOntologyObjectCreateDialog();
    initialParentObject.value = item;
  }

  /**
   * @description 打开对象编辑弹框，回显信息并按属性数据源关联结果锁定 API 名称。
   * @param item 待编辑的对象。
   */
  async function openOntologyObjectEditDialog(item: OntologyObjectItem) {
    initialParentObject.value = null;
    objectCreateError.value = "";
    editingObject.value = item;
    objectApiNameLocked.value = true;
    objectCreateVisible.value = true;
    const ontologyUniqueIdentifier = item.id.trim();
    if (!ontologyUniqueIdentifier) {
      objectCreateError.value = "缺少对象标识，无法确认数据源关联状态。";
      return;
    }
    objectApiNameCheckSerial += 1;
    const serial = objectApiNameCheckSerial;
    objectApiNameChecking.value = true;
    try {
      const response = await getOntologyPropertyDetailByOntologyIdInterface({ ontologyUniqueIdentifier });
      if (serial !== objectApiNameCheckSerial) return;
      if (response.code !== 200) throw new Error(response.message || "属性信息查询失败");
      objectApiNameLocked.value = isOntologyObjectDatasourceBound(response.data ?? []);
    } catch (cause) {
      if (serial !== objectApiNameCheckSerial) return;
      objectApiNameLocked.value = true;
      objectCreateError.value = cause instanceof Error && cause.message.trim() ? cause.message : "无法确认数据源关联状态，API 名称暂不可修改。";
    } finally {
      if (serial === objectApiNameCheckSerial) objectApiNameChecking.value = false;
    }
  }

  /**
   * @description 打开对象删除确认弹框并记录待删除对象。
   * @param item 待删除的对象。
   */
  function openOntologyObjectDeleteDialog(item: OntologyObjectItem) {
    objectDeleteError.value = "";
    deletingObject.value = item;
    objectDeleteVisible.value = true;
  }

  /**
   * @description 通过导入文件批量创建对象；成功后关闭弹窗、提示并刷新列表。
   * @param file 导入文件。
   */
  async function importOntologyObjects(file: File) {
    if (objectCreateSubmitting.value) return;
    const currentSpaceId = spaceId.value.trim();
    const numericSpaceId = Number(currentSpaceId);
    if (!currentSpaceId || !Number.isSafeInteger(numericSpaceId) || numericSpaceId <= 0) {
      objectCreateError.value = "缺少有效的空间 id，无法导入对象。";
      return;
    }
    objectCreateSubmitting.value = true;
    objectCreateError.value = "";
    try {
      const response = await postImportOntologiesInterface({ file, spaceId: numericSpaceId });
      if (response.code !== 200) throw new Error(response.message || "导入失败，请重试。");
      objectCreateVisible.value = false;
      ElMessage.success(response.message?.trim() || "导入成功");
      await load();
    } catch (cause) {
      objectCreateError.value = cause instanceof Error && cause.message.trim() ? cause.message : "导入失败，请重试。";
    } finally {
      objectCreateSubmitting.value = false;
    }
  }

  /**
   * @description 调用对象手动创建接口；成功后关闭弹框、提示并刷新当前分类树列表。
   * @param draft 对象创建草稿。
   */
  async function createOntologyObject(draft: OntologyObjectCreateDraft) {
    if (objectCreateSubmitting.value) return;
    const numericSpaceId = Number(spaceId.value.trim());
    const numericCategoryId = Number(draft.categoryId);
    if (!Number.isInteger(numericSpaceId) || !Number.isInteger(numericCategoryId)) {
      objectCreateError.value = "缺少有效的空间或分类 id，无法创建对象。";
      return;
    }
    const parentOntologyUniqueIdentifier = draft.parentId?.trim();
    if (draft.parentId !== undefined && !parentOntologyUniqueIdentifier) {
      objectCreateError.value = "继承对象 id 无效，无法创建对象。";
      return;
    }
    objectCreateSubmitting.value = true;
    objectCreateError.value = "";
    try {
      const response = await createOntologyObjectInterface({
        spaceId: numericSpaceId,
        displayName: draft.displayName,
        apiName: draft.apiName,
        ...(draft.iconUrl ? { iconUrl: draft.iconUrl } : {}),
        ...(draft.description ? { description: draft.description } : {}),
        ...(parentOntologyUniqueIdentifier ? { parentOntologyUniqueIdentifier } : {}),
        categoryId: numericCategoryId,
        groupIds: [],
      });
      if (response.code !== 200) throw new Error(response.message || "对象创建失败");
      objectCreateVisible.value = false;
      ElMessage.success("对象创建成功");
      await load();
    } catch (cause) {
      objectCreateError.value = cause instanceof Error && cause.message.trim() ? cause.message : "对象创建失败，请重试。";
    } finally {
      objectCreateSubmitting.value = false;
    }
  }

  /**
   * @description 将数据源向导选择转换为后端构建对象请求，成功刷新工作区，失败弹出具体原因。
   * @param selection 数据源向导的表、字段和外键选择。
   * @param draft 数据源构建生成的对象草稿。
   */
  async function createOntologyObjectFromDatasource(selection: DatasourceBuildSelection, draft: OntologyObjectCreateDraft): Promise<void> {
    if (objectCreateSubmitting.value) return;
    const numericSpaceId = Number(spaceId.value.trim());
    const numericCategoryId = Number(draft.categoryId);
    if (!Number.isInteger(numericSpaceId) || !Number.isInteger(numericCategoryId)) {
      objectCreateError.value = "缺少有效的空间或分类 id，无法构建对象。";
      return;
    }
    const tableById = new Map(selection.selectedTables.map((table) => [table.id, table]));
    const tables = selection.selectedTableIds.map((tableId) => {
      const table = tableById.get(tableId);
      const selectedFieldIds = new Set(selection.fieldIdsByTable[tableId] ?? []);
      return {
        sourceTableName: table?.name ?? tableId,
        tableName: table?.targetName?.trim() || table?.name || tableId,
        master: tableId === selection.primaryTableId,
        columns: (table?.fields ?? [])
          .filter((field) => selectedFieldIds.has(field.id))
          .map((field) => ({
            sourceColumnName: field.name,
            columnName: field.propertyName?.trim() || field.name,
            displayName: field.description?.trim() || field.name,
            description: field.description?.trim() ?? "",
            dataType: field.dataType,
          })),
      };
    });
    const foreignKeys: BuildObjectFromDatasourceForeignKey[] = Object.entries(selection.foreignKeys).map(([childTableId, relation]) => {
      const childTable = tableById.get(childTableId);
      const masterTable = tableById.get(selection.primaryTableId);
      const childField = childTable?.fields.find((field) => field.id === relation.childFieldId);
      const masterField = masterTable?.fields.find((field) => field.id === relation.parentFieldId);
      const childColumn = childField?.propertyName?.trim() || childField?.name || relation.childFieldId;
      const masterColumn = masterField?.propertyName?.trim() || masterField?.name || relation.parentFieldId;
      return {
        childTable: childTable?.targetName?.trim() || childTable?.name || childTableId,
        childColumn,
        masterTable: masterTable?.targetName?.trim() || masterTable?.name || selection.primaryTableId,
        masterColumn,
      };
    });
    const payload: BuildObjectFromDatasourceParams = {
      spaceId: numericSpaceId,
      ...(selection.datasourceId !== undefined ? { datasourceId: selection.datasourceId } : {}),
      categoryId: numericCategoryId,
      displayName: draft.displayName,
      apiName: draft.apiName,
      description: tableById.get(selection.primaryTableId)?.comment?.trim() ?? "",
      schemaName: selection.schemaName,
      tables,
      ...(foreignKeys.length ? { foreignKeys } : {}),
    };
    objectCreateSubmitting.value = true;
    objectCreateError.value = "";
    try {
      const response = await postBuildObjectFromDatasourceInterface(payload);
      if (response.code !== 200) throw new Error(response.message?.trim() || "数据源构建对象失败，请重试。");
      objectCreateVisible.value = false;
      ElMessage.success(response.data?.message || "对象构建成功");
      await load();
    } catch (cause) {
      objectCreateError.value = cause instanceof Error && cause.message.trim() ? cause.message : "数据源构建对象失败，请重试。";
      ElMessage.error(objectCreateError.value);
    } finally {
      objectCreateSubmitting.value = false;
    }
  }

  /**
   * @description 调用对象修改接口；成功后关闭弹框、提示并刷新分类树列表。
   * @param draft 编辑后的对象草稿。
   */
  async function updateOntologyObject(draft: OntologyObjectCreateDraft) {
    if (objectCreateSubmitting.value || objectApiNameChecking.value) return;
    const categoryId = Number(draft.categoryId);
    if (!editingObject.value?.id || !draft.displayName.trim() || !Number.isInteger(categoryId)) {
      objectCreateError.value = "请填写有效的对象名称和分类。";
      return;
    }
    if (!objectApiNameLocked.value && !draft.apiName.trim()) {
      objectCreateError.value = "请填写有效的 API 名称。";
      return;
    }
    objectCreateSubmitting.value = true;
    objectCreateError.value = "";
    try {
      const response = await updateOntologyObjectInterface({
        ontologyIdentifier: editingObject.value.id,
        displayName: draft.displayName.trim(),
        groupIds: [null],
        icon: draft.iconUrl,
        description: draft.description,
        categoryId,
        ...(!objectApiNameLocked.value ? { apiName: draft.apiName.trim() } : {}),
      });
      if (response.code !== 200) throw new Error(response.message || "对象修改失败");
      objectCreateVisible.value = false;
      editingObject.value = null;
      objectApiNameLocked.value = false;
      ElMessage.success("对象修改成功");
      await load();
    } catch (cause) {
      objectCreateError.value = cause instanceof Error && cause.message.trim() ? cause.message : "对象修改失败，请重试。";
    } finally {
      objectCreateSubmitting.value = false;
    }
  }

  /** @description 调用对象删除接口；成功后关闭确认弹框、提示并刷新分类树列表。 */
  async function confirmDeleteOntologyObject() {
    if (objectDeleteSubmitting.value) return;
    const ontologyIdentifier = deletingObject.value?.id.trim() ?? "";
    if (!ontologyIdentifier) {
      objectDeleteError.value = "缺少对象 id，无法删除。";
      return;
    }
    objectDeleteSubmitting.value = true;
    objectDeleteError.value = "";
    try {
      const response = await deleteOntologyObjectInterface({ ontologyIdentifier });
      if (response.code !== 200) throw new Error(response.message || "对象删除失败");
      objectDeleteVisible.value = false;
      deletingObject.value = null;
      ElMessage.success("对象删除成功");
      await load();
    } catch (cause) {
      objectDeleteError.value = cause instanceof Error && cause.message.trim() ? cause.message : "对象删除失败，请重试。";
    } finally {
      objectDeleteSubmitting.value = false;
    }
  }

  /**
   * @description 打开对象导出确认弹窗；缺少标识时不打开。
   * @param item 待导出的对象。
   */
  function openOntologyObjectExportDialog(item: OntologyObjectItem) {
    if (objectExporting.value) return;
    if (!item.id.trim()) {
      ElMessage.error("缺少对象标识，无法导出。");
      return;
    }
    objectExportError.value = "";
    pendingBatchExportIds.value = [];
    exportingObject.value = item;
    objectExportVisible.value = true;
  }

  /**
   * @description 打开批量导出类型选择弹窗；无有效标识时不打开。
   * @param identifiers 已选对象唯一标识列表。
   */
  function openBatchOntologyObjectExportDialog(identifiers: string[]) {
    if (objectExporting.value) return;
    const uniqueIdentifiers = identifiers.map((item) => item.trim()).filter(Boolean);
    if (!uniqueIdentifiers.length) {
      ElMessage.warning("请先选择对象");
      return;
    }
    objectExportError.value = "";
    exportingObject.value = null;
    pendingBatchExportIds.value = uniqueIdentifiers;
    objectExportVisible.value = true;
  }

  /**
   * @description 确认导出当前对象或批量对象，按所选类型下载接口返回的文件。
   * @param exportType 导出类型。SCHEMA 表示仅结构，INSTANCE 表示含实例数据。
   * @param format 导出文件格式。
   */
  async function confirmExportOntologyObject(exportType: OntologyExportType, format: ExportOntologyParams["format"]) {
    if (objectExporting.value) return;
    const batchIds = pendingBatchExportIds.value;
    if (batchIds.length > 0) {
      const uniqueIdentifier = batchIds.join(",");
      objectExporting.value = true;
      objectExportError.value = "";
      try {
        const file = await getExportOntologyInterface({ uniqueIdentifier, exportType, format });
        const fileName = resolveExportOntologyFileName({
          format,
          contentDisposition: file.contentDisposition,
          contentType: file.contentType,
          apiName: "ontology-batch",
          uniqueIdentifier,
        });
        downloadOntologyFile(fileName, file.blob);
        objectExportVisible.value = false;
        pendingBatchExportIds.value = [];
        ElMessage.success("批量导出文件已生成");
      } catch (cause) {
        objectExportError.value = cause instanceof Error && cause.message.trim() ? cause.message : "批量导出失败，请重试。";
      } finally {
        objectExporting.value = false;
      }
      return;
    }

    const item = exportingObject.value;
    if (!item) return;
    const uniqueIdentifier = item.id.trim();
    if (!uniqueIdentifier) {
      objectExportError.value = "缺少对象标识，无法导出。";
      return;
    }
    objectExporting.value = true;
    objectExportError.value = "";
    try {
      const file = await getExportOntologyInterface({ uniqueIdentifier, exportType, format });
      const fileName = resolveExportOntologyFileName({
        format,
        contentDisposition: file.contentDisposition,
        contentType: file.contentType,
        apiName: item.apiName,
        uniqueIdentifier,
      });
      downloadOntologyFile(fileName, file.blob);
      objectExportVisible.value = false;
      exportingObject.value = null;
      ElMessage.success("导出文件已生成");
    } catch (cause) {
      objectExportError.value = cause instanceof Error && cause.message.trim() ? cause.message : "导出失败，请重试。";
    } finally {
      objectExporting.value = false;
    }
  }

  /** @description 保留原型的大模型构建入口，在当前项目尚未接入流程时给出明确反馈。 */
  function openOntologyLlmBuilder() {
    objectCreateVisible.value = false;
    if (onOpenLlmBuilder) {
      onOpenLlmBuilder();
      return;
    }
    ElMessage.info("大模型构建流程尚未接入。");
  }

  return {
    initialParentId,
    openInheritedOntologyObjectCreateDialog,
    objectCreateVisible,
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
    exportingObject,
    pendingBatchExportIds,
    exportDialogObjectName,
    categoryOptions,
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
  };
}
