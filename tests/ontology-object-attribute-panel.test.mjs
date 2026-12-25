import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import * as vue from "vue";
import { transpileModule, ModuleKind } from "typescript";
import * as attributeHelpers from "../src/views/OntologyObjectAttributePanel/utils/attributePanelHelpers.ts";
import * as attributeMetadataSelection from "../src/views/OntologyObjectAttributePanel/utils/attributeMetadataSelection.ts";
import * as attributeValidation from "../src/utils/validateAttributeDefaultValue.ts";
import * as apiNameValidation from "../src/utils/validateApiName.ts";
import { createMemoryHistory, createRouter } from "vue-router";
import { workspaceRoutes } from "../src/router/modules/workspaceRoutes.ts";

const readSource = (relativePath) => {
  const fileUrl = new URL(relativePath, import.meta.url);
  assert.equal(existsSync(fileUrl), true, `missing file: ${relativePath}`);
  return readFileSync(fileUrl, "utf8");
};

test("property metadata accepts JSON strings and retains legacy objects", () => {
  const metadata = { selectedRecords: [{ id: "1", name: "说明" }] };
  assert.deepEqual(attributeHelpers.mapOntologyPropertyItem({ metadata: JSON.stringify(metadata) }, "object").metadata, metadata);
  assert.deepEqual(attributeHelpers.mapOntologyPropertyItem({ metadata }, "object").metadata, metadata);
  assert.deepEqual(attributeHelpers.mapOntologyPropertyItem({ metadata: "invalid" }, "object").metadata, {});
});

test("storage group help is available in both attribute editors", () => {
  for (const path of [
    "../src/views/OntologyObjectAttributePanel/components/AttributePropertyFormDialog.vue",
    "../src/views/OntologyConceptualModelCreate/index.vue",
  ]) {
    const source = readSource(path);
    assert.match(source, /支持输入分组名称，回车后创建新的存储分组/);
    assert.match(source, /aria-label="存储分组帮助"/);
    assert.match(source, /filterable[\s\S]*?allow-create[\s\S]*?default-first-option/);
  }
});

test("object attribute route resolves to the prototype attribute panel", () => {
  const router = createRouter({ history: createMemoryHistory(), routes: workspaceRoutes });
  const route = router.resolve({ name: "OntologyObjectDetailAttribute", params: { objectId: "demo" }, query: { spaceId: "11" } });
  assert.equal(route.path, "/workspace/ontology-object/demo/attribute");
  assert.deepEqual(
    route.matched.map((record) => record.name),
    ["Workspace", "OntologyObjectDetail", "OntologyObjectDetailAttribute"],
  );
  assert.match(String(route.matched.at(-1)?.components?.default), /OntologyObjectAttributePanel/);
});

test("object detail child router-view keys panel by objectId and route name", () => {
  const source = readSource("../src/views/OntologyObjectDetail/index.vue");
  assert.match(source, /router-view v-slot="\{ Component, route: childRoute \}"/);
  assert.match(source, /:key="`\$\{String\(childRoute\.params\.objectId\)\}-\$\{String\(childRoute\.name\)\}`"/);
});

test("object attribute panel exposes category tree, property columns, and local actions", () => {
  const panelSource = readSource("../src/views/OntologyObjectAttributePanel/index.vue");
  const treeSource = readSource("../src/views/OntologyObjectAttributePanel/components/AttributeCategoryTree.vue");
  const tableSource = readSource("../src/views/OntologyObjectAttributePanel/components/AttributePropertyTable.vue");
  const formSource = readSource("../src/views/OntologyObjectAttributePanel/components/AttributePropertyFormDialog.vue");
  const categoryApiSource = readSource("../src/views/OntologyObjectAttributePanel/composables/useAttributeCategoryTree.ts");
  const propertyApiSource = readSource("../src/views/OntologyObjectAttributePanel/composables/useAttributePropertyList.ts");
  const helperSource = readSource("../src/views/OntologyObjectAttributePanel/utils/attributePanelHelpers.ts");

  assert.match(panelSource, /<AttributeCategoryTree/);
  assert.match(panelSource, /<AttributePropertyTable/);
  assert.match(panelSource, /<AttributeCategoryCreateDialog/);
  assert.match(panelSource, /<AttributeCategoryEditDialog/);
  assert.match(panelSource, /<AttributePropertyFormDialog/);
  assert.match(panelSource, /<DataSourceAssociateDialog/);
  assert.match(treeSource, /属性分类树/);
  assert.match(treeSource, /搜索属性分类/);
  assert.match(treeSource, /nodeType === "category"/);
  assert.match(treeSource, /ontology-object-attribute-panel__tree-property-node/);
  assert.match(treeSource, /ontology-object-attribute-panel__tree-property-dot/);
  assert.match(treeSource, /添加子分类/);
  assert.match(treeSource, /current-node-key="selectedCategoryId"/);
  assert.match(tableSource, /关联数据源/);
  assert.match(tableSource, /数据类型/);
  assert.match(tableSource, /storageGroup/);
  assert.match(tableSource, /showStandardNameColumn/);
  assert.match(tableSource, /v-if="showStandardNameColumn"/);
  assert.match(tableSource, /label="标准名称"/);
  assert.match(tableSource, /prop="apiName"[\s\S]*label="标准名称"[\s\S]*prop="storageGroup"/);
  assert.match(tableSource, /#default>--<\/template>/);
  assert.match(panelSource, /objectSource/);
  assert.match(panelSource, /ASSET_BUILD/);
  assert.match(panelSource, /:show-standard-name-column="showStandardNameColumn"/);
  assert.match(formSource, /属性描述/);
  assert.match(formSource, /prop="displayName"/);
  assert.match(formSource, /placeholder="例如：任务优先级"/);
  assert.match(formSource, /请选择属性分类/);
  assert.match(formSource, /<el-tree-select\b/);
  assert.match(formSource, /check-strictly/);
  assert.match(formSource, /default-expand-all/);
  assert.match(formSource, /:data="categoryOptions"/);
  assert.doesNotMatch(formSource, /v-for="category in categoryOptions"/);
  assert.match(helperSource, /function mapAttributeCategoryTreeSelectData/);
  assert.match(helperSource, /node\.children\?\.filter\(isCategoryNode\)/);
  assert.match(propertyApiSource, /mapAttributeCategoryTreeSelectData\(getCategories\(\)\)/);
  assert.match(formSource, /<el-switch\b/);
  assert.match(categoryApiSource, /function openCategoryCreate/);
  assert.match(categoryApiSource, /function openCategoryEdit/);
  assert.match(categoryApiSource, /deleteOntologyObjectArrTypeTreeInterface/);
  assert.match(categoryApiSource, /parentId: Number\(categoryParentId\.value\) \|\| 0/);
  assert.match(propertyApiSource, /function openCreateAttribute/);
  assert.match(propertyApiSource, /function openEditAttribute/);
  assert.match(propertyApiSource, /function removeAttribute/);
  assert.match(helperSource, /function collectPropertyItemsFromTree/);
  assert.match(helperSource, /propertyType/);
  assert.match(helperSource, /const propertyChildren = \(node\.propertyInfos \?\? \[\]\)\.map\(mapPropertyTreeNode\)/);
});

test("attribute category tree propertyCount includes own and descendant properties", async () => {
  const helperUrl = new URL("../src/views/OntologyObjectAttributePanel/utils/attributePanelHelpers.ts", import.meta.url);
  const { mapCategoryTreeNode } = await import(helperUrl.href);
  const tree = mapCategoryTreeNode({
    categoryId: 0,
    name: "全部",
    propertyInfos: [{ displayName: "载荷状态", apiName: "payloadStatus", uniqueIdentifier: "p-root" }],
    children: [
      {
        categoryId: 1,
        name: "载荷",
        propertyInfos: [
          { displayName: "a", uniqueIdentifier: "p1" },
          { displayName: "b", uniqueIdentifier: "p2" },
          { displayName: "c", uniqueIdentifier: "p3" },
          { displayName: "d", uniqueIdentifier: "p4" },
        ],
      },
      {
        categoryId: 2,
        name: "电源系统",
        propertyInfos: [
          { displayName: "e", uniqueIdentifier: "p5" },
          { displayName: "f", uniqueIdentifier: "p6" },
          { displayName: "g", uniqueIdentifier: "p7" },
        ],
      },
      {
        categoryId: 3,
        name: "基本信息",
        propertyInfos: [
          { displayName: "h", uniqueIdentifier: "p8" },
          { displayName: "i", uniqueIdentifier: "p9" },
          { displayName: "j", uniqueIdentifier: "p10" },
          { displayName: "k", uniqueIdentifier: "p11" },
        ],
      },
    ],
  });
  assert.equal(tree.propertyCount, 12);
  assert.equal(tree.children?.find((node) => node.nodeType === "category" && node.id === "1")?.propertyCount, 4);
  assert.equal(tree.children?.find((node) => node.nodeType === "category" && node.id === "2")?.propertyCount, 3);
  assert.equal(tree.children?.find((node) => node.nodeType === "category" && node.id === "3")?.propertyCount, 4);
});

test("clicking a property node in the category tree opens the read-only attribute detail dialog", () => {
  const treeSource = readSource("../src/views/OntologyObjectAttributePanel/components/AttributeCategoryTree.vue");
  const panelSource = readSource("../src/views/OntologyObjectAttributePanel/index.vue");
  const detailSource = readSource("../src/views/OntologyObjectAttributePanel/components/AttributePropertyDetailDialog.vue");

  assert.match(treeSource, /@node-click="handleCategoryTreeNodeClick"/);
  assert.match(treeSource, /"view-attribute": \[data: OntologyAttributePropertyTreeNode\]/);
  assert.match(treeSource, /function handleCategoryTreeNodeClick/);
  assert.match(treeSource, /data\.nodeType === "property"/);
  assert.match(treeSource, /emit\("view-attribute", data\)/);
  assert.match(treeSource, /emit\("select-category", data\)/);
  assert.match(panelSource, /@view-attribute="openAttributeDetailFromTree"/);
  assert.match(panelSource, /function openAttributeDetailFromTree/);
  assert.match(panelSource, /mapOntologyPropertyItem\(data\.source/);
  assert.match(panelSource, /attributeDetailDialogVisible/);
  assert.match(panelSource, /<AttributePropertyDetailDialog/);
  assert.match(detailSource, /title="属性详情"/);
  assert.match(detailSource, /<el-descriptions/);
  assert.doesNotMatch(detailSource, /保存/);
});

test("attribute data type options use the supported enum values", () => {
  const source = readSource("../src/views/OntologyObjectAttributePanel/composables/useAttributePropertyList.ts");
  const expectedDataTypes = ["Boolean", "Int", "Long", "Float", "Short", "Byte", "Double", "Decimal", "String", "Date", "Array", "Timestamp"];
  const dataTypesSource = source.match(/const dataTypes = \[([\s\S]*?)\];/)?.[1] ?? "";
  const actualDataTypes = [...dataTypesSource.matchAll(/"([^"]+)"/g)].map((match) => match[1]);
  assert.deepEqual(actualDataTypes, expectedDataTypes);
  assert.doesNotMatch(dataTypesSource, /Map|TimeSeries|Vector|MediaReference|Attachment|Geohash|Geoshape|Cipher|Ontology/);
});

test("attribute form defaults category to the root and the root category cannot be deleted", async () => {
  const listSource = readSource("../src/views/OntologyObjectAttributePanel/composables/useAttributePropertyList.ts");
  const treeSource = readSource("../src/views/OntologyObjectAttributePanel/components/AttributeCategoryTree.vue");
  const categorySource = readSource("../src/views/OntologyObjectAttributePanel/composables/useAttributeCategoryTree.ts");
  const helperUrl = new URL("../src/views/OntologyObjectAttributePanel/utils/attributePanelHelpers.ts", import.meta.url);
  const { findFirstCategoryId, findRootCategoryId, parseAttributeCategoryId, resolveAttributeFormCategoryId } = await import(helperUrl.href);
  const categories = [
    {
      nodeType: "category",
      id: "8",
      label: "先出现",
      propertyCount: 0,
    },
    {
      nodeType: "category",
      id: "0",
      label: "全部",
      propertyCount: 0,
      isRoot: true,
      children: [{ nodeType: "category", id: "6", label: "子分类", propertyCount: 0 }],
    },
  ];
  assert.equal(findRootCategoryId(categories), "0");
  assert.equal(findFirstCategoryId(categories), "8");
  assert.equal(resolveAttributeFormCategoryId(categories), "8");
  assert.equal(resolveAttributeFormCategoryId(categories, "6"), "6");
  assert.equal(parseAttributeCategoryId("0"), 0);
  assert.equal(parseAttributeCategoryId(""), undefined);
  assert.match(listSource, /resolveAttributeFormCategoryId\(getCategories\(\)\)/);
  assert.match(listSource, /resolveAttributeFormCategoryId\(getCategories\(\), value\.categoryId\)/);
  assert.match(treeSource, /v-if="!data\.isRoot"/);
  assert.match(treeSource, /编辑分类/);
  assert.match(categorySource, /if \(data\.isRoot\) return/);
});

test("attribute form rejects a second primary key or name key on the same object", async () => {
  const helperUrl = new URL("../src/views/OntologyObjectAttributePanel/utils/attributePanelHelpers.ts", import.meta.url);
  const { findConflictingAttributeKey, formatAttributeKeyConflictMessage } = await import(helperUrl.href);
  const attributes = [
    { uniqueIdentifier: "a", displayName: "飞机id", apiName: "planeId", isPrimary: true, isNameKey: false },
    { uniqueIdentifier: "b", displayName: "飞机名称", apiName: "name", isPrimary: false, isNameKey: true },
    { uniqueIdentifier: "c", displayName: "重量", apiName: "weight", isPrimary: false, isNameKey: false },
  ];

  assert.equal(findConflictingAttributeKey(attributes, "primary", null)?.uniqueIdentifier, "a");
  assert.equal(findConflictingAttributeKey(attributes, "name", null)?.uniqueIdentifier, "b");
  assert.equal(findConflictingAttributeKey(attributes, "primary", "a"), null);
  assert.equal(findConflictingAttributeKey(attributes, "name", "b"), null);
  assert.equal(findConflictingAttributeKey(attributes, "primary", "c")?.uniqueIdentifier, "a");
  assert.equal(formatAttributeKeyConflictMessage("primary", attributes[0]), "当前对象已存在主键「飞机id」，不能同时设置两个主键");
  assert.equal(formatAttributeKeyConflictMessage("name", attributes[1]), "当前对象已存在名称键「飞机名称」，不能同时设置两个名称键");

  const formSource = readSource("../src/views/OntologyObjectAttributePanel/components/AttributePropertyFormDialog.vue");
  const listSource = readSource("../src/views/OntologyObjectAttributePanel/composables/useAttributePropertyList.ts");
  const panelSource = readSource("../src/views/OntologyObjectAttributePanel/index.vue");
  assert.match(formSource, /@update:model-value="\$emit\('update-primary', \$event === true\)"/);
  assert.match(formSource, /@update:model-value="\$emit\('update-name-key', \$event === true\)"/);
  assert.match(listSource, /function updateDraftPrimaryKey/);
  assert.match(listSource, /function updateDraftNameKey/);
  assert.match(listSource, /findConflictingAttributeKey/);
  assert.match(listSource, /ElMessage\.warning\(formatAttributeKeyConflictMessage/);
  assert.match(listSource, /if \(draft\.isPrimary && rejectDuplicateAttributeKey\("primary"\)\) return/);
  assert.match(listSource, /if \(draft\.isNameKey && rejectDuplicateAttributeKey\("name"\)\) return/);
  assert.match(panelSource, /@update-primary="updateDraftPrimaryKey"/);
  assert.match(panelSource, /@update-name-key="updateDraftNameKey"/);
});

test("primary attribute forces id API but keeps data type editable", () => {
  const listSource = readSource("../src/views/OntologyObjectAttributePanel/composables/useAttributePropertyList.ts");
  const formSource = readSource("../src/views/OntologyObjectAttributePanel/components/AttributePropertyFormDialog.vue");
  assert.match(listSource, /draft\.apiName = "id"/);
  assert.doesNotMatch(listSource, /draft\.dataType = "Int"/);
  assert.match(listSource, /apiName: draft\.isPrimary \? "id" : draft\.apiName/);
  assert.match(listSource, /dataType: draft\.dataType/);
  assert.doesNotMatch(listSource, /dataType: draft\.isPrimary \? "Int" : draft\.dataType/);
  assert.match(formSource, /v-model="draft\.dataType"[\s\S]*?:disabled="datasourceLocked"/);
  assert.match(formSource, /v-model="draft\.apiName"[\s\S]*?:disabled="datasourceLocked \|\| draft\.isPrimary"/);
});

test("attribute category is required when creating or editing a property", () => {
  const formSource = readSource("../src/views/OntologyObjectAttributePanel/components/AttributePropertyFormDialog.vue");
  const listSource = readSource("../src/views/OntologyObjectAttributePanel/composables/useAttributePropertyList.ts");
  assert.match(formSource, /label="属性分类" prop="categoryId"/);
  assert.match(listSource, /categoryId:\s*\[\{ required: true, message: "请选择属性分类", trigger: "change" \}\]/);
  assert.match(listSource, /categoryId === undefined \? \{\} : \{ categoryId \}/);
});

test("attribute API name is disabled when datasource locked or primary", () => {
  const source = readSource("../src/views/OntologyObjectAttributePanel/components/AttributePropertyFormDialog.vue");
  assert.match(source, /v-model="draft\.apiName"[\s\S]*?:disabled="datasourceLocked \|\| draft\.isPrimary"/);
  assert.match(source, /ApiNameSuggestHint/);
});

test("attribute form opens metadata select dialog instead of tree-select click-to-add", () => {
  const formSource = readSource("../src/views/OntologyObjectAttributePanel/components/AttributePropertyFormDialog.vue");
  const dialogSource = readSource("../src/views/OntologyObjectAttributePanel/components/AttributeMetadataSelectDialog.vue");
  assert.match(formSource, /ontology-object-attribute-panel__aligned-item/);
  assert.match(formSource, /选择元数据/);
  assert.match(formSource, /AttributeMetadataSelectDialog/);
  assert.doesNotMatch(formSource, /handleMetadataSelect/);
  assert.doesNotMatch(formSource, /pendingMetadataId/);
  assert.doesNotMatch(formSource, /placeholder="请选择元数据"/);
  assert.doesNotMatch(formSource, /selectedMetadataRecords/);
  assert.doesNotMatch(formSource, /removeSelectedMetadata/);
  assert.doesNotMatch(formSource, /ontology-object-attribute-panel__metadata-tags/);
  assert.doesNotMatch(formSource, /getMetadataSchemaInterface/);
  assert.match(dialogSource, /show-checkbox/);
  assert.match(dialogSource, /check-strictly/);
  assert.match(dialogSource, /attribute-metadata-select__layout/);
  assert.match(dialogSource, /attribute-metadata-select__tree-pane/);
  assert.match(dialogSource, /attribute-metadata-select__selected-pane/);
  assert.match(dialogSource, /attribute-metadata-select__selected-list/);
  assert.match(dialogSource, /disabled:\s*children\.length\s*>\s*0|disabled:\s*.*\.children\.length\s*>\s*0/);
  assert.match(dialogSource, /resolveMetadataValueTypeLabel/);
  assert.match(dialogSource, /valueType === ['"]input['"]/);
  assert.match(dialogSource, /valueType === ['"]enum['"]/);
  assert.match(dialogSource, /valueType === ['"]range['"]/);
  assert.match(dialogSource, /aria-label="最小值"/);
  assert.match(dialogSource, /aria-label="最大值"/);
  assert.doesNotMatch(dialogSource, /attribute-metadata-select__row-number/);
  assert.doesNotMatch(dialogSource, /rowNumberById/);
  assert.doesNotMatch(dialogSource, /@node-click/);
  assert.doesNotMatch(dialogSource, /handleMetadataSelect/);
  {
    const treeBlock = dialogSource.match(/<el-tree[\s\S]*?<\/el-tree>/);
    assert.ok(treeBlock, "missing el-tree");
    assert.doesNotMatch(treeBlock[0], /<el-input/);
    assert.doesNotMatch(treeBlock[0], /<el-select/);
    assert.doesNotMatch(treeBlock[0], /<el-input-number/);
  }
});

test("attribute metadata selection helpers assemble edited drafts for checked nodes", async () => {
  const { buildSelectedAttributeMetadataRecords, createAttributeMetadataValueDraft, initializeAttributeMetadataValueDrafts, listSelectedAttributeMetadataIds } =
    await import("../src/views/OntologyObjectAttributePanel/utils/attributeMetadataSelection.ts");
  const catalog = [
    { id: "1", name: "说明", parentId: "", valueType: "input", value: "" },
    { id: "2", name: "级别", parentId: "", valueType: "enum", value: ["高", "低"] },
    { id: "3", name: "区间", parentId: "", valueType: "range", value: null },
  ];
  assert.deepEqual(listSelectedAttributeMetadataIds([{ id: "2" }, { bad: true }]), ["2"]);
  assert.deepEqual(createAttributeMetadataValueDraft(catalog[1]), { valueType: "enum", value: ["高", "低"] });
  const drafts = initializeAttributeMetadataValueDrafts(catalog, [
    { id: "1", name: "说明", parentId: "", valueType: "input", value: "A" },
    { id: "3", name: "区间", parentId: "", valueType: "range", value: { min: 1, max: 2 } },
  ]);
  assert.equal(drafts["1"].value, "A");
  assert.deepEqual(drafts["3"], { valueType: "range", min: 1, max: 2 });
  drafts["2"] = { valueType: "enum", value: ["高"] };
  assert.deepEqual(buildSelectedAttributeMetadataRecords(["1", "2", "3"], catalog, drafts), [
    { id: "1", name: "说明", parentId: "", valueType: "input", value: "A" },
    { id: "2", name: "级别", parentId: "", valueType: "enum", value: ["高"] },
    { id: "3", name: "区间", parentId: "", valueType: "range", value: { min: 1, max: 2 } },
  ]);
  assert.deepEqual(buildSelectedAttributeMetadataRecords(["missing", "1"], catalog, { 1: { valueType: "enum", value: ["x"] } }), [
    { id: "1", name: "说明", parentId: "", valueType: "input", value: "" },
  ]);
  assert.deepEqual(buildSelectedAttributeMetadataRecords(["2"], catalog, { 2: { valueType: "input", value: "x" } }), [
    { id: "2", name: "级别", parentId: "", valueType: "enum", value: [] },
  ]);
  assert.deepEqual(buildSelectedAttributeMetadataRecords(["3"], catalog, { 3: { valueType: "range", min: 1, max: null } }), [
    { id: "3", name: "区间", parentId: "", valueType: "range", value: null },
  ]);
  assert.deepEqual(listSelectedAttributeMetadataIds(null), []);
  assert.deepEqual(initializeAttributeMetadataValueDrafts(catalog, null)["2"], { valueType: "enum", value: ["高", "低"] });
});

test("attribute metadata nested json preserves tree paths and leaf value formats", async () => {
  const {
    ATTRIBUTE_METADATA_NESTED_ROOT_KEY,
    buildAttributeMetadataDraftState,
    buildAttributeMetadataNestedJson,
    formatAttributeMetadataLeafValue,
    resolveAttributeMetadataApiPayload,
  } = await import("../src/views/OntologyObjectAttributePanel/utils/attributeMetadataSelection.ts");
  const catalog = [
    { id: "root", name: "元数据", parentId: "", valueType: "input", value: "" },
    { id: "aaa", name: "aaa", parentId: "root", valueType: "input", value: "" },
    { id: "rrr", name: "rrr", parentId: "aaa", valueType: "input", value: "" },
    { id: "ddddd", name: "ddddd", parentId: "aaa", valueType: "range", value: null },
    { id: "enum-group", name: "枚举类", parentId: "root", valueType: "enum", value: [] },
    { id: "required", name: "是否必填", parentId: "enum-group", valueType: "enum", value: ["是", "否"] },
  ];
  const selected = [
    { id: "rrr", name: "rrr", parentId: "aaa", valueType: "input", value: "3" },
    { id: "ddddd", name: "ddddd", parentId: "aaa", valueType: "range", value: { min: 1, max: 2 } },
    { id: "required", name: "是否必填", parentId: "enum-group", valueType: "enum", value: ["是", "否"] },
  ];
  assert.equal(formatAttributeMetadataLeafValue(selected[0]), "3");
  assert.equal(formatAttributeMetadataLeafValue(selected[1]), "1,2");
  assert.equal(formatAttributeMetadataLeafValue(selected[2]), "是,否");
  assert.equal(formatAttributeMetadataLeafValue({ id: "x", name: "x", parentId: "", valueType: "range", value: null }), "");
  assert.deepEqual(buildAttributeMetadataNestedJson(selected, catalog), {
    [ATTRIBUTE_METADATA_NESTED_ROOT_KEY]: {
      aaa: { rrr: "3", ddddd: "1,2" },
      枚举类: { 是否必填: "是,否" },
    },
  });
  assert.deepEqual(
    buildAttributeMetadataNestedJson(
      [{ id: "1", name: "说明", parentId: "", valueType: "input", value: "A" }],
      [{ id: "1", name: "说明", parentId: "", valueType: "input", value: "" }],
    ),
    {
      [ATTRIBUTE_METADATA_NESTED_ROOT_KEY]: { 说明: "A" },
    },
  );
  const draftState = buildAttributeMetadataDraftState(selected, catalog);
  assert.equal(resolveAttributeMetadataApiPayload(draftState), JSON.stringify(draftState.nested));
  assert.equal(resolveAttributeMetadataApiPayload({ selectedRecords: selected }), undefined);
  assert.equal(resolveAttributeMetadataApiPayload({ nested: { [ATTRIBUTE_METADATA_NESTED_ROOT_KEY]: {} } }), undefined);
  assert.equal(
    resolveAttributeMetadataApiPayload({ [ATTRIBUTE_METADATA_NESTED_ROOT_KEY]: { 说明: "A" } }),
    JSON.stringify({ [ATTRIBUTE_METADATA_NESTED_ROOT_KEY]: { 说明: "A" } }),
  );
});

test("attribute property save uses nested metadata json payload", () => {
  const source = readSource("../src/views/OntologyObjectAttributePanel/composables/useAttributePropertyList.ts");
  assert.match(source, /resolveAttributeMetadataApiPayload/);
  assert.match(source, /buildAttributeMetadataDraftState/);
  assert.doesNotMatch(source, /JSON\.stringify\(draft\.metadata\)/);
  assert.match(source, /metadataPayload/);
});

test("attribute metadata nested selection echoes leaf paths against catalog tree", async () => {
  const { ATTRIBUTE_METADATA_NESTED_ROOT_KEY, parseAttributeMetadataNestedSelection, resolveAttributeMetadataSelectionEcho } =
    await import("../src/views/OntologyObjectAttributePanel/utils/attributeMetadataSelection.ts");
  const catalog = [
    { id: "root", name: "元数据", parentId: "", valueType: "input", value: "" },
    { id: "aaa", name: "aaa", parentId: "root", valueType: "input", value: "" },
    { id: "rrr", name: "rrr", parentId: "aaa", valueType: "input", value: "" },
    { id: "rrr-2", name: "rrr", parentId: "aaa", valueType: "input", value: "" },
    { id: "ddddd", name: "ddddd", parentId: "aaa", valueType: "range", value: null },
    { id: "enum-group", name: "枚举类", parentId: "root", valueType: "enum", value: [] },
    { id: "required", name: "是否必填", parentId: "enum-group", valueType: "enum", value: ["是", "否"] },
  ];
  const nested = {
    [ATTRIBUTE_METADATA_NESTED_ROOT_KEY]: {
      aaa: { rrr: "3", ddddd: "1,2" },
      枚举类: { 是否必填: "是,否" },
    },
  };
  assert.deepEqual(parseAttributeMetadataNestedSelection(nested, catalog), [
    { id: "rrr", name: "rrr", parentId: "aaa", valueType: "input", value: "3" },
    { id: "ddddd", name: "ddddd", parentId: "aaa", valueType: "range", value: { min: 1, max: 2 } },
    { id: "required", name: "是否必填", parentId: "enum-group", valueType: "enum", value: ["是", "否"] },
  ]);
  assert.deepEqual(
    parseAttributeMetadataNestedSelection({ [ATTRIBUTE_METADATA_NESTED_ROOT_KEY]: { 说明: "A" } }, [
      { id: "1", name: "说明", parentId: "", valueType: "input", value: "" },
    ]),
    [{ id: "1", name: "说明", parentId: "", valueType: "input", value: "A" }],
  );
  assert.deepEqual(parseAttributeMetadataNestedSelection({}, catalog), []);
  const selectedRecords = [{ id: "required", name: "是否必填", parentId: "enum-group", valueType: "enum", value: ["是"] }];
  assert.deepEqual(resolveAttributeMetadataSelectionEcho({ selectedRecords, nested, catalog }, catalog), selectedRecords);
  assert.deepEqual(resolveAttributeMetadataSelectionEcho(nested, catalog), parseAttributeMetadataNestedSelection(nested, catalog));
});

test("attribute metadata select dialog echoes nested metadata into checked leaves", () => {
  const formSource = readSource("../src/views/OntologyObjectAttributePanel/components/AttributePropertyFormDialog.vue");
  const dialogSource = readSource("../src/views/OntologyObjectAttributePanel/components/AttributeMetadataSelectDialog.vue");
  assert.match(formSource, /:metadata-source="draft\.metadata"/);
  assert.doesNotMatch(formSource, /:selected-records="draft\.metadata\.selectedRecords"/);
  assert.match(dialogSource, /resolveAttributeMetadataSelectionEcho/);
  assert.match(dialogSource, /metadataSource/);
});

test("bound datasource attributes allow name, category and description edits", () => {
  const helperSource = readSource("../src/views/OntologyObjectAttributePanel/utils/attributePanelHelpers.ts");
  const propertySource = readSource("../src/views/OntologyObjectAttributePanel/composables/useAttributePropertyList.ts");
  const formSource = readSource("../src/views/OntologyObjectAttributePanel/components/AttributePropertyFormDialog.vue");
  assert.match(helperSource, /datasourceId: item\.datasourceId \?\? ""/);
  assert.match(helperSource, /datasourceColumnName: item\.datasourceColumnName \?\? ""/);
  assert.doesNotMatch(propertySource, /该属性已绑定数据源，不可编辑/);
  assert.match(propertySource, /const datasourceLocked = ref\(false\)/);
  assert.match(propertySource, /function openEditAttribute\(value: unknown, datasourceLockedOverride = false\)/);
  assert.match(
    propertySource,
    /datasourceLocked\.value = Boolean\(datasourceLockedOverride \|\| \(value\.datasourceId\.trim\(\) && value\.datasourceColumnName\.trim\(\)\)\)/,
  );
  assert.match(propertySource, /datasourceLocked,/);
  assert.match(formSource, /datasourceLocked: boolean/);
  assert.match(formSource, /该属性已绑定数据源，仅支持修改属性名称、属性分类和描述/);
  {
    const treeSelectBlock = formSource.match(/<el-tree-select[\s\S]*?\/>/);
    assert.ok(treeSelectBlock, "missing el-tree-select");
    assert.doesNotMatch(treeSelectBlock[0], /:disabled=/);
  }
  assert.match(propertySource, /datasourceLocked\.value && originalEditParams[\s\S]*?categoryId/);
  assert.match(formSource, /:disabled="datasourceLocked \|\| draft\.isPrimary"/);
  assert.match(formSource, /v-model="draft\.storageGroup"[\s\S]*?:disabled="datasourceLocked"/);
  assert.match(formSource, /v-model="draft\.defaultValue"[\s\S]*?:disabled="datasourceLocked"/);
  assert.match(formSource, /:model-value="draft\.isPrimary"[\s\S]*?:disabled="datasourceLocked"/);
  assert.match(formSource, /:model-value="draft\.isNameKey"[\s\S]*?:disabled="datasourceLocked"/);
});

/**
 * @description 执行真实属性编辑 composable，仅替换路由、提示和接口边界。
 * @param {Function} updateProperty 编辑接口替身。
 * @returns {object} 属性编辑状态与刷新记录。
 */
function createAttributeEditor(updateProperty) {
  const source = readSource("../src/views/OntologyObjectAttributePanel/composables/useAttributePropertyList.ts");
  const { outputText } = transpileModule(source, { compilerOptions: { module: ModuleKind.CommonJS } });
  const dependencies = {
    vue,
    "vue-router": { useRoute: () => ({ params: { objectId: "object-1" } }) },
    "element-plus": { ElMessage: { success() {}, error() {}, warning() {} }, ElMessageBox: {} },
    "@/apis": { updateOntologyPropertyInterface: updateProperty },
    "../utils/attributePanelHelpers": attributeHelpers,
    "../utils/attributeMetadataSelection": attributeMetadataSelection,
    "@/utils/validateAttributeDefaultValue": attributeValidation,
    "@/utils/validateApiName": apiNameValidation,
  };
  const exports = {};
  new Function("require", "exports", outputText)((name) => {
    assert.ok(name in dependencies, `unexpected dependency: ${name}`);
    return dependencies[name];
  }, exports);
  let refreshCount = 0;
  const editor = exports.useAttributePropertyList({
    selectedCategoryId: vue.ref("all"),
    getCategories: () => [0, 1, 2].map((id) => ({ nodeType: "category", id: String(id), label: String(id), propertyCount: 0 })),
    onPropertyChanged: () => {
      refreshCount += 1;
    },
  });
  editor.openEditAttribute({
    uniqueIdentifier: "property-1",
    displayName: "原名称",
    apiName: "originalApi",
    categoryId: "1",
    dataType: "String",
    storageGroup: "main",
    defaultValue: "original",
    description: "原描述",
    isPrimary: false,
    isNameKey: false,
    datasourceId: "source-1",
    datasourceColumnName: "column-1",
  });
  return { editor, getRefreshCount: () => refreshCount };
}

for (const categoryId of ["2", "0"]) {
  test(`bound attribute saves category ${categoryId} while preserving locked fields`, async () => {
    const requests = [];
    const { editor, getRefreshCount } = createAttributeEditor(async (params) => {
      requests.push(params);
      return { code: 200 };
    });
    Object.assign(editor.draft, {
      categoryId,
      displayName: " 新名称 ",
      description: "新描述",
      apiName: "changedApi",
      dataType: "Int",
      storageGroup: "changed",
      defaultValue: "123",
    });
    await editor.saveAttributeDraft();
    assert.deepEqual(requests, [
      {
        uniqueIdentifier: "property-1",
        displayName: "新名称",
        apiName: "originalApi",
        categoryId: Number(categoryId),
        dataType: "String",
        storageGroup: "main",
        defaultValue: "original",
        description: "新描述",
        isPrimaryKey: false,
        isTitleKey: false,
      },
    ]);
    assert.equal(editor.attributeDialogVisible.value, false);
    assert.equal(getRefreshCount(), 1);
  });
}

test("bound attribute prevents duplicate saves and keeps changed category on failure for retry", async () => {
  let resolveRequest;
  let calls = 0;
  const { editor, getRefreshCount } = createAttributeEditor(() => {
    calls += 1;
    return new Promise((resolve) => {
      resolveRequest = resolve;
    });
  });
  editor.draft.categoryId = "2";
  const pending = editor.saveAttributeDraft();
  await editor.saveAttributeDraft();
  assert.equal(calls, 1);
  assert.equal(editor.savingAttribute.value, true);
  resolveRequest({ code: 500, message: "分类更新失败" });
  await pending;
  assert.equal(editor.attributeCommandError.value, "分类更新失败");
  assert.equal(editor.attributeDialogVisible.value, true);
  assert.equal(editor.draft.categoryId, "2");
  assert.equal(editor.savingAttribute.value, false);
  assert.equal(getRefreshCount(), 0);
  const retry = editor.saveAttributeDraft();
  assert.equal(calls, 2);
  resolveRequest({ code: 200 });
  await retry;
  assert.equal(getRefreshCount(), 1);
});

test("table editing checks datasource detail then opens the form with lock state", () => {
  const panelSource = readSource("../src/views/OntologyObjectAttributePanel/index.vue");
  assert.match(panelSource, /@edit-attribute="handleEditAttribute"/);
  assert.match(panelSource, /async function handleEditAttribute/);
  assert.match(panelSource, /loadPropertyDataSourceDetails\(ontologyUniqueIdentifier\)/);
  assert.match(panelSource, /detail\?\.datasourceId\?\.trim\(\) && detail\.datasourceColumnName\?\.trim\(\)/);
  assert.doesNotMatch(panelSource, /该属性已绑定数据源，不可编辑/);
  assert.match(panelSource, /:datasource-locked="datasourceLocked"/);
  assert.match(panelSource, /openEditAttribute\(value, Boolean\(detail\?\.datasourceId\?\.trim\(\) && detail\.datasourceColumnName\?\.trim\(\)\)\)/);
});

test("attribute storage group accepts custom input and deduplicates values from all properties", () => {
  const formSource = readSource("../src/views/OntologyObjectAttributePanel/components/AttributePropertyFormDialog.vue");
  const listSource = readSource("../src/views/OntologyObjectAttributePanel/composables/useAttributePropertyList.ts");
  assert.match(formSource, /v-model="draft\.storageGroup"[\s\S]*?filterable[\s\S]*?allow-create/);
  assert.match(formSource, /请输入或选择存储分组/);
  assert.doesNotMatch(formSource, /:allow-create="editingAttributeId === null"/);
  assert.match(listSource, /function getStorageGroupOptions/);
  assert.match(listSource, /collectPropertyItemsFromTree\(getCategories\(\), ontologyUniqueIdentifier\)/);
  assert.match(listSource, /new Set\(\["main", \.\.\.propertyStorageGroups\]\)/);
  assert.match(listSource, /const storageGroupPattern = \/\^\[A-Za-z0-9_\]\+\$\//);
  assert.match(listSource, /pattern: storageGroupPattern/);
  assert.match(listSource, /filter\(\(value\) => storageGroupPattern\.test\(value\)\)/);
  assert.match(listSource, /label: value,/);
  assert.doesNotMatch(listSource, /label: value === "main" \? "主存储" : value/);
});

test("attribute page uses the prototype panel, button, and table surfaces", () => {
  const tableSource = readSource("../src/views/OntologyObjectAttributePanel/components/AttributePropertyTable.vue");
  const treeSource = readSource("../src/views/OntologyObjectAttributePanel/components/AttributeCategoryTree.vue");
  const formSource = readSource("../src/views/OntologyObjectAttributePanel/components/AttributePropertyFormDialog.vue");
  const panelGradient = /linear-gradient\(135deg, var\(--aircas-color-panel-background\), var\(--aircas-color-panel-background-deep\)\)/;

  assert.match(treeSource, panelGradient);
  assert.match(treeSource, /box-shadow: inset 0 0 20px var\(--aircas-color-effect-page-glow\)/);
  assert.match(treeSource, /<el-tree/);
  assert.match(treeSource, /<el-button[\s\S]*创建分类/);
  assert.match(treeSource, /tree-action is-edit[\s\S]*background: var\(--aircas-color-effect-blue-soft\)/);
  assert.match(tableSource, panelGradient);
  assert.match(
    tableSource,
    /table-wrap[\s\S]*background: linear-gradient\(135deg, var\(--aircas-color-panel-background\), var\(--aircas-color-panel-background-deep\)\)/,
  );
  assert.match(tableSource, /<el-table/);
  assert.match(tableSource, /<el-button[\s\S]*关联数据源/);
  assert.match(tableSource, /<el-button[\s\S]*添加/);
  assert.match(formSource, /<el-button[\s\S]*取消/);
  assert.match(formSource, /<el-button[\s\S]*保存/);
});

test("attribute page preserves property type for datasource mapping", () => {
  const panelSource = readSource("../src/views/OntologyObjectAttributePanel/index.vue");
  assert.match(panelSource, /propertyType:\s*item\.propertyType \?\? ""/);
});

test("attribute layout uses a 360px tree, zebra rows, and prototype detail tabs", () => {
  const panelSource = readSource("../src/views/OntologyObjectAttributePanel/index.vue");
  const tableSource = readSource("../src/views/OntologyObjectAttributePanel/components/AttributePropertyTable.vue");
  const tabsSource = readSource("../src/views/OntologyObjectDetail/components/ObjectDetailTabs.vue");

  assert.match(panelSource, /grid-template-columns: 360px minmax\(0, 1fr\)/);
  assert.match(tableSource, /stripe/);
  assert.match(tableSource, /<el-table/);
  assert.doesNotMatch(tabsSource, /object-detail-tabs__separator/);
  assert.match(tabsSource, /linear-gradient\(135deg, var\(--aircas-color-panel-background\), var\(--aircas-color-panel-background-deep\)\)/);
  assert.match(tabsSource, /box-shadow: inset 0 0 20px var\(--aircas-color-effect-page-glow\)/);
});

test("object detail navigation keeps objectSource for ASSET_BUILD standard name column", () => {
  const workspaceSource = readSource("../src/views/ObjectWorkspacePanel/index.vue");
  const detailSource = readSource("../src/views/OntologyObjectDetail/index.vue");
  const typeSource = readSource("../src/types/apis/ontologyCategoryTreeType.ts");
  const itemTypeSource = readSource("../src/types/pages/ontologySpaceManagementDetailType.ts");

  assert.match(typeSource, /source\?: string/);
  assert.match(itemTypeSource, /source\?: string/);
  assert.match(workspaceSource, /query\.objectSource\s*=\s*item\.source/);
  assert.match(detailSource, /objectSource/);
  assert.match(detailSource, /query\.objectSource\s*=/);
});
