<template>
  <section class="ontology-object-attribute-panel" aria-label="对象属性">
    <AttributeCategoryTree
      :categories="categories"
      :tree-props="treeProps"
      :category-search="categorySearch"
      :category-tree-loading="categoryTreeLoading"
      :category-tree-error="categoryTreeError"
      :category-tree-empty="categoryTreeEmpty"
      :selected-category-id="selectedCategoryId"
      :filter-category-node="filterCategoryNode"
      @update:category-search="categorySearch = $event"
      @select-category="selectCategory"
      @view-attribute="openAttributeDetailFromTree"
      @create-root="openRootCategoryCreate"
      @create-category="openCategoryCreate"
      @edit-category="openCategoryEdit"
      @remove-category="removeCategory"
    />
    <AttributePropertyTable
      :write-disabled="writeDisabled"
      :selected-category-name="selectedCategoryName"
      :attribute-search="attributeSearch"
      :attribute-loading="attributeLoading"
      :attribute-error="attributeError"
      :data-source-opening="dataSourceOpening"
      :visible-attributes="visibleAttributes"
      :show-standard-name-column="showStandardNameColumn"
      @update:attribute-search="attributeSearch = $event"
      @open-metadata-manage="metadataDialogVisible = true"
      @open-data-source="openDataSource"
      @create-attribute="openCreateAttribute"
      @edit-attribute="handleEditAttribute"
      @remove-attribute="removeAttribute"
    />
    <MetadataManageDialog v-model:visible="metadataDialogVisible" :ontology-identifier="String(route.params.objectId || '')" />
    <AttributeCategoryCreateDialog
      :visible="categoryDialogVisible"
      :parent-name="categoryParentName"
      :name="categoryName"
      :submitting="categorySubmitting"
      :error="categoryError"
      @update:visible="categoryDialogVisible = $event"
      @update:name="categoryName = $event"
      @confirm="saveCategoryDraft"
    />
    <AttributeCategoryEditDialog
      :visible="categoryEditDialogVisible"
      :parent-name="categoryParentName"
      :parent-id="categoryEditParentId"
      :parent-options="categoryEditParentOptions"
      :name="categoryEditName"
      :submitting="categoryEditSubmitting"
      :error="categoryEditError"
      @update:visible="categoryEditDialogVisible = $event"
      @update:name="categoryEditName = $event"
      @update:parent-id="categoryEditParentId = $event"
      @confirm="saveCategoryEdit"
    />
    <AttributePropertyFormDialog
      :visible="attributeDialogVisible"
      :ontology-identifier="String(route.params.objectId || '')"
      :editing-attribute-id="editingAttributeId"
      :datasource-locked="datasourceLocked"
      :draft="draft"
      :rules="attributeRules"
      :category-options="categoryOptions"
      :data-types="dataTypes"
      :storage-groups="storageGroups"
      :command-error="attributeCommandError"
      :saving="savingAttribute"
      @update:visible="attributeDialogVisible = $event"
      @update-primary="updateDraftPrimaryKey"
      @update-name-key="updateDraftNameKey"
      @update-metadata="updateDraftMetadata"
      @confirm="saveAttributeDraft"
    />
    <AttributePropertyDetailDialog
      :visible="attributeDetailDialogVisible"
      :attribute="attributeDetail"
      :category-name="attributeDetailCategoryName"
      @update:visible="attributeDetailDialogVisible = $event"
    />
    <DataSourceAssociateDialog
      ref="dataSourceDialogRef"
      v-model="dataSourceDialogVisible"
      :catalog="dataSourceCatalog"
      :properties="ontologyPropertyMappings"
      :table-loading="dataSourceTableLoading"
      :field-loading="dataSourceColumnLoading"
      :table-error="dataSourceTableError"
      :field-error="dataSourceColumnError"
      :auto-associate-loading="autoDataSourceSubmitting"
      :table-field-mappings="tableFieldMappings"
      @auto-associate="handleAutoDataSourceAssociate"
      @table-change="loadDataSourceColumns"
      @submit="handleDataSourceSubmit"
    />
  </section>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, onScopeDispose, ref } from "vue";
import { ElMessage } from "element-plus";
import {
  autoBindOntologyPropertyDatasourceInterface,
  getOntologyDatasourceColumnsInterface,
  getOntologyDatasourceTablesInterface,
  getOntologyPropertyDetailByOntologyIdInterface,
  getOntologyTableFieldMappingInterface,
  putBatchUpdateOntologyPropertiesInterface,
} from "@/apis";
import type {
  BatchUpdateOntologyPropertiesParams,
  BatchUpdateStorageGroupRelation,
  GetOntologyDatasourceColumnsData,
  GetOntologyDatasourceTablesData,
  GetOntologyPropertyDetailByOntologyIdData,
  OntologyAttributeItem,
  OntologyAttributePropertyTreeNode,
  OntologyTableFieldMapping,
} from "@/types";
import { useRoute } from "vue-router";
import { getLoginPermissions } from "@/utils/authToken";
import { resolveSpaceAccess } from "@/utils/spacePermissions";
import { useAttributeCategoryTree } from "./composables/useAttributeCategoryTree";
import { useAttributePropertyList } from "./composables/useAttributePropertyList";
import { findCategory, filterCategoryNode, isAttributeItem, mapOntologyPropertyItem } from "./utils/attributePanelHelpers";
import AttributeCategoryCreateDialog from "./components/AttributeCategoryCreateDialog.vue";
import AttributeCategoryEditDialog from "./components/AttributeCategoryEditDialog.vue";
import AttributeCategoryTree from "./components/AttributeCategoryTree.vue";
import AttributePropertyFormDialog from "./components/AttributePropertyFormDialog.vue";
import AttributePropertyDetailDialog from "./components/AttributePropertyDetailDialog.vue";
import AttributePropertyTable from "./components/AttributePropertyTable.vue";
import DataSourceAssociateDialog from "./components/DataSourceAssociateDialog.vue";
import MetadataManageDialog from "./components/MetadataManageDialog.vue";

interface DataSourceField {
  id: string;
  name: string;
  dataType: string;
  comment: string;
  isPrimary: boolean;
}

interface DataSourceTable {
  id: string;
  name: string;
  schemaName: string;
  dataSourceId: string;
  description: string;
  fields: DataSourceField[];
}

interface DataSourceDatabase {
  id: string;
  name: string;
  tables: DataSourceTable[];
}

interface PropertyDataSourceBind {
  databaseId: string;
  databaseName: string;
  schemaName: string;
  tableId: string;
  tableName: string;
  fieldId: string;
  fieldName: string;
}

interface OntologyPropertyMappingItem {
  id: string;
  displayName: string;
  apiName: string;
  propertyType: string;
  categoryName: string;
  storageGroup: string;
  isPrimary: boolean;
  isNameKey: boolean;
  dataSource: PropertyDataSourceBind | null;
}

interface PropertyBindPayload {
  id: string;
  dataSource: PropertyDataSourceBind | null;
}

/** 关联弹窗提交载荷。 */
interface DataSourceAssociateSubmitPayload {
  propertyPayloads: PropertyBindPayload[];
  storageGroupRelations: BatchUpdateStorageGroupRelation[];
}

const route = useRoute();
const loginPermissions = getLoginPermissions();
const writeDisabled = computed(() => {
  const spaceId = route.query.spaceId;
  return !resolveSpaceAccess(typeof spaceId === "string" ? spaceId : "", "OBJECT", loginPermissions).write;
});
/** @description 资产构建来源对象时在属性表展示「标准名称」列。 */
const showStandardNameColumn = computed(() => {
  const objectSource = route.query.objectSource;
  return typeof objectSource === "string" && objectSource.trim() === "ASSET_BUILD";
});
const selectedCategoryId = ref("all");
const metadataDialogVisible = ref(false);
let categoryApi: ReturnType<typeof useAttributeCategoryTree>;

const propertyApi = useAttributePropertyList({
  selectedCategoryId,
  getCategories: () => categoryApi?.categories.value ?? [],
  onPropertyChanged: async () => {
    await categoryApi.loadAttributeCategoryTree();
  },
});

categoryApi = useAttributeCategoryTree({
  selectedCategoryId,
  onCategorySelected: () => {
    void propertyApi.loadAttributesForSelection();
  },
  onCategoryChanged: () => {
    void propertyApi.loadAttributesForSelection();
  },
});

const {
  categories,
  treeProps,
  categorySearch,
  categoryTreeLoading,
  categoryTreeError,
  categoryTreeEmpty,
  categoryDialogVisible,
  categorySubmitting,
  categoryError,
  categoryEditDialogVisible,
  categoryEditSubmitting,
  categoryEditError,
  categoryEditName,
  categoryEditParentId,
  categoryEditParentOptions,
  categoryName,
  categoryParentName,
  selectedCategoryName,
  selectCategory,
  openCategoryEdit,
  saveCategoryEdit,
  openCategoryCreate,
  openRootCategoryCreate,
  saveCategoryDraft,
  removeCategory,
  loadAttributeCategoryTree,
} = categoryApi;

const {
  dataTypes,
  storageGroups,
  attributeLoading,
  attributeError,
  attributeCommandError,
  attributeSearch,
  attributeDialogVisible,
  savingAttribute,
  editingAttributeId,
  datasourceLocked,
  draft,
  attributeRules,
  visibleAttributes,
  categoryOptions,
  loadAttributesForSelection,
  openCreateAttribute,
  openEditAttribute,
  saveAttributeDraft,
  updateDraftPrimaryKey,
  updateDraftNameKey,
  updateDraftMetadata,
  removeAttribute,
} = propertyApi;

const attributeDetailDialogVisible = ref(false);
const attributeDetail = ref<ReturnType<typeof mapOntologyPropertyItem> | null>(null);
const attributeDetailCategoryName = computed(() =>
  attributeDetail.value ? (findCategory(categories.value, attributeDetail.value.categoryId)?.label ?? "未分类") : "",
);

/**
 * @description 将分类树属性节点转为列表项并打开只读属性详情弹窗。
 * @param data 分类树中的属性节点
 */
function openAttributeDetailFromTree(data: OntologyAttributePropertyTreeNode) {
  attributeDetail.value = mapOntologyPropertyItem(data.source, String(route.params.objectId || ""));
  attributeDetailDialogVisible.value = true;
}

/**
 * @description 查询属性详情后判断数据源绑定状态，再打开编辑表单并按绑定状态锁定名称和描述以外的字段。
 * @param value 待编辑的属性列表项。
 */
let editLookupPending = false;
let attributePanelDisposed = false;
onScopeDispose(() => {
  attributePanelDisposed = true;
});
async function handleEditAttribute(value: unknown): Promise<void> {
  if (editLookupPending) return;
  if (!isAttributeItem(value)) return;
  const ontologyUniqueIdentifier = String(route.params.objectId || "").trim();
  if (!ontologyUniqueIdentifier || !value.uniqueIdentifier.trim()) {
    ElMessage.error("缺少对象或属性标识，无法编辑");
    return;
  }
  editLookupPending = true;
  try {
    const response = await getOntologyPropertyDetailByOntologyIdInterface({ ontologyUniqueIdentifier });
    if (attributePanelDisposed || String(route.params.objectId || "").trim() !== ontologyUniqueIdentifier) return;
    if (response.code !== 200) throw new Error("属性绑定状态查询失败");
    const detail = response.data.find((item) => item.uniqueIdentifier === value.uniqueIdentifier);
    if (!detail) throw new Error("属性详情不存在，请刷新列表后重试");
    ontologyPropertyDetails.value = response.data;
    openEditAttribute(value, Boolean(detail?.datasourceId?.trim() && detail.datasourceColumnName?.trim()));
  } catch (cause) {
    if (attributePanelDisposed || String(route.params.objectId || "").trim() !== ontologyUniqueIdentifier) return;
    ElMessage.error(cause instanceof Error ? cause.message : "属性绑定状态查询失败，请稍后重试");
    return;
  } finally {
    editLookupPending = false;
  }
}

const dataSourceDialogVisible = ref(false);
/** 主子表字段映射，用于关联弹窗回填子表外键。 */
const tableFieldMappings = ref<OntologyTableFieldMapping[]>([]);
const dataSourceDialogRef = ref<InstanceType<typeof DataSourceAssociateDialog> | null>(null);
const dataSourceOpening = ref(false);
const dataSourceCatalog = ref<DataSourceDatabase[]>([]);
const ontologyPropertyDetails = ref<GetOntologyPropertyDetailByOntologyIdData>([]);
const dataSourceTableLoading = ref(false);
const dataSourceTableError = ref("");
const dataSourceColumnLoading = ref(false);
const dataSourceColumnError = ref("");
const autoDataSourceSubmitting = ref(false);
const ontologyPropertyMappings = computed<OntologyPropertyMappingItem[]>(() =>
  ontologyPropertyDetails.value.flatMap((item) => {
    const id = item.uniqueIdentifier?.trim() ?? "";
    if (!id) return [];
    return [
      {
        id,
        displayName: item.displayName ?? "",
        apiName: item.apiName ?? "",
        propertyType: item.propertyType ?? "",
        categoryName: findCategory(categories.value, item.categoryId === undefined ? "" : String(item.categoryId))?.label ?? "未分类",
        storageGroup: item.storageGroup ?? "",
        isPrimary: item.isPrimaryKey === true,
        isNameKey: item.isTitleKey === true,
        dataSource: resolvePropertyDataSourceBind(id),
      },
    ];
  }),
);

/**
 * @description 将属性信息中的数据源表和字段信息转换为关联弹窗连接。
 * @param propertyId 属性唯一标识。
 * @returns 可回显的属性数据源连接；属性信息或目录不完整时返回 null。
 */
function resolvePropertyDataSourceBind(propertyId: string): PropertyDataSourceBind | null {
  const detail = ontologyPropertyDetails.value.find((item) => item.uniqueIdentifier === propertyId);
  const dataSourceId = detail?.datasourceId?.trim() ?? "";
  const columnName = detail?.datasourceColumnName?.trim() ?? "";
  if (!detail || !dataSourceId || !columnName) return null;
  for (const database of dataSourceCatalog.value) {
    const table = database.tables.find((item) => item.dataSourceId === dataSourceId);
    const field = table?.fields.find((item) => item.name === columnName);
    if (!table || !field) continue;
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
  return null;
}

/** @description 将数据源表分页记录转换为关联弹窗目录。 */
function mapDatasourceTables(response: GetOntologyDatasourceTablesData): DataSourceDatabase[] {
  return [
    {
      id: "ontology-datasource",
      name: "对象空间数据源",
      tables: response.records.map((record) => ({
        id: `${record.schemaName}.${record.tableName}`,
        name: record.tableName,
        schemaName: record.schemaName,
        dataSourceId: record.tableName,
        description: record.description ?? "",
        fields: [],
      })),
    },
  ];
}

/** @description 将接口字段记录转换为关联弹窗字段选项。 */
function mapDatasourceColumns(data: GetOntologyDatasourceColumnsData): DataSourceField[] {
  return data.map((column) => ({
    id: column.columnName,
    name: column.columnName,
    dataType: column.type || "",
    comment: column.description ?? "",
    isPrimary: column.isPrimaryKey === true,
  }));
}

/**
 * @description 查询属性信息并整合已有数据源关联，完成初始连线后打开弹窗。
 * @returns 查询和初始化完成后的 Promise。
 */
async function openDataSource() {
  if (dataSourceOpening.value) return;
  const ontologyUniqueIdentifier = String(route.params.objectId || "").trim();
  if (!ontologyUniqueIdentifier) {
    ElMessage.error("缺少对象标识，无法加载属性数据源关联。");
    return;
  }
  dataSourceOpening.value = true;
  dataSourceTableError.value = "";
  dataSourceColumnError.value = "";
  try {
    tableFieldMappings.value = [];
    await loadPropertyDataSourceDetails(ontologyUniqueIdentifier);
    const tableLoaded = await loadDataSourceTables();
    if (!tableLoaded) throw new Error(dataSourceTableError.value || "数据源查询失败");
    await loadAssociatedDataSourceColumns();
    await loadTableFieldMappings(ontologyUniqueIdentifier);
    dataSourceDialogVisible.value = true;
  } catch (cause) {
    ontologyPropertyDetails.value = [];
    tableFieldMappings.value = [];
    ElMessage.error(cause instanceof Error && cause.message.trim() ? cause.message : "属性数据源关联查询失败，请重试。");
  } finally {
    dataSourceOpening.value = false;
  }
}

/**
 * @description 查询对象主子表字段映射，供关联弹窗回填子表外键；失败时清空映射不阻断打开。
 * @param ontologyUniqueIdentifier 对象唯一标识。
 */
async function loadTableFieldMappings(ontologyUniqueIdentifier: string): Promise<void> {
  try {
    const response = await getOntologyTableFieldMappingInterface({
      ontologyUniqueIdentifier,
    });
    tableFieldMappings.value = response.code === 200 && Array.isArray(response.data) ? response.data : [];
  } catch {
    tableFieldMappings.value = [];
  }
}

/**
 * @description 查询当前对象属性及其数据源关联详情。
 * @param ontologyUniqueIdentifier 对象唯一标识。
 */
async function loadPropertyDataSourceDetails(ontologyUniqueIdentifier: string): Promise<void> {
  const infoResponse = await getOntologyPropertyDetailByOntologyIdInterface({ ontologyUniqueIdentifier });
  if (infoResponse.code !== 200) throw new Error(infoResponse.message || "属性信息查询失败");
  ontologyPropertyDetails.value = infoResponse.data;
}

/**
 * @description 查询当前对象空间的数据源表列表。
 * @returns 是否成功获得数据源表目录。
 */
async function loadDataSourceTables(): Promise<boolean> {
  const spaceId = Number(route.query.spaceId);
  if (!Number.isFinite(spaceId)) {
    dataSourceTableError.value = "缺少对象空间标识，无法加载数据源。";
    return false;
  }
  dataSourceTableLoading.value = true;
  dataSourceTableError.value = "";
  try {
    const response = await getOntologyDatasourceTablesInterface({ spaceId, keyword: "", pageNum: 1, pageSize: 1000 });
    if (response.code !== 200) throw new Error(response.message || "数据源查询失败");
    dataSourceCatalog.value = mapDatasourceTables(response.data);
    return true;
  } catch (cause) {
    dataSourceCatalog.value = [];
    dataSourceTableError.value = cause instanceof Error && cause.message.trim() ? cause.message : "数据源查询失败，请重试。";
    return false;
  } finally {
    dataSourceTableLoading.value = false;
  }
}

/**
 * @description 按选中的数据源表查询字段信息。
 * @param _databaseId 数据源目录标识，当前目录只有一个分组。
 * @param tableId 数据源表标识。
 * @param showError 查询失败时是否立即显示消息。
 * @returns 是否成功获得字段列表。
 */
async function loadDataSourceColumns(_databaseId: string, tableId: string, showError = true): Promise<boolean> {
  const spaceId = Number(route.query.spaceId);
  if (!Number.isFinite(spaceId) || !tableId) return false;
  const table = dataSourceCatalog.value[0]?.tables.find((item) => item.id === tableId);
  if (!table) return false;
  dataSourceColumnLoading.value = true;
  dataSourceColumnError.value = "";
  try {
    const response = await getOntologyDatasourceColumnsInterface({ spaceId, dataSourceId: table.dataSourceId });
    if (response.code !== 200) throw new Error(response.message || "字段查询失败");
    table.fields = mapDatasourceColumns(response.data);
    return true;
  } catch (cause) {
    dataSourceColumnError.value = cause instanceof Error && cause.message.trim() ? cause.message : "字段查询失败，请重试。";
    if (showError) ElMessage.error(dataSourceColumnError.value);
    return false;
  } finally {
    dataSourceColumnLoading.value = false;
  }
}

/**
 * @description 加载属性信息中已有连接所涉及的全部数据源表字段。
 * @returns 全部已关联数据源字段完成加载后的 Promise。
 */
async function loadAssociatedDataSourceColumns(): Promise<void> {
  const dataSourceIds = [...new Set(ontologyPropertyDetails.value.map((detail) => detail.datasourceId?.trim() ?? "").filter(Boolean))];
  for (const dataSourceId of dataSourceIds) {
    const database = dataSourceCatalog.value.find((item) => item.tables.some((table) => table.dataSourceId === dataSourceId));
    const table = database?.tables.find((item) => item.dataSourceId === dataSourceId);
    if (!database || !table) throw new Error(`未找到已关联的数据源表「${dataSourceId}」`);
    const columnLoaded = await loadDataSourceColumns(database.id, table.id, false);
    if (!columnLoaded) throw new Error(dataSourceColumnError.value || `数据源表「${dataSourceId}」字段查询失败`);
  }
}

/** @description 调用后端自动关联当前对象属性数据源并保留弹窗。 */
async function handleAutoDataSourceAssociate() {
  if (autoDataSourceSubmitting.value) return;
  const ontologyIdentifier = String(route.params.objectId || "").trim();
  if (!ontologyIdentifier) {
    ElMessage.error("缺少对象标识，无法自动关联数据源。");
    return;
  }
  autoDataSourceSubmitting.value = true;
  let autoAssociationCompleted = false;
  try {
    const response = await autoBindOntologyPropertyDatasourceInterface({ ontologyIdentifier });
    if (response.code !== 200) throw new Error(response.message || "自动关联数据源失败");
    autoAssociationCompleted = true;
    const tableLoaded = await loadDataSourceTables();
    if (!tableLoaded) throw new Error(dataSourceTableError.value || "数据源查询失败");
    await loadPropertyDataSourceDetails(ontologyIdentifier);
    await loadAssociatedDataSourceColumns();
    await nextTick();
    dataSourceDialogRef.value?.syncServerMappings();
    ElMessage.success(response.data?.message || "自动关联数据源成功");
  } catch (cause) {
    const message = cause instanceof Error && cause.message.trim() ? cause.message : "自动关联数据源失败，请重试。";
    ElMessage.error(autoAssociationCompleted ? `自动关联数据源已完成，但结果刷新失败：${message}` : message);
  } finally {
    autoDataSourceSubmitting.value = false;
  }
}

/** @description 处理手动数据源关联弹窗提交。 */
async function handleDataSourceSubmit(payload: DataSourceAssociateSubmitPayload) {
  const ontologyUniqueIdentifier = String(route.params.objectId || "").trim();
  if (!ontologyUniqueIdentifier) {
    dataSourceDialogRef.value?.setLoading(false);
    ElMessage.error("缺少对象标识，无法保存数据源关联。");
    return;
  }
  const properties: BatchUpdateOntologyPropertiesParams["properties"] = [];
  for (const item of payload.propertyPayloads) {
    const detail = ontologyPropertyDetails.value.find((entry) => entry.uniqueIdentifier === item.id);
    if (!detail?.uniqueIdentifier) {
      dataSourceDialogRef.value?.setLoading(false);
      ElMessage.error("未找到待关联的对象属性，请重新打开弹窗后再试。");
      return;
    }
    properties.push({
      uniqueIdentifier: detail.uniqueIdentifier,
      displayName: detail.displayName ?? "",
      dataType: detail.propertyType ?? "",
      isTitleKey: detail.isTitleKey === true,
      isPrimaryKey: detail.isPrimaryKey === true,
      storageGroup: detail.storageGroup ?? "",
      ...(item.dataSource
        ? {
            datasource: {
              schemaName: item.dataSource.schemaName,
              datasourceId: item.dataSource.tableName,
              datasourceColumnName: item.dataSource.fieldName,
            },
          }
        : {}),
    });
  }
  const params: BatchUpdateOntologyPropertiesParams = {
    ontologyUniqueIdentifier,
    properties,
    ...(payload.storageGroupRelations.length ? { storageGroupRelations: payload.storageGroupRelations } : {}),
  };
  try {
    const response = await putBatchUpdateOntologyPropertiesInterface(params);
    if (response.code !== 200) throw new Error(response.message || "数据源关联保存失败");
    dataSourceDialogRef.value?.completeSubmit();
    ElMessage.success("数据源关联保存成功");
  } catch (cause) {
    dataSourceDialogRef.value?.setLoading(false);
    ElMessage.error(cause instanceof Error && cause.message.trim() ? cause.message : "数据源关联保存失败，请重试。");
  }
}

onMounted(async () => {
  await loadAttributeCategoryTree();
});
</script>

<style scoped lang="scss">
.ontology-object-attribute-panel {
  display: grid;
  width: 100%;
  min-width: 0;
  min-height: 0;
  flex: 1;
  grid-template-columns: 360px minmax(0, 1fr);
  gap: 8px;
}

@media (max-width: 720px) {
  .ontology-object-attribute-panel {
    grid-template-columns: 1fr;
    overflow: auto;
  }
}
</style>
