import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { createMemoryHistory, createRouter } from "vue-router";
import { workspaceRoutes } from "../src/router/modules/workspaceRoutes.ts";
import { ROOT_SPACE_BEHAVIOR_CATEGORY_ID } from "../src/types/pages/ontologySpaceBehaviorType.ts";
import {
  applySpaceBehaviorStatusChangeMock,
  createSpaceBehaviorMock,
  filterSpaceBehaviorsByCategory,
  querySpaceBehaviorWorkspaceMock,
} from "../src/mocks/ontologySpaceBehaviorMock/ontologySpaceBehaviorMock.ts";
import {
  collectSpaceBehaviorCategoryIds,
  findSpaceBehaviorCategoryParentId,
  flattenSpaceBehaviorParameterRows,
  listAvailableSpaceBehaviorStatusOperations,
  omitActionLeavesFromCategoryTree,
} from "../src/views/SpaceBehaviorWorkspace/utils/spaceBehaviorOperations.ts";
import { mapActionCategoryTree } from "../src/views/SpaceBehaviorWorkspace/utils/mapActionCategoryTree.ts";
import {
  mapListOntologyActionRecord,
  mapSpaceBehaviorItemToListStatus,
  mapSpaceBehaviorKindToActionKindQuery,
  mapSpaceBehaviorListStatusToQuery,
} from "../src/utils/behaviorParameters/mapListOntologyActionRecord.ts";
import { resolveBehaviorOntologyId, resolveBehaviorSpaceId } from "../src/views/SpaceBehaviorWorkspace/utils/resolveBehaviorRouteContext.ts";
import { flattenPropertyInfosFromCategoryTree } from "../src/views/SpaceBehaviorWorkspace/utils/flattenPropertyInfosFromCategoryTree.ts";
import { isAttributeValueRowSelectable, resolveAttributeValueSelection } from "../src/views/SpaceBehaviorWorkspace/utils/resolveAttributeValueSelection.ts";
import { sortPropertyInfosByStorageGroup } from "../src/views/SpaceBehaviorWorkspace/utils/sortPropertyInfosByStorageGroup.ts";
import {
  buildPropertyValueCreateActionParams,
  isPropertyValueActionCreateDraft,
} from "../src/views/SpaceBehaviorWorkspace/utils/buildPropertyValueCreateActionParams.ts";
import { buildLinkCreateActionParams, isLinkActionCreateDraft } from "../src/views/SpaceBehaviorWorkspace/utils/buildLinkCreateActionParams.ts";
import {
  buildBasicOperatorCreateActionParams,
  isBasicOperatorActionCreateDraft,
} from "../src/views/SpaceBehaviorWorkspace/utils/buildBasicOperatorCreateActionParams.ts";
import {
  buildApplicationCreateActionParams,
  buildApplicationOutputFunctionParamExpression,
  isApplicationActionCreateDraft,
} from "../src/views/SpaceBehaviorWorkspace/utils/buildApplicationCreateActionParams.ts";
import {
  applyApplicationActionInfoBindings,
  findApplicationParamRowForBindingSeed,
  mapApplicationActionInfoBindingSeeds,
} from "../src/views/SpaceBehaviorWorkspace/utils/applyApplicationActionInfoBindings.ts";
import { mapOntologyActionInfoToFormState } from "../src/views/SpaceBehaviorWorkspace/utils/mapOntologyActionInfoToFormState.ts";
import { joinApplicationRelationIds, splitApplicationRelationIds } from "../src/views/SpaceBehaviorWorkspace/utils/joinApplicationRelationIds.ts";
import { mapOntologyActionInfoToViewState } from "../src/views/SpaceBehaviorWorkspace/utils/mapOntologyActionInfoToViewState.ts";
import { coerceBehaviorTestParamValue } from "../src/views/SpaceBehaviorWorkspace/utils/coerceBehaviorTestParamValue.ts";
import {
  applyOntologyCategorySelectTreeDisabled,
  mapOntologyCategoryTreeToSelectNodes,
  mapOntologyObjectsToCategoryOptions,
  resolveOntologyCategoryTreeNodeId,
} from "../src/utils/mapOntologyObjectsToCategoryOptions.ts";
import { resolveSameCategoryOntologySelection } from "../src/utils/resolveSameCategoryOntologySelection.ts";
import {
  buildApplicationStorageGroupPickerKey,
  collectApplicationPropertyOntologyPickers,
  collectApplicationStorageGroupPickers,
  formatApplicationInputSourceTypeLabel,
  formatApplicationOutputModeLabel,
} from "../src/views/SpaceBehaviorWorkspace/utils/collectApplicationPropertyOntologyPickers.ts";
import { buildApplicationTestRequestParams } from "../src/views/SpaceBehaviorWorkspace/utils/buildApplicationTestRequestParams.ts";
import {
  formatOntologyEntityRowDetailPageRecordLabel,
  mapOntologyEntityRowDetailPageToDataRows,
  mapOntologyEntityRowDetailPageToViewDetail,
  mapOntologyEntityRowDetailToDataRows,
} from "../src/views/SpaceBehaviorWorkspace/utils/mapOntologyEntityRowDetailToDataRows.ts";

const EMPTY_APPLICATION_DRAFT_FIELDS = {
  ontologyIdentifiers: [],
  basicFunctionAggFunc: "",
  basicFunctionTargetField: "",
  basicFunctionSelectFields: [],
  basicFunctionWriteFields: {},
  basicFunctionMultiWriteField: { ontologyUniqueIdentifier: "", propertyUniqueIdentifier: "", storageGroup: "" },
  basicFunctionParameterConfig: "",
  applicationInputRows: [],
  applicationOutputRows: [],
  applicationInputBindings: {},
  applicationOutputBindings: {},
};
import {
  flattenApplicationFunctionInputRows,
  flattenApplicationFunctionOutputRows,
  mapFunctionParamTypeLabel,
} from "../src/views/SpaceBehaviorWorkspace/utils/flattenApplicationFunctionParamRows.ts";

/**
 * @description 读取相对 tests 目录的源文件文本。
 * @param relativePath 相对路径。
 * @returns 文件内容。
 */
const readSource = (relativePath) => {
  const fileUrl = new URL(relativePath, import.meta.url);
  assert.equal(existsSync(fileUrl), true, `missing file: ${relativePath}`);
  return readFileSync(fileUrl, "utf8");
};

test("space behavior route mounts the behavior workspace instead of the empty panel", () => {
  const router = createRouter({ history: createMemoryHistory(), routes: workspaceRoutes });
  const route = router.resolve({ name: "OntologySpaceManagementDetailBehavior", params: { spaceId: "46" } });
  assert.equal(route.path, "/workspace/ontology-space-management/46/behavior");
  assert.match(String(route.matched.at(-1)?.components?.default), /SpaceBehaviorWorkspace/);

  const routeSource = readSource("../src/router/modules/workspaceRoutes.ts");
  const behaviorBlock = routeSource.match(/name:\s*"OntologySpaceManagementDetailBehavior"[\s\S]*?workspaceTab:\s*"behavior"/);
  assert.ok(behaviorBlock, "behavior route block missing");
  assert.match(behaviorBlock[0], /SpaceBehaviorWorkspace\/index\.vue/);
  assert.doesNotMatch(behaviorBlock[0], /emptyWorkspacePanel/);
});

test("object behavior route reuses space behavior workspace with ontologyId", () => {
  const router = createRouter({ history: createMemoryHistory(), routes: workspaceRoutes });
  const route = router.resolve({ name: "OntologyObjectDetailBehavior", params: { objectId: "carrier-1" }, query: { spaceId: "46" } });
  assert.equal(route.path, "/workspace/ontology-object/carrier-1/behavior");
  assert.match(String(route.matched.at(-1)?.components?.default), /SpaceBehaviorWorkspace/);

  const routeSource = readSource("../src/router/modules/workspaceRoutes.ts");
  const objectBehaviorBlock = routeSource.match(/name:\s*"OntologyObjectDetailBehavior"[\s\S]*?objectDetailTab:\s*"behavior"/)?.[0] ?? "";
  assert.match(objectBehaviorBlock, /SpaceBehaviorWorkspace\/index\.vue/);
  assert.doesNotMatch(objectBehaviorBlock, /ObjectBehaviorWorkspace|emptyWorkspacePanel/);

  const typeSource = readSource("../src/types/apis/listOntologyActionType.ts");
  assert.match(typeSource, /ontologyId\?: string/);
  assert.match(typeSource, /actionKind\?:\s*"BASE"\s*\|\s*"APPLICATION"\s*\|\s*"TREE"/);

  const routeContextSource = readSource("../src/views/SpaceBehaviorWorkspace/utils/resolveBehaviorRouteContext.ts");
  assert.match(routeContextSource, /export function resolveBehaviorSpaceId/);
  assert.match(routeContextSource, /export function resolveBehaviorOntologyId/);
  assert.match(routeContextSource, /route\.params\.spaceId/);
  assert.match(routeContextSource, /route\.query\.spaceId/);
  assert.match(routeContextSource, /route\.params\.objectId/);

  const composableSource = readSource("../src/views/SpaceBehaviorWorkspace/composables/useSpaceBehaviorWorkspace.ts");
  assert.match(composableSource, /resolveBehaviorSpaceId\(route\)/);
  assert.match(composableSource, /resolveBehaviorOntologyId\(route\)/);
  assert.match(composableSource, /ontologyId:\s*ontologyId\.value/);
  assert.match(composableSource, /watch\(\s*ontologyId/);

  const workspaceSource = readSource("../src/views/SpaceBehaviorWorkspace/index.vue");
  assert.match(workspaceSource, /:locked-ontology-id="ontologyId"/);

  const formSource = readSource("../src/views/SpaceBehaviorWorkspace/components/BehaviorFormDialog.vue");
  assert.match(formSource, /lockedOntologyId\?:/);
  assert.match(formSource, /isOntologySelectorLocked/);
  assert.match(formSource, /applyLockedOntologyIdentifier/);

  assert.equal(existsSync(new URL("../src/views/ObjectBehaviorWorkspace/index.vue", import.meta.url)), false);
});

test("behavior route context resolves spaceId and ontologyId from params or query", () => {
  assert.equal(resolveBehaviorSpaceId({ params: { spaceId: "46" }, query: {} }), "46");
  assert.equal(resolveBehaviorSpaceId({ params: {}, query: { spaceId: " 99 " } }), "99");
  assert.equal(resolveBehaviorSpaceId({ params: { spaceId: "46" }, query: { spaceId: "99" } }), "46");
  assert.equal(resolveBehaviorSpaceId({ params: {}, query: {} }), "");
  assert.equal(resolveBehaviorOntologyId({ params: { objectId: " carrier-1 " }, query: {} }), "carrier-1");
  assert.equal(resolveBehaviorOntologyId({ params: {}, query: {} }), "");
});

test("space behavior workspace uses shared tree and relation table surfaces", () => {
  const workspaceSource = readSource("../src/views/SpaceBehaviorWorkspace/index.vue");
  const treeSource = readSource("../src/views/SpaceBehaviorWorkspace/components/BehaviorCategoryPanel.vue");
  const listSource = readSource("../src/views/SpaceBehaviorWorkspace/components/BehaviorListPanel.vue");

  assert.match(workspaceSource, /grid-template-columns:\s*360px minmax\(0, 1fr\)/);
  assert.match(treeSource, /行为分类树/);
  assert.match(treeSource, /<el-tree\b/);
  assert.match(treeSource, /搜索行为分类/);
  assert.match(treeSource, /FolderOpened/);
  assert.match(listSource, /aircas-table--accent-header/);
  assert.match(listSource, /stripe/);
  assert.match(listSource, /label="行为名称"/);
  assert.match(listSource, /label="行为类别"/);
  assert.match(listSource, /formatBehaviorCategoryLabel/);
  assert.match(listSource, /SPACE_BEHAVIOR_KIND_LABELS\[item\.kind\]/);
  assert.doesNotMatch(listSource, /SPACE_BEHAVIOR_VALUE_TYPE_LABELS/);
  assert.doesNotMatch(listSource, /\$\{kindLabel\}-\$\{valueTypeLabel\}/);
  assert.match(listSource, /label="描述"/);
  assert.match(listSource, /label="函数算子"/);
  assert.match(listSource, /functionOperatorName/);
  assert.match(listSource, /label="apiName"/);
  assert.match(listSource, /behaviorApiName/);
  assert.match(listSource, /label="基础操作"/);
  assert.match(listSource, /formatBasicActionLabel/);
  assert.match(listSource, /SPACE_BEHAVIOR_BASIC_ACTION_LABELS/);
  assert.match(listSource, /basicAction/);
  assert.match(listSource, /return "-"/);
  assert.match(listSource, /label="状态"/);
  assert.match(listSource, /label="更新时间"/);
  assert.doesNotMatch(listSource, /label="类别"/);
  assert.doesNotMatch(listSource, /label="行为类型"/);
  assert.match(listSource, /SPACE_BEHAVIOR_KIND_LABELS/);
  assert.match(listSource, /新建行为/);
  assert.match(listSource, />测试</);
  assert.match(listSource, /emit\('test'/);
  assert.match(workspaceSource, /@test="openBehaviorTest"/);
  assert.match(workspaceSource, /BehaviorTestDialog/);
  assert.match(workspaceSource, /BehaviorTreeTestDialog/);
  assert.match(workspaceSource, /:space-id="spaceId"/);
  assert.match(workspaceSource, /behaviorTestVisible/);
  assert.match(workspaceSource, /behaviorTreeTestVisible/);
  assert.match(workspaceSource, /kind === "behaviorTree"/);
  assert.match(workspaceSource, /当前仅支持行为树、应用行为，以及基础行为-属性值\/基础函数算子\/关系实例测试/);
  assert.match(workspaceSource, /isApplicationTest/);
  assert.match(workspaceSource, /kind === "application"/);
  assert.match(workspaceSource, /basicFunctionOperator/);
  assert.match(workspaceSource, /relationInstance/);
  assert.match(workspaceSource, /valueType !== "basicFunctionOperator"/);
  assert.match(workspaceSource, /当前行为缺少对象标识，无法加载实体列表/);
  const treeTestDialogSource = readSource("../src/components/BehaviorTreeTestDialog.vue");
  assert.match(treeTestDialogSource, /useBehaviorTreeExecution/);
  assert.match(treeTestDialogSource, /BehaviorTreeExecPanel/);
  assert.match(treeTestDialogSource, /loadBehaviorTreeExecutePlan\(true\)/);
  assert.match(treeTestDialogSource, /:show-load-plan-button="false"/);
  assert.doesNotMatch(treeTestDialogSource, /@load-plan=/);
  assert.doesNotMatch(treeTestDialogSource, /打开时会自动读取/);
  assert.match(treeTestDialogSource, /openBehaviorTreeTestDialog/);
  assert.match(treeTestDialogSource, /getOntologyCategoryTreeInterface/);
  assert.match(readSource("../src/components/BehaviorTreeExecPanel.vue"), /showLoadPlanButton/);
  assert.equal(existsSync(new URL("../src/components/BehaviorTreeExecPanel.vue", import.meta.url)), true);
  assert.equal(existsSync(new URL("../src/composables/behaviorTree/useBehaviorTreeExecution.ts", import.meta.url)), true);
  const testDialogSource = [
    readSource("../src/components/BehaviorTestDialog/BehaviorTestDialog.vue"),
    readSource("../src/components/BehaviorParameterConfig/BehaviorParameterConfig.vue"),
    readSource("../src/components/BehaviorParameterConfig/BehaviorApplicationInputLeaf.vue"),
    readSource("../src/composables/behavior/useBehaviorParameters.ts"),
  ].join("\n");
  assert.match(testDialogSource, /getOntologyEntitiesInterface/);
  assert.match(testDialogSource, /keyword/);
  assert.match(testDialogSource, /searchEntityList|remote-method/);
  assert.match(readSource("../src/composables/behavior/useBehaviorParameters.ts"), /searchApplicationOntologyEntities/);
  assert.match(readSource("../src/composables/behaviorTree/useBehaviorTreeExecution.ts"), /keyword/);
  assert.match(readSource("../src/components/BehaviorTreeExecPanel.vue"), /remote-method/);
  assert.match(readSource("../src/views/SpaceBehaviorScheduleWorkspace/ruleConfig/ScheduleRuleConditionInstanceRow.vue"), /remote-method/);
  assert.match(testDialogSource, /getOntologyActionInfoInterface/);
  assert.match(testDialogSource, /getOntologyLinkByUniqueIdentifierInterface/);
  assert.match(testDialogSource, /postTestOntologyActionInterface/);
  assert.match(testDialogSource, /ontologyUniqueIdentifier/);
  assert.match(testDialogSource, /ontologyUniqIdentifier/);
  assert.match(testDialogSource, /选择实体实例/);
  assert.match(testDialogSource, /测试参数/);
  assert.match(testDialogSource, /isBasicFunctionOperatorTest/);
  assert.match(testDialogSource, /isAttributeValueTest/);
  assert.match(testDialogSource, /isRelationInstanceTest/);
  assert.match(testDialogSource, /isApplicationTest/);
  assert.match(testDialogSource, /kind === "application"/);
  assert.match(testDialogSource, /#header/);
  assert.match(testDialogSource, /behaviorCategoryLabel/);
  assert.match(testDialogSource, /behaviorBasicActionLabel/);
  assert.match(testDialogSource, /SPACE_BEHAVIOR_KIND_LABELS/);
  assert.match(testDialogSource, /SPACE_BEHAVIOR_BASIC_ACTION_LABELS/);
  assert.match(testDialogSource, /showBehaviorDetailPanel/);
  assert.match(testDialogSource, /showBehaviorDetailPanel:\s*false/);
  assert.match(testDialogSource, /showBehaviorDetailPanel \? 'min\(1200px, 94vw\)' : 'min\(960px, 94vw\)'/);
  assert.match(testDialogSource, /v-if="showBehaviorDetailPanel"/);
  assert.match(testDialogSource, /behavior-test-dialog__layout--params-only/);
  assert.match(testDialogSource, /behavior-test-dialog__layout/);
  assert.match(testDialogSource, /behavior-test-dialog__detail/);
  assert.match(testDialogSource, /behavior-test-dialog__execution/);
  assert.match(testDialogSource, /\.behavior-test-dialog__execution \{[\s\S]*?overflow-y:\s*auto/);
  assert.match(testDialogSource, /\.behavior-test-dialog__detail \{[\s\S]*?overflow-x:\s*hidden/);
  assert.match(testDialogSource, /\.behavior-test-dialog__summary \{[\s\S]*?table-layout:\s*fixed/);
  assert.match(testDialogSource, /\.behavior-test-dialog\.el-dialog \.el-dialog__body \{[\s\S]*?overflow:\s*hidden/);
  assert.match(testDialogSource, /行为详情/);
  assert.match(testDialogSource, /actionInfoViewState/);
  assert.match(testDialogSource, /mapOntologyActionInfoToViewState/);
  assert.match(testDialogSource, /SPACE_BEHAVIOR_STATUS_LABELS/);
  assert.match(testDialogSource, /el-descriptions/);
  assert.match(testDialogSource, /行为名称/);
  assert.match(testDialogSource, /行为 api|行为 API/);
  assert.match(testDialogSource, /挂载函数|绑定算子/);
  assert.match(testDialogSource, /behavior-test-dialog__field-with-desc/);
  assert.match(testDialogSource, /behavior-test-dialog__field-desc/);
  assert.match(testDialogSource, /behavior-test-dialog__function-summary/);
  assert.doesNotMatch(testDialogSource, /label="算子 API"/);
  assert.match(testDialogSource, /behavior-test-dialog__function-footer/);
  const spaceBehaviorPage = readFileSync(new URL("../src/views/SpaceBehaviorWorkspace/index.vue", import.meta.url), "utf8");
  assert.doesNotMatch(spaceBehaviorPage, /show-behavior-detail-panel|showBehaviorDetailPanel/);
  assert.match(testDialogSource, /behavior-test-dialog__function-detail-btn/);
  assert.match(testDialogSource, /名称：\{\{ mountedFunctionDisplayName \}\}/);
  assert.match(testDialogSource, /函数 API：\{\{ mountedFunctionApi \}\}/);
  assert.match(testDialogSource, /更新时间：\{\{ mountedFunctionUpdatedAt \|\| "—" \}\}/);
  assert.match(testDialogSource, /mountedFunctionTypeText/);
  assert.match(testDialogSource, /FUNCTION_OPERATOR_TYPE_LABELS/);
  assert.match(testDialogSource, /类型：\$\{label\}/);
  assert.match(testDialogSource, /mountedFunctionProtocolText/);
  assert.match(testDialogSource, /mountedFunctionVersionText/);
  assert.match(testDialogSource, /协议：\$\{protocol\}/);
  assert.match(testDialogSource, /版本：\$\{version\}/);
  assert.doesNotMatch(testDialogSource, /behavior-test-dialog__function-meta/);
  assert.doesNotMatch(testDialogSource, /label="函数 API"/);
  assert.match(testDialogSource, /getOntologyFunctionDetailInterface/);
  assert.match(testDialogSource, /getOntologyFunctionVersionsInterface/);
  assert.match(testDialogSource, /mapOntologyFunctionDetailToOperator/);
  assert.match(testDialogSource, /FunctionOperatorDetailDrawer/);
  assert.match(testDialogSource, /readonly/);
  assert.match(testDialogSource, /openMountedFunctionDetail/);
  assert.match(testDialogSource, /@click="openMountedFunctionDetail"[\s\S]*?详情/);
  assert.match(testDialogSource, /mountedFunctionDescription \|\| "暂无描述"/);
  assert.match(testDialogSource, /updatedAt/);
  assert.match(testDialogSource, /loadApplicationTestForm/);
  assert.match(testDialogSource, /loadApplicationLinkContext/);
  assert.match(testDialogSource, /applicationHasLinkMapping/);
  assert.match(testDialogSource, /showRelationLinkForm/);
  assert.match(testDialogSource, /linkRelationId/);
  assert.match(testDialogSource, /applicationInputRows/);
  assert.match(testDialogSource, /applicationWritePropertyOutputRows/);
  assert.match(testDialogSource, /isOutputSide/);
  assert.match(testDialogSource, /写回出参仅选实例/);
  assert.match(testDialogSource, /输出参数|写回属性出参/);
  assert.match(testDialogSource, /WRITE_PROPERTY/);
  assert.match(testDialogSource, /formatApplicationOutputModeLabel/);
  assert.match(testDialogSource, /applicationOntologyPickers/);
  assert.match(testDialogSource, /applicationStorageGroupPickers/);
  assert.match(testDialogSource, /collectApplicationPropertyOntologyPickers/);
  assert.match(testDialogSource, /collectApplicationStorageGroupPickers/);
  assert.match(testDialogSource, /formatApplicationInputSourceTypeLabel/);
  assert.match(testDialogSource, /behavior-test-dialog__entity-select/);
  assert.match(testDialogSource, /updateApplicationOntologyEntitySelection/);
  assert.match(testDialogSource, /listApplicationOntologySelectOptions/);
  assert.match(testDialogSource, /loadApplicationStorageGroupDataRows/);
  assert.match(testDialogSource, /updateApplicationStorageGroupRowSelection/);
  assert.match(testDialogSource, /selectionMode:\s*seed\.side === ["']input["']\s*\?\s*["']multiple["']\s*:\s*["']single["']/);
  assert.match(testDialogSource, /buildApplicationOntologyPickerKey/);
  assert.match(testDialogSource, /loadApplicationOntologyEntityList\(seed\.paramName,\s*seed\.side\)/);
  assert.match(testDialogSource, /selectedRowKeys/);
  assert.match(testDialogSource, /selectedEntities/);
  assert.match(testDialogSource, /entitySlots/);
  assert.match(testDialogSource, /selectedRowKeys\[0\]/);
  assert.doesNotMatch(testDialogSource, /collapse-tags/);
  assert.match(testDialogSource, /applicationInputBindingRecords/);
  assert.match(testDialogSource, /addApplicationInputBindingRecords/);
  assert.match(testDialogSource, /removeApplicationInputBindingRecord/);
  assert.match(testDialogSource, /listApplicationInputBindingRecords/);
  assert.match(testDialogSource, /behavior-test-dialog__param-draft-group/);
  assert.match(testDialogSource, /behavior-test-dialog__param-draft-actions/);
  assert.match(testDialogSource, /behavior-test-dialog__binding-record-tag/);
  assert.match(testDialogSource, /el-tag/);
  assert.match(testDialogSource, /closable/);
  assert.match(testDialogSource, /@close="controller\.removeApplicationInputBindingRecord/);
  assert.doesNotMatch(testDialogSource, /behavior-test-dialog__binding-records-hint/);
  assert.doesNotMatch(testDialogSource, /behavior-test-dialog__binding-records-list/);
  assert.doesNotMatch(testDialogSource, /formatApplicationInputDraftSelectionHint/);
  assert.doesNotMatch(testDialogSource, /behavior-test-dialog__param-draft-hint/);
  assert.match(testDialogSource, />添加</);
  assert.match(testDialogSource, /请先添加/);
  assert.match(testDialogSource, /placeholder="请先选择上一级表单"/);
  assert.match(testDialogSource, /disabled\s*\n\s*placeholder="请先选择上一级表单"/);
  assert.doesNotMatch(testDialogSource, /behavior-test-dialog__param-draft-row/);
  assert.match(testDialogSource, /\.slice\(0,\s*1\)/);
  assert.match(testDialogSource, /toggleFromEntityRow/);
  assert.match(testDialogSource, /toggleToEntityRow/);
  assert.match(testDialogSource, /primaryKeysFrom/);
  assert.match(testDialogSource, /primaryKeysTo/);
  assert.match(testDialogSource, /#footer/);
  assert.doesNotMatch(testDialogSource, /选择实例 ·/);
  assert.doesNotMatch(testDialogSource, /下方选择实例/);
  assert.doesNotMatch(testDialogSource, /:disabled="isApplicationTest"/);
  assert.doesNotMatch(testDialogSource, /应用行为测试提交尚未接入/);
  assert.doesNotMatch(testDialogSource, /propertyEntitySelections/);
  assert.doesNotMatch(testDialogSource, /topLevelOntologyUniqueIdentifier/);
  assert.match(testDialogSource, /submitApplicationBehaviorTest/);
  assert.match(testDialogSource, /buildParameterRequest\(\{\s*skipParamValidation:\s*true\s*\}\)/);
  assert.match(testDialogSource, /buildApplicationTestRequestParams/);
  assert.match(testDialogSource, /inputParamSelections/);
  assert.match(testDialogSource, /outputParamSelections/);
  assert.match(testDialogSource, /inputParams/);
  assert.match(testDialogSource, /outputParams/);
  assert.doesNotMatch(testDialogSource, /inputEntities/);
  assert.doesNotMatch(testDialogSource, /outputEntities/);
  assert.match(testDialogSource, /entityPrimaryKeys/);
  assert.match(testDialogSource, /findApplicationOntologyPicker\((?:asApplicationInputRow\(row\)|leafRow)\.paramName,\s*['"]input['"]\)/);
  assert.match(
    testDialogSource,
    /findApplicationOntologyPicker\((?:asApplicationInputRow\(row\)|leafRow|row)\.paramName,\s*['"]output['"]\)|findApplicationOntologyPicker\([^,]+,\s*['"]output['"]\)/,
  );
  assert.match(testDialogSource, /applicationTestResultText/);
  assert.match(testDialogSource, /v-if="showRelationLinkForm"/);
  assert.match(testDialogSource, /选择实体实例（可选）/);
  assert.match(testDialogSource, /showBasicFunctionEntityPicker/);
  assert.match(testDialogSource, /showBasicFunctionWriteBackEntityPicker/);
  assert.match(testDialogSource, /showBasicFunctionMultiEntityPickers/);
  assert.match(testDialogSource, /选择各对象实体实例（可选）/);
  assert.match(testDialogSource, /可选择各对象实体实例后开始测试；不选则查询全部。/);
  assert.match(testDialogSource, /loadBasicFunctionTestContext/);
  assert.match(testDialogSource, /basicFunctionOntologyIds/);
  assert.match(testDialogSource, /basicFunctionTestOntologyId/);
  assert.match(testDialogSource, /basicFunction\?\.ontologyIdentifiers/);
  assert.match(testDialogSource, /basicFunction\?\.ontologyNames/);
  assert.match(testDialogSource, /targetOntologyName/);
  assert.match(testDialogSource, /basicFunctionOntologyNameById/);
  assert.match(testDialogSource, /basicFunctionWriteBackOntologyId/);
  assert.match(testDialogSource, /writeBackEntityPrimaryKey/);
  assert.match(testDialogSource, /回写目标实例/);
  assert.match(testDialogSource, /entityPrimaryKeys/);
  assert.match(testDialogSource, /Object\.keys\(entityPrimaryKeys\)\.length > 0/);
  assert.doesNotMatch(testDialogSource, /多对象基础函数测试无需选择实例/);
  assert.doesNotMatch(testDialogSource, /请为 \$\{formatBasicFunctionOntologyLabel\(picker\.ontologyUniqueIdentifier\)\} 选择实体实例/);
  assert.doesNotMatch(testDialogSource, /为每个对象选择实体实例/);
  assert.doesNotMatch(testDialogSource, /请选择该对象实例/);
  assert.match(testDialogSource, /不选则查询全部实例/);
  assert.match(testDialogSource, /formatBasicFunctionOntologyLabel/);
  assert.match(testDialogSource, /basicFunctionOntologyNameById\.value\[ontologyId\]/);
  assert.match(testDialogSource, /updateBasicOperatorEntitySelection/);
  assert.match(testDialogSource, /listBasicOperatorEntitySelectOptions/);
  assert.match(testDialogSource, /formatBasicOperatorEntityOptionLabel/);
  assert.match(readSource("../src/types/apis/createOntologyActionType.ts"), /ontologyNames\?: string\[\]/);
  assert.match(readSource("../src/types/apis/createOntologyActionType.ts"), /targetOntologyName\?: string/);
  assert.match(testDialogSource, /v-if="dialogHint"/);
  assert.match(testDialogSource, /buildBasicFunctionTestRequestParams/);
  assert.match(testDialogSource, /basicOperatorTestResultText/);
  assert.doesNotMatch(testDialogSource, /可选择实体实例后开始基础函数算子测试/);
  assert.doesNotMatch(testDialogSource, /确认后直接执行基础函数算子测试/);
  assert.doesNotMatch(testDialogSource, /isAttributeValueTest \|\| isBasicFunctionOperatorTest/);
  assert.match(testDialogSource, /formatBasicOperatorTestResultData/);
  assert.match(testDialogSource, /type="textarea"/);
  assert.match(testDialogSource, /readonly/);
  assert.match(testDialogSource, /v-else-if="isAttributeValueTest"/);
  assert.match(testDialogSource, /选择关系两端对象实例后执行关系实例测试/);
  assert.match(testDialogSource, /关系两端对象/);
  assert.match(testDialogSource, /ontologyNameFrom/);
  assert.match(testDialogSource, /ontologyNameTo/);
  assert.match(testDialogSource, /ontologyLinkUniqIdentifier/);
  assert.match(testDialogSource, /linkEntityPrimaryKey/);
  assert.match(testDialogSource, /loadRelationTestContext/);
  assert.match(testDialogSource, /不强制挂载侧匹配/);
  assert.doesNotMatch(testDialogSource, /行为挂载对象与关系两端不匹配，无法确定挂载侧实例/);
  assert.doesNotMatch(testDialogSource, /请先选择挂载侧实体实例/);
  assert.doesNotMatch(testDialogSource, /selectedMountEntityRow/);
  assert.match(testDialogSource, /entityPrimaryKey: fromRow\.savedPrimaryKey \?\? fromRow\.primaryKey/);
  assert.match(testDialogSource, /linkEntityPrimaryKey: toRow\.savedPrimaryKey \?\? toRow\.primaryKey/);
  assert.doesNotMatch(testDialogSource, /v-if="isAttributeValueTest && isCreateTest"/);
  assert.match(testDialogSource, /v-if="!isUpdateTest && !isCreateTest"/);
  assert.match(testDialogSource, /enable-update-test="isUpdateTest"/);
  assert.match(testDialogSource, /enable-create-test="isCreateTest"/);
  assert.match(testDialogSource, /selected-data-primary-key/);
  assert.match(testDialogSource, /@start-test="submitBehaviorTest"/);
  assert.match(testDialogSource, /@detail-loaded="seedUpdateParamValuesFromDetail"/);
  assert.match(testDialogSource, /seedUpdateParamValuesFromDetail/);
  assert.match(testDialogSource, /reloadEntityRowDetail/);
  assert.match(testDialogSource, /在「查看实例数据」中填写测试参数并开始测试/);
  assert.match(testDialogSource, /isCreateTest\.value/);
  assert.match(testDialogSource, /isAttributeValueTest\.value/);
  assert.match(testDialogSource, /sourceType === "EXTERNAL"/);
  assert.match(testDialogSource, /propertyDisplayName/);
  assert.match(testDialogSource, /propertyType/);
  assert.match(testDialogSource, /coerceBehaviorTestParamValue/);
  assert.match(testDialogSource, /查看实例数据/);
  assert.match(testDialogSource, /v-if="isRelationInstanceTest"[^>]*>查看实例关系数据/);
  assert.match(testDialogSource, /openEntityLinkData/);
  assert.doesNotMatch(testDialogSource, /v-if="showRelationLinkForm"[^>]*>查看实例关系数据/);
  assert.match(testDialogSource, /BehaviorEntityLinkDataDialog/);
  assert.match(testDialogSource, /entityLinkDataQueryParams/);
  assert.match(testDialogSource, /ontologyUniqueIdentifierFrom:/);
  assert.match(testDialogSource, /entityPrimaryKeyFrom:/);
  assert.match(testDialogSource, /ontologyUniqueIdentifierTo:/);
  assert.match(testDialogSource, /entityPrimaryKeyTo:/);
  assert.match(testDialogSource, /link_between/);
  assert.match(testDialogSource, /BehaviorEntityRowDetailDialog/);
  assert.match(testDialogSource, /openEntityRowDetail/);
  const linkDataDialogSource = readSource("../src/components/BehaviorTestDialog/BehaviorEntityLinkDataDialog.vue");
  assert.match(linkDataDialogSource, /postOntologyEntityAllLinkInterface/);
  assert.match(linkDataDialogSource, /link_between/);
  assert.match(linkDataDialogSource, /关系名称/);
  assert.match(linkDataDialogSource, /状态/);
  assert.match(linkDataDialogSource, /持续时间/);
  assert.match(linkDataDialogSource, /listVisibilityWindows/);
  assert.match(linkDataDialogSource, /formatLinkStatus/);
  assert.match(linkDataDialogSource, /暂无实例关系数据/);
  assert.match(linkDataDialogSource, /实例关系数据/);
  assert.match(testDialogSource, /entityPrimaryKey/);
  assert.match(testDialogSource, /isUpdateTest/);
  assert.match(testDialogSource, /isDeleteTest/);
  assert.match(testDialogSource, /needsDataRowSelection/);
  assert.match(testDialogSource, /选择数据行/);
  assert.match(testDialogSource, /postGetOntologyEntityRowDetailPageInterface/);
  assert.match(testDialogSource, /mapOntologyEntityRowDetailPageToDataRows/);
  assert.match(testDialogSource, /groupRowTotal/);
  assert.match(testDialogSource, /groupRowPage/);
  assert.match(testDialogSource, /groupRowPageSize/);
  assert.match(testDialogSource, /changeGroupDataRowPage/);
  assert.match(testDialogSource, /changeGroupDataRowPageSize/);
  assert.match(testDialogSource, /dataPrimaryKey/);
  assert.match(testDialogSource, /当前仅支持应用行为、属性值-新增\/编辑\/删除、基础函数算子或关系实例测试/);
  assert.match(testDialogSource, /属性值-删除测试/);
  assert.match(testDialogSource, /!isDeleteTest\.value/);
  assert.match(testDialogSource, /behaviorApiName/);
  assert.match(testDialogSource, /props\.behavior\?\.valueType/);
  assert.match(testDialogSource, />执行<\/el-button>/);
  assert.match(testDialogSource, /<el-pagination\b/);
  const entityRowDetailSource = readSource("../src/components/BehaviorTestDialog/BehaviorEntityRowDetailDialog.vue");
  assert.doesNotMatch(entityRowDetailSource, /postGetOntologyEntityRowDetailInterface/);
  assert.match(entityRowDetailSource, /externalDetail/);
  assert.match(entityRowDetailSource, /reload-detail/);
  assert.match(entityRowDetailSource, /propertyGroups/);
  assert.match(entityRowDetailSource, /dataPrimaryKey/);
  assert.match(entityRowDetailSource, /propertyDisplayName/);
  assert.match(entityRowDetailSource, /enableUpdateTest/);
  assert.match(entityRowDetailSource, /enableCreateTest/);
  assert.match(entityRowDetailSource, /selectedDataPrimaryKey/);
  assert.match(entityRowDetailSource, /behavior-entity-row-detail__create-params/);
  assert.match(entityRowDetailSource, /enableCreateTest && paramRows\.length/);
  assert.match(entityRowDetailSource, /resolveEditableParamName/);
  assert.match(entityRowDetailSource, /label="属性值"/);
  assert.match(entityRowDetailSource, /label="修改值"/);
  assert.match(entityRowDetailSource, /label="属性名称"/);
  assert.match(entityRowDetailSource, /label="类型"/);
  assert.match(entityRowDetailSource, /label="参数值"/);
  assert.match(entityRowDetailSource, /v-if="enableUpdateTest"/);
  assert.match(entityRowDetailSource, /enableUpdateTest \|\| enableCreateTest/);
  assert.match(entityRowDetailSource, /<el-input/);
  assert.match(entityRowDetailSource, /detail-loaded/);
  assert.match(entityRowDetailSource, />执行<\/el-button>/);
  assert.match(entityRowDetailSource, /start-test/);
  assert.match(entityRowDetailSource, /reloadEntityRowDetail/);
  assert.match(entityRowDetailSource, /defineExpose/);
  assert.match(testDialogSource, /groupRowPageData/);
  assert.match(testDialogSource, /entityRowDetailFromPage/);
  assert.match(testDialogSource, /:external-detail="entityRowDetailFromPage"/);
  assert.match(testDialogSource, /@reload-detail="reloadEntityRowDetailFromPage"/);
  assert.match(testDialogSource, /mapOntologyEntityRowDetailPageToViewDetail/);
  assert.doesNotMatch(testDialogSource, /postGetOntologyEntityRowDetailInterface/);
  const mapDataRowsSource = readSource("../src/utils/behaviorParameters/mapOntologyEntityRowDetailToDataRows.ts");
  assert.match(mapDataRowsSource, /export function mapOntologyEntityRowDetailToDataRows/);
  assert.match(mapDataRowsSource, /export function mapOntologyEntityRowDetailPageToDataRows/);
  assert.match(mapDataRowsSource, /export function mapOntologyEntityRowDetailPageToViewDetail/);
  assert.match(mapDataRowsSource, /buildPageDataRowPropertyCount/);
  assert.match(mapDataRowsSource, /propertyValue/);
  assert.match(mapDataRowsSource, /propertyDisplayName/);
  assert.match(mapDataRowsSource, /dataPrimaryKey/);
  assert.match(mapDataRowsSource, /storageGroup/);
  assert.match(mapDataRowsSource, /normalizeStorageGroupName/);
  assert.match(mapDataRowsSource, /storageGroupFilter/);
  assert.match(testDialogSource, /resolvedStorageGroup/);
  assert.match(testDialogSource, /行为未配置存储分组，无法选择数据行/);
  assert.match(testDialogSource, /isMainStorageGroup/);
  assert.match(testDialogSource, /isMainGroupDataRowLocked/);
  assert.match(testDialogSource, /applyLockedMainGroupDataRowSelection/);
  assert.match(testDialogSource, /restoreSelectedGroupDataRowByPrimaryKey/);
  assert.match(testDialogSource, /previousSelectedDataPrimaryKey/);
  assert.match(testDialogSource, /:disabled="isMainGroupDataRowLocked"/);
  assert.match(testDialogSource, /isUpdateTest\.value && isMainStorageGroup\(resolvedStorageGroup\.value\)/);
  const ontologyEntityApiSource = readSource("../src/apis/ontologyEntityApi.ts");
  assert.match(ontologyEntityApiSource, /postGetOntologyEntityRowDetailPageInterface/);
  assert.match(ontologyEntityApiSource, /\/ontology\/entity\/row_detail\/page/);
  assert.match(listSource, /placeholder="行为状态"/);
  assert.match(listSource, /SPACE_BEHAVIOR_LIST_STATUS_OPTIONS/);
  assert.match(listSource, /SPACE_BEHAVIOR_LIST_STATUS_LABELS/);
  assert.match(listSource, /placeholder="行为类别"/);
  assert.match(listSource, /SPACE_BEHAVIOR_KIND_OPTIONS/);
  assert.match(listSource, /kindFilter|kind-filter/);
  assert.match(listSource, /<el-pagination\b/);
  assert.match(listSource, /<el-dropdown\b/);
  assert.match(listSource, /状态管理/);
  assert.match(listSource, /command="delete"/);
});

test("behavior execution controls require ACTION_WRITE", () => {
  const listSource = readSource("../src/views/SpaceBehaviorWorkspace/components/BehaviorListPanel.vue");
  const workspaceSource = readSource("../src/views/SpaceBehaviorWorkspace/index.vue");
  const detailSource = readSource("../src/views/EntityBrowsingObjectProfile/components/ObjectProfileEntityDetail.vue");
  const behaviorCardSource = readSource("../src/views/EntityBrowsingObjectProfile/components/ObjectProfileEntityBehaviors.vue");
  const treeDialogSource = readSource("../src/components/BehaviorTreeTestDialog.vue");
  const treePanelSource = readSource("../src/components/BehaviorTreeExecPanel.vue");
  const browseSource = readSource("../src/views/EntityBrowsingBehavior/index.vue");

  assert.match(listSource, /<el-button[^>]*:disabled="writeDisabled"[^>]*@click="emit\('test'/);
  assert.match(workspaceSource, /resolveSpaceAccess\(spaceId\.value, "ACTION", loginPermissions\)/);
  assert.match(workspaceSource, /if \(writeDisabled\.value\)/);
  assert.match(detailSource, /resolveSpaceAccess\(props\.spaceId, "ACTION", loginPermissions\)/);
  assert.match(detailSource, /:action-write-allowed="actionWriteAllowed"/);
  assert.match(detailSource, /if \(!actionWriteAllowed\.value\)/);
  assert.match(behaviorCardSource, /actionWriteAllowed\?: boolean/);
  assert.match(behaviorCardSource, /:disabled="!actionWriteAllowed"/);
  assert.match(treePanelSource, /:disabled="!actionWriteAllowed"[^>]*@click="emit\('run-test'\)"/);
  assert.match(treeDialogSource, /:action-write-allowed="actionWriteAllowed"/);
  assert.match(treeDialogSource, /if \(!props\.actionWriteAllowed\)/);
  assert.match(treeDialogSource, /无法执行行为树/);
  assert.match(workspaceSource, /:action-write-allowed="!writeDisabled"/);
  assert.match(browseSource, /resolveSpaceAccess\(spaceId\.value, "ACTION", loginPermissions\)/);
  assert.match(browseSource, /:action-write-allowed="actionWriteAllowed"/);
});

test("space behavior workspace loads the action category tree on entry", () => {
  const source = readSource("../src/views/SpaceBehaviorWorkspace/composables/useSpaceBehaviorWorkspace.ts");
  const panelSource = readSource("../src/views/SpaceBehaviorWorkspace/components/BehaviorCategoryPanel.vue");
  assert.match(source, /getActionCategoryTreeInterface\(\{ spaceId: numericSpaceId \}\)/);
  assert.match(source, /getListOntologyActionInterface/);
  assert.match(source, /mapListOntologyActionRecord/);
  assert.match(source, /mapSpaceBehaviorKindToActionKindQuery/);
  assert.match(source, /actionKind:\s*actionKindQuery|actionKind: actionKindQuery/);
  assert.match(source, /kindFilter/);
  assert.match(source, /appliedKind/);
  assert.match(source, /response\.code !== 200/);
  assert.match(source, /mapActionCategoryTree/);
  assert.match(source, /resolveListActionCategoryIdQuery/);
  assert.match(source, /categoryId: categoryIdQuery/);
  assert.match(source, /function selectBehaviorCategory\(categoryId: string\): void \{[\s\S]*void loadSpaceBehaviorList\(\);/);
  assert.match(source, /async function deleteBehavior[\s\S]*await loadSpaceBehaviorWorkspace\(\)/);
  assert.match(source, /refreshSpaceOverview\?\.\(\{\s*keepPrevious:\s*true\s*\}\)/);
  assert.match(source, /useSpaceOverviewRefresh/);
  assert.doesNotMatch(source, /filterSpaceBehaviorsByCategory/);
  assert.match(panelSource, /isActionCategoryNode/);
  assert.match(panelSource, /parentCategoryId/);
  assert.match(panelSource, /behavior-category-panel__action-dot/);
  assert.doesNotMatch(panelSource, /Document/);
  const workspaceSource = readSource("../src/views/SpaceBehaviorWorkspace/index.vue");
  assert.match(workspaceSource, /:kind-filter="kindFilter"/);
  assert.match(workspaceSource, /@update:kind-filter="kindFilter = \$event"/);
});

test("space behavior maps listAction records to table rows with published draft status", () => {
  const published = mapListOntologyActionRecord({
    id: 1,
    actionApi: "act.pv.weapon.add",
    displayName: "武器行-新增",
    description: "属性值行为：向 weapon 分组新增一行",
    ontologyUniqIdentifier: "ea512d439cd34c6ebbcde6b692261ab5",
    categoryId: 14,
    status: 1,
    updateTime: "2026-11-06 15:23:36",
    actionKind: "BASE",
    subjectType: "PROPERTY_VALUE",
    operation: "CREATE",
    storageGroup: "weapon",
    functionApi: null,
    functionDescription: null,
    outputMode: null,
  });
  assert.equal(published.displayName, "武器行-新增");
  assert.equal(published.behaviorApiName, "act.pv.weapon.add");
  assert.equal(published.functionOperatorName, "-");
  assert.equal(published.status, "published");
  assert.equal(published.ontologyUniqIdentifier, "ea512d439cd34c6ebbcde6b692261ab5");
  assert.equal(mapSpaceBehaviorItemToListStatus(published.status), "published");
  assert.equal(published.updatedAt, "2026-11-06 15:23:36");
  assert.equal(published.kind, "basic");
  assert.equal(published.valueType, "attributeValue");
  assert.equal(published.basicAction, "create");

  const missingOperation = mapListOntologyActionRecord({
    id: 11,
    actionApi: "act.ap.demo",
    displayName: "无操作行为",
    description: "operation 缺失",
    ontologyUniqIdentifier: "",
    categoryId: 14,
    status: 1,
    updateTime: "2026-11-09 11:00:00",
    actionKind: "APPLICATION",
    subjectType: "BASIC_OPERATOR",
    operation: "",
    storageGroup: "",
    functionApi: null,
    functionDescription: null,
    outputMode: null,
  });
  assert.equal(missingOperation.basicAction, "");

  const draft = mapListOntologyActionRecord({
    id: 2,
    actionApi: "fn.demo",
    displayName: "草稿行为",
    description: "desc",
    ontologyUniqIdentifier: "oid",
    categoryId: 11,
    status: 2,
    updateTime: "  ",
    actionKind: "APPLICATION",
    subjectType: "BASIC_OPERATOR",
    operation: "UPDATE",
    storageGroup: "",
    functionApi: "op.api",
    functionDescription: "算子说明",
    outputMode: null,
  });
  assert.equal(draft.status, "draft");
  assert.equal(mapSpaceBehaviorItemToListStatus(draft.status), "draft");
  assert.equal(draft.functionOperatorName, "op.api");
  assert.equal(draft.kind, "application");
  assert.equal(draft.basicAction, "update");
  assert.equal(draft.updatedAt, "-");
  assert.equal(mapSpaceBehaviorListStatusToQuery("published"), 1);
  assert.equal(mapSpaceBehaviorListStatusToQuery("draft"), 2);
  assert.equal(mapSpaceBehaviorListStatusToQuery(""), undefined);
  assert.equal(mapSpaceBehaviorKindToActionKindQuery("basic"), "BASE");
  assert.equal(mapSpaceBehaviorKindToActionKindQuery("application"), "APPLICATION");
  assert.equal(mapSpaceBehaviorKindToActionKindQuery("behaviorTree"), "TREE");
  assert.equal(mapSpaceBehaviorKindToActionKindQuery(""), undefined);

  const linkAction = mapListOntologyActionRecord({
    id: 3,
    actionApi: "act.link.demo",
    displayName: "关系实例行为",
    description: "link",
    ontologyUniqIdentifier: "oid-link",
    categoryId: 12,
    status: 1,
    actionKind: "BASE",
    subjectType: "LINK",
    operation: "CREATE",
    storageGroup: "",
    functionApi: null,
    functionDescription: null,
    outputMode: null,
  });
  assert.equal(linkAction.valueType, "relationInstance");
  assert.equal(linkAction.updatedAt, "-");

  const treeAction = mapListOntologyActionRecord({
    id: 4,
    actionApi: "tree.ammo.check",
    displayName: "弹药检查",
    description: "",
    ontologyUniqIdentifier: "oid-tree",
    categoryId: 14,
    status: 2,
    updateTime: "2026-11-13 10:00:00",
    actionKind: "TREE",
    subjectType: "",
    operation: "",
    storageGroup: "",
    functionApi: null,
    functionDescription: null,
    outputMode: null,
  });
  assert.equal(treeAction.kind, "behaviorTree");
});

test("space behavior maps actionInfos into category counts and displayName leaves", () => {
  const tree = mapActionCategoryTree({
    categoryId: 5,
    name: "根节点",
    children: [
      {
        categoryId: 11,
        name: "单独1",
        actionInfos: [
          { actionApi: "cc", displayName: "cc", description: "ccc" },
          { actionApi: "ee", displayName: "eee", description: "eeeeeee" },
          { actionApi: "  ", displayName: "skip" },
          { actionApi: "fallback", displayName: "  " },
        ],
      },
    ],
  });
  assert.equal(tree.length, 1);
  assert.equal(tree[0]?.label, "根节点");
  assert.equal(tree[0]?.kind, "category");
  assert.equal(tree[0]?.count, 3);
  const child = tree[0]?.children[0];
  assert.equal(child?.label, "单独1");
  assert.equal(child?.count, 3);
  assert.equal(child?.children.length, 3);
  assert.equal(child?.children[0]?.kind, "action");
  assert.equal(child?.children[0]?.label, "cc");
  assert.equal(child?.children[1]?.label, "eee");
  assert.equal(child?.children[2]?.label, "fallback");
  assert.equal(child?.children[0]?.parentCategoryId, "11");
  const categoryOnly = omitActionLeavesFromCategoryTree(tree);
  assert.equal(categoryOnly[0]?.children[0]?.children.length, 0);
  assert.deepEqual(collectSpaceBehaviorCategoryIds(tree[0]), ["5", "11"]);

  const fromItems = mapActionCategoryTree({
    items: { id: 7, categoryName: "兼容分类", actionInfos: [{ actionApi: "a1", displayName: "行为A" }] },
  });
  assert.equal(fromItems[0]?.id, "7");
  assert.equal(fromItems[0]?.count, 1);

  const fromArray = mapActionCategoryTree([{ id: 8, name: "数组根", items: [{ id: 9, name: "子项" }] }]);
  assert.equal(fromArray[0]?.children[0]?.id, "9");

  assert.throws(() => mapActionCategoryTree({ name: "缺 id" }), /缺少节点 id 或名称/);
  assert.throws(() => mapActionCategoryTree({ categoryId: 1, name: "  " }), /缺少节点 id 或名称/);
  assert.equal(findSpaceBehaviorCategoryParentId(tree, "5"), ROOT_SPACE_BEHAVIOR_CATEGORY_ID);
  assert.equal(findSpaceBehaviorCategoryParentId(tree, "11"), "5");
  assert.equal(findSpaceBehaviorCategoryParentId(tree, "missing"), "");
});

test("space behavior category tree filters action leaves by ontologyUniqIdentifier", () => {
  const payload = {
    categoryId: 5,
    name: "根节点",
    children: [
      {
        categoryId: 11,
        name: "应用",
        actionInfos: [
          { actionApi: "act.a", displayName: "本对象A", ontologyUniqIdentifier: "onto-plane" },
          { actionApi: "act.b", displayName: "其他对象B", ontologyUniqIdentifier: "onto-other" },
          { actionApi: "act.c", displayName: "本对象C", ontologyUniqIdentifier: " onto-plane " },
          { actionApi: "act.d", displayName: "无对象标识", ontologyUniqIdentifier: "" },
        ],
      },
      {
        categoryId: 12,
        name: "其他",
        actionInfos: [{ actionApi: "act.e", displayName: "其他对象E", ontologyUniqIdentifier: "onto-other" }],
      },
    ],
  };
  const filtered = mapActionCategoryTree(payload, { ontologyUniqIdentifier: "onto-plane" });
  assert.equal(filtered[0]?.count, 2);
  const application = filtered[0]?.children.find((item) => item.id === "11");
  const other = filtered[0]?.children.find((item) => item.id === "12");
  assert.equal(application?.count, 2);
  assert.deepEqual(
    application?.children.map((item) => item.actionApi),
    ["act.a", "act.c"],
  );
  assert.equal(other?.count, 0);
  assert.equal(other?.children.length, 0);

  const unfiltered = mapActionCategoryTree(payload);
  assert.equal(unfiltered[0]?.count, 5);

  const workspaceSource = readSource("../src/views/SpaceBehaviorWorkspace/composables/useSpaceBehaviorWorkspace.ts");
  assert.match(workspaceSource, /mapActionCategoryTree\(response\.data,\s*ontologyUniqIdentifier \? \{ ontologyUniqIdentifier \} : \{\}\)/);
});

test("space behavior crud dialogs follow prototype create view edit and delete surfaces", () => {
  const formSource = readSource("../src/views/SpaceBehaviorWorkspace/components/BehaviorFormDialog.vue");
  const drawerSource = readSource("../src/components/BehaviorDetailDrawer.vue");
  const deleteSource = readSource("../src/views/SpaceBehaviorWorkspace/components/BehaviorDeleteDialog.vue");
  const workspaceSource = readSource("../src/views/SpaceBehaviorWorkspace/index.vue");
  const typeSource = readSource("../src/types/pages/ontologySpaceBehaviorType.ts");

  assert.match(formSource, /创建行为/);
  assert.match(formSource, /el-alert/);
  assert.match(formSource, /getOntologyActionInfoInterface/);
  assert.match(formSource, /getOntologyActionInfoInterface\(\{ actionApi, ontologySpaceId \}\)/);
  assert.match(formSource, /mapOntologyActionInfoToFormState/);
  assert.match(formSource, /loadActionInfoForEdit/);
  assert.match(formSource, /已失效行为为只读/);
  assert.match(formSource, /基本信息/);
  assert.match(formSource, /类别/);
  assert.match(formSource, /SPACE_BEHAVIOR_KIND_OPTIONS/);
  assert.match(formSource, /v-model="kind"/);
  assert.match(formSource, /v-model="kind"[\s\S]*?:disabled="mode === ['"]edit['"]"/);
  assert.match(formSource, /kind === ['"]basic['"]/);
  assert.match(formSource, /kind === ['"]application['"]/);
  assert.match(formSource, /kind === ['"]behaviorTree['"]/);
  assert.match(formSource, /行为描述/);
  assert.match(formSource, /输入行为名称/);
  assert.match(formSource, /行为api名称/);
  assert.match(formSource, /v-model="behaviorApiName"/);
  assert.match(formSource, /:disabled="mode === ['"]edit['"]"/);
  assert.match(formSource, /例如：act\.pv\.weapon\.add/);
  assert.match(formSource, /请完整填写行为名称、行为api名称和行为分类/);
  assert.match(formSource, /behaviorApiName: behaviorApiName\.value\.trim\(\)/);
  assert.match(formSource, /行为分类/);
  assert.match(formSource, /<el-tree-select\b/);
  assert.match(formSource, /:data="categorySelectTree"/);
  assert.match(formSource, /omitActionLeavesFromCategoryTree/);
  assert.match(typeSource, /kind: SpaceBehaviorCategoryNodeKind/);
  assert.match(formSource, /check-strictly/);
  assert.match(formSource, /default-expand-all/);
  assert.match(formSource, /:props="\{ label: 'label', children: 'children' \}"/);
  assert.doesNotMatch(formSource, /v-for="item in categoryOptions"/);
  assert.match(formSource, /行为类型/);
  assert.match(formSource, /基础操作/);
  assert.match(formSource, /showAttributeValueObjectSection/);
  assert.match(
    formSource,
    /showAttributeValueObjectSection = computed\(\(\) => kind\.value === ['"]basic['"] && valueType\.value === ['"]attributeValue['"]\)/,
  );
  assert.match(formSource, /showRelationInstanceSection/);
  assert.match(formSource, /showRelationInstanceSection = computed\(\(\) => kind\.value === ['"]basic['"] && valueType\.value === ['"]relationInstance['"]\)/);
  assert.match(formSource, /showBasicFunctionOperatorSection/);
  assert.match(formSource, /showRelationLinkMappingSection/);
  assert.match(formSource, /basicAction\.value === ['"]create['"] \|\| basicAction\.value === ['"]update['"]/);
  assert.match(formSource, /对象信息/);
  assert.match(formSource, /属性选择/);
  assert.match(formSource, /prop="displayName" label="属性"/);
  assert.match(formSource, /prop="description" label="属性描述"/);
  assert.match(formSource, /label="是否为主键"/);
  assert.match(formSource, /row\.isPrimaryKey \? "是" : "否"/);
  assert.match(formSource, /prop="propertyType" label="类型"/);
  assert.match(formSource, /关系选择/);
  assert.match(formSource, /从当前空间关系中单选一条/);
  assert.doesNotMatch(formSource, /函数基础算子/);
  assert.doesNotMatch(formSource, /handleBasicFunctionOperatorChange/);
  assert.doesNotMatch(formSource, /loadOperatorDetailBindings/);
  assert.doesNotMatch(formSource, /基础函数保存接口待更新/);
  assert.doesNotMatch(formSource, /多对象时请选择聚合类型/);
  assert.match(formSource, /请选择聚合类型/);
  assert.match(formSource, /请选择展示字段/);
  assert.match(formSource, /postOntologyActionBasicFunctionCommonPropertiesInterface/);
  assert.match(formSource, /basicFunctionParameterConfig/);
  assert.match(formSource, /:show-value-type-select="false"/);
  assert.match(formSource, /mapOntologyObjectsToCategoryOptions/);
  assert.match(formSource, /mapOntologyCategoryTreeToSelectNodes/);
  assert.match(formSource, /applyOntologyCategorySelectTreeDisabled/);
  assert.match(formSource, /resolveSameCategoryOntologySelection/);
  assert.match(formSource, /handleBasicFunctionOntologyIdsChange/);
  assert.match(formSource, /basicFunctionOntologyIds/);
  assert.match(formSource, /basicFunctionObjectTree/);
  assert.match(formSource, /FunctionOperatorBasicFilterBuilder/);
  assert.match(formSource, /basicFunctionParameterConfig/);
  assert.match(formSource, /basicFunctionAggFunc/);
  assert.match(formSource, /basicFunctionTargetField/);
  assert.match(formSource, /FUNCTION_OPERATOR_AGG_FUNC_OPTIONS/);
  assert.match(formSource, /label="聚合类型"/);
  assert.match(formSource, /label="聚合参数名"/);
  assert.match(formSource, /请选择聚合类型/);
  assert.match(formSource, /选择聚合参数名/);
  assert.doesNotMatch(formSource, /例如：target/);
  assert.match(formSource, /v-model="basicFunctionTargetField"/);
  assert.match(formSource, /basicFunctionSelectFieldOptions/);
  assert.match(formSource, /clearBasicFunctionTargetField/);
  assert.match(formSource, /basicFunctionSingleResultMode/);
  assert.match(formSource, /showBasicFunctionSingleResultModeToggle/);
  assert.match(formSource, /basicFunctionOntologyIds\.value\.length >= 1/);
  assert.doesNotMatch(
    formSource,
    /showBasicFunctionSingleResultModeToggle = computed\(\(\) => showBasicFunctionOperatorSection\.value && basicFunctionOntologyIds\.value\.length === 1\)/,
  );
  assert.match(formSource, /showBasicFunctionSelectFields/);
  assert.match(formSource, /showBasicFunctionAggregateFields/);
  assert.match(formSource, /handleBasicFunctionSingleResultModeChange/);
  assert.match(formSource, /label="结果配置"/);
  assert.match(formSource, />展示字段</);
  assert.match(formSource, />聚合</);
  assert.match(formSource, /basicFunctionSelectFields/);
  assert.match(formSource, /basicFunctionSelectFieldOptions/);
  assert.match(formSource, /loadBasicFunctionSelectFieldOptions/);
  assert.match(formSource, /basicFunctionOntologyIds\.value\.length >= 1/);
  assert.match(formSource, /label="展示字段"/);
  assert.match(formSource, /basicFunctionWriteFields/);
  assert.match(formSource, /basicFunctionMultiWriteField/);
  assert.match(formSource, /showBasicFunctionMultiWriteField/);
  assert.match(formSource, /showBasicFunctionAggregateFields\.value/);
  assert.match(formSource, /syncBasicFunctionWriteFieldsBySelectFields/);
  assert.match(formSource, /clearBasicFunctionMultiWriteField/);
  assert.match(formSource, /单对象聚合时请选择聚合类型|请选择聚合类型/);
  assert.match(formSource, /ensureBasicFunctionMainPropertyOptions/);
  assert.match(formSource, /readBasicFunctionMainPropertyOptions/);
  assert.match(formSource, /isMainStorageGroup/);
  assert.match(formSource, /cachePropertyStorageGroup/);
  assert.match(formSource, /storageGroup/);
  assert.match(readSource("../src/views/SpaceBehaviorWorkspace/utils/buildBasicFunctionCreateActionParams.ts"), /writeBack/);
  assert.match(readSource("../src/types/apis/createOntologyActionType.ts"), /CreateOntologyActionBasicFunctionWriteBack/);
  assert.match(formSource, /label="写入字段"/);
  assert.match(formSource, /readBasicFunctionChildPropertyOptions/);
  assert.match(formSource, /pruneBasicFunctionWriteFieldsToChildProperties/);
  assert.match(formSource, /\$\{item\.label\} · \$\{storageGroup\}/);
  assert.match(formSource, /\$\{withType\} · \$\{storageGroup\}/);
  assert.match(formSource, /选择写入属性/);
  assert.match(formSource, /当前对象暂无子表属性/);
  assert.doesNotMatch(formSource, /请完善写入字段/);
  assert.match(formSource, /请选择聚合参数名/);
  assert.match(formSource, /clearable/);
  assert.match(readSource("../src/views/SpaceBehaviorWorkspace/utils/buildBasicFunctionCreateActionParams.ts"), /filledCount === 0/);
  assert.doesNotMatch(readSource("../src/views/SpaceBehaviorWorkspace/utils/buildBasicFunctionCreateActionParams.ts"), /请完善写入字段/);
  assert.match(formSource, /getOntologyObjectArrTypeTreeInterface/);
  assert.match(formSource, /label="参数配置"/);
  assert.match(formSource, /property-placeholder="选择属性名"/);
  assert.doesNotMatch(formSource, /property-placeholder="输入属性名"/);
  assert.match(formSource, /:property-options="basicFunctionFilterPropertyOptions"/);
  assert.match(formSource, /basicFunctionFilterPropertyOptions/);
  assert.match(formSource, /showBasicFunctionOperatorSection\.value && basicFunctionOntologyIds\.value\.length >= 1/);
  assert.match(formSource, /label="选择对象"/);
  assert.match(formSource, /el-tree-select/);
  assert.match(formSource, /show-checkbox/);
  assert.match(formSource, /behavior-form-dialog__basic-function-objects/);
  assert.doesNotMatch(formSource, /collapse-tags/);
  assert.match(formSource, /选择同一目录下的对象/);
  assert.match(readSource("../src/utils/resolveSameCategoryOntologySelection.ts"), /多选对象须属于同一目录/);
  assert.match(formSource, /getOntologyFunctionDetailInterface/);
  assert.doesNotMatch(formSource, /buildOntologyFunctionTestBindingKeys/);
  assert.match(formSource, /getOntologyPropertyByOntologyIdInterface/);
  assert.match(formSource, /getOntologyLinkListInterface/);
  assert.match(formSource, /mapOntologyLinkListToRelationClass/);
  assert.match(formSource, /按关系名称搜索/);
  assert.match(formSource, /pageSize:\s*10/);
  assert.match(formSource, /relationTotal/);
  assert.match(formSource, /el-pagination/);
  assert.doesNotMatch(formSource, /请选择一条关系/);
  assert.match(formSource, /请选择状态/);
  assert.match(formSource, /请至少添加一条持续时段/);
  assert.match(formSource, /添加时段/);
  assert.match(formSource, /type="datetimerange"/);
  assert.match(formSource, /listSpaceBehaviorRelationTargetStatusOptions/);
  assert.match(formSource, /relationTargetStatusOptions/);
  assert.match(formSource, /selectedRelationId: isApplication/);
  assert.match(formSource, /showApplicationRelationSection\.value/);
  assert.match(formSource, /selectedRelationId\.value\.trim\(\)/);
  assert.match(formSource, /relationTargetStatus:/);
  assert.match(formSource, /relationVisibilityWindows:/);
  assert.match(formSource, /functionOperatorVersion:/);
  assert.match(formSource, /operatorParamBindings:/);
  assert.match(formSource, /operatorParamIds:/);
  assert.doesNotMatch(formSource, /buildOntologyFunctionTestBindingParamIds/);
  assert.match(formSource, /attributeSelectionHint/);
  assert.match(formSource, /resolveAttributeValueSelection/);
  assert.match(formSource, /getOntologyCategoryTreeInterface/);
  assert.match(formSource, /getOntologyObjectArrTypeTreeInterface/);
  assert.match(formSource, /flattenPropertyInfosFromCategoryTree/);
  assert.match(formSource, /handleAttributeSelectionChange/);
  assert.match(formSource, /请选择对象/);
  assert.doesNotMatch(formSource, /请至少选择一项属性/);
  assert.doesNotMatch(formSource, /label="对象" required/);
  assert.match(formSource, /ontologyIdentifier: ontologyIdentifier\.value\.trim\(\)/);
  assert.match(formSource, /selectedPropertyIds: \[\.\.\.selectedPropertyIds\.value\]/);
  assert.match(formSource, /selectedPropertyValues: buildSelectedPropertyValuesForDraft\(\)/);
  assert.match(formSource, /selectedPropertyApiNames: buildSelectedPropertyApiNamesForDraft\(\)/);
  assert.match(formSource, /storageGroup: storageGroup\.value/);
  const workspaceComposable = readSource("../src/views/SpaceBehaviorWorkspace/composables/useSpaceBehaviorWorkspace.ts");
  const workspaceIndex = readSource("../src/views/SpaceBehaviorWorkspace/index.vue");
  assert.match(workspaceComposable, /postCreateOntologyActionInterface/);
  assert.match(workspaceComposable, /buildPropertyValueCreateActionParams/);
  assert.match(workspaceComposable, /isPropertyValueActionCreateDraft/);
  assert.match(workspaceComposable, /buildLinkCreateActionParams/);
  assert.match(workspaceComposable, /isLinkActionCreateDraft/);
  assert.match(workspaceComposable, /buildBasicFunctionCreateActionParams/);
  assert.match(workspaceComposable, /isBasicFunctionActionCreateDraft/);
  assert.match(workspaceComposable, /buildApplicationCreateActionParams/);
  assert.match(workspaceComposable, /isApplicationActionCreateDraft/);
  assert.match(workspaceComposable, /putEditOntologyActionInterface/);
  assert.match(
    workspaceComposable,
    /isApplicationActionCreateDraft\(draft\)[\s\S]*buildApplicationCreateActionParams\(draft\)[\s\S]*putEditOntologyActionInterface/,
  );
  assert.match(formSource, /applyApplicationActionInfoBindings/);
  assert.match(formSource, /applicationBindingSeeds/);
  assert.match(workspaceIndex, /await createBehavior/);
  assert.match(workspaceIndex, /await updateBehavior/);
  assert.match(workspaceIndex, /useRemotePropertyValueAction: false/);
  assert.doesNotMatch(formSource, /另存草稿副本/);
  assert.match(formSource, /sourceOntologyId/);
  assert.doesNotMatch(formSource, /新增值/);
  assert.doesNotMatch(formSource, /修改值/);
  assert.doesNotMatch(formSource, /updatePropertyInputValue/);
  assert.match(formSource, /sortPropertyInfosByStorageGroup/);
  assert.match(formSource, /关联函数算子/);
  assert.match(formSource, /label="关联函数算子"/);
  assert.doesNotMatch(formSource, /label="关联函数算子" required/);
  assert.doesNotMatch(formSource, /请选择关联函数算子/);
  assert.match(formSource, /kind\.value === "application" && functionOperatorId\.value/);
  assert.match(formSource, /behavior-form-dialog__operator-option/);
  assert.match(formSource, /popper-class="behavior-form-dialog__operator-popper"/);
  assert.match(formSource, /behavior-form-dialog__operator-popper[\s\S]*el-select-dropdown__item[\s\S]*height:\s*auto/);
  assert.match(formSource, /item\.description/);
  assert.match(formSource, /resolveOperatorTypeLabel/);
  assert.match(formSource, /mapFunctionOperatorTypeFromApi/);
  assert.match(formSource, /FUNCTION_OPERATOR_TYPE_LABELS/);
  assert.match(formSource, /description:\s*\(item\.description/);
  assert.match(formSource, /type:\s*\(item\.type/);
  assert.match(formSource, /excludeTypes: "BASIC_QUERY"/);
  {
    const typeSource = readSource("../src/types/pages/ontologySpaceBehaviorType.ts");
    assert.match(typeSource, /export interface SpaceBehaviorOperatorOption[\s\S]*description:\s*string/);
    assert.match(typeSource, /export interface SpaceBehaviorOperatorOption[\s\S]*type:\s*string/);
  }
  assert.doesNotMatch(formSource, /types: "BASIC_QUERY"/);
  assert.match(formSource, /loadApplicationOperatorDetail/);
  assert.match(formSource, /flattenApplicationFunctionInputRows/);
  assert.match(formSource, /flattenApplicationFunctionOutputRows/);
  assert.match(formSource, /applicationInputRows/);
  assert.match(formSource, /applicationOutputRows/);
  assert.match(formSource, /label="输入来源"/);
  assert.match(formSource, /label="输出方式"/);
  assert.match(formSource, /v-if="!row\.isObject"/);
  assert.match(formSource, /SPACE_BEHAVIOR_APPLICATION_INPUT_SOURCE_OPTIONS/);
  assert.match(formSource, /updateApplicationInputSourceType/);
  assert.match(formSource, /updateApplicationInputOntologyId/);
  assert.match(formSource, /ensureApplicationPropertyOptions/);
  assert.match(formSource, /请先选择对象/);
  assert.match(formSource, /选择读取属性/);
  assert.match(formSource, /item\.propertyType/);
  assert.match(formSource, /\$\{nameLabel\} · \$\{propertyType\}/);
  assert.match(formSource, /sourceType === ['"]FIXED['"]/);
  assert.match(formSource, /启用默认值/);
  assert.match(formSource, /placeholder='例如: \{"target":"A"\}'/);
  assert.match(formSource, /SPACE_BEHAVIOR_APPLICATION_OUTPUT_MODE_OPTIONS/);
  assert.match(formSource, /updateApplicationOutputMode/);
  assert.match(formSource, /updateApplicationOutputOntologyId/);
  assert.match(formSource, /返回算子结果，不写入本体属性/);
  assert.match(formSource, /选择写入属性/);
  assert.match(formSource, /behavior-form-dialog__object-property-pickers/);
  assert.match(formSource, /绑定关系/);
  assert.match(formSource, /showApplicationRelationSection = computed\(\(\) => kind\.value === ["']application["']\)/);
  assert.doesNotMatch(formSource, /hasApplicationWritePropertyOutput/);
  assert.match(formSource, /selectApplicationRelationRow/);
  assert.match(formSource, /handleApplicationRelationRowClick/);
  assert.match(formSource, /formatApplicationRelationMapping/);
  assert.match(formSource, /可选；可多选当前空间关系，再次点击已选项可取消/);
  assert.match(formSource, /isApplicationRelationSelected\(row\.id\)/);
  assert.match(formSource, /joinApplicationRelationIds/);
  assert.match(formSource, /watch\(showApplicationRelationSection/);
  assert.match(formSource, /setApplicationRelationSelected\(row\.id, checked\)/);
  assert.match(formSource, /buildApplicationCreateActionParams/);
  assert.match(formSource, /applicationInputBindings/);
  assert.match(formSource, /applicationOutputBindings/);
  assert.doesNotMatch(formSource, /placeholder="后续可选"/);
  assert.doesNotMatch(formSource, /label="配置状态"/);
  assert.doesNotMatch(formSource, /待完善/);
  assert.match(typeSource, /SpaceBehaviorApplicationInputSourceType/);
  assert.match(typeSource, /SpaceBehaviorApplicationParamRowSnapshot/);
  assert.match(typeSource, /applicationInputRows: SpaceBehaviorApplicationParamRowSnapshot\[\]/);
  assert.match(typeSource, /SPACE_BEHAVIOR_APPLICATION_INPUT_SOURCE_OPTIONS/);
  assert.match(typeSource, /ontologyUniqueIdentifier: string/);
  assert.match(typeSource, /label: "对象属性"/);
  assert.match(typeSource, /label: "固定值"/);
  assert.match(typeSource, /label: "外部输入"/);
  assert.match(typeSource, /SpaceBehaviorApplicationOutputMode/);
  assert.match(typeSource, /SPACE_BEHAVIOR_APPLICATION_OUTPUT_MODE_OPTIONS/);
  assert.match(typeSource, /label: "仅返回结果"/);
  assert.match(typeSource, /label: "写入对象属性"/);
  assert.doesNotMatch(formSource, /构建行为树/);
  assert.doesNotMatch(formSource, /behavior-form-dialog__tree-panel/);
  assert.match(formSource, /行为树编排/);
  assert.match(formSource, /openBehaviorTreeOrchestration/);
  assert.match(formSource, /BehaviorTreeOrchestrationDialog/);
  assert.match(formSource, /behaviorTreeOrchestrationVisible/);
  assert.match(formSource, /保存行为/);
  assert.match(formSource, /kind === ['"]behaviorTree['"][\s\S]*行为树编排|行为树编排[\s\S]*kind === ['"]behaviorTree['"]/);
  assert.match(formSource, /min\(1120px, 94vw\)/);

  assert.doesNotMatch(formSource, /基本信息 \/ 输入参数 \/ 输出参数/);
  assert.doesNotMatch(formSource, /变更信息/);
  assert.doesNotMatch(formSource, /请选择函数算子以加载参数/);
  assert.doesNotMatch(formSource, /behavior-form-dialog__nav/);
  assert.match(workspaceSource, /:category-tree="categoryTree"/);
  assert.match(typeSource, /SpaceBehaviorKind/);
  assert.match(typeSource, /SpaceBehaviorValueType/);
  assert.match(typeSource, /ontologyIdentifier: string/);
  assert.match(typeSource, /ontologyIdentifiers: string\[\]/);
  assert.match(typeSource, /selectedPropertyIds: string\[\]/);
  assert.match(typeSource, /selectedPropertyValues: Record<string, string>/);
  assert.match(typeSource, /selectedPropertyApiNames: Record<string, string>/);
  assert.match(typeSource, /storageGroup: string/);
  assert.match(typeSource, /functionOperatorVersion: string/);
  assert.match(typeSource, /operatorParamBindings: Record<string, string>/);
  assert.match(typeSource, /operatorParamIds: Record<string, number>/);
  assert.match(typeSource, /selectedRelationId: string/);
  assert.match(typeSource, /relationTargetStatus: SpaceBehaviorRelationTargetStatus \| ""/);
  assert.match(typeSource, /relationVisibilityWindows: SpaceBehaviorRelationVisibilityWindow\[\]/);
  assert.match(typeSource, /ontologyUniqIdentifier: string/);
  assert.match(typeSource, /SPACE_BEHAVIOR_RELATION_TARGET_STATUS_OPTIONS/);
  assert.match(typeSource, /listSpaceBehaviorRelationTargetStatusOptions/);
  assert.match(typeSource, /value: "ENABLE"/);
  assert.match(typeSource, /value: "DISABLE"/);
  assert.match(typeSource, /value: "DELETE"/);
  assert.match(typeSource, /label: "enable"/);
  assert.match(typeSource, /label: "disable"/);
  assert.match(typeSource, /label: "delete"/);
  assert.match(typeSource, /SPACE_BEHAVIOR_KIND_OPTIONS/);
  assert.match(typeSource, /label: "属性值"/);
  assert.match(typeSource, /label: "关系实例"/);
  assert.match(typeSource, /value: "relationInstance"/);
  assert.match(typeSource, /label: "基础函数"/);
  assert.match(typeSource, /SPACE_BEHAVIOR_BASIC_ACTION_OPTIONS[\s\S]*label: "新增"[\s\S]*label: "修改"[\s\S]*label: "删除"/);
  assert.doesNotMatch(typeSource, /SPACE_BEHAVIOR_BASIC_ACTION_OPTIONS[\s\S]*label: "查询"/);

  assert.match(drawerSource, /<el-drawer\b/);
  assert.match(drawerSource, /size="680px"/);
  assert.match(drawerSource, /getOntologyActionInfoInterface/);
  assert.match(drawerSource, /mapOntologyActionInfoToViewState/);
  assert.match(drawerSource, /loadActionInfoForView/);
  assert.match(drawerSource, /spaceId: string/);
  assert.match(drawerSource, /background: var\(--aircas-color-section-header\)/);
  assert.match(drawerSource, /行为名称/);
  assert.match(drawerSource, /viewState\.displayName/);
  assert.doesNotMatch(drawerSource, /行为 ID/);
  assert.doesNotMatch(drawerSource, /apiName \{\{/);
  assert.doesNotMatch(drawerSource, /behavior-detail-drawer__meta-line/);
  assert.match(drawerSource, /行为 api/);
  assert.match(drawerSource, /创建时间/);
  assert.match(drawerSource, /viewState\.createTime/);
  assert.doesNotMatch(drawerSource, /对象标识/);
  assert.doesNotMatch(drawerSource, /label="主体类型"/);
  assert.doesNotMatch(drawerSource, /label="基础操作"/);
  assert.doesNotMatch(drawerSource, /label="绑定关系"/);
  assert.match(drawerSource, /输入参数/);
  assert.match(drawerSource, /输出参数/);
  assert.doesNotMatch(drawerSource, /BehaviorApplicationParamTree/);
  assert.match(drawerSource, /viewState\.inputRows/);
  assert.match(drawerSource, /viewState\.outputRows/);
  assert.match(drawerSource, /label="绑定"/);
  assert.doesNotMatch(drawerSource, /执行范围/);
  assert.doesNotMatch(drawerSource, /执行次数/);
  assert.doesNotMatch(drawerSource, /变更说明/);
  assert.doesNotMatch(drawerSource, /状态操作记录/);

  assert.match(deleteSource, /删除行为/);
  assert.match(deleteSource, /确定删除行为/);
  assert.match(deleteSource, /确认删除/);
  assert.match(deleteSource, /width="520px"/);
  assert.doesNotMatch(deleteSource, /影响范围/);
  assert.doesNotMatch(deleteSource, /请输入行为名称确认删除/);

  assert.match(workspaceSource, /BehaviorDetailDrawer/);
  assert.match(workspaceSource, /:space-id="spaceId"/);
  assert.doesNotMatch(workspaceSource, /behaviorFormMode\.value = "view"/);
});

test("create and edit ontology action requests send ontologySpaceId", () => {
  const createActionTypeSource = readSource("../src/types/apis/createOntologyActionType.ts");
  const workspaceComposable = readSource("../src/views/SpaceBehaviorWorkspace/composables/useSpaceBehaviorWorkspace.ts");
  assert.match(createActionTypeSource, /interface CreateOntologyActionParams[\s\S]*ontologySpaceId: number/);
  assert.match(workspaceComposable, /postCreateOntologyActionInterface\(\{\s*\.\.\.params,\s*ontologySpaceId:\s*numericSpaceId\s*\}\)/);
  assert.match(workspaceComposable, /putEditOntologyActionInterface\(\{\s*\.\.\.params,\s*ontologySpaceId:\s*numericSpaceId\s*\}\)/);
  assert.match(workspaceComposable, /当前对象空间无效/);
});

test("space behavior maps entity row detail into selectable data rows for update test", () => {
  const detail = {
    primaryKey: "1",
    ontologyUniqueIdentifier: "onto-1",
    propertyGroups: [
      {
        storageGroup: "engine",
        groupDataList: [
          {
            dataPrimaryKey: "100",
            props: [
              {
                propertyUniqIdentifier: "p1",
                propertyApiName: "e_thrust",
                propertyDisplayName: "加力推力",
                propertyValue: 1,
              },
            ],
          },
          {
            dataPrimaryKey: "",
            props: [],
          },
        ],
      },
      {
        storageGroup: "main",
        groupDataList: [
          {
            dataPrimaryKey: "200",
            props: [
              {
                propertyUniqIdentifier: "p2",
                propertyApiName: "name",
                propertyDisplayName: "名称",
                propertyValue: "F-22",
              },
            ],
          },
        ],
      },
    ],
  };
  const engineRows = mapOntologyEntityRowDetailToDataRows(detail, "engine");
  assert.equal(engineRows.length, 1);
  assert.equal(engineRows[0]?.storageGroup, "engine");
  assert.equal(engineRows[0]?.dataPrimaryKey, "100");
  assert.match(engineRows[0]?.propertySummary ?? "", /加力推力/);
  const mainRows = mapOntologyEntityRowDetailToDataRows(detail, " main ");
  assert.equal(mainRows.length, 1);
  assert.equal(mainRows[0]?.dataPrimaryKey, "200");
  assert.deepEqual(mapOntologyEntityRowDetailToDataRows(null, "engine"), []);
});

test("space behavior maps entity row detail page records into selectable data rows", () => {
  const rows = mapOntologyEntityRowDetailPageToDataRows(
    {
      records: [
        {
          dataPrimaryKey: 17,
          props: [
            { propertyApiName: "mount_count", propertyDisplayName: "挂载数量", propertyValue: 2 },
            { propertyApiName: "weapon_name", propertyDisplayName: "武器名称", propertyValue: "b" },
            { propertyApiName: "weapon_range", propertyDisplayName: "武器射程", propertyValue: 1 },
          ],
        },
        {
          dataPrimaryKey: "",
          props: [{ propertyApiName: "skip", propertyValue: 1 }],
        },
      ],
      total: 2,
      size: 10,
      current: 1,
    },
    "weapon",
  );
  assert.equal(rows.length, 1);
  assert.equal(rows[0]?.storageGroup, "weapon");
  assert.equal(rows[0]?.dataPrimaryKey, 17);
  assert.equal(rows[0]?.dataPrimaryKeyLabel, "17");
  assert.equal(rows[0]?.propertySummary, "3");
  assert.equal(rows[0]?.props?.length, 3);
  assert.equal(rows[0]?.props?.[0]?.propertyApiName, "mount_count");
  assert.equal(
    formatOntologyEntityRowDetailPageRecordLabel(
      { dataPrimaryKey: rows[0]?.dataPrimaryKey, props: rows[0]?.props },
      { propertyDisplayName: "武器名称", propertyApiName: "weapon_name" },
    ),
    "行 17 · b",
  );
  assert.deepEqual(mapOntologyEntityRowDetailPageToDataRows(null, "weapon"), []);
  assert.deepEqual(mapOntologyEntityRowDetailPageToDataRows({ records: [], total: 0, size: 10, current: 1 }, ""), []);

  const viewDetail = mapOntologyEntityRowDetailPageToViewDetail(
    {
      records: [
        {
          dataPrimaryKey: 17,
          props: [
            {
              propertyUniqIdentifier: "p-count",
              propertyApiName: "mount_count",
              propertyDisplayName: "挂载数量",
              propertyValue: 2,
              categoryId: 709,
            },
            {
              propertyApiName: "weapon_name",
              propertyDisplayName: "武器名称",
              propertyValue: "b",
            },
          ],
        },
      ],
      total: 1,
      size: 10,
      current: 1,
    },
    {
      ontologyUniqueIdentifier: "ont-a",
      entityPrimaryKey: 1,
      storageGroup: "weapon",
    },
  );
  assert.equal(viewDetail?.ontologyUniqueIdentifier, "ont-a");
  assert.equal(viewDetail?.primaryKey, 1);
  assert.equal(viewDetail?.propertyGroups.length, 1);
  assert.equal(viewDetail?.propertyGroups[0]?.storageGroup, "weapon");
  assert.equal(viewDetail?.propertyGroups[0]?.groupDataList[0]?.dataPrimaryKey, 17);
  assert.equal(viewDetail?.propertyGroups[0]?.groupDataList[0]?.props[0]?.propertyApiName, "mount_count");
  assert.equal(viewDetail?.propertyGroups[0]?.groupDataList[0]?.props[0]?.propertyDisplayName, "挂载数量");
  assert.equal(viewDetail?.propertyGroups[0]?.groupDataList[0]?.props[0]?.propertyValue, 2);
  assert.equal(viewDetail?.propertyGroups[0]?.groupDataList[0]?.props[1]?.propertyDisplayName, "武器名称");
  assert.equal(mapOntologyEntityRowDetailPageToViewDetail(null, { ontologyUniqueIdentifier: "ont-a", entityPrimaryKey: 1, storageGroup: "weapon" }), null);
});

test("space behavior builds application test request params from form selections", () => {
  const externalOnly = buildApplicationTestRequestParams({
    ontologySpaceId: "156",
    actionApi: "act.ap.demo",
    params: { max_mach: 2.25 },
    inputParamSelections: [],
    outputParamSelections: [],
    linkEntitySelection: null,
  });
  assert.equal(externalOnly.ok, true);
  if (externalOnly.ok) {
    assert.deepEqual(externalOnly.request, {
      ontologySpaceId: "156",
      actionApi: "act.ap.demo",
      params: { max_mach: 2.25 },
    });
  }

  const multiParamSameOntology = buildApplicationTestRequestParams({
    ontologySpaceId: "156",
    actionApi: "act.ap.cross",
    params: {},
    inputParamSelections: [
      { paramName: "name", ontologyUniqueIdentifier: "ont-a", entityPrimaryKey: 1, storageGroup: "main" },
      { paramName: "name", ontologyUniqueIdentifier: "ont-a", entityPrimaryKey: 2, storageGroup: "main" },
      { paramName: "max_mach", ontologyUniqueIdentifier: "ont-a", entityPrimaryKey: 3, storageGroup: "" },
    ],
    outputParamSelections: [],
    linkEntitySelection: null,
  });
  assert.equal(multiParamSameOntology.ok, true);
  if (multiParamSameOntology.ok) {
    assert.deepEqual(multiParamSameOntology.request.inputParams, {
      name: [{ entityPrimaryKey: 1 }, { entityPrimaryKey: 2 }],
      max_mach: [{ entityPrimaryKey: 3 }],
    });
    assert.equal(multiParamSameOntology.request.outputParams, undefined);
    assert.equal(multiParamSameOntology.request.inputEntities, undefined);
    assert.equal(multiParamSameOntology.request.outputEntities, undefined);
    assert.equal(multiParamSameOntology.request.entityPrimaryKey, undefined);
    assert.equal(multiParamSameOntology.request.entityPrimaryKeys, undefined);
  }

  const withDataRows = buildApplicationTestRequestParams({
    ontologySpaceId: "156",
    actionApi: "act.ap.groups",
    params: {},
    inputParamSelections: [
      { paramName: "mount", ontologyUniqueIdentifier: "ont-a", entityPrimaryKey: 101, storageGroup: "weapon", dataPrimaryKey: 11 },
      { paramName: "mount", ontologyUniqueIdentifier: "ont-a", entityPrimaryKey: 102, storageGroup: "weapon", dataPrimaryKey: 12 },
      { paramName: "engine", ontologyUniqueIdentifier: "ont-a", entityPrimaryKey: 2, storageGroup: "engine", dataPrimaryKey: 9 },
    ],
    outputParamSelections: [{ paramName: "price", ontologyUniqueIdentifier: "ont-a", entityPrimaryKey: 1, storageGroup: "main" }],
    linkEntitySelection: null,
  });
  assert.equal(withDataRows.ok, true);
  if (withDataRows.ok) {
    assert.deepEqual(withDataRows.request.inputParams, {
      mount: [
        { entityPrimaryKey: 101, dataPrimaryKeys: { weapon: 11 } },
        { entityPrimaryKey: 102, dataPrimaryKeys: { weapon: 12 } },
      ],
      engine: [{ entityPrimaryKey: 2, dataPrimaryKeys: { engine: 9 } }],
    });
    assert.deepEqual(withDataRows.request.outputParams, [{ price: { entityPrimaryKey: 1 } }]);
  }

  const groupedOutputs = buildApplicationTestRequestParams({
    ontologySpaceId: "156",
    actionApi: "manyFormOutput",
    params: {},
    inputParamSelections: [],
    outputParamSelections: [
      {
        paramName: "order_amount",
        requestParamKey: "result.order_amount",
        ontologyUniqueIdentifier: "ont-a",
        entityPrimaryKey: 0,
        storageGroup: "main",
        groupIndex: 0,
      },
      {
        paramName: "order_no",
        requestParamKey: "result.order_no",
        ontologyUniqueIdentifier: "ont-a",
        entityPrimaryKey: 1,
        storageGroup: "main",
        groupIndex: 0,
      },
      {
        paramName: "order_amount",
        requestParamKey: "result.order_amount",
        ontologyUniqueIdentifier: "ont-a",
        entityPrimaryKey: 2,
        storageGroup: "main",
        groupIndex: 1,
      },
      {
        paramName: "order_no",
        requestParamKey: "result.order_no",
        ontologyUniqueIdentifier: "ont-a",
        entityPrimaryKey: 2,
        storageGroup: "main",
        groupIndex: 1,
      },
    ],
    linkEntitySelection: null,
  });
  assert.equal(groupedOutputs.ok, true);
  if (groupedOutputs.ok) {
    assert.deepEqual(groupedOutputs.request.outputParams, [
      {
        "result.order_amount": { entityPrimaryKey: 0 },
        "result.order_no": { entityPrimaryKey: 1 },
      },
      {
        "result.order_amount": { entityPrimaryKey: 2 },
        "result.order_no": { entityPrimaryKey: 2 },
      },
    ]);
  }

  const withLink = buildApplicationTestRequestParams({
    ontologySpaceId: "156",
    actionApi: "act.ap.link",
    params: { max_mach: 2.25 },
    inputParamSelections: [{ paramName: "speed", ontologyUniqueIdentifier: "ont-from", entityPrimaryKey: 1, storageGroup: "main" }],
    outputParamSelections: [],
    linkEntitySelection: {
      ontologyUniqueIdentifierFrom: "ont-from",
      ontologyUniqueIdentifierTo: "ont-to",
      primaryKeysFrom: [1, 2],
      primaryKeysTo: [11, 12],
      mountSide: "from",
    },
  });
  assert.equal(withLink.ok, true);
  if (withLink.ok) {
    assert.equal(withLink.request.linkEntityPrimaryKey, undefined);
    assert.deepEqual(withLink.request.entityPrimaryKeys, { from: [1, 2], to: [11, 12] });
    assert.deepEqual(withLink.request.inputParams, { speed: [{ entityPrimaryKey: 1 }] });
    assert.equal(withLink.request.params?.max_mach, 2.25);
  }

  const missingProperty = buildApplicationTestRequestParams({
    ontologySpaceId: "156",
    actionApi: "act.ap.demo",
    params: {},
    inputParamSelections: [{ paramName: "name", ontologyUniqueIdentifier: "ont-a", entityPrimaryKey: "", storageGroup: "main" }],
    outputParamSelections: [],
    linkEntitySelection: null,
  });
  assert.equal(missingProperty.ok, false);

  const missingDataRow = buildApplicationTestRequestParams({
    ontologySpaceId: "156",
    actionApi: "act.ap.demo",
    params: {},
    inputParamSelections: [{ paramName: "mount", ontologyUniqueIdentifier: "ont-a", entityPrimaryKey: 1, storageGroup: "weapon" }],
    outputParamSelections: [],
    linkEntitySelection: null,
  });
  assert.equal(missingDataRow.ok, false);

  const missingParamName = buildApplicationTestRequestParams({
    ontologySpaceId: "156",
    actionApi: "act.ap.demo",
    params: {},
    inputParamSelections: [{ paramName: "", ontologyUniqueIdentifier: "ont-a", entityPrimaryKey: 1, storageGroup: "main" }],
    outputParamSelections: [],
    linkEntitySelection: null,
  });
  assert.equal(missingParamName.ok, false);

  const groupMode = buildApplicationTestRequestParams({
    ontologySpaceId: "156",
    actionApi: "1126test1",
    inputMode: "GROUP",
    params: [{ time: "2026-11-26 11:00:00" }, { time: "2026-11-27 12:00:00" }],
    inputParamSelections: [],
    groupInputs: [
      {
        inputParamSelections: [
          {
            paramName: "deviceId",
            requestParamKey: "tracks.deviceId",
            ontologyUniqueIdentifier: "ont-a",
            entityPrimaryKey: 1,
            storageGroup: "track",
            dataPrimaryKey: 11,
          },
          {
            paramName: "deviceId",
            requestParamKey: "historyTracks.deviceId",
            ontologyUniqueIdentifier: "ont-a",
            entityPrimaryKey: 1,
            storageGroup: "trackHistory",
            dataPrimaryKey: 21,
          },
          {
            paramName: "deviceId",
            requestParamKey: "historyTracks.deviceId",
            ontologyUniqueIdentifier: "ont-a",
            entityPrimaryKey: 1,
            storageGroup: "trackHistory",
            dataPrimaryKey: 22,
          },
        ],
        linkFromPrimaryKey: 1,
        linkToPrimaryKey: 10,
      },
      {
        inputParamSelections: [
          {
            paramName: "deviceId",
            requestParamKey: "tracks.deviceId",
            ontologyUniqueIdentifier: "ont-a",
            entityPrimaryKey: 1,
            storageGroup: "track",
            dataPrimaryKey: 12,
          },
        ],
        linkFromPrimaryKey: 2,
        linkToPrimaryKey: 20,
      },
    ],
    outputParamSelections: [
      { paramName: "deviceId", requestParamKey: "deviceId", ontologyUniqueIdentifier: "ont-a", entityPrimaryKey: 1, storageGroup: "main" },
    ],
    linkEntitySelection: null,
  });
  assert.equal(groupMode.ok, true);
  if (groupMode.ok) {
    assert.equal(groupMode.request.inputMode, "GROUP");
    assert.deepEqual(groupMode.request.params, [{ time: "2026-11-26 11:00:00" }, { time: "2026-11-27 12:00:00" }]);
    assert.deepEqual(groupMode.request.entityPrimaryKeys, { from: [1, 2], to: [10, 20] });
    assert.deepEqual(groupMode.request.outputParams, [{ deviceId: { entityPrimaryKey: 1 } }]);
    assert.deepEqual(groupMode.request.inputParams?.["tracks.deviceId"], [
      [{ entityPrimaryKey: 1, dataPrimaryKeys: { track: 11 } }],
      [{ entityPrimaryKey: 1, dataPrimaryKeys: { track: 12 } }],
    ]);
    assert.deepEqual(groupMode.request.inputParams?.["historyTracks.deviceId"], [
      [
        { entityPrimaryKey: 1, dataPrimaryKeys: { trackHistory: 21 } },
        { entityPrimaryKey: 1, dataPrimaryKeys: { trackHistory: 22 } },
      ],
      [],
    ]);
  }

  const groupScalarOneDimensional = buildApplicationTestRequestParams({
    ontologySpaceId: "156",
    actionApi: "1126test1",
    inputMode: "GROUP",
    params: {},
    inputParamSelections: [],
    oneDimensionalParamKeys: ["deviceId", "time"],
    groupInputs: [
      {
        inputParamSelections: [
          {
            paramName: "deviceId",
            requestParamKey: "deviceId",
            ontologyUniqueIdentifier: "ont-a",
            entityPrimaryKey: 1,
            storageGroup: "main",
          },
          {
            paramName: "time",
            requestParamKey: "time",
            ontologyUniqueIdentifier: "ont-a",
            entityPrimaryKey: 1,
            storageGroup: "seeker",
            dataPrimaryKey: 101,
          },
          {
            paramName: "deviceId",
            requestParamKey: "tracks.deviceId",
            ontologyUniqueIdentifier: "ont-a",
            entityPrimaryKey: 1,
            storageGroup: "track",
            dataPrimaryKey: 11,
          },
        ],
        linkFromPrimaryKey: null,
        linkToPrimaryKey: null,
      },
      {
        inputParamSelections: [
          {
            paramName: "deviceId",
            requestParamKey: "deviceId",
            ontologyUniqueIdentifier: "ont-a",
            entityPrimaryKey: 2,
            storageGroup: "main",
          },
          {
            paramName: "time",
            requestParamKey: "time",
            ontologyUniqueIdentifier: "ont-a",
            entityPrimaryKey: 2,
            storageGroup: "seeker",
            dataPrimaryKey: 102,
          },
          {
            paramName: "deviceId",
            requestParamKey: "tracks.deviceId",
            ontologyUniqueIdentifier: "ont-a",
            entityPrimaryKey: 1,
            storageGroup: "track",
            dataPrimaryKey: 12,
          },
        ],
        linkFromPrimaryKey: null,
        linkToPrimaryKey: null,
      },
    ],
    outputParamSelections: [],
    linkEntitySelection: null,
  });
  assert.equal(groupScalarOneDimensional.ok, true);
  if (groupScalarOneDimensional.ok) {
    assert.deepEqual(groupScalarOneDimensional.request.inputParams?.deviceId, [{ entityPrimaryKey: 1 }, { entityPrimaryKey: 2 }]);
    assert.deepEqual(groupScalarOneDimensional.request.inputParams?.time, [
      { entityPrimaryKey: 1, dataPrimaryKeys: { seeker: 101 } },
      { entityPrimaryKey: 2, dataPrimaryKeys: { seeker: 102 } },
    ]);
    assert.deepEqual(groupScalarOneDimensional.request.inputParams?.["tracks.deviceId"], [
      [{ entityPrimaryKey: 1, dataPrimaryKeys: { track: 11 } }],
      [{ entityPrimaryKey: 1, dataPrimaryKeys: { track: 12 } }],
    ]);
  }

  const cartesianMode = buildApplicationTestRequestParams({
    ontologySpaceId: "156",
    actionApi: "1126test1",
    inputMode: "CARTESIAN",
    params: { time: "2026-11-26 11:00:00" },
    inputParamSelections: [],
    cartesianAxes: [
      {
        axisParamName: "tracks",
        candidates: [
          [
            {
              paramName: "deviceId",
              requestParamKey: "tracks.deviceId",
              ontologyUniqueIdentifier: "ont-a",
              entityPrimaryKey: 1,
              storageGroup: "track",
              dataPrimaryKey: 11,
            },
          ],
          [
            {
              paramName: "deviceId",
              requestParamKey: "tracks.deviceId",
              ontologyUniqueIdentifier: "ont-a",
              entityPrimaryKey: 1,
              storageGroup: "track",
              dataPrimaryKey: 12,
            },
          ],
        ],
      },
      {
        axisParamName: "historyTracks",
        candidates: [
          [
            {
              paramName: "deviceId",
              requestParamKey: "historyTracks.deviceId",
              ontologyUniqueIdentifier: "ont-a",
              entityPrimaryKey: 1,
              storageGroup: "trackHistory",
              dataPrimaryKey: 21,
            },
          ],
          [
            {
              paramName: "deviceId",
              requestParamKey: "historyTracks.deviceId",
              ontologyUniqueIdentifier: "ont-a",
              entityPrimaryKey: 1,
              storageGroup: "trackHistory",
              dataPrimaryKey: 22,
            },
          ],
        ],
      },
      {
        axisParamName: "amount",
        candidates: [
          [{ paramName: "amount", requestParamKey: "amount", ontologyUniqueIdentifier: "ont-a", entityPrimaryKey: 7, storageGroup: "main" }],
          [{ paramName: "amount", requestParamKey: "amount", ontologyUniqueIdentifier: "ont-a", entityPrimaryKey: 8, storageGroup: "main" }],
        ],
      },
    ],
    outputParamSelections: [
      { paramName: "deviceId", requestParamKey: "deviceId", ontologyUniqueIdentifier: "ont-a", entityPrimaryKey: 1, storageGroup: "main" },
    ],
    linkEntitySelection: {
      ontologyUniqueIdentifierFrom: "ont-from",
      ontologyUniqueIdentifierTo: "ont-to",
      primaryKeysFrom: [1, 2],
      primaryKeysTo: [10, 20],
      mountSide: "from",
    },
  });
  assert.equal(cartesianMode.ok, true);
  if (cartesianMode.ok) {
    assert.equal(cartesianMode.request.inputMode, "CARTESIAN");
    assert.deepEqual(cartesianMode.request.params, { time: "2026-11-26 11:00:00" });
    assert.deepEqual(cartesianMode.request.entityPrimaryKeys, { from: [1, 2], to: [10, 20] });
    assert.deepEqual(cartesianMode.request.outputParams, [{ deviceId: { entityPrimaryKey: 1 } }]);
    assert.deepEqual(cartesianMode.request.inputParams?.["tracks.deviceId"], [
      [{ entityPrimaryKey: 1, dataPrimaryKeys: { track: 11 } }],
      [{ entityPrimaryKey: 1, dataPrimaryKeys: { track: 12 } }],
    ]);
    assert.deepEqual(cartesianMode.request.inputParams?.["historyTracks.deviceId"], [
      [{ entityPrimaryKey: 1, dataPrimaryKeys: { trackHistory: 21 } }],
      [{ entityPrimaryKey: 1, dataPrimaryKeys: { trackHistory: 22 } }],
    ]);
    assert.deepEqual(cartesianMode.request.inputParams?.amount, [[{ entityPrimaryKey: 7 }], [{ entityPrimaryKey: 8 }]]);
  }

  const objectMode = buildApplicationTestRequestParams({
    ontologySpaceId: "156",
    actionApi: "1126test1",
    inputMode: "OBJECT",
    params: { time: "2026-11-26 11:00:00" },
    inputParamSelections: [],
    outputParamSelections: [],
    linkEntitySelection: null,
    listReadRules: {
      "tracks.time": { rowCount: 20, orderByProperty: "create_time", sort: "DESC" },
      "historyTracks.time": { rowCount: 2, orderByProperty: "time", sort: "ASC" },
    },
  });
  assert.equal(objectMode.ok, true);
  if (objectMode.ok) {
    assert.equal(objectMode.request.inputMode, "OBJECT");
    assert.deepEqual(objectMode.request.params, { time: "2026-11-26 11:00:00" });
    assert.equal(objectMode.request.inputParams, undefined);
    assert.equal(objectMode.request.outputParams, undefined);
    assert.equal(objectMode.request.entityPrimaryKeys, undefined);
    assert.deepEqual(objectMode.request.listReadRules, {
      "tracks.time": { rowCount: 20, orderByProperty: "create_time", sort: "DESC" },
      "historyTracks.time": { rowCount: 2, orderByProperty: "time", sort: "ASC" },
    });
  }

  const objectModeWithFromOnly = buildApplicationTestRequestParams({
    ontologySpaceId: "156",
    actionApi: "1126test1",
    inputMode: "OBJECT",
    params: {},
    inputParamSelections: [],
    outputParamSelections: [],
    linkEntitySelection: {
      ontologyUniqueIdentifierFrom: "ont-from",
      ontologyUniqueIdentifierTo: "ont-to",
      primaryKeysFrom: [1],
      primaryKeysTo: [],
      mountSide: "from",
    },
  });
  assert.equal(objectModeWithFromOnly.ok, true);
  if (objectModeWithFromOnly.ok) {
    assert.deepEqual(objectModeWithFromOnly.request.entityPrimaryKeys, { from: [1], to: [] });
  }

  const objectModeWithToOnly = buildApplicationTestRequestParams({
    ontologySpaceId: "156",
    actionApi: "1126test1",
    inputMode: "OBJECT",
    params: {},
    inputParamSelections: [],
    outputParamSelections: [],
    linkEntitySelection: {
      ontologyUniqueIdentifierFrom: "ont-from",
      ontologyUniqueIdentifierTo: "ont-to",
      primaryKeysFrom: [],
      primaryKeysTo: [11],
      mountSide: "to",
    },
  });
  assert.equal(objectModeWithToOnly.ok, true);
  if (objectModeWithToOnly.ok) {
    assert.deepEqual(objectModeWithToOnly.request.entityPrimaryKeys, { from: [], to: [11] });
  }

  const objectModeMissingBothEnds = buildApplicationTestRequestParams({
    ontologySpaceId: "156",
    actionApi: "1126test1",
    inputMode: "OBJECT",
    params: {},
    inputParamSelections: [],
    outputParamSelections: [],
    linkEntitySelection: {
      ontologyUniqueIdentifierFrom: "ont-from",
      ontologyUniqueIdentifierTo: "ont-to",
      primaryKeysFrom: [],
      primaryKeysTo: [],
      mountSide: "",
    },
  });
  assert.equal(objectModeMissingBothEnds.ok, false);

  const groupModeFromOnly = buildApplicationTestRequestParams({
    ontologySpaceId: "156",
    actionApi: "1126test1",
    inputMode: "GROUP",
    params: [{}],
    inputParamSelections: [],
    groupInputs: [
      {
        inputParamSelections: [],
        linkFromPrimaryKey: 1,
        linkToPrimaryKey: null,
      },
    ],
    outputParamSelections: [],
    linkEntitySelection: null,
  });
  assert.equal(groupModeFromOnly.ok, true);
  if (groupModeFromOnly.ok) {
    assert.deepEqual(groupModeFromOnly.request.entityPrimaryKeys, { from: [1], to: [] });
  }

  const groupModeToOnly = buildApplicationTestRequestParams({
    ontologySpaceId: "156",
    actionApi: "1126test1",
    inputMode: "GROUP",
    params: [{}],
    inputParamSelections: [],
    groupInputs: [
      {
        inputParamSelections: [],
        linkFromPrimaryKey: null,
        linkToPrimaryKey: 10,
      },
    ],
    outputParamSelections: [],
    linkEntitySelection: null,
  });
  assert.equal(groupModeToOnly.ok, true);
  if (groupModeToOnly.ok) {
    assert.deepEqual(groupModeToOnly.request.entityPrimaryKeys, { from: [], to: [10] });
  }

  const cartesianFromOnly = buildApplicationTestRequestParams({
    ontologySpaceId: "156",
    actionApi: "1126test1",
    inputMode: "CARTESIAN",
    params: {},
    inputParamSelections: [],
    cartesianAxes: [
      {
        axisParamName: "amount",
        candidates: [[{ paramName: "amount", ontologyUniqueIdentifier: "ont-a", entityPrimaryKey: 7, storageGroup: "main" }]],
      },
    ],
    outputParamSelections: [],
    linkEntitySelection: {
      ontologyUniqueIdentifierFrom: "ont-from",
      ontologyUniqueIdentifierTo: "ont-to",
      primaryKeysFrom: [1, 2],
      primaryKeysTo: [],
      mountSide: "from",
    },
  });
  assert.equal(cartesianFromOnly.ok, true);
  if (cartesianFromOnly.ok) {
    assert.deepEqual(cartesianFromOnly.request.entityPrimaryKeys, { from: [1, 2], to: [] });
  }

  const cartesianMissingBothEnds = buildApplicationTestRequestParams({
    ontologySpaceId: "156",
    actionApi: "1126test1",
    inputMode: "CARTESIAN",
    params: {},
    inputParamSelections: [],
    cartesianAxes: [
      {
        axisParamName: "amount",
        candidates: [[{ paramName: "amount", ontologyUniqueIdentifier: "ont-a", entityPrimaryKey: 7, storageGroup: "main" }]],
      },
    ],
    outputParamSelections: [],
    linkEntitySelection: {
      ontologyUniqueIdentifierFrom: "ont-from",
      ontologyUniqueIdentifierTo: "ont-to",
      primaryKeysFrom: [],
      primaryKeysTo: [],
      mountSide: "",
    },
  });
  assert.equal(cartesianMissingBothEnds.ok, false);

  const groupWithListReadRules = buildApplicationTestRequestParams({
    ontologySpaceId: "156",
    actionApi: "1126test1",
    inputMode: "GROUP",
    params: {},
    inputParamSelections: [],
    groupInputs: [
      {
        inputParamSelections: [
          {
            paramName: "deviceId",
            requestParamKey: "tracks.deviceId",
            ontologyUniqueIdentifier: "ont-a",
            entityPrimaryKey: 1,
            storageGroup: "main",
          },
        ],
        linkFromPrimaryKey: null,
        linkToPrimaryKey: null,
      },
    ],
    outputParamSelections: [],
    linkEntitySelection: null,
    listReadRules: {
      "tracks.time": { rowCount: 10, orderByProperty: "create_time", sort: "ASC" },
    },
  });
  assert.equal(groupWithListReadRules.ok, true);
  if (groupWithListReadRules.ok) {
    assert.deepEqual(groupWithListReadRules.request.listReadRules, {
      "tracks.time": { rowCount: 10, orderByProperty: "create_time", sort: "ASC" },
    });
  }

  const selectAllRows = buildApplicationTestRequestParams({
    ontologySpaceId: "156",
    actionApi: "1126test1",
    inputMode: "OBJECT",
    params: {},
    inputParamSelections: [],
    outputParamSelections: [],
    linkEntitySelection: null,
    listReadRules: {
      "tracks.time": { rowCount: -1 },
    },
  });
  assert.equal(selectAllRows.ok, true);
  if (selectAllRows.ok) {
    assert.deepEqual(selectAllRows.request.listReadRules, {
      "tracks.time": { rowCount: -1 },
    });
  }

  const selectAllStripsSort = buildApplicationTestRequestParams({
    ontologySpaceId: "156",
    actionApi: "1126test1",
    inputMode: "GROUP",
    params: {},
    inputParamSelections: [],
    groupInputs: [{ inputParamSelections: [], linkFromPrimaryKey: null, linkToPrimaryKey: null }],
    outputParamSelections: [],
    linkEntitySelection: null,
    listReadRules: {
      "tracks.time": { rowCount: -1, orderByProperty: "time", sort: "ASC" },
    },
  });
  assert.equal(selectAllStripsSort.ok, true);
  if (selectAllStripsSort.ok) {
    assert.deepEqual(selectAllStripsSort.request.listReadRules, {
      "tracks.time": { rowCount: -1 },
    });
  }

  const invalidRowCounts = buildApplicationTestRequestParams({
    ontologySpaceId: "156",
    actionApi: "1126test1",
    inputMode: "OBJECT",
    params: {},
    inputParamSelections: [],
    outputParamSelections: [],
    linkEntitySelection: null,
    listReadRules: {
      "tracks.time": { rowCount: 0, orderByProperty: "time", sort: "ASC" },
      "tracks.other": { rowCount: -2, orderByProperty: "time", sort: "ASC" },
    },
  });
  assert.equal(invalidRowCounts.ok, true);
  if (invalidRowCounts.ok) {
    assert.equal(invalidRowCounts.request.listReadRules, undefined);
  }

  const objectRejectsBindings = buildApplicationTestRequestParams({
    ontologySpaceId: "156",
    actionApi: "1126test1",
    inputMode: "OBJECT",
    params: {},
    inputParamSelections: [
      { paramName: "deviceId", requestParamKey: "tracks.deviceId", ontologyUniqueIdentifier: "ont-a", entityPrimaryKey: 1, storageGroup: "main" },
    ],
    outputParamSelections: [],
    linkEntitySelection: null,
  });
  assert.equal(objectRejectsBindings.ok, true);
  if (objectRejectsBindings.ok) {
    assert.equal(objectRejectsBindings.request.inputParams, undefined);
    assert.equal(objectRejectsBindings.request.outputParams, undefined);
  }
});

test("space behavior collects application PROPERTY ontology pickers from INPUT rows", () => {
  const pickers = collectApplicationPropertyOntologyPickers([
    {
      rowKey: "1",
      paramName: "name",
      paramPath: "",
      paramType: "String",
      propertyDisplayName: "飞机名称",
      propertyType: "String",
      description: "",
      sourceType: "PROPERTY",
      sourceConfig: "",
      propertyUniqueIdentifier: "p1",
      ontologyUniqueIdentifier: "ont-a",
      functionParamExpression: "",
      outputMode: "",
      bindSummary: "",
    },
    {
      rowKey: "2",
      paramName: "max_mach",
      paramPath: "",
      paramType: "Double",
      propertyDisplayName: "",
      propertyType: "",
      description: "",
      sourceType: "EXTERNAL",
      sourceConfig: "",
      propertyUniqueIdentifier: "",
      ontologyUniqueIdentifier: "",
      functionParamExpression: "",
      outputMode: "",
      bindSummary: "",
    },
    {
      rowKey: "3",
      paramName: "range",
      paramPath: "",
      paramType: "Double",
      propertyDisplayName: "航程",
      propertyType: "Double",
      description: "",
      sourceType: "PROPERTY",
      sourceConfig: "",
      propertyUniqueIdentifier: "p2",
      ontologyUniqueIdentifier: "ont-a",
      functionParamExpression: "",
      outputMode: "",
      bindSummary: "",
    },
    {
      rowKey: "4",
      paramName: "engineName",
      paramPath: "",
      paramType: "String",
      propertyDisplayName: "发动机",
      propertyType: "String",
      description: "",
      sourceType: "property",
      sourceConfig: "",
      propertyUniqueIdentifier: "p3",
      ontologyUniqueIdentifier: "ont-b",
      functionParamExpression: "",
      outputMode: "",
      bindSummary: "",
    },
  ]);
  assert.deepEqual(pickers, [
    { pickerKey: "input::name", side: "input", paramName: "name", requestParamKey: "name", ontologyUniqueIdentifier: "ont-a", label: "飞机名称" },
    { pickerKey: "input::range", side: "input", paramName: "range", requestParamKey: "range", ontologyUniqueIdentifier: "ont-a", label: "航程" },
    {
      pickerKey: "input::engineName",
      side: "input",
      paramName: "engineName",
      requestParamKey: "engineName",
      ontologyUniqueIdentifier: "ont-b",
      label: "发动机",
    },
  ]);
  assert.equal(formatApplicationInputSourceTypeLabel("EXTERNAL"), "外部输入");
  assert.equal(formatApplicationInputSourceTypeLabel("FIXED"), "固定值");
  assert.equal(formatApplicationInputSourceTypeLabel("PROPERTY"), "对象属性");
  assert.equal(formatApplicationInputSourceTypeLabel("OBJECT"), "对象");
  assert.equal(formatApplicationInputSourceTypeLabel("LIST"), "列表");
  assert.equal(formatApplicationInputSourceTypeLabel("CUSTOM"), "CUSTOM");
  assert.equal(formatApplicationInputSourceTypeLabel("  "), "—");
});

test("space behavior merges WRITE_PROPERTY output ontologies into application pickers", () => {
  const pickers = collectApplicationPropertyOntologyPickers(
    [
      {
        rowKey: "in-1",
        paramName: "name",
        paramPath: "",
        paramType: "String",
        propertyDisplayName: "飞机名称",
        propertyType: "String",
        description: "",
        sourceType: "PROPERTY",
        sourceConfig: "",
        propertyUniqueIdentifier: "p1",
        ontologyUniqueIdentifier: "ont-a",
        functionParamExpression: "",
        outputMode: "",
        bindSummary: "",
      },
    ],
    [
      {
        rowKey: "out-1",
        paramName: "greeting",
        paramPath: "",
        paramType: "String",
        propertyDisplayName: "问候语",
        propertyType: "String",
        description: "",
        sourceType: "—",
        sourceConfig: "",
        propertyUniqueIdentifier: "p-out",
        ontologyUniqueIdentifier: "ont-a",
        functionParamExpression: "$.data.greeting",
        outputMode: "WRITE_PROPERTY",
        bindSummary: "",
      },
      {
        rowKey: "out-2",
        paramName: "env_remark",
        paramPath: "",
        paramType: "String",
        propertyDisplayName: "环境备注",
        propertyType: "String",
        description: "",
        sourceType: "—",
        sourceConfig: "",
        propertyUniqueIdentifier: "p-env",
        ontologyUniqueIdentifier: "ont-env",
        functionParamExpression: "$.data.env_remark",
        outputMode: "write_property",
        bindSummary: "",
      },
      {
        rowKey: "out-3",
        paramName: "taskId",
        paramPath: "",
        paramType: "String",
        propertyDisplayName: "",
        propertyType: "",
        description: "",
        sourceType: "—",
        sourceConfig: "",
        propertyUniqueIdentifier: "",
        ontologyUniqueIdentifier: "ont-ignored",
        functionParamExpression: "",
        outputMode: "RESULT_ONLY",
        bindSummary: "",
      },
      {
        rowKey: "out-4",
        paramName: "",
        paramPath: "",
        paramType: "String",
        propertyDisplayName: "",
        propertyType: "",
        description: "",
        sourceType: "—",
        sourceConfig: "",
        propertyUniqueIdentifier: "p-blank",
        ontologyUniqueIdentifier: "ont-blank-label",
        functionParamExpression: "$.data.x",
        outputMode: "WRITE_PROPERTY",
        bindSummary: "",
      },
      {
        rowKey: "out-5",
        paramName: "missing-onto",
        paramPath: "",
        paramType: "String",
        propertyDisplayName: "无对象",
        propertyType: "String",
        description: "",
        sourceType: "—",
        sourceConfig: "",
        propertyUniqueIdentifier: "p-missing",
        ontologyUniqueIdentifier: "",
        functionParamExpression: "$.data.y",
        outputMode: "WRITE_PROPERTY",
        bindSummary: "",
      },
    ],
  );
  assert.deepEqual(pickers, [
    { pickerKey: "input::name", side: "input", paramName: "name", requestParamKey: "name", ontologyUniqueIdentifier: "ont-a", label: "飞机名称" },
    {
      pickerKey: "output::greeting::0",
      side: "output",
      paramName: "greeting",
      requestParamKey: "greeting::0",
      ontologyUniqueIdentifier: "ont-a",
      label: "问候语",
    },
    {
      pickerKey: "output::env_remark::0",
      side: "output",
      paramName: "env_remark",
      requestParamKey: "env_remark::0",
      ontologyUniqueIdentifier: "ont-env",
      label: "环境备注",
    },
  ]);
  assert.equal(formatApplicationOutputModeLabel("WRITE_PROPERTY"), "写入对象属性");
  assert.equal(formatApplicationOutputModeLabel("RESULT_ONLY"), "仅返回结果");
  assert.equal(formatApplicationOutputModeLabel("OTHER"), "OTHER");
  assert.equal(formatApplicationOutputModeLabel("  "), "—");
});

test("space behavior keeps separate pickers when input and WRITE_PROPERTY share paramName", () => {
  const pickers = collectApplicationPropertyOntologyPickers(
    [
      {
        rowKey: "in-1",
        paramName: "longitude",
        paramPath: "",
        paramType: "Long",
        propertyDisplayName: "标识",
        propertyType: "Long",
        description: "",
        sourceType: "PROPERTY",
        sourceConfig: "",
        propertyUniqueIdentifier: "p-in",
        ontologyUniqueIdentifier: "ont-input",
        functionParamExpression: "",
        outputMode: "",
        bindSummary: "",
      },
    ],
    [
      {
        rowKey: "out-1",
        paramName: "longitude",
        paramPath: "",
        paramType: "Decimal",
        propertyDisplayName: "经度",
        propertyType: "Decimal",
        description: "",
        sourceType: "—",
        sourceConfig: "",
        propertyUniqueIdentifier: "p-out",
        ontologyUniqueIdentifier: "ont-output",
        functionParamExpression: "$.data.longitude",
        outputMode: "WRITE_PROPERTY",
        bindSummary: "",
      },
    ],
  );
  assert.deepEqual(pickers, [
    {
      pickerKey: "input::longitude",
      side: "input",
      paramName: "longitude",
      requestParamKey: "longitude",
      ontologyUniqueIdentifier: "ont-input",
      label: "标识",
    },
    {
      pickerKey: "output::longitude::0",
      side: "output",
      paramName: "longitude",
      requestParamKey: "longitude::0",
      ontologyUniqueIdentifier: "ont-output",
      label: "经度",
    },
  ]);
});

test("space behavior keeps separate pickers when nested paths share leaf paramName", () => {
  const pickers = collectApplicationPropertyOntologyPickers([
    {
      rowKey: "1",
      paramName: "deviceId",
      requestParamKey: "tracks.deviceId",
      paramPath: "tracks",
      paramType: "STRING",
      propertyDisplayName: "123",
      propertyType: "STRING",
      description: "",
      sourceType: "PROPERTY",
      sourceConfig: "",
      propertyUniqueIdentifier: "p1",
      ontologyUniqueIdentifier: "ont-a",
      functionParamExpression: "",
      outputMode: "",
      bindSummary: "",
    },
    {
      rowKey: "2",
      paramName: "deviceId",
      requestParamKey: "deviceId",
      paramPath: "",
      paramType: "STRING",
      propertyDisplayName: "导弹名称",
      propertyType: "STRING",
      description: "",
      sourceType: "PROPERTY",
      sourceConfig: "",
      propertyUniqueIdentifier: "p2",
      ontologyUniqueIdentifier: "ont-b",
      functionParamExpression: "",
      outputMode: "",
      bindSummary: "",
    },
  ]);
  assert.deepEqual(pickers, [
    {
      pickerKey: "input::tracks.deviceId",
      side: "input",
      paramName: "deviceId",
      requestParamKey: "tracks.deviceId",
      ontologyUniqueIdentifier: "ont-a",
      label: "123",
    },
    {
      pickerKey: "input::deviceId",
      side: "input",
      paramName: "deviceId",
      requestParamKey: "deviceId",
      ontologyUniqueIdentifier: "ont-b",
      label: "导弹名称",
    },
  ]);
});

test("space behavior collects non-main storage group pickers for application PROPERTY bindings", () => {
  const pickers = collectApplicationStorageGroupPickers(
    [
      {
        rowKey: "1",
        paramName: "mount",
        paramPath: "",
        paramType: "Integer",
        propertyDisplayName: "挂载数量",
        propertyType: "Integer",
        description: "",
        sourceType: "PROPERTY",
        sourceConfig: "",
        propertyUniqueIdentifier: "p1",
        ontologyUniqueIdentifier: "ont-a",
        functionParamExpression: "",
        outputMode: "",
        storageGroup: "weapon",
        bindSummary: "",
      },
      {
        rowKey: "2",
        paramName: "name",
        paramPath: "",
        paramType: "String",
        propertyDisplayName: "名称",
        propertyType: "String",
        description: "",
        sourceType: "PROPERTY",
        sourceConfig: "",
        propertyUniqueIdentifier: "p2",
        ontologyUniqueIdentifier: "ont-a",
        functionParamExpression: "",
        outputMode: "",
        storageGroup: "main",
        bindSummary: "",
      },
      {
        rowKey: "3",
        paramName: "dup",
        paramPath: "",
        paramType: "Integer",
        propertyDisplayName: "挂载重复",
        propertyType: "Integer",
        description: "",
        sourceType: "PROPERTY",
        sourceConfig: "",
        propertyUniqueIdentifier: "p3",
        ontologyUniqueIdentifier: "ont-a",
        functionParamExpression: "",
        outputMode: "",
        storageGroup: "weapon",
        bindSummary: "",
      },
    ],
    [
      {
        rowKey: "out-1",
        paramName: "engine_note",
        paramPath: "",
        paramType: "String",
        propertyDisplayName: "发动机备注",
        propertyType: "String",
        description: "",
        sourceType: "—",
        sourceConfig: "",
        propertyUniqueIdentifier: "p-out",
        ontologyUniqueIdentifier: "ont-a",
        functionParamExpression: "$.data.note",
        outputMode: "WRITE_PROPERTY",
        storageGroup: "engine",
        bindSummary: "",
      },
      {
        rowKey: "out-2",
        paramName: "ignored",
        paramPath: "",
        paramType: "String",
        propertyDisplayName: "忽略",
        propertyType: "String",
        description: "",
        sourceType: "—",
        sourceConfig: "",
        propertyUniqueIdentifier: "p-ignored",
        ontologyUniqueIdentifier: "ont-b",
        functionParamExpression: "$.data.x",
        outputMode: "RESULT_ONLY",
        storageGroup: "cabin",
        bindSummary: "",
      },
    ],
  );
  assert.deepEqual(pickers, [
    {
      pickerKey: buildApplicationStorageGroupPickerKey("mount", "weapon"),
      paramName: "mount",
      requestParamKey: "mount",
      ontologyUniqueIdentifier: "ont-a",
      storageGroup: "weapon",
      label: "挂载数量 · weapon",
    },
    {
      pickerKey: buildApplicationStorageGroupPickerKey("dup", "weapon"),
      paramName: "dup",
      requestParamKey: "dup",
      ontologyUniqueIdentifier: "ont-a",
      storageGroup: "weapon",
      label: "挂载重复 · weapon",
    },
  ]);
});

test("space behavior coerces test param values by property type for backend params", () => {
  const doubleOk = coerceBehaviorTestParamValue("1.5", "Double", "加力推力");
  assert.equal(doubleOk.ok, true);
  if (doubleOk.ok) assert.equal(doubleOk.value, 1.5);

  const intOk = coerceBehaviorTestParamValue("2", "Int", "装机数量");
  assert.equal(intOk.ok, true);
  if (intOk.ok) assert.equal(intOk.value, 2);

  const stringOk = coerceBehaviorTestParamValue(" a ", "String", "发动机型号");
  assert.equal(stringOk.ok, true);
  if (stringOk.ok) assert.equal(stringOk.value, "a");

  const boolOk = coerceBehaviorTestParamValue("true", "Boolean", "启用");
  assert.equal(boolOk.ok, true);
  if (boolOk.ok) assert.equal(boolOk.value, true);

  const intBad = coerceBehaviorTestParamValue("1.2", "Int", "装机数量");
  assert.equal(intBad.ok, false);
  if (!intBad.ok) assert.match(intBad.error, /装机数量/);

  const doubleBad = coerceBehaviorTestParamValue("abc", "Double", "加力推力");
  assert.equal(doubleBad.ok, false);
  if (!doubleBad.ok) assert.match(doubleBad.error, /加力推力/);
});

test("space behavior detail drawer renders mappingIns param tables", () => {
  const drawerSource = readSource("../src/components/BehaviorDetailDrawer.vue");
  const treeSource = readSource("../src/components/BehaviorParameterConfig/BehaviorApplicationParamTree.vue");
  const configSource = readSource("../src/components/BehaviorParameterConfig/BehaviorParameterConfig.vue");
  assert.doesNotMatch(drawerSource, /BehaviorApplicationParamTree/);
  assert.match(drawerSource, /viewState\.inputRows/);
  assert.match(drawerSource, /viewState\.outputRows/);
  assert.match(drawerSource, /label="参数"/);
  assert.match(drawerSource, /label="类型"/);
  assert.doesNotMatch(drawerSource, /label="来源"/);
  assert.match(drawerSource, /label="绑定"/);
  assert.match(drawerSource, /label="描述"/);
  assert.match(drawerSource, /label="关系名称"/);
  assert.match(drawerSource, /label="关系 API"/);
  assert.match(drawerSource, /label="关系两端"/);
  assert.match(drawerSource, /linkOntologyNameFrom/);
  assert.match(drawerSource, /linkOntologyNameTo/);
  assert.doesNotMatch(drawerSource, /FunctionOperatorScriptParamTree/);
  assert.match(treeSource, /formatApplicationParamTreeLabel/);
  assert.match(treeSource, /\$\{paramName\}（\$\{typeLabel\}）/);
  assert.match(treeSource, /第 1 组/);
  assert.match(treeSource, /isOntologyFunctionScriptTestListType/);
  assert.match(configSource, /BehaviorApplicationParamTree/);
  assert.match(configSource, /applicationInputParamTree/);
  assert.match(configSource, /applicationOutputParamTree/);
  assert.doesNotMatch(configSource, /behavior-test-dialog__table" :data="applicationInputRows"/);
});

test("application behavior parameter config exposes GROUP mode controls", () => {
  const configSource = readSource("../src/components/BehaviorParameterConfig/BehaviorParameterConfig.vue");
  const leafSource = readSource("../src/components/BehaviorParameterConfig/BehaviorApplicationInputLeaf.vue");
  const composableSource = readSource("../src/composables/behavior/useBehaviorParameters.ts");
  const treeSource = readSource("../src/components/BehaviorParameterConfig/BehaviorApplicationParamTree.vue");
  assert.match(configSource, /applicationInputMode/);
  assert.match(configSource, /el-radio-group/);
  assert.match(configSource, /label="GROUP"/);
  assert.match(configSource, /applicationInputMode === 'GROUP'[\s\S]*addApplicationTestGroup|v-if="applicationInputMode === 'GROUP'"[\s\S]*添加一组/);
  assert.match(configSource, /addApplicationTestGroup/);
  assert.match(configSource, /removeApplicationTestGroup/);
  assert.match(configSource, /behavior-test-dialog__group-card/);
  assert.match(configSource, /:flatten-list-groups="true"/);
  assert.match(treeSource, /flattenListGroups/);
  assert.match(treeSource, /isApplicationParamTreeListNode\(node\) && flattenListGroups/);
  assert.doesNotMatch(configSource, /外部输入（各组共用）/);
  assert.match(configSource, /applicationInputMode !== 'GROUP'/);
  assert.match(configSource, /:label="leafRow\.paramName"/);
  const leafSourceForExternal = readSource("../src/components/BehaviorParameterConfig/BehaviorApplicationInputLeaf.vue");
  assert.match(leafSourceForExternal, /updateApplicationTestGroupExternalValue/);
  assert.doesNotMatch(leafSourceForExternal, /:label="leafRow\.paramName"/);
  assert.doesNotMatch(leafSourceForExternal, /各组共用/);
  assert.doesNotMatch(readSource("../src/components/BehaviorParameterConfig/BehaviorApplicationParamTree.vue"), /behavior-application-param-tree__add-hint/);
  assert.match(leafSource, /shouldAllowApplicationInputMultiBinding\(leafRow\)/);
  assert.match(leafSource, /behavior-test-dialog__param-draft-actions/);
  assert.match(leafSource, /behavior-test-dialog__binding-record-tag/);
  assert.match(leafSource, /el-tag/);
  assert.match(leafSource, /closable/);
  assert.match(leafSource, /@close="controller\.removeApplicationInputBindingRecord/);
  assert.doesNotMatch(leafSource, /behavior-test-dialog__binding-records-hint/);
  assert.match(composableSource, /shouldAllowApplicationInputMultiBinding/);
  assert.match(composableSource, /collectApplicationOneDimensionalParamKeys/);
  assert.match(composableSource, /oneDimensionalParamKeys/);
  assert.match(composableSource, /syncApplicationInputSingleBindingFromDraft/);
  assert.doesNotMatch(leafSource, /当前选择参数/);
  assert.match(composableSource, /applicationInputMode = ref<TestOntologyActionInputMode>\("GROUP"\)/);
  assert.match(composableSource, /inputMode: "GROUP"/);
  assert.match(composableSource, /groupInputs/);
});

test("application behavior parameter config exposes CARTESIAN mode controls", () => {
  const configSource = readSource("../src/components/BehaviorParameterConfig/BehaviorParameterConfig.vue");
  const treeSource = readSource("../src/components/BehaviorParameterConfig/BehaviorApplicationParamTree.vue");
  const composableSource = readSource("../src/composables/behavior/useBehaviorParameters.ts");
  assert.doesNotMatch(configSource, /<el-radio-button[^>]*value="CARTESIAN"/);
  assert.doesNotMatch(configSource, />笛卡尔</);
  assert.match(configSource, /applicationInputMode === 'CARTESIAN'/);
  assert.match(configSource, /cartesian-enabled|cartesianEnabled/);
  assert.match(configSource, /addCartesianAxisCandidate/);
  assert.match(configSource, /removeCartesianAxisCandidate/);
  assert.match(configSource, /updateApplicationCartesianFromSelection/);
  assert.match(configSource, /updateApplicationCartesianToSelection/);
  assert.match(configSource, /multiple/);
  assert.match(treeSource, /添加一组/);
  assert.match(treeSource, /add-cartesian-candidate/);
  assert.match(treeSource, /type="primary"[\s\S]*添加一组|添加一组[\s\S]*type="primary"/);
  assert.match(composableSource, /inputMode: "CARTESIAN"/);
  assert.match(composableSource, /cartesianAxes/);
  assert.match(composableSource, /addCartesianAxisCandidate/);
});

test("application behavior parameter config exposes OBJECT mode and listReadRules controls", () => {
  const configSource = readSource("../src/components/BehaviorParameterConfig/BehaviorParameterConfig.vue");
  const leafSource = readSource("../src/components/BehaviorParameterConfig/BehaviorApplicationInputLeaf.vue");
  const composableSource = readSource("../src/composables/behavior/useBehaviorParameters.ts");
  assert.match(configSource, /label="OBJECT"/);
  assert.doesNotMatch(configSource, /label="OBJECT"[^>]*disabled|value="OBJECT" disabled/);
  assert.match(configSource, /applicationInputMode === 'OBJECT'/);
  assert.match(
    configSource,
    /applicationInputMode === 'OBJECT'[\s\S]*:flatten-list-groups="true"|ariaLabel="OBJECT 行为入参列表"[\s\S]*:flatten-list-groups="true"/,
  );
  assert.match(configSource, /object-mode|objectMode/);
  assert.match(leafSource, /needsApplicationDataRowSelection/);
  assert.match(leafSource, /子表读取规则/);
  assert.match(leafSource, /updateApplicationListReadRuleDraft/);
  assert.match(leafSource, /el-option label="DESC" value="DESC"/);
  assert.match(leafSource, /sort: value === 'DESC' \? 'DESC' : 'ASC'/);
  assert.match(leafSource, /label="全选"/);
  assert.match(leafSource, /value="-1"/);
  assert.match(leafSource, /allow-create/);
  assert.match(leafSource, /<el-select[\s\S]*placeholder="读取行数"/);
  assert.match(composableSource, /normalizeListReadRule/);
  assert.doesNotMatch(leafSource, /model-value="ASC" disabled/);
  assert.match(composableSource, /inputMode: "OBJECT"/);
  assert.match(composableSource, /listReadRules/);
  assert.match(composableSource, /collectApplicationListReadRulesForRequest/);
  assert.match(composableSource, /shouldShowApplicationListReadRuleForm/);
  assert.match(composableSource, /current\.sort === "DESC" \? "DESC" : "ASC"/);
  assert.doesNotMatch(configSource, /对象模式将自动遍历关系两端全部实例，无需手动选择/);
  assert.match(configSource, /applicationInputMode === 'OBJECT'[\s\S]*updateApplicationCartesianFromSelection[\s\S]*updateApplicationCartesianToSelection/);
  assert.match(composableSource, /请至少选择关系 From 或 To 一端实例/);
  assert.match(composableSource, /请至少选择第 \$\{index \+ 1\} 组关系 From 或 To 一端实例/);
  assert.match(composableSource, /selectedFromEntityRows\.value\.length > 0 \|\| selectedToEntityRows\.value\.length > 0/);
});

test("application behavior input leaf switches manual binding and listReadRules with tabs", () => {
  const leafSource = readSource("../src/components/BehaviorParameterConfig/BehaviorApplicationInputLeaf.vue");
  const composableSource = readSource("../src/composables/behavior/useBehaviorParameters.ts");
  assert.match(leafSource, /el-tabs/);
  assert.match(leafSource, /el-tab-pane/);
  assert.match(leafSource, /手动选择实例与行/);
  assert.doesNotMatch(leafSource, /label="手动选择实例"/);
  assert.match(leafSource, /按子表读取规则/);
  assert.match(leafSource, /bindingInputTab/);
  assert.match(leafSource, /needsApplicationDataRowSelection\(leafRow\)/);
  assert.match(leafSource, /name="manual"/);
  assert.match(leafSource, /name="list-read-rule"/);
  assert.match(leafSource, /prepareApplicationListReadRuleEntityBinding/);
  assert.match(leafSource, /allowMissingDataRow:\s*true/);
  assert.match(leafSource, /multiple/);
  assert.match(leafSource, /selectedRowKeys/);
  assert.doesNotMatch(leafSource, /collapse-tags/);
  assert.match(leafSource, /behavior-test-dialog__entity-select--multi/);
  assert.match(leafSource, /shouldAllowApplicationInputMultiBinding\(leafRow\)\s*&&\s*!controller\.needsApplicationDataRowSelection\(leafRow\)/);
  assert.match(leafSource, /updateApplicationOntologyEntitySelection[\s\S]*el-tabs[\s\S]*手动选择实例与行/);
  assert.match(
    leafSource,
    /bindingInputTab === 'list-read-rule'[\s\S]*findApplicationOntologyPicker|findApplicationOntologyPicker[\s\S]*bindingInputTab === 'list-read-rule'/,
  );
  assert.match(
    leafSource,
    /bindingInputTab === 'manual'[\s\S]*findApplicationStorageGroupPickerForRow|findApplicationStorageGroupPickerForRow[\s\S]*bindingInputTab === 'manual'/,
  );
  assert.match(composableSource, /prepareApplicationListReadRuleEntityBinding/);
  assert.match(composableSource, /allowMissingDataRow/);
  assert.match(composableSource, /needsApplicationDataRowSelection/);
  assert.match(composableSource, /syncApplicationInputBindingsFromEntityAndDataRows/);
  assert.match(composableSource, /selectedRowKeys/);
  assert.match(composableSource, /selectedDataRows/);
});

test("application behavior test merges shared property entity and listReadRule forms under one object", () => {
  const leafSource = readSource("../src/components/BehaviorParameterConfig/BehaviorApplicationInputLeaf.vue");
  const composableSource = readSource("../src/composables/behavior/useBehaviorParameters.ts");
  assert.match(composableSource, /buildApplicationSharedPropertyFormGroupKey/);
  assert.match(composableSource, /listApplicationSharedPropertyFormSiblingRows/);
  assert.match(composableSource, /isApplicationSharedPropertyFormLeader/);
  assert.match(composableSource, /formatApplicationSharedPropertyFormHint/);
  assert.match(composableSource, /syncApplicationSharedPropertyFormState/);
  assert.match(composableSource, /syncApplicationSharedPropertyFormListReadRules/);
  assert.match(composableSource, /functionParamId/);
  assert.match(composableSource, /ontologyUniqueIdentifier/);
  assert.match(composableSource, /normalizeStorageGroup\(row\.storageGroup\)/);
  assert.match(leafSource, /isApplicationSharedPropertyFormLeader\(leafRow\)/);
  assert.match(leafSource, /formatApplicationSharedPropertyFormHint\(leafRow\)/);
  assert.match(leafSource, /共用/);
  assert.match(
    leafSource,
    /isApplicationSharedPropertyFormLeader\(leafRow\)[\s\S]*needsApplicationDataRowSelection|needsApplicationDataRowSelection[\s\S]*isApplicationSharedPropertyFormLeader\(leafRow\)/,
  );
  assert.match(composableSource, /updateApplicationOntologyEntitySelection[\s\S]*syncApplicationSharedPropertyFormState/);
  assert.match(composableSource, /updateApplicationStorageGroupRowSelection[\s\S]*syncApplicationSharedPropertyFormState/);
  assert.match(composableSource, /addApplicationInputBindingRecords[\s\S]*syncApplicationSharedPropertyFormState/);
  assert.match(composableSource, /removeApplicationInputBindingRecord[\s\S]*syncApplicationSharedPropertyFormState/);
  assert.match(composableSource, /updateApplicationListReadRuleDraft[\s\S]*syncApplicationSharedPropertyFormListReadRules/);
});

test("application behavior test merges shared WRITE_PROPERTY entity forms under one object", () => {
  const configSource = readSource("../src/components/BehaviorParameterConfig/BehaviorParameterConfig.vue");
  const composableSource = readSource("../src/composables/behavior/useBehaviorParameters.ts");
  assert.match(composableSource, /buildApplicationSharedWritePropertyFormGroupKey/);
  assert.match(composableSource, /listApplicationSharedWritePropertyFormSiblingRows/);
  assert.match(composableSource, /isApplicationSharedWritePropertyFormLeader/);
  assert.match(composableSource, /formatApplicationSharedWritePropertyFormHint/);
  assert.match(composableSource, /formatApplicationSharedWritePropertyFollowerHint/);
  assert.match(composableSource, /syncApplicationSharedWritePropertyFormState/);
  assert.match(composableSource, /resolveApplicationOutputPickerLookupKey/);
  assert.match(composableSource, /groupIndex/);
  assert.match(composableSource, /ontologyUniqueIdentifier/);
  assert.match(composableSource, /functionParamId/);
  assert.match(configSource, /isApplicationSharedWritePropertyFormLeader\(leafRow\)/);
  assert.match(configSource, /formatApplicationSharedWritePropertyFormHint\(leafRow\)/);
  assert.match(configSource, /formatApplicationSharedWritePropertyFollowerHint\(leafRow\)/);
  assert.match(configSource, /共用/);
  assert.match(composableSource, /updateApplicationOntologyEntitySelection[\s\S]*syncApplicationSharedWritePropertyFormState/);
  assert.match(
    composableSource,
    /side === "output"[\s\S]*syncApplicationSharedWritePropertyFormState|syncApplicationSharedWritePropertyFormState[\s\S]*side === "output"/,
  );
});

test("space behavior maps action info detail into view drawer state", () => {
  const propertyView = mapOntologyActionInfoToViewState({
    id: 8,
    actionApi: "act.pv.weapon.add",
    displayName: "武器行-新增",
    description: "属性值行为",
    ontologyUniqIdentifier: "onto-1",
    categoryId: 14,
    status: 1,
    actionKind: "BASE",
    subjectType: "PROPERTY_VALUE",
    operation: "CREATE",
    storageGroup: "weapon",
    functionApi: null,
    functionDescription: null,
    outputMode: null,
    linkMapping: null,
    mappingIns: [
      {
        functionParamId: null,
        parameterName: "w_range",
        displayName: "射程",
        paramType: "List<Double>",
        propertyType: "Double",
        sourceType: "FIXED",
        sourceConfig: "120.5",
        propertyUniqueIdentifier: "p1",
        ontologyUniqueIdentifier: "onto-1",
      },
      {
        functionParamId: null,
        parameterName: "e_thrust",
        displayName: "加力推力",
        propertyType: "Double",
        sourceType: "EXTERNAL",
        propertyUniqueIdentifier: "p2",
        ontologyUniqueIdentifier: "onto-1",
      },
    ],
    functionParams: [],
  });
  assert.equal(propertyView.status, "published");
  assert.equal(propertyView.actionKindLabel, "基础行为");
  assert.equal(propertyView.subjectTypeLabel, "属性值");
  assert.equal(propertyView.operationLabel, "新增");
  assert.equal(propertyView.storageGroup, "weapon");
  assert.equal(propertyView.inputRows.length, 2);
  assert.equal(propertyView.outputRows.length, 0);
  assert.equal(propertyView.inputParamTree.length, 2);
  assert.equal(propertyView.inputParamTree[0]?.paramName, "w_range");
  assert.equal(propertyView.inputParamTree[0]?.paramType, "List<Double>");
  assert.match(propertyView.inputRows[0]?.bindSummary ?? "", /固定值 120\.5/);
  assert.equal(propertyView.inputRows[0]?.propertyDisplayName, "射程");
  assert.equal(propertyView.inputRows[0]?.propertyType, "Double");
  assert.equal(propertyView.inputRows[0]?.paramType, "List<Double>");
  assert.equal(propertyView.inputRows[0]?.functionParamId, null);
  assert.equal(propertyView.inputRows[1]?.paramName, "e_thrust");
  assert.equal(propertyView.inputRows[1]?.propertyDisplayName, "加力推力");
  assert.equal(propertyView.inputRows[1]?.propertyType, "Double");
  assert.equal(propertyView.inputRows[1]?.paramType, "Double");
  assert.equal(propertyView.inputRows[1]?.bindSummary, "e_thrust");

  const applicationView = mapOntologyActionInfoToViewState({
    id: 9,
    actionApi: "act.ap.obj.nested",
    displayName: "应用行为-对象子字段绑定",
    description: "desc",
    ontologyUniqIdentifier: "onto-1",
    categoryId: 14,
    status: 2,
    actionKind: "APPLICATION",
    subjectType: null,
    operation: null,
    storageGroup: null,
    functionApi: "act.fn.obj",
    functionDescription: "OBJECT 入参演示算子",
    outputMode: "RESULT_ONLY",
    linkMapping: {
      ontologyLinkUniqIdentifier: "link-1",
      ontologyLinkName: "驻守1",
      ontologyLinkApiName: "act_station",
      ontologyUniqueIdentifierFrom: "from-1",
      ontologyNameFrom: "飞行员",
      ontologyUniqueIdentifierTo: "to-1",
      ontologyNameTo: "基地",
      targetStatus: null,
      visibilityWindows: [],
    },
    mappingIns: [
      {
        functionParamId: 2298,
        parameterName: "lng",
        sourceType: "PROPERTY",
        paramPath: "lng",
        propertyUniqueIdentifier: "prop-lng",
        propertyDisplayName: "经度",
        ontologyUniqueIdentifier: "onto-1",
        ontologyName: "对象属性",
      },
      {
        functionParamId: 2298,
        parameterName: "lat",
        sourceType: "EXTERNAL",
        paramPath: "lat",
      },
      {
        functionParamId: 2300,
        parameterName: "sum",
        functionParamExpression: "$.data.sum",
        outputMode: "RESULT_ONLY",
      },
      {
        functionParamId: 2301,
        parameterName: "longitude",
        functionParamExpression: "$.data.result.data.longitude",
        outputMode: "WRITE_PROPERTY",
        propertyUniqueIdentifier: "prop-lon-id",
        propertyDisplayName: "经度",
        ontologyName: "导弹",
      },
    ],
    functionParams: [
      {
        paramId: 2298,
        paramName: "pos",
        paramType: "OBJECT",
        category: "INPUT",
        paramOrder: 1,
        description: "坐标对象",
      },
      {
        paramId: 2300,
        paramName: "sum",
        paramType: "DOUBLE",
        category: "OUTPUT",
        paramOrder: 2,
        description: "lng+lat 之和",
      },
      {
        paramId: 2301,
        paramName: "longitude",
        paramType: "DOUBLE",
        category: "OUTPUT",
        paramOrder: 3,
        description: "经度",
      },
    ],
  });
  assert.equal(applicationView.status, "draft");
  assert.equal(applicationView.actionKindLabel, "应用行为");
  assert.equal(applicationView.linkRelationId, "link-1");
  assert.equal(applicationView.linkRelationName, "驻守1");
  assert.equal(applicationView.linkRelationApiName, "act_station");
  assert.equal(applicationView.linkOntologyNameFrom, "飞行员");
  assert.equal(applicationView.linkOntologyNameTo, "基地");
  assert.equal(applicationView.inputRows.length, 2);
  assert.equal(applicationView.outputRows.length, 2);
  assert.equal(applicationView.inputRows[0]?.paramPath, "lng");
  assert.equal(applicationView.inputRows[0]?.paramType, "OBJECT");
  assert.equal(applicationView.inputRows[0]?.propertyDisplayName, "经度");
  assert.equal(applicationView.inputRows[0]?.ontologyName, "对象属性");
  assert.equal(applicationView.inputRows[0]?.bindSummary, "对象属性 经度");
  assert.doesNotMatch(applicationView.inputRows[0]?.bindSummary ?? "", /prop-lng/);
  assert.equal(applicationView.inputRows[1]?.bindSummary, "lat");
  assert.equal(applicationView.outputRows[0]?.bindSummary, "仅返回结果");
  assert.equal(applicationView.outputRows[1]?.bindSummary, "写回属性 导弹 经度");
  assert.doesNotMatch(applicationView.outputRows[1]?.bindSummary ?? "", /\$\.data/);
  assert.equal(applicationView.inputParamTree.length, 1);
  assert.equal(applicationView.inputParamTree[0]?.paramName, "pos");
  assert.equal(applicationView.inputParamTree[0]?.paramType, "OBJECT");
  assert.equal(applicationView.outputParamTree.length, 2);

  const nestedParamView = mapOntologyActionInfoToViewState({
    id: 12,
    actionApi: "sjsj",
    displayName: "sjsj",
    description: "",
    ontologyUniqIdentifier: "onto-nested",
    categoryId: 14,
    status: 2,
    actionKind: "APPLICATION",
    subjectType: null,
    operation: null,
    storageGroup: null,
    functionApi: "1126test1",
    functionDescription: "1",
    outputMode: null,
    linkMapping: null,
    mappingIns: [
      {
        functionParamId: 3070,
        category: "INPUT",
        paramType: "List<TrackPoint>",
        parameterName: "deviceId",
        sourceType: "PROPERTY",
        paramPath: "deviceId",
      },
      {
        functionParamId: 3070,
        category: "INPUT",
        paramType: "List<TrackPoint>",
        parameterName: "speed",
        sourceType: "FIXED",
        sourceConfig: "333",
        paramPath: "speed",
      },
      {
        functionParamId: 3073,
        category: "INPUT",
        paramType: "STRING",
        parameterName: "deviceId",
        sourceType: "PROPERTY",
      },
      {
        functionParamId: 3071,
        category: "OUTPUT",
        paramType: "LIST",
        parameterName: "deviceId",
        outputMode: "WRITE_PROPERTY",
      },
      {
        functionParamId: 3071,
        category: "OUTPUT",
        paramType: "LIST",
        parameterName: "longitude",
        outputMode: "RESULT_ONLY",
      },
    ],
    functionParams: [
      {
        paramId: 3070,
        paramName: "tracks",
        paramType: "List<TrackPoint>",
        category: "INPUT",
        paramOrder: 1,
        description: "元素类型：TrackPoint",
        fields: [
          {
            paramName: "deviceId",
            paramType: "STRING",
            category: "INPUT",
            paramOrder: 1,
            description: "",
          },
          {
            paramName: "speed",
            paramType: "",
            category: "INPUT",
            paramOrder: 2,
            description: "",
          },
        ],
      },
      {
        paramId: 3071,
        paramName: "result",
        paramType: "LIST",
        category: "OUTPUT",
        paramOrder: 1,
        description: "",
        fields: [
          {
            paramName: "deviceId",
            paramType: "STRING",
            category: "OUTPUT",
            paramOrder: 1,
            description: "",
          },
          {
            paramName: "longitude",
            paramType: "DOUBLE",
            category: "OUTPUT",
            paramOrder: 2,
            description: "",
          },
        ],
      },
      {
        paramId: 3073,
        paramName: "deviceId",
        paramType: "",
        category: "INPUT",
        paramOrder: 3,
        description: "",
      },
    ],
  });
  assert.equal(nestedParamView.inputParamTree.length, 2);
  assert.equal(nestedParamView.inputParamTree[0]?.paramName, "tracks");
  assert.equal(nestedParamView.inputParamTree[0]?.paramType, "List<TrackPoint>");
  assert.equal(nestedParamView.inputParamTree[0]?.fields?.length, 2);
  assert.equal(nestedParamView.inputParamTree[0]?.fields?.[0]?.paramName, "deviceId");
  assert.equal(nestedParamView.inputParamTree[0]?.fields?.[0]?.paramType, "STRING");
  assert.equal(nestedParamView.inputParamTree[0]?.fields?.[1]?.paramName, "speed");
  assert.equal(nestedParamView.inputParamTree[0]?.fields?.[1]?.paramType, "List<TrackPoint>");
  assert.equal(nestedParamView.inputParamTree[1]?.paramName, "deviceId");
  assert.equal(nestedParamView.inputParamTree[1]?.paramType, "STRING");
  assert.equal(nestedParamView.outputParamTree.length, 1);
  assert.equal(nestedParamView.outputParamTree[0]?.paramName, "result");
  assert.equal(nestedParamView.outputParamTree[0]?.paramType, "LIST");
  assert.equal(nestedParamView.outputParamTree[0]?.fields?.[0]?.paramType, "STRING");
  assert.equal(nestedParamView.outputParamTree[0]?.fields?.[1]?.paramType, "DOUBLE");
  assert.equal(nestedParamView.inputRows.length, 3);
  assert.equal(nestedParamView.outputRows.length, 2);

  const treeView = mapOntologyActionInfoToViewState({
    id: 11,
    actionApi: "tree.demo",
    displayName: "行为树演示",
    description: "",
    ontologyUniqIdentifier: "onto-1",
    createTime: "2026-11-09 10:58:12",
    categoryId: 14,
    status: 2,
    actionKind: "TREE",
    subjectType: null,
    operation: null,
    storageGroup: null,
    functionApi: null,
    functionDescription: null,
    outputMode: null,
    linkMapping: null,
    mappingIns: [],
    functionParams: [],
  });
  assert.equal(treeView.actionKindLabel, "行为树");
  assert.equal(treeView.createTime, "2026-11-09 10:58:12");

  const edgeView = mapOntologyActionInfoToViewState({
    id: 10,
    actionApi: "act.link.demo",
    displayName: "",
    description: "",
    ontologyUniqIdentifier: "onto-2",
    categoryId: 1,
    status: 1,
    actionKind: "BASE",
    subjectType: "LINK",
    operation: "UPDATE",
    storageGroup: null,
    functionApi: null,
    functionDescription: null,
    outputMode: null,
    linkMapping: {
      ontologyLinkUniqIdentifier: "link-2",
      targetStatus: "ENABLE",
    },
    mappingIns: [
      { category: "INPUT", sourceType: "PROPERTY" },
      { category: "INPUT", sourceType: "FIXED" },
      { category: "INPUT", sourceType: "EXTERNAL" },
      { category: "INPUT", sourceType: "OBJECT", propertyUniqueIdentifier: "obj-1" },
      { category: "INPUT", sourceType: "LIST", propertyUniqueIdentifier: "list-1" },
      { category: "INPUT", propertyUniqueIdentifier: "only-prop" },
      { category: "INPUT", sourceConfig: "raw-config" },
      { category: "INPUT" },
      {
        category: "OUTPUT",
        outputMode: "WRITE_PROPERTY",
        functionParamExpression: "$.data.x",
        propertyUniqueIdentifier: "out-prop",
        propertyDisplayName: "写出属性",
      },
      { category: "OUTPUT" },
    ],
    functionParams: null,
  });
  assert.equal(edgeView.displayName, "act.link.demo");
  assert.equal(edgeView.subjectTypeLabel, "关系实例");
  assert.equal(edgeView.operationLabel, "修改");
  assert.equal(edgeView.linkTargetStatus, "ENABLE");
  assert.equal(edgeView.inputRows.length, 8);
  assert.equal(edgeView.outputRows.length, 2);
  assert.equal(edgeView.inputRows[0]?.bindSummary, "—");
  assert.equal(edgeView.inputRows[1]?.bindSummary, "固定值");
  assert.equal(edgeView.inputRows[2]?.bindSummary, "—");
  assert.match(edgeView.inputRows[3]?.bindSummary ?? "", /对象 obj-1/);
  assert.match(edgeView.inputRows[4]?.bindSummary ?? "", /列表 list-1/);
  assert.match(edgeView.inputRows[5]?.bindSummary ?? "", /属性 only-prop/);
  assert.equal(edgeView.inputRows[6]?.bindSummary, "raw-config");
  assert.equal(edgeView.inputRows[7]?.bindSummary, "—");
  assert.equal(edgeView.outputRows[0]?.bindSummary, "写回属性 写出属性");
  assert.doesNotMatch(edgeView.outputRows[0]?.bindSummary ?? "", /\$\.data\.x/);
  assert.equal(edgeView.outputRows[1]?.bindSummary, "仅返回结果");
});

test("space behavior category form validates parent and name before submit", () => {
  const source = readSource("../src/views/SpaceBehaviorWorkspace/components/BehaviorCategoryFormDialog.vue");
  const pageSource = readSource("../src/views/SpaceBehaviorWorkspace/index.vue");
  const workspaceSource = readSource("../src/views/SpaceBehaviorWorkspace/composables/useSpaceBehaviorWorkspace.ts");
  const typeSource = readSource("../src/types/apis/updateActionCategoryType.ts");
  assert.match(source, /el-tree-select/);
  assert.match(source, /:error="nameError"/);
  assert.match(source, /:error="parentError"/);
  assert.match(source, /nameError\.value = "请输入分类名称"/);
  assert.match(source, /parentError\.value = "请选择父分类"/);
  assert.match(source, /emit\("submit", trimmed, nextParentId\)/);
  assert.match(pageSource, /buildCategoryParentTree/);
  assert.match(pageSource, /findSpaceBehaviorCategoryParentId/);
  assert.match(pageSource, /renameBehaviorCategory\(categoryActionId\.value, name, parentId\)/);
  assert.match(workspaceSource, /parentId: numericParentId/);
  assert.match(typeSource, /parentId\?: number/);
});

test("space behavior status dialog submits change directly without confirm step", () => {
  const dialogSource = readSource("../src/views/SpaceBehaviorWorkspace/components/BehaviorStatusDialog.vue");
  assert.match(dialogSource, /title="行为状态管理"/);
  assert.match(dialogSource, /width="480px"/);
  assert.match(dialogSource, /目标操作/);
  assert.match(dialogSource, /submitStatusChange">确认变更</);
  assert.match(dialogSource, /reason: ""/);
  assert.doesNotMatch(dialogSource, /openConfirmStep/);
  assert.doesNotMatch(dialogSource, /上一步/);
  assert.doesNotMatch(dialogSource, /step === ['"]form['"]/);
  assert.doesNotMatch(dialogSource, /对象行为状态管理/);
  assert.doesNotMatch(dialogSource, /下一步：/);
  assert.doesNotMatch(dialogSource, /label="操作原因"/);
  assert.doesNotMatch(dialogSource, /引用检查/);
  assert.doesNotMatch(dialogSource, /重新检查/);
  assert.doesNotMatch(dialogSource, /Mockup 生命周期/);
  assert.doesNotMatch(dialogSource, /behavior-status-dialog__header/);
});

test("space behavior edit and status dialogs stay open despite reactive clone and dropdown click-through", () => {
  const formSource = readSource("../src/views/SpaceBehaviorWorkspace/components/BehaviorFormDialog.vue");
  const statusSource = readSource("../src/views/SpaceBehaviorWorkspace/components/BehaviorStatusDialog.vue");
  const deleteSource = readSource("../src/views/SpaceBehaviorWorkspace/components/BehaviorDeleteDialog.vue");
  const listSource = readSource("../src/views/SpaceBehaviorWorkspace/components/BehaviorListPanel.vue");

  assert.doesNotMatch(formSource, /structuredClone\(props\.behavior/);
  assert.match(formSource, /@update:model-value="emit\('update:modelValue', \$event\)"/);
  assert.match(statusSource, /:close-on-click-modal="false"/);
  assert.match(statusSource, /@update:model-value="emit\('update:modelValue', \$event\)"/);
  assert.match(deleteSource, /:close-on-click-modal="false"/);
  assert.match(listSource, /nextTick/);
  assert.match(listSource, /void nextTick/);
});

test("space behavior published status opens edit as readonly and still blocks delete", () => {
  const listSource = readSource("../src/views/SpaceBehaviorWorkspace/components/BehaviorListPanel.vue");
  const pageSource = readSource("../src/views/SpaceBehaviorWorkspace/index.vue");
  const formSource = readSource("../src/views/SpaceBehaviorWorkspace/components/BehaviorFormDialog.vue");
  assert.match(listSource, /function canMutateBehavior/);
  assert.match(listSource, /item\.status !== ["']published["']/);
  assert.match(listSource, /@click="emit\('edit', asBehavior\(row\)\)"/);
  assert.doesNotMatch(listSource, /:disabled="!canMutateBehavior\(asBehavior\(row\)\)" @click="emit\('edit'/);
  assert.match(listSource, /command="delete" :disabled="!canMutateBehavior\(asBehavior\(row\)\)"/);
  assert.doesNotMatch(pageSource, /已发布行为不可编辑/);
  assert.match(pageSource, /已发布行为不可删除/);
  assert.match(pageSource, /function openBehaviorEdit/);
  assert.match(pageSource, /behaviorFormVisible\.value = true/);
  assert.match(formSource, /status === ["']published["'] \|\| props\.behavior\?\.status === ["']disabled["']/);
  assert.match(formSource, /查看行为/);
  assert.match(formSource, /readonly \? "关闭" : "取消"/);
  assert.match(formSource, /v-else-if="!readonly"/);
});

test("space behavior operator selection writes operator id and name without structuredClone", () => {
  const formSource = readSource("../src/views/SpaceBehaviorWorkspace/components/BehaviorFormDialog.vue");
  const applyBlock = formSource.match(/function applySelectedOperator\(operatorId: string\): void \{[\s\S]*?\n\}/)?.[0] ?? "";

  assert.match(applyBlock, /functionOperatorId\.value = operator\.id/);
  assert.match(applyBlock, /functionOperatorName\.value = operator\.name/);
  assert.doesNotMatch(applyBlock, /inputParameters/);
  assert.doesNotMatch(formSource, /structuredClone\(/);
});

test("space behavior parameter flatten treats missing children as leaf rows", () => {
  const rows = flattenSpaceBehaviorParameterRows([
    {
      id: "attributes",
      name: "attributes",
      path: "attributes",
      type: "object",
      required: true,
      description: "对象属性",
      sourceLabel: "对象属性",
      bindLabel: "对象 / 属性",
      configured: true,
    },
  ]);
  assert.equal(rows.length, 1);
  assert.equal(rows[0]?.isGroup, false);
});

test("application function detail params flatten nested object fields for input and output", () => {
  assert.equal(mapFunctionParamTypeLabel("OBJECT"), "对象");
  assert.equal(mapFunctionParamTypeLabel("MAP"), "对象");
  assert.equal(mapFunctionParamTypeLabel("LIST"), "列表");
  assert.equal(mapFunctionParamTypeLabel("ARRAY"), "列表");
  assert.equal(mapFunctionParamTypeLabel("STRING"), "字符串");
  assert.equal(mapFunctionParamTypeLabel("INTEGER"), "整数");
  assert.equal(mapFunctionParamTypeLabel("INT"), "整数");
  assert.equal(mapFunctionParamTypeLabel("LONG"), "整数");
  assert.equal(mapFunctionParamTypeLabel("DOUBLE"), "数值");
  assert.equal(mapFunctionParamTypeLabel("FLOAT"), "数值");
  assert.equal(mapFunctionParamTypeLabel("NUMBER"), "数值");
  assert.equal(mapFunctionParamTypeLabel("DECIMAL"), "数值");
  assert.equal(mapFunctionParamTypeLabel("BOOLEAN"), "布尔");
  assert.equal(mapFunctionParamTypeLabel("BOOL"), "布尔");
  assert.equal(mapFunctionParamTypeLabel("CUSTOM"), "CUSTOM");
  assert.equal(mapFunctionParamTypeLabel(""), "未知");
  assert.equal(mapFunctionParamTypeLabel("   "), "未知");

  const params = [
    {
      paramId: 11,
      paramName: "pos",
      paramType: "OBJECT",
      category: "INPUT",
      paramOrder: 2,
      fields: [
        {
          paramName: "longitude",
          paramType: "DOUBLE",
          category: "INPUT",
          paramOrder: 1,
        },
        {
          paramName: "latitude",
          paramType: "DOUBLE",
          category: "INPUT",
          paramOrder: 0,
        },
        {
          paramName: "",
          paramType: "STRING",
          category: "INPUT",
          paramOrder: 3,
        },
      ],
    },
    {
      paramId: 10,
      paramName: "name",
      paramType: "STRING",
      category: "INPUT",
      paramOrder: 1,
    },
    {
      paramName: "skipped",
      paramType: "STRING",
      category: "OTHER",
      paramOrder: 9,
    },
    {
      paramName: "unordered",
      paramType: "BOOL",
      category: "input",
    },
    {
      paramId: 20,
      paramName: "result",
      paramType: "MAP",
      category: "OUTPUT",
      paramOrder: 1,
      fields: [
        {
          paramName: "code",
          paramType: "INTEGER",
          category: "OUTPUT",
          paramOrder: 1,
        },
        {
          paramName: "tags",
          paramType: "LIST",
          category: "OUTPUT",
          paramOrder: 2,
        },
      ],
    },
  ];

  const inputRows = flattenApplicationFunctionInputRows(params);
  assert.deepEqual(
    inputRows.map((row) => ({
      fullPath: row.fullPath,
      paramPath: row.paramPath,
      depth: row.depth,
      functionParamId: row.functionParamId,
      typeLabel: row.typeLabel,
      hasChildren: row.hasChildren,
    })),
    [
      {
        fullPath: "name",
        paramPath: "",
        depth: 0,
        functionParamId: 10,
        typeLabel: "字符串",
        hasChildren: false,
      },
      {
        fullPath: "pos",
        paramPath: "",
        depth: 0,
        functionParamId: 11,
        typeLabel: "对象",
        hasChildren: true,
      },
      {
        fullPath: "pos.latitude",
        paramPath: "pos.latitude",
        depth: 1,
        functionParamId: 11,
        typeLabel: "数值",
        hasChildren: false,
      },
      {
        fullPath: "pos.longitude",
        paramPath: "pos.longitude",
        depth: 1,
        functionParamId: 11,
        typeLabel: "数值",
        hasChildren: false,
      },
      {
        fullPath: "unordered",
        paramPath: "",
        depth: 0,
        functionParamId: null,
        typeLabel: "布尔",
        hasChildren: false,
      },
    ],
  );

  const outputRows = flattenApplicationFunctionOutputRows(params);
  assert.equal(outputRows.length, 3);
  assert.equal(outputRows[0]?.fullPath, "result");
  assert.equal(outputRows[0]?.typeLabel, "对象");
  assert.equal(outputRows[0]?.isObject, true);
  assert.equal(outputRows[1]?.fullPath, "result.code");
  assert.equal(outputRows[1]?.functionParamId, 20);
  assert.equal(outputRows[1]?.typeLabel, "整数");
  assert.equal(outputRows[1]?.depth, 1);
  assert.equal(outputRows[2]?.fullPath, "result.tags");
  assert.equal(outputRows[2]?.typeLabel, "列表");
  assert.equal(flattenApplicationFunctionInputRows([]).length, 0);
});

test("space behavior mock filters by category and supports local create", () => {
  const data = querySpaceBehaviorWorkspaceMock("behavior-test-space");
  assert.ok(data.categoryTree.length > 0);
  assert.ok(data.behaviors.length > 0);
  assert.equal(data.categoryTree[0]?.label, "基础操作");
  assert.equal(data.behaviors[0]?.displayName, "新增对象行为");
  assert.equal(data.behaviors[0]?.executionPeriod, "—");
  assert.doesNotMatch(JSON.stringify(data), /æ|å|ç|Â|â/);
  const childId = data.categoryTree[0]?.children[0]?.id ?? "";
  assert.ok(childId);
  const filtered = filterSpaceBehaviorsByCategory(data.behaviors, data.categoryTree, childId);
  assert.ok(filtered.length > 0);
  assert.ok(filtered.every((item) => item.categoryId === childId || data.categoryTree[0]?.children.some((node) => node.id === item.categoryId)));

  const created = createSpaceBehaviorMock("behavior-test-space", {
    displayName: "单元测试行为",
    behaviorApiName: "act.test.create",
    kind: "basic",
    valueType: "attributeValue",
    functionOperatorId: "operator-create-cvn",
    functionOperatorName: "新增福特级航空母舰(CVN)基础操作",
    functionOperatorVersion: "",
    description: "测试创建",
    categoryId: childId || ROOT_SPACE_BEHAVIOR_CATEGORY_ID,
    status: "draft",
    basicAction: "create",
    ontologyIdentifier: "ontology-test-1",
    operatorParamBindings: {},
    operatorParamIds: {},
    selectedPropertyIds: ["prop-1"],
    selectedPropertyValues: { "prop-1": "demo" },
    selectedPropertyApiNames: { "prop-1": "hull" },
    storageGroup: "test",
    selectedRelationId: "",
    relationTargetStatus: "",
    relationVisibilityWindows: [],
    ...EMPTY_APPLICATION_DRAFT_FIELDS,
  });
  assert.equal(created.displayName, "单元测试行为");
  assert.equal(created.objectName.length > 0, true);
  const afterCreate = querySpaceBehaviorWorkspaceMock("behavior-test-space");
  assert.ok(afterCreate.behaviors.some((item) => item.id === created.id));
});

test("space behavior flattens propertyInfos from the attribute category tree", () => {
  const rows = flattenPropertyInfosFromCategoryTree({
    categoryId: 1,
    name: "全部属性",
    children: [
      {
        categoryId: 3,
        name: "标识信息",
        propertyInfos: [
          { uniqueIdentifier: "p1", displayName: "舷号", propertyType: "string", storageGroup: "test" },
          { uniqueIdentifier: "p2", displayName: "舰名", propertyType: "string", storageGroup: "test" },
        ],
      },
      {
        categoryId: 2,
        name: "物理特征",
        propertyInfos: [
          { uniqueIdentifier: "p2", displayName: "舰名-重复", propertyType: "string", storageGroup: "test" },
          { uniqueIdentifier: "p3", displayName: "全长", propertyType: "number", storageGroup: "main" },
        ],
        children: [{ categoryId: 4, name: "尺度" }],
      },
    ],
  });
  assert.equal(rows.length, 3);
  assert.deepEqual(
    rows.map((item) => item.uniqueIdentifier),
    ["p1", "p2", "p3"],
  );
  assert.equal(flattenPropertyInfosFromCategoryTree(null).length, 0);
});

test("space behavior builds property-value createAction params for create update and delete", () => {
  const baseDraft = {
    displayName: "武器行-新增",
    behaviorApiName: "act.pv.weapon.add",
    kind: "basic",
    valueType: "attributeValue",
    functionOperatorId: "",
    functionOperatorName: "",
    functionOperatorVersion: "",
    description: "desc",
    categoryId: "14",
    status: "draft",
    basicAction: "create",
    ontologyIdentifier: "onto-1",
    operatorParamBindings: {},
    operatorParamIds: {},
    selectedPropertyIds: ["p1", "p2"],
    selectedPropertyValues: { p1: "120.5", p2: "" },
    selectedPropertyApiNames: { p1: "w_range", p2: "w_name" },
    storageGroup: "weapon",
    selectedRelationId: "",
    relationTargetStatus: "",
    relationVisibilityWindows: [],
    ...EMPTY_APPLICATION_DRAFT_FIELDS,
  };
  assert.equal(isPropertyValueActionCreateDraft(baseDraft), true);
  const created = buildPropertyValueCreateActionParams(baseDraft);
  assert.equal("error" in created, false);
  if (!("error" in created)) {
    assert.equal(created.actionKind, "BASE");
    assert.equal(created.subjectType, "PROPERTY_VALUE");
    assert.equal(created.operation, "CREATE");
    assert.equal(created.categoryId, 14);
    assert.equal(created.mappingIns.length, 2);
    assert.equal(created.mappingIns[0]?.sourceType, "EXTERNAL");
    assert.equal("sourceConfig" in (created.mappingIns[0] ?? {}), false);
    assert.equal(created.mappingIns[0]?.parameterName, "w_range");
    assert.equal(created.mappingIns[1]?.sourceType, "EXTERNAL");
    assert.equal("sourceConfig" in (created.mappingIns[1] ?? {}), false);
  }

  const updated = buildPropertyValueCreateActionParams({ ...baseDraft, basicAction: "update", description: "  " });
  assert.equal("error" in updated, false);
  if (!("error" in updated)) {
    assert.equal(updated.operation, "UPDATE");
    assert.equal(updated.mappingIns[0]?.sourceType, "EXTERNAL");
    assert.equal("sourceConfig" in (updated.mappingIns[0] ?? {}), false);
    assert.equal("description" in updated, false);
  }

  const deleted = buildPropertyValueCreateActionParams({ ...baseDraft, basicAction: "delete", behaviorApiName: "act.pv.weapon.del" });
  assert.equal("error" in deleted, false);
  if (!("error" in deleted)) {
    assert.equal(deleted.operation, "DELETE");
    assert.deepEqual(Object.keys(deleted.mappingIns[0] ?? {}).sort(), ["ontologyUniqueIdentifier", "propertyUniqueIdentifier"]);
  }

  assert.equal(isPropertyValueActionCreateDraft({ ...baseDraft, kind: "application" }), false);
  assert.equal(isPropertyValueActionCreateDraft({ ...baseDraft, valueType: "relationInstance" }), false);
  assert.equal(isPropertyValueActionCreateDraft({ ...baseDraft, basicAction: "query" }), false);

  assert.equal("error" in buildPropertyValueCreateActionParams({ ...baseDraft, categoryId: "behavior-root" }), true);
  const withoutObject = buildPropertyValueCreateActionParams({
    ...baseDraft,
    ontologyIdentifier: "  ",
    selectedPropertyIds: [],
    storageGroup: "",
  });
  assert.equal("error" in withoutObject, false);
  if (!("error" in withoutObject)) {
    assert.equal("ontologyIdentifier" in withoutObject, false);
    assert.equal("storageGroup" in withoutObject, false);
    assert.equal("mappingIns" in withoutObject, false);
  }
  assert.equal("error" in buildPropertyValueCreateActionParams({ ...baseDraft, behaviorApiName: "" }), true);
  assert.equal("error" in buildPropertyValueCreateActionParams({ ...baseDraft, displayName: " " }), true);
  assert.equal("error" in buildPropertyValueCreateActionParams({ ...baseDraft, basicAction: "query" }), true);

  const withoutApiName = buildPropertyValueCreateActionParams({
    ...baseDraft,
    selectedPropertyApiNames: { p1: "  ", p2: "" },
  });
  assert.equal("error" in withoutApiName, false);
  if (!("error" in withoutApiName)) {
    assert.equal("parameterName" in (withoutApiName.mappingIns[0] ?? {}), false);
  }
});

test("space behavior builds link createAction params for create update and delete", () => {
  const baseDraft = {
    displayName: "搭载关系-新增",
    behaviorApiName: "act.lk.carry.create",
    kind: "basic",
    valueType: "relationInstance",
    functionOperatorId: "",
    functionOperatorName: "",
    functionOperatorVersion: "",
    description: "desc",
    categoryId: "14",
    status: "draft",
    basicAction: "create",
    ontologyIdentifier: "onto-from",
    operatorParamBindings: {},
    operatorParamIds: {},
    selectedPropertyIds: [],
    selectedPropertyValues: {},
    selectedPropertyApiNames: {},
    storageGroup: "",
    selectedRelationId: "link-1",
    relationTargetStatus: "ENABLE",
    relationVisibilityWindows: [{ startTime: 1767225600000, endTime: 1798761599000 }],
    ...EMPTY_APPLICATION_DRAFT_FIELDS,
  };
  assert.equal(isLinkActionCreateDraft(baseDraft), true);
  assert.equal(isPropertyValueActionCreateDraft(baseDraft), false);

  const created = buildLinkCreateActionParams(baseDraft);
  assert.equal("error" in created, false);
  if (!("error" in created)) {
    assert.equal(created.subjectType, "LINK");
    assert.equal(created.operation, "CREATE");
    assert.equal(created.ontologyIdentifier, "onto-from");
    assert.equal("storageGroup" in created, false);
    assert.equal("mappingIns" in created, false);
    assert.deepEqual(created.linkMapping, {
      ontologyLinkUniqIdentifier: "link-1",
      targetStatus: "ENABLE",
      visibilityWindows: [{ startTime: 1767225600000, endTime: 1798761599000 }],
    });
  }

  const createdDisable = buildLinkCreateActionParams({
    ...baseDraft,
    relationTargetStatus: "DISABLE",
  });
  assert.equal("error" in createdDisable, false);
  if (!("error" in createdDisable)) {
    assert.equal(createdDisable.linkMapping?.targetStatus, "DISABLE");
  }
  assert.equal("error" in buildLinkCreateActionParams({ ...baseDraft, relationTargetStatus: "DELETE" }), true);

  const updated = buildLinkCreateActionParams({
    ...baseDraft,
    basicAction: "update",
    relationTargetStatus: "ENABLE",
    relationVisibilityWindows: [],
    description: "  ",
  });
  assert.equal("error" in updated, false);
  if (!("error" in updated)) {
    assert.equal(updated.operation, "UPDATE");
    assert.deepEqual(updated.linkMapping, {
      ontologyLinkUniqIdentifier: "link-1",
      targetStatus: "ENABLE",
    });
    assert.equal("visibilityWindows" in (updated.linkMapping ?? {}), false);
  }
  assert.equal(
    "error" in
      buildLinkCreateActionParams({
        ...baseDraft,
        basicAction: "update",
        relationTargetStatus: "DELETE",
        relationVisibilityWindows: [],
      }),
    true,
  );

  const updatedDisable = buildLinkCreateActionParams({
    ...baseDraft,
    basicAction: "update",
    relationTargetStatus: "DISABLE",
    relationVisibilityWindows: [],
  });
  assert.equal("error" in updatedDisable, false);
  if (!("error" in updatedDisable)) {
    assert.equal(updatedDisable.linkMapping?.targetStatus, "DISABLE");
  }

  const updatedWithWindows = buildLinkCreateActionParams({
    ...baseDraft,
    basicAction: "update",
    relationTargetStatus: "ENABLE",
  });
  assert.equal("error" in updatedWithWindows, false);
  if (!("error" in updatedWithWindows)) {
    assert.equal(updatedWithWindows.linkMapping?.visibilityWindows?.length, 1);
  }

  const deleted = buildLinkCreateActionParams({
    ...baseDraft,
    basicAction: "delete",
    behaviorApiName: "act.lk.carry.delete",
    relationTargetStatus: "",
    relationVisibilityWindows: [{ startTime: 1, endTime: 2 }],
  });
  assert.equal("error" in deleted, false);
  if (!("error" in deleted)) {
    assert.equal(deleted.operation, "DELETE");
    assert.deepEqual(deleted.linkMapping, { ontologyLinkUniqIdentifier: "link-1" });
  }

  assert.equal(isLinkActionCreateDraft({ ...baseDraft, valueType: "attributeValue" }), false);
  const withoutRelation = buildLinkCreateActionParams({
    ...baseDraft,
    selectedRelationId: " ",
    ontologyIdentifier: "",
    relationTargetStatus: "",
    relationVisibilityWindows: [],
  });
  assert.equal("error" in withoutRelation, false);
  if (!("error" in withoutRelation)) {
    assert.equal("linkMapping" in withoutRelation, false);
    assert.equal("ontologyIdentifier" in withoutRelation, false);
    assert.equal(withoutRelation.subjectType, "LINK");
    assert.equal(withoutRelation.operation, "CREATE");
  }
  assert.equal("error" in buildLinkCreateActionParams({ ...baseDraft, relationTargetStatus: "" }), true);
  assert.equal("error" in buildLinkCreateActionParams({ ...baseDraft, relationVisibilityWindows: [] }), true);
  assert.equal("error" in buildLinkCreateActionParams({ ...baseDraft, basicAction: "update", relationTargetStatus: "" }), true);
});

test("space behavior lists relation target status options by basic action", async () => {
  const { listSpaceBehaviorRelationTargetStatusOptions } = await import("../src/types/pages/ontologySpaceBehaviorType.ts");
  assert.deepEqual(
    listSpaceBehaviorRelationTargetStatusOptions("create").map((item) => item.value),
    ["ENABLE", "DISABLE"],
  );
  assert.deepEqual(
    listSpaceBehaviorRelationTargetStatusOptions("update").map((item) => item.value),
    ["ENABLE", "DISABLE"],
  );
  assert.deepEqual(listSpaceBehaviorRelationTargetStatusOptions("delete"), []);
});

test("space behavior maps action info detail into edit form state", () => {
  const propertyState = mapOntologyActionInfoToFormState({
    id: 1,
    actionApi: "act.pv.weapon.add",
    displayName: "武器行-新增",
    description: "desc",
    ontologyUniqIdentifier: "onto-1",
    categoryId: 14,
    status: 1,
    actionKind: "BASE",
    subjectType: "PROPERTY_VALUE",
    operation: "CREATE",
    storageGroup: "weapon",
    functionApi: null,
    functionDescription: null,
    outputMode: null,
    linkMapping: null,
    mappingIns: [
      {
        propertyUniqueIdentifier: "p1",
        ontologyUniqueIdentifier: "onto-1",
        parameterName: "w_range",
        sourceType: "FIXED",
        sourceConfig: "120.5",
      },
    ],
    functionParams: [],
  });
  assert.equal(propertyState.valueType, "attributeValue");
  assert.equal(propertyState.basicAction, "create");
  assert.equal(propertyState.ontologyIdentifier, "onto-1");
  assert.deepEqual(propertyState.selectedPropertyIds, ["p1"]);
  assert.equal(propertyState.selectedPropertyValues.p1, "120.5");
  assert.equal(propertyState.selectedPropertyApiNames.p1, "w_range");
  assert.equal(propertyState.unsupportedEditReason, "");

  const linkState = mapOntologyActionInfoToFormState({
    id: 2,
    actionApi: "act.lk.carry.create",
    displayName: "搭载关系",
    description: "",
    ontologyUniqIdentifier: "onto-from",
    categoryId: 14,
    status: 1,
    actionKind: "BASE",
    subjectType: "LINK",
    operation: "UPDATE",
    storageGroup: null,
    functionApi: null,
    functionDescription: null,
    outputMode: null,
    linkMapping: {
      ontologyLinkUniqIdentifier: "link-1",
      targetStatus: "ENABLE",
      visibilityWindows: [{ startTime: 10, endTime: 20 }],
    },
    mappingIns: [],
    functionParams: [],
  });
  assert.equal(linkState.valueType, "relationInstance");
  assert.equal(linkState.basicAction, "update");
  assert.equal(linkState.selectedRelationId, "link-1");
  assert.equal(linkState.relationTargetStatus, "ENABLE");
  assert.deepEqual(linkState.relationVisibilityWindows, [{ startTime: 10, endTime: 20 }]);

  const linkIsoWindowsState = mapOntologyActionInfoToFormState({
    id: 22,
    actionApi: "act.lk.strike.update",
    displayName: "打击关系",
    description: "",
    ontologyUniqIdentifier: "onto-from",
    categoryId: 14,
    status: 1,
    actionKind: "BASE",
    subjectType: "LINK",
    operation: "UPDATE",
    storageGroup: null,
    functionApi: null,
    functionDescription: null,
    outputMode: null,
    linkMapping: {
      ontologyLinkUniqIdentifier: "link-iso",
      targetStatus: "ENABLE",
      visibilityWindows: [
        {
          startTime: "2026-11-08T16:00:00.000+00:00",
          endTime: "2026-11-09T16:00:00.000+00:00",
        },
        {
          startTime: "2026-12-13T16:00:00.000+00:00",
          endTime: "2026-12-14T16:00:00.000+00:00",
        },
      ],
    },
    mappingIns: [],
    functionParams: [],
  });
  assert.equal(linkIsoWindowsState.selectedRelationId, "link-iso");
  assert.deepEqual(linkIsoWindowsState.relationVisibilityWindows, [
    {
      startTime: Date.parse("2026-11-08T16:00:00.000+00:00"),
      endTime: Date.parse("2026-11-09T16:00:00.000+00:00"),
    },
    {
      startTime: Date.parse("2026-12-13T16:00:00.000+00:00"),
      endTime: Date.parse("2026-12-14T16:00:00.000+00:00"),
    },
  ]);
  assert.match(readSource("../src/types/apis/getOntologyActionInfoType.ts"), /GetOntologyActionInfoVisibilityWindow/);
  assert.match(readSource("../src/types/apis/getOntologyActionInfoType.ts"), /startTime: number \| string/);
  assert.match(readSource("../src/views/SpaceBehaviorWorkspace/utils/mapOntologyActionInfoToFormState.ts"), /parseVisibilityWindowTimestamp/);
  assert.match(readSource("../src/views/SpaceBehaviorWorkspace/utils/mapOntologyActionInfoToFormState.ts"), /Date\.parse/);
  assert.match(readSource("../src/views/SpaceBehaviorWorkspace/components/BehaviorFormDialog.vue"), /Date\.parse\(trimmed\)/);

  const linkDisableState = mapOntologyActionInfoToFormState({
    id: 21,
    actionApi: "act.lk.carry.disable",
    displayName: "搭载关系-disable",
    description: "",
    ontologyUniqIdentifier: "onto-from",
    categoryId: 14,
    status: 1,
    actionKind: "BASE",
    subjectType: "LINK",
    operation: "CREATE",
    storageGroup: null,
    functionApi: null,
    functionDescription: null,
    outputMode: null,
    linkMapping: {
      ontologyLinkUniqIdentifier: "link-2",
      targetStatus: "DISABLE",
      visibilityWindows: [],
    },
    mappingIns: [],
    functionParams: [],
  });
  assert.equal(linkDisableState.relationTargetStatus, "DISABLE");

  const linkUnknownStatus = mapOntologyActionInfoToFormState({
    id: 22,
    actionApi: "act.lk.carry.unknown",
    displayName: "搭载关系-unknown",
    description: "",
    ontologyUniqIdentifier: "onto-from",
    categoryId: 14,
    status: 1,
    actionKind: "BASE",
    subjectType: "LINK",
    operation: "UPDATE",
    storageGroup: null,
    functionApi: null,
    functionDescription: null,
    outputMode: null,
    linkMapping: {
      ontologyLinkUniqIdentifier: "link-3",
      targetStatus: "UNKNOWN",
      visibilityWindows: null,
    },
    mappingIns: [],
    functionParams: [],
  });
  assert.equal(linkUnknownStatus.relationTargetStatus, "");

  const operatorState = mapOntologyActionInfoToFormState({
    id: 3,
    actionApi: "count_active_satellite",
    displayName: "统计在轨卫星数量",
    description: "基础函数",
    ontologyUniqIdentifier: "",
    categoryId: 12,
    status: 2,
    actionKind: "BASE",
    subjectType: "BASIC_FUNCTION",
    operation: null,
    storageGroup: null,
    functionApi: null,
    functionDescription: null,
    outputMode: null,
    linkMapping: null,
    mappingIns: [],
    functionParams: [],
    basicFunction: {
      ontologyIdentifiers: ["onto-sat"],
      mode: "AGGREGATE",
      aggFunc: "COUNT",
      targetField: "orbit_type",
      filters: {
        logic: "AND",
        children: [{ type: "FILTER", filter: { propertyApiName: "status", op: "EQ", value: "on_orbit" } }],
      },
    },
  });
  assert.equal(operatorState.valueType, "basicFunctionOperator");
  assert.equal(operatorState.status, "draft");
  assert.equal(operatorState.unsupportedEditReason, "");
  assert.deepEqual(operatorState.ontologyIdentifiers, ["onto-sat"]);
  assert.equal(operatorState.basicFunctionAggFunc, "COUNT");
  assert.equal(operatorState.basicFunctionTargetField, "orbit_type");
  assert.match(operatorState.basicFunctionParameterConfig, /status/);

  const applicationState = mapOntologyActionInfoToFormState({
    id: 8,
    actionApi: "act.ap.obj.nested",
    displayName: "应用行为",
    description: "",
    ontologyUniqIdentifier: "onto-1",
    categoryId: 14,
    status: 1,
    actionKind: "APPLICATION",
    subjectType: null,
    operation: null,
    storageGroup: null,
    functionApi: "act.fn.obj",
    functionDescription: "OBJECT",
    outputMode: "RESULT_ONLY",
    linkMapping: {
      ontologyLinkUniqIdentifier: "link-1",
      ontologyLinkFunctionParamExpression: null,
      targetStatus: null,
      visibilityWindows: null,
    },
    mappingIns: [
      {
        functionParamId: 2298,
        parameterName: "lng",
        sourceType: "PROPERTY",
        sourceConfig: null,
        paramPath: "lng",
        propertyUniqueIdentifier: "prop-lng",
        ontologyUniqueIdentifier: "onto-from",
        category: "INPUT",
      },
      {
        functionParamId: 2300,
        parameterName: "sum",
        sourceType: null,
        sourceConfig: null,
        paramPath: null,
        propertyUniqueIdentifier: null,
        ontologyUniqueIdentifier: null,
        category: "OUTPUT",
        outputMode: "RESULT_ONLY",
      },
    ],
    functionParams: [
      {
        paramId: 2298,
        paramName: "pos",
        paramType: "OBJECT",
        category: "INPUT",
        paramOrder: 1,
      },
      {
        paramId: 2300,
        paramName: "sum",
        paramType: "DOUBLE",
        category: "OUTPUT",
        paramOrder: 1,
      },
    ],
  });
  assert.equal(applicationState.kind, "application");
  assert.equal(applicationState.unsupportedEditReason, "");
  assert.equal(applicationState.selectedRelationId, "link-1");
  const applicationMultiRelationState = mapOntologyActionInfoToFormState({
    id: 81,
    actionApi: "act.ap.multi.link",
    displayName: "应用行为多关系",
    description: "",
    ontologyUniqIdentifier: "",
    categoryId: 14,
    status: 1,
    actionKind: "APPLICATION",
    subjectType: null,
    operation: null,
    storageGroup: null,
    functionApi: "act.fn.obj",
    functionDescription: null,
    outputMode: null,
    linkMapping: {
      ontologyLinkUniqIdentifier: " id-uuu, id-qqq ,id-uuu, ",
    },
    mappingIns: [],
    functionParams: [],
  });
  assert.equal(applicationMultiRelationState.selectedRelationId, "id-uuu,id-qqq");
  const applicationLinkArrayState = mapOntologyActionInfoToFormState({
    id: 83,
    actionApi: "manyFormOutput",
    displayName: "多组输出",
    description: "",
    ontologyUniqIdentifier: "",
    categoryId: 12,
    status: 2,
    actionKind: "APPLICATION",
    subjectType: null,
    operation: null,
    storageGroup: null,
    functionApi: "order",
    functionDescription: null,
    outputMode: null,
    linkMapping: [
      {
        ontologyLinkUniqIdentifier: "id-uuu",
        ontologyLinkName: "uuu",
        ontologyNameFrom: "人员",
        ontologyNameTo: "人员_nofk",
      },
      {
        ontologyLinkUniqIdentifier: "id-qqq",
        ontologyLinkName: "1qqq",
        ontologyNameFrom: "人员",
        ontologyNameTo: "人员_idvarchar",
      },
    ],
    mappingIns: [
      {
        functionParamId: 10,
        category: "OUTPUT",
        parameterName: "order_amount",
        outputMode: "WRITE_PROPERTY",
        propertyUniqueIdentifier: "phone",
        ontologyUniqueIdentifier: "person",
        groupIndex: 0,
      },
      {
        functionParamId: 10,
        category: "OUTPUT",
        parameterName: "order_no",
        outputMode: "WRITE_PROPERTY",
        propertyUniqueIdentifier: "name",
        ontologyUniqueIdentifier: "person",
        groupIndex: 1,
      },
    ],
    functionParams: [],
  });
  assert.equal(applicationLinkArrayState.selectedRelationId, "id-uuu,id-qqq");
  assert.equal(applicationLinkArrayState.applicationBindingSeeds.filter((seed) => seed.category === "OUTPUT")[1]?.outputGroupIndex, 1);
  const applicationLinkArrayView = mapOntologyActionInfoToViewState({
    id: 83,
    actionApi: "manyFormOutput",
    displayName: "多组输出",
    description: "",
    ontologyUniqIdentifier: "",
    categoryId: 12,
    status: 2,
    actionKind: "APPLICATION",
    subjectType: null,
    operation: null,
    storageGroup: null,
    functionApi: "order",
    functionDescription: null,
    outputMode: null,
    linkMapping: [
      {
        ontologyLinkUniqIdentifier: "id-uuu",
        ontologyLinkName: "uuu",
        ontologyNameFrom: "人员",
        ontologyNameTo: "人员_nofk",
      },
      {
        ontologyLinkUniqIdentifier: "id-qqq",
        ontologyLinkName: "1qqq",
        ontologyNameFrom: "人员",
        ontologyNameTo: "人员_idvarchar",
      },
    ],
    mappingIns: [
      {
        functionParamId: 10,
        category: "OUTPUT",
        parameterName: "order_amount",
        outputMode: "WRITE_PROPERTY",
        groupIndex: 0,
      },
      {
        functionParamId: 10,
        category: "OUTPUT",
        parameterName: "order_no",
        outputMode: "WRITE_PROPERTY",
        groupIndex: 1,
      },
    ],
    functionParams: [],
  });
  assert.equal(applicationLinkArrayView.linkRelationId, "id-uuu,id-qqq");
  assert.equal(applicationLinkArrayView.linkRelationSummaries[0], "uuu：人员 → 人员_nofk");
  assert.equal(applicationLinkArrayView.linkRelationSummaries[1], "1qqq：人员 → 人员_idvarchar");
  assert.equal(applicationLinkArrayView.outputRows[1]?.groupIndex, 1);
  const linkCommaState = mapOntologyActionInfoToFormState({
    id: 82,
    actionApi: "act.lk.comma",
    displayName: "关系实例",
    description: "",
    ontologyUniqIdentifier: "onto-from",
    categoryId: 14,
    status: 1,
    actionKind: "BASE",
    subjectType: "LINK",
    operation: "CREATE",
    storageGroup: null,
    functionApi: null,
    functionDescription: null,
    outputMode: null,
    linkMapping: {
      ontologyLinkUniqIdentifier: " link-1,link-2 ",
    },
    mappingIns: [],
    functionParams: [],
  });
  assert.equal(linkCommaState.selectedRelationId, "link-1,link-2");
  assert.equal(applicationState.functionOperatorId, "act.fn.obj");
  assert.equal(applicationState.applicationBindingSeeds.length, 2);
  assert.equal(applicationState.applicationBindingSeeds[0]?.category, "INPUT");
  assert.equal(applicationState.applicationBindingSeeds[0]?.inputBinding?.sourceType, "PROPERTY");
  assert.equal(applicationState.applicationBindingSeeds[0]?.inputBinding?.propertyUniqueIdentifier, "prop-lng");
  assert.equal(applicationState.applicationBindingSeeds[1]?.category, "OUTPUT");
  assert.equal(applicationState.applicationBindingSeeds[1]?.outputBinding?.outputMode, "RESULT_ONLY");

  const matchedNestedInput = findApplicationParamRowForBindingSeed(
    [
      {
        rowKey: "INPUT:pos",
        functionParamId: 2298,
        paramName: "pos",
        paramPath: "",
        fullPath: "pos",
        paramType: "OBJECT",
        typeLabel: "对象",
        depth: 0,
        isObject: true,
        hasChildren: true,
      },
      {
        rowKey: "INPUT:pos.lng",
        functionParamId: 2298,
        paramName: "lng",
        paramPath: "pos.lng",
        fullPath: "pos.lng",
        paramType: "DOUBLE",
        typeLabel: "数值",
        depth: 1,
        isObject: false,
        hasChildren: false,
      },
    ],
    applicationState.applicationBindingSeeds[0],
  );
  assert.equal(matchedNestedInput?.rowKey, "INPUT:pos.lng");
  const appliedBindings = applyApplicationActionInfoBindings(
    applicationState.applicationBindingSeeds,
    [
      {
        rowKey: "INPUT:pos.lng",
        functionParamId: 2298,
        paramName: "lng",
        paramPath: "pos.lng",
        fullPath: "pos.lng",
        paramType: "DOUBLE",
        typeLabel: "数值",
        depth: 1,
        isObject: false,
        hasChildren: false,
      },
    ],
    [
      {
        rowKey: "OUTPUT:sum",
        functionParamId: 2300,
        paramName: "sum",
        paramPath: "",
        fullPath: "sum",
        paramType: "DOUBLE",
        typeLabel: "数值",
        depth: 0,
        isObject: false,
        hasChildren: false,
      },
    ],
  );
  assert.equal(appliedBindings.applicationInputBindings["INPUT:pos.lng"]?.propertyUniqueIdentifier, "prop-lng");
  assert.equal(appliedBindings.applicationOutputBindings["OUTPUT:sum"]?.outputMode, "RESULT_ONLY");

  const unsupportedSubject = mapOntologyActionInfoToFormState({
    id: 9,
    actionApi: "act.unknown",
    displayName: "未知主体",
    description: "",
    ontologyUniqIdentifier: "onto-1",
    categoryId: 14,
    status: 1,
    actionKind: "BASE",
    subjectType: "UNKNOWN_SUBJECT",
    operation: "CREATE",
    storageGroup: null,
    functionApi: null,
    functionDescription: null,
    outputMode: null,
    linkMapping: null,
    mappingIns: [],
    functionParams: [],
  });
  assert.match(unsupportedSubject.unsupportedEditReason, /暂不支持编辑保存/);

  const treeState = mapOntologyActionInfoToFormState({
    id: 95,
    actionApi: "tree",
    displayName: "tree",
    description: "行为树描述",
    ontologyUniqIdentifier: "48c5dada6b68431ba376d0c791f63f4d,ea512d439cd34c6ebbcde6b692261ab5",
    categoryId: 14,
    status: 2,
    actionKind: "TREE",
    subjectType: "",
    operation: "",
    storageGroup: null,
    functionApi: null,
    functionDescription: null,
    outputMode: null,
    linkMapping: null,
    mappingIns: [],
    functionParams: [],
  });
  assert.equal(treeState.kind, "behaviorTree");
  assert.equal(treeState.displayName, "tree");
  assert.equal(treeState.behaviorApiName, "tree");
  assert.equal(treeState.description, "行为树描述");
  assert.equal(treeState.categoryId, "14");
  assert.equal(treeState.status, "draft");
  assert.equal(treeState.unsupportedEditReason, "");

  const linkDeleteStatus = mapOntologyActionInfoToFormState({
    id: 23,
    actionApi: "act.lk.carry.delete-status",
    displayName: "",
    description: "",
    ontologyUniqIdentifier: "onto-from",
    categoryId: 14,
    status: 2,
    actionKind: "BASE",
    subjectType: "LINK",
    operation: "QUERY",
    storageGroup: null,
    functionApi: null,
    functionDescription: null,
    outputMode: null,
    linkMapping: {
      ontologyLinkUniqIdentifier: "link-4",
      targetStatus: "DELETE",
      visibilityWindows: [
        { startTime: "bad", endTime: 20 },
        { startTime: 1, endTime: 2 },
      ],
    },
    mappingIns: null,
    functionParams: [],
  });
  assert.equal(linkDeleteStatus.relationTargetStatus, "DELETE");
  assert.equal(linkDeleteStatus.basicAction, "query");
  assert.equal(linkDeleteStatus.status, "draft");
  assert.equal(linkDeleteStatus.displayName, "act.lk.carry.delete-status");
  assert.deepEqual(linkDeleteStatus.relationVisibilityWindows, [{ startTime: 1, endTime: 2 }]);

  const propertyEdge = mapOntologyActionInfoToFormState({
    id: 24,
    actionApi: "act.pv.edge",
    displayName: "属性边",
    description: "",
    ontologyUniqIdentifier: "onto-1",
    categoryId: 14,
    status: 1,
    actionKind: "BASE",
    subjectType: "PROPERTY_VALUE",
    operation: "DELETE",
    storageGroup: "g1",
    functionApi: null,
    functionDescription: null,
    outputMode: null,
    linkMapping: null,
    mappingIns: [
      { propertyUniqueIdentifier: "  ", parameterName: "skip", sourceConfig: "x" },
      { propertyUniqueIdentifier: "p2", parameterName: "  ", sourceConfig: 12 },
      { propertyUniqueIdentifier: "p3", parameterName: "named", sourceConfig: "ok" },
    ],
    functionParams: [],
  });
  assert.equal(propertyEdge.basicAction, "delete");
  assert.deepEqual(propertyEdge.selectedPropertyIds, ["p2", "p3"]);
  assert.equal(propertyEdge.selectedPropertyValues.p2, "");
  assert.equal(propertyEdge.selectedPropertyApiNames.p3, "named");
  assert.equal("p2" in propertyEdge.selectedPropertyApiNames, false);
});

test("space behavior builds basic-function createAction params for aggregate and query", () => {
  const baseDraft = {
    displayName: "统计在轨卫星数量",
    behaviorApiName: "count_active_satellite",
    kind: "basic",
    valueType: "basicFunctionOperator",
    functionOperatorId: "",
    functionOperatorName: "",
    functionOperatorVersion: "",
    description: "基础函数：聚合",
    categoryId: "12",
    status: "draft",
    basicAction: "create",
    ontologyIdentifier: "",
    operatorParamBindings: {},
    operatorParamIds: {},
    selectedPropertyIds: [],
    selectedPropertyValues: {},
    selectedPropertyApiNames: {},
    storageGroup: "",
    selectedRelationId: "",
    relationTargetStatus: "",
    relationVisibilityWindows: [],
    ...EMPTY_APPLICATION_DRAFT_FIELDS,
    ontologyIdentifiers: ["onto-sat"],
    basicFunctionAggFunc: "COUNT",
    basicFunctionTargetField: "orbit_type",
    basicFunctionSelectFields: [],
    basicFunctionParameterConfig: JSON.stringify({
      logic: "AND",
      children: [{ type: "FILTER", filter: { propertyApiName: "status", op: "EQ", valueType: "string", value: "on_orbit" } }],
    }),
  };
  assert.equal(isBasicOperatorActionCreateDraft(baseDraft), true);
  assert.equal(isPropertyValueActionCreateDraft(baseDraft), false);
  assert.equal(isLinkActionCreateDraft(baseDraft), false);

  const created = buildBasicOperatorCreateActionParams(baseDraft);
  assert.equal("error" in created, false);
  if (!("error" in created)) {
    assert.equal(created.actionKind, "BASE");
    assert.equal(created.subjectType, "BASIC_FUNCTION");
    assert.equal(created.categoryId, 12);
    assert.equal("ontologyIdentifier" in created, false);
    assert.equal("functionApi" in created, false);
    assert.equal("mappingIns" in created, false);
    assert.deepEqual(created.basicFunction, {
      ontologyIdentifiers: ["onto-sat"],
      mode: "AGGREGATE",
      aggFunc: "COUNT",
      targetField: "orbit_type",
      filters: {
        logic: "AND",
        children: [{ type: "FILTER", filter: { propertyApiName: "status", op: "EQ", value: "on_orbit" } }],
      },
    });
  }

  const queryDraft = buildBasicOperatorCreateActionParams({
    ...baseDraft,
    basicFunctionAggFunc: "",
    basicFunctionTargetField: "",
    basicFunctionSelectFields: ["name", "speed"],
    basicFunctionParameterConfig: "",
    description: "  ",
  });
  assert.equal("error" in queryDraft, false);
  if (!("error" in queryDraft)) {
    assert.equal(queryDraft.basicFunction.mode, "QUERY");
    assert.deepEqual(queryDraft.basicFunction.selectFields, ["name", "speed"]);
    assert.equal("aggFunc" in queryDraft.basicFunction, false);
    assert.equal("filters" in queryDraft.basicFunction, false);
    assert.equal("writeBack" in queryDraft.basicFunction, false);
    assert.equal("description" in queryDraft, false);
  }

  const queryWriteBack = buildBasicOperatorCreateActionParams({
    ...baseDraft,
    basicFunctionAggFunc: "",
    basicFunctionTargetField: "",
    basicFunctionSelectFields: ["name", "speed"],
    basicFunctionParameterConfig: "",
    basicFunctionWriteFields: {
      name: { ontologyUniqueIdentifier: "onto-target", propertyUniqueIdentifier: "prop-name", storageGroup: "track" },
      speed: { ontologyUniqueIdentifier: "onto-target", propertyUniqueIdentifier: "prop-speed", storageGroup: "track" },
    },
  });
  assert.equal("error" in queryWriteBack, false);
  if (!("error" in queryWriteBack)) {
    assert.deepEqual(queryWriteBack.basicFunction.writeBack, {
      targetOntologyIdentifier: "onto-target",
      targetStorageGroup: "track",
      bindings: [
        { sourceField: "name", targetPropertyIdentifier: "prop-name" },
        { sourceField: "speed", targetPropertyIdentifier: "prop-speed" },
      ],
    });
  }

  const aggregateWriteBack = buildBasicOperatorCreateActionParams({
    ...baseDraft,
    ontologyIdentifiers: ["onto-a", "onto-b"],
    basicFunctionMultiWriteField: {
      ontologyUniqueIdentifier: "onto-target",
      propertyUniqueIdentifier: "prop-main",
      storageGroup: "main",
    },
  });
  assert.equal("error" in aggregateWriteBack, false);
  if (!("error" in aggregateWriteBack)) {
    assert.deepEqual(aggregateWriteBack.basicFunction.writeBack, {
      targetOntologyIdentifier: "onto-target",
      bindings: [{ targetPropertyIdentifier: "prop-main" }],
    });
    assert.equal("targetStorageGroup" in aggregateWriteBack.basicFunction.writeBack, false);
  }

  const queryPartialWriteBack = buildBasicOperatorCreateActionParams({
    ...baseDraft,
    basicFunctionAggFunc: "",
    basicFunctionTargetField: "",
    basicFunctionSelectFields: ["name", "speed"],
    basicFunctionWriteFields: {
      name: { ontologyUniqueIdentifier: "onto-target", propertyUniqueIdentifier: "prop-name", storageGroup: "track" },
      speed: { ontologyUniqueIdentifier: "", propertyUniqueIdentifier: "", storageGroup: "" },
    },
  });
  assert.equal("error" in queryPartialWriteBack, false);
  if (!("error" in queryPartialWriteBack)) {
    assert.deepEqual(queryPartialWriteBack.basicFunction.writeBack, {
      targetOntologyIdentifier: "onto-target",
      targetStorageGroup: "track",
      bindings: [{ sourceField: "name", targetPropertyIdentifier: "prop-name" }],
    });
  }

  const queryIncompleteWriteBack = buildBasicOperatorCreateActionParams({
    ...baseDraft,
    basicFunctionAggFunc: "",
    basicFunctionTargetField: "",
    basicFunctionSelectFields: ["name", "speed"],
    basicFunctionWriteFields: {
      name: { ontologyUniqueIdentifier: "onto-target", propertyUniqueIdentifier: "", storageGroup: "" },
      speed: { ontologyUniqueIdentifier: "", propertyUniqueIdentifier: "prop-speed", storageGroup: "track" },
    },
  });
  assert.equal("error" in queryIncompleteWriteBack, false);
  if (!("error" in queryIncompleteWriteBack)) {
    assert.equal("writeBack" in queryIncompleteWriteBack.basicFunction, false);
  }

  const aggregateEmptyWriteBack = buildBasicOperatorCreateActionParams({
    ...baseDraft,
    ontologyIdentifiers: ["onto-a", "onto-b"],
    basicFunctionMultiWriteField: {
      ontologyUniqueIdentifier: "",
      propertyUniqueIdentifier: "",
      storageGroup: "",
    },
  });
  assert.equal("error" in aggregateEmptyWriteBack, false);
  if (!("error" in aggregateEmptyWriteBack)) {
    assert.equal("writeBack" in aggregateEmptyWriteBack.basicFunction, false);
  }

  const aggregateIncompleteWriteBack = buildBasicOperatorCreateActionParams({
    ...baseDraft,
    ontologyIdentifiers: ["onto-a", "onto-b"],
    basicFunctionMultiWriteField: {
      ontologyUniqueIdentifier: "onto-target",
      propertyUniqueIdentifier: "",
      storageGroup: "",
    },
  });
  assert.equal("error" in aggregateIncompleteWriteBack, false);
  if (!("error" in aggregateIncompleteWriteBack)) {
    assert.equal("writeBack" in aggregateIncompleteWriteBack.basicFunction, false);
  }

  assert.equal(
    "error" in
      buildBasicOperatorCreateActionParams({
        ...baseDraft,
        basicFunctionAggFunc: "",
        basicFunctionTargetField: "",
        basicFunctionSelectFields: ["name", "speed"],
        basicFunctionWriteFields: {
          name: { ontologyUniqueIdentifier: "onto-1", propertyUniqueIdentifier: "prop-name", storageGroup: "track" },
          speed: { ontologyUniqueIdentifier: "onto-2", propertyUniqueIdentifier: "prop-speed", storageGroup: "track" },
        },
      }),
    true,
  );

  assert.equal(isBasicOperatorActionCreateDraft({ ...baseDraft, kind: "application" }), false);
  assert.equal(isBasicOperatorActionCreateDraft({ ...baseDraft, valueType: "attributeValue" }), false);
  assert.equal("error" in buildBasicOperatorCreateActionParams({ ...baseDraft, categoryId: "behavior-root" }), true);
  assert.equal("error" in buildBasicOperatorCreateActionParams({ ...baseDraft, ontologyIdentifiers: [] }), true);
  assert.equal(
    "error" in
      buildBasicOperatorCreateActionParams({
        ...baseDraft,
        ontologyIdentifiers: ["a", "b"],
        basicFunctionAggFunc: "",
        basicFunctionSelectFields: [],
      }),
    true,
  );
  const multiQuery = buildBasicOperatorCreateActionParams({
    ...baseDraft,
    ontologyIdentifiers: ["a", "b"],
    basicFunctionAggFunc: "",
    basicFunctionTargetField: "",
    basicFunctionSelectFields: ["name", "speed"],
    basicFunctionParameterConfig: "",
  });
  assert.equal("error" in multiQuery, false);
  if (!("error" in multiQuery)) {
    assert.equal(multiQuery.basicFunction.mode, "QUERY");
    assert.deepEqual(multiQuery.basicFunction.ontologyIdentifiers, ["a", "b"]);
    assert.deepEqual(multiQuery.basicFunction.selectFields, ["name", "speed"]);
  }
  assert.equal("error" in buildBasicOperatorCreateActionParams({ ...baseDraft, basicFunctionTargetField: "" }), true);
  assert.equal(
    "error" in
      buildBasicOperatorCreateActionParams({
        ...baseDraft,
        basicFunctionAggFunc: "",
        basicFunctionSelectFields: [],
      }),
    true,
  );

  const clearedAgg = buildBasicOperatorCreateActionParams({
    ...baseDraft,
    basicFunctionAggFunc: undefined,
    basicFunctionTargetField: undefined,
    basicFunctionSelectFields: ["name", "speed"],
    basicFunctionParameterConfig: undefined,
  });
  assert.equal("error" in clearedAgg, false);
  if (!("error" in clearedAgg)) {
    assert.equal(clearedAgg.basicFunction.mode, "QUERY");
    assert.deepEqual(clearedAgg.basicFunction.selectFields, ["name", "speed"]);
  }
});

test("space behavior maps category tree objects and enforces same-category multi select", () => {
  const treeData = {
    categoryId: 1,
    name: "平台",
    ontologyMetaInfos: [
      { uniqueIdentifier: "air-1", displayName: "飞机1", ontologyCategoryId: 1 },
      { uniqueIdentifier: "air-2", displayName: "飞机2", ontologyCategoryId: 1 },
    ],
    children: [
      {
        categoryId: 2,
        name: "舰船目录",
        ontologyMetaInfos: [{ uniqueIdentifier: "ship-1", displayName: "舰船1", ontologyCategoryId: 2 }],
      },
      { categoryId: 3, name: "空目录", ontologyMetaInfos: [], children: [] },
    ],
  };
  const options = mapOntologyObjectsToCategoryOptions(treeData);
  assert.equal(options.find((item) => item.value === "air-1")?.categoryId, 1);
  assert.equal(options.find((item) => item.value === "ship-1")?.categoryId, 2);
  assert.deepEqual(resolveSameCategoryOntologySelection([], ["air-1", "air-2"], options).nextIds, ["air-1", "air-2"]);
  const rejected = resolveSameCategoryOntologySelection(["air-1"], ["air-1", "ship-1"], options);
  assert.deepEqual(rejected.nextIds, ["air-1"]);
  assert.match(rejected.error, /同一目录/);
  assert.deepEqual(resolveSameCategoryOntologySelection(["air-1"], [], options).nextIds, []);

  const selectTree = mapOntologyCategoryTreeToSelectNodes(treeData);
  assert.equal(selectTree.length, 1);
  assert.equal(selectTree[0].id, resolveOntologyCategoryTreeNodeId(1));
  assert.equal(selectTree[0].disabled, true);
  assert.equal(
    selectTree[0].children?.some((item) => item.id === "air-1"),
    true,
  );
  assert.equal(
    selectTree[0].children?.some((item) => item.id === resolveOntologyCategoryTreeNodeId(2)),
    true,
  );
  assert.equal(
    selectTree[0].children?.some((item) => item.id === resolveOntologyCategoryTreeNodeId(3)),
    false,
  );
  const disabledTree = applyOntologyCategorySelectTreeDisabled(selectTree, 1);
  const shipNode = disabledTree[0].children?.find((item) => item.id === resolveOntologyCategoryTreeNodeId(2))?.children?.find((item) => item.id === "ship-1");
  assert.equal(shipNode?.disabled, true);
  const airNode = disabledTree[0].children?.find((item) => item.id === "air-1");
  assert.equal(airNode?.disabled, false);
});

test("application relation ids keep selection order when joined", () => {
  assert.equal(joinApplicationRelationIds([" id-uuu ", "id-qqq", "id-uuu", "", " "]), "id-uuu,id-qqq");
  assert.deepEqual(splitApplicationRelationIds(" id-uuu, id-qqq ,id-uuu, "), ["id-uuu", "id-qqq"]);
  assert.deepEqual(splitApplicationRelationIds(" , "), []);
});

test("application behavior form treats function operator as optional", () => {
  const formSource = readSource("../src/views/SpaceBehaviorWorkspace/components/BehaviorFormDialog.vue");
  assert.match(formSource, /可选；可多选当前空间关系，再次点击已选项可取消/);
  assert.match(formSource, /isApplicationRelationSelected\(row\.id\)/);
  assert.match(formSource, /setApplicationRelationSelected\(row\.id, checked\)/);
  assert.match(formSource, /joinApplicationRelationIds/);
  assert.match(formSource, /applicationOutputBindingGroups/);
  assert.match(formSource, /添加一组/);
  assert.match(formSource, /删除本组/);
  assert.match(formSource, /label="关联函数算子"/);
  assert.doesNotMatch(formSource, /label="关联函数算子" required/);
  assert.doesNotMatch(formSource, /请选择关联函数算子/);
  assert.match(formSource, /kind\.value === "application" && functionOperatorId\.value/);
  assert.match(formSource, /formatApplicationPropertyOptionLabel/);
  assert.match(formSource, /\$\{option\.label\} · \$\{storageGroup\}/);
});

test("space behavior builds application createAction params with linkMapping and mixed mappingIns", () => {
  const baseDraft = {
    displayName: "飞机问候语行为",
    behaviorApiName: "act.ap.aircraft.greeting",
    kind: "application",
    valueType: "attributeValue",
    functionOperatorId: "act.fn.aircraft.greeting",
    functionOperatorName: "问候语",
    functionOperatorVersion: "1.0.0",
    description: "应用行为",
    categoryId: "14",
    status: "draft",
    basicAction: "create",
    ontologyIdentifier: "",
    ontologyIdentifiers: [],
    operatorParamBindings: {},
    operatorParamIds: {},
    selectedPropertyIds: [],
    selectedPropertyValues: {},
    selectedPropertyApiNames: {},
    storageGroup: "",
    selectedRelationId: "4ed7c4da646f4006bec301815b61debb",
    relationTargetStatus: "",
    relationVisibilityWindows: [],
    applicationInputRows: [
      {
        rowKey: "in-name",
        functionParamId: 3001,
        paramName: "name",
        paramPath: "",
        fullPath: "name",
        isObject: false,
      },
      {
        rowKey: "in-obj",
        functionParamId: 3099,
        paramName: "payload",
        paramPath: "",
        fullPath: "payload",
        isObject: true,
      },
      {
        rowKey: "in-mach",
        functionParamId: 3002,
        paramName: "max_mach",
        paramPath: "",
        fullPath: "max_mach",
        isObject: false,
      },
      {
        rowKey: "in-ext",
        functionParamId: 3003,
        paramName: "note",
        paramPath: "",
        fullPath: "note",
        isObject: false,
      },
    ],
    applicationOutputRows: [
      {
        rowKey: "out-greeting",
        functionParamId: 4001,
        paramName: "greeting",
        paramPath: "",
        fullPath: "greeting",
        isObject: false,
      },
      {
        rowKey: "out-speed",
        functionParamId: 4002,
        paramName: "new_speed",
        paramPath: "",
        fullPath: "new_speed",
        isObject: false,
      },
    ],
    applicationInputBindings: {
      "in-name": {
        sourceType: "PROPERTY",
        ontologyUniqueIdentifier: "onto-1",
        propertyUniqueIdentifier: "prop-name",
        fixedValue: "",
        enableDefaultValue: false,
        defaultValue: "",
      },
      "in-mach": {
        sourceType: "FIXED",
        ontologyUniqueIdentifier: "",
        propertyUniqueIdentifier: "",
        fixedValue: "2.25",
        enableDefaultValue: false,
        defaultValue: "",
      },
      "in-ext": {
        sourceType: "EXTERNAL",
        ontologyUniqueIdentifier: "",
        propertyUniqueIdentifier: "",
        fixedValue: "",
        enableDefaultValue: true,
        defaultValue: '"ignored"',
      },
    },
    applicationOutputBindings: {
      "out-greeting": {
        outputMode: "RESULT_ONLY",
        ontologyUniqueIdentifier: "",
        propertyUniqueIdentifier: "",
      },
      "out-speed": {
        outputMode: "WRITE_PROPERTY",
        ontologyUniqueIdentifier: "onto-1",
        propertyUniqueIdentifier: "prop-speed",
      },
    },
  };

  assert.equal(isApplicationActionCreateDraft(baseDraft), true);
  assert.equal(isBasicOperatorActionCreateDraft(baseDraft), false);
  assert.equal(
    buildApplicationOutputFunctionParamExpression({
      rowKey: "x",
      functionParamId: 1,
      paramName: "greeting",
      paramPath: "",
      fullPath: "greeting",
      isObject: false,
    }),
    "$.data.greeting",
  );

  const created = buildApplicationCreateActionParams(baseDraft);
  assert.equal("error" in created, false);
  if (!("error" in created)) {
    assert.equal(created.actionKind, "APPLICATION");
    assert.equal(created.functionApi, "act.fn.aircraft.greeting");
    assert.equal("ontologyIdentifier" in created, false);
    assert.equal("subjectType" in created, false);
    assert.equal("outputMode" in created, false);
    assert.deepEqual(created.linkMapping, { ontologyLinkUniqIdentifier: "4ed7c4da646f4006bec301815b61debb" });
    assert.deepEqual(created.mappingIns, [
      {
        functionParamId: 3001,
        category: "INPUT",
        sourceType: "PROPERTY",
        parameterName: "name",
        groupIndex: 0,
        propertyUniqueIdentifier: "prop-name",
        ontologyUniqueIdentifier: "onto-1",
      },
      {
        functionParamId: 3002,
        category: "INPUT",
        sourceType: "FIXED",
        parameterName: "max_mach",
        groupIndex: 0,
        sourceConfig: "2.25",
      },
      {
        functionParamId: 3003,
        category: "INPUT",
        sourceType: "EXTERNAL",
        parameterName: "note",
        groupIndex: 0,
      },
      {
        functionParamId: 4001,
        category: "OUTPUT",
        outputMode: "RESULT_ONLY",
        groupIndex: 0,
        parameterName: "greeting",
      },
      {
        functionParamId: 4002,
        category: "OUTPUT",
        outputMode: "WRITE_PROPERTY",
        groupIndex: 0,
        parameterName: "new_speed",
        functionParamExpression: "$.data.new_speed",
        propertyUniqueIdentifier: "prop-speed",
        ontologyUniqueIdentifier: "onto-1",
      },
    ]);
  }

  const withoutRelation = buildApplicationCreateActionParams({ ...baseDraft, selectedRelationId: " " });
  assert.equal("error" in withoutRelation, false);
  if (!("error" in withoutRelation)) {
    assert.equal("linkMapping" in withoutRelation, false);
  }
  const multipleRelations = buildApplicationCreateActionParams({ ...baseDraft, selectedRelationId: " id-uuu, id-qqq ,id-uuu, " });
  assert.equal("error" in multipleRelations, false);
  if (!("error" in multipleRelations)) {
    assert.deepEqual(multipleRelations.linkMapping, { ontologyLinkUniqIdentifier: "id-uuu,id-qqq" });
  }
  const blankRelations = buildApplicationCreateActionParams({ ...baseDraft, selectedRelationId: " , " });
  assert.equal("error" in blankRelations, false);
  if (!("error" in blankRelations)) {
    assert.equal("linkMapping" in blankRelations, false);
  }
  const withoutOperator = buildApplicationCreateActionParams({ ...baseDraft, functionOperatorId: "" });
  assert.equal("error" in withoutOperator, false);
  if (!("error" in withoutOperator)) {
    assert.equal("functionApi" in withoutOperator, false);
  }
  assert.equal(
    "error" in
      buildApplicationCreateActionParams({
        ...baseDraft,
        applicationInputBindings: {
          ...baseDraft.applicationInputBindings,
          "in-name": { ...baseDraft.applicationInputBindings["in-name"], propertyUniqueIdentifier: "" },
        },
      }),
    true,
  );
  assert.equal(
    "error" in
      buildApplicationCreateActionParams({
        ...baseDraft,
        applicationOutputBindings: {
          ...baseDraft.applicationOutputBindings,
          "out-speed": { ...baseDraft.applicationOutputBindings["out-speed"], propertyUniqueIdentifier: "" },
        },
      }),
    true,
  );
  const objectOnlyInputs = buildApplicationCreateActionParams({
    ...baseDraft,
    applicationInputRows: baseDraft.applicationInputRows.filter((row) => row.isObject),
    applicationInputBindings: {},
  });
  assert.equal("error" in objectOnlyInputs, false);
  if (!("error" in objectOnlyInputs)) {
    assert.equal(
      objectOnlyInputs.mappingIns.some((item) => item.category === "INPUT"),
      false,
    );
  }

  const noInputsOnlyOutputs = buildApplicationCreateActionParams({
    ...baseDraft,
    applicationInputRows: [],
    applicationInputBindings: {},
  });
  assert.equal("error" in noInputsOnlyOutputs, false);
  if (!("error" in noInputsOnlyOutputs)) {
    assert.deepEqual(
      noInputsOnlyOutputs.mappingIns.filter((item) => item.category === "INPUT"),
      [],
    );
    assert.equal(noInputsOnlyOutputs.mappingIns.length, 2);
  }

  assert.equal("error" in buildApplicationCreateActionParams({ ...baseDraft, categoryId: "root" }), true);
  assert.equal("error" in buildApplicationCreateActionParams({ ...baseDraft, behaviorApiName: "" }), true);
  assert.equal("error" in buildApplicationCreateActionParams({ ...baseDraft, displayName: " " }), true);
  assert.equal(
    "error" in
      buildApplicationCreateActionParams({
        ...baseDraft,
        applicationInputBindings: {
          ...baseDraft.applicationInputBindings,
          "in-name": { ...baseDraft.applicationInputBindings["in-name"], ontologyUniqueIdentifier: "" },
        },
      }),
    true,
  );
  assert.equal(
    "error" in
      buildApplicationCreateActionParams({
        ...baseDraft,
        applicationInputBindings: {
          ...baseDraft.applicationInputBindings,
          "in-mach": { ...baseDraft.applicationInputBindings["in-mach"], fixedValue: "  " },
        },
      }),
    true,
  );
  assert.equal(
    "error" in
      buildApplicationCreateActionParams({
        ...baseDraft,
        applicationInputRows: [{ ...baseDraft.applicationInputRows[0], functionParamId: null }],
      }),
    true,
  );
  assert.equal(
    "error" in
      buildApplicationCreateActionParams({
        ...baseDraft,
        applicationOutputRows: [{ ...baseDraft.applicationOutputRows[0], functionParamId: null }],
      }),
    true,
  );
  assert.equal(
    "error" in
      buildApplicationCreateActionParams({
        ...baseDraft,
        applicationOutputBindings: {
          ...baseDraft.applicationOutputBindings,
          "out-speed": { ...baseDraft.applicationOutputBindings["out-speed"], ontologyUniqueIdentifier: "" },
        },
      }),
    true,
  );

  const nested = buildApplicationCreateActionParams({
    ...baseDraft,
    description: "  ",
    applicationInputRows: [
      {
        rowKey: "in-nested",
        functionParamId: 3010,
        paramName: "longitude",
        paramPath: "position.longitude",
        fullPath: "pos.position.longitude",
        isObject: false,
      },
    ],
    applicationInputBindings: {
      "in-nested": {
        sourceType: "PROPERTY",
        ontologyUniqueIdentifier: "onto-1",
        propertyUniqueIdentifier: "prop-lon",
        fixedValue: "",
        enableDefaultValue: false,
        defaultValue: "",
      },
    },
    applicationOutputRows: [
      {
        rowKey: "out-nested",
        functionParamId: 4010,
        paramName: "longitude",
        paramPath: "position.longitude",
        fullPath: "pos.position.longitude",
        isObject: false,
      },
    ],
    applicationOutputBindings: {
      "out-nested": {
        outputMode: "WRITE_PROPERTY",
        ontologyUniqueIdentifier: "onto-1",
        propertyUniqueIdentifier: "prop-lon",
      },
    },
  });
  assert.equal("error" in nested, false);
  if (!("error" in nested)) {
    assert.equal("description" in nested, false);
    assert.equal(nested.mappingIns?.[0]?.paramPath, "position.longitude");
    assert.equal(nested.mappingIns?.[1]?.functionParamExpression, "$.data.pos.position.longitude");
  }

  assert.equal(
    "error" in
      buildApplicationCreateActionParams({
        ...baseDraft,
        applicationInputRows: [
          {
            rowKey: "missing-binding",
            functionParamId: 5001,
            paramName: "orphan",
            paramPath: "",
            fullPath: "orphan",
            isObject: false,
          },
        ],
        applicationInputBindings: {},
        applicationOutputRows: [],
        applicationOutputBindings: {},
      }),
    true,
  );

  const defaultOutput = buildApplicationCreateActionParams({
    ...baseDraft,
    applicationInputRows: [
      {
        rowKey: "in-ext-only",
        functionParamId: 5002,
        paramName: "",
        paramPath: "",
        fullPath: "",
        isObject: false,
      },
    ],
    applicationInputBindings: {
      "in-ext-only": {
        sourceType: "EXTERNAL",
        ontologyUniqueIdentifier: "",
        propertyUniqueIdentifier: "",
        fixedValue: "",
        enableDefaultValue: false,
        defaultValue: "",
      },
    },
    applicationOutputRows: [
      {
        rowKey: "out-default",
        functionParamId: 5003,
        paramName: "result",
        paramPath: "",
        fullPath: "",
        isObject: false,
      },
    ],
    applicationOutputBindings: {},
  });
  assert.equal("error" in defaultOutput, false);
  if (!("error" in defaultOutput)) {
    assert.equal(defaultOutput.mappingIns?.[0]?.parameterName, undefined);
    assert.equal(defaultOutput.mappingIns?.[1]?.outputMode, "RESULT_ONLY");
    assert.equal("parameterName" in (defaultOutput.mappingIns?.[1] ?? {}), true);
  }

  assert.equal(
    buildApplicationOutputFunctionParamExpression({
      rowKey: "fallback",
      functionParamId: 1,
      paramName: "onlyName",
      paramPath: "",
      fullPath: "  ",
      isObject: false,
    }),
    "$.data.onlyName",
  );
});

test("space behavior sorts attribute rows by storage group while keeping relative order", () => {
  const sorted = sortPropertyInfosByStorageGroup([
    { uniqueIdentifier: "a1", displayName: "a1", storageGroup: "type" },
    { uniqueIdentifier: "m1", displayName: "m1", storageGroup: "main" },
    { uniqueIdentifier: "a2", displayName: "a2", storageGroup: "type" },
    { uniqueIdentifier: "m2", displayName: "m2", storageGroup: "main" },
    { uniqueIdentifier: "z1", displayName: "z1", storageGroup: "weapon" },
  ]);
  assert.deepEqual(
    sorted.map((item) => item.uniqueIdentifier),
    ["m1", "m2", "a1", "a2", "z1"],
  );
});

test("space behavior attribute value selection follows create update and delete rules", () => {
  const rows = [
    { uniqueIdentifier: "p1", displayName: "舷号", propertyType: "string", storageGroup: "test" },
    { uniqueIdentifier: "p2", displayName: "舰名", propertyType: "string", storageGroup: "test" },
    { uniqueIdentifier: "p3", displayName: "全长", propertyType: "number", storageGroup: "main" },
    { uniqueIdentifier: "p4", displayName: "服役时间", propertyType: "string", storageGroup: "main" },
  ];

  assert.equal(isAttributeValueRowSelectable("create", rows[2], false), false);
  assert.equal(isAttributeValueRowSelectable("delete", rows[2], false), false);
  assert.equal(isAttributeValueRowSelectable("update", rows[2], false), true);

  const created = resolveAttributeValueSelection({
    basicAction: "create",
    previousIds: [],
    selection: [rows[0]],
    allRows: rows,
  });
  assert.deepEqual(
    created.selectedRows.map((item) => item.uniqueIdentifier),
    ["p1", "p2"],
  );
  assert.equal(created.storageGroup, "test");

  const createMain = resolveAttributeValueSelection({
    basicAction: "create",
    previousIds: [],
    selection: [rows[2]],
    allRows: rows,
  });
  assert.equal(createMain.selectedRows.length, 0);
  assert.match(createMain.warning, /main/);

  const updated = resolveAttributeValueSelection({
    basicAction: "update",
    previousIds: [],
    selection: [rows[0]],
    allRows: rows,
  });
  assert.deepEqual(
    updated.selectedRows.map((item) => item.uniqueIdentifier),
    ["p1"],
  );

  const updateCrossGroup = resolveAttributeValueSelection({
    basicAction: "update",
    previousIds: ["p1"],
    selection: [rows[0], rows[2]],
    allRows: rows,
  });
  assert.deepEqual(
    updateCrossGroup.selectedRows.map((item) => item.uniqueIdentifier),
    ["p3"],
  );
  assert.match(updateCrossGroup.warning, /同一存储分组/);

  const deleted = resolveAttributeValueSelection({
    basicAction: "delete",
    previousIds: [],
    selection: [rows[1]],
    allRows: rows,
  });
  assert.deepEqual(
    deleted.selectedRows.map((item) => item.uniqueIdentifier),
    ["p1", "p2"],
  );

  const deletePartial = resolveAttributeValueSelection({
    basicAction: "delete",
    previousIds: ["p1", "p2"],
    selection: [rows[0]],
    allRows: rows,
  });
  assert.equal(deletePartial.selectedRows.length, 0);
});

test("space behavior status operations allow only publish and unpublish by status", () => {
  assert.deepEqual(listAvailableSpaceBehaviorStatusOperations("published"), ["draft"]);
  assert.deepEqual(listAvailableSpaceBehaviorStatusOperations("draft"), ["publish"]);
  assert.deepEqual(listAvailableSpaceBehaviorStatusOperations("disabled"), []);

  const typeSource = readSource("../src/types/pages/ontologySpaceBehaviorType.ts");
  assert.match(typeSource, /draft: "撤销发布"/);

  const apiSource = readSource("../src/apis/ontologyActionApi.ts");
  assert.match(apiSource, /putPublishOntologyActionInterface/);
  assert.match(apiSource, /putUnpublishOntologyActionInterface/);
  assert.match(apiSource, /\/ontology\/action\/publish/);
  assert.match(apiSource, /\/ontology\/action\/unpublish/);
  assert.match(apiSource, /method: "put"/);
  assert.match(apiSource, /params/);

  const composableSource = readSource("../src/views/SpaceBehaviorWorkspace/composables/useSpaceBehaviorWorkspace.ts");
  assert.match(composableSource, /putPublishOntologyActionInterface/);
  assert.match(composableSource, /putUnpublishOntologyActionInterface/);
  assert.match(composableSource, /async function changeBehaviorStatus/);
  assert.match(composableSource, /ontologySpaceId: numericSpaceId/);
  assert.match(composableSource, /actionApi/);

  const routesSource = readSource("../src/mockData/routes.json");
  assert.match(routesSource, /\/ontology\/action\/publish/);
  assert.match(routesSource, /\/ontology\/action\/unpublish/);

  const data = querySpaceBehaviorWorkspaceMock("behavior-status-space");
  const draft = data.behaviors.find((item) => item.status === "draft");
  assert.ok(draft);
  const published = applySpaceBehaviorStatusChangeMock("behavior-status-space", draft.id, {
    operation: "publish",
    reason: "",
  });
  assert.equal(published?.status, "published");
  const unpublished = applySpaceBehaviorStatusChangeMock("behavior-status-space", draft.id, {
    operation: "draft",
    reason: "",
  });
  assert.equal(unpublished?.status, "draft");
});

test("application output groups repeat leaf mappings with outputGroupIndex", () => {
  /**
   * @description 组装一条写入对象属性的出参绑定。
   * @param {string} propertyUniqueIdentifier 属性标识。
   * @param {string} ontologyUniqueIdentifier 对象标识。
   * @returns {object} 出参绑定。
   */
  function writeBinding(propertyUniqueIdentifier, ontologyUniqueIdentifier) {
    return {
      outputMode: "WRITE_PROPERTY",
      ontologyUniqueIdentifier,
      propertyUniqueIdentifier,
    };
  }

  const created = buildApplicationCreateActionParams({
    ...EMPTY_APPLICATION_DRAFT_FIELDS,
    displayName: "多组出参",
    behaviorApiName: "act.ap.orders",
    kind: "application",
    valueType: "attributeValue",
    functionOperatorId: "fn.orders",
    functionOperatorName: "",
    functionOperatorVersion: "1.0.0",
    description: "",
    categoryId: "14",
    status: "draft",
    basicAction: "create",
    ontologyIdentifier: "",
    operatorParamBindings: {},
    operatorParamIds: {},
    selectedPropertyIds: [],
    selectedPropertyValues: {},
    selectedPropertyApiNames: {},
    storageGroup: "",
    selectedRelationId: "",
    relationTargetStatus: "",
    relationVisibilityWindows: [],
    applicationOutputRows: [
      {
        rowKey: "out-result",
        functionParamId: 2001,
        paramName: "result",
        paramPath: "",
        fullPath: "result",
        isObject: true,
      },
      {
        rowKey: "out-amount",
        functionParamId: 2001,
        paramName: "order_amount",
        paramPath: "result.order_amount",
        fullPath: "result.order_amount",
        isObject: false,
      },
    ],
    applicationOutputBindings: writeBinding("phone", "person"),
    applicationOutputBindingGroups: [writeBinding("phone", "person"), writeBinding("amount", "order")].map((binding) => ({ "out-amount": binding })),
  });

  assert.equal("error" in created, false);
  if (!("error" in created)) {
    assert.deepEqual(created.mappingIns, [
      {
        functionParamId: 2001,
        category: "OUTPUT",
        parameterName: "order_amount",
        outputMode: "WRITE_PROPERTY",
        groupIndex: 0,
        functionParamExpression: "$.data.result.order_amount",
        propertyUniqueIdentifier: "phone",
        ontologyUniqueIdentifier: "person",
      },
      {
        functionParamId: 2001,
        category: "OUTPUT",
        parameterName: "order_amount",
        outputMode: "WRITE_PROPERTY",
        groupIndex: 1,
        functionParamExpression: "$.data.result.order_amount",
        propertyUniqueIdentifier: "amount",
        ontologyUniqueIdentifier: "order",
      },
    ]);
  }
});

test("application output echo splits mappingIns by outputGroupIndex", () => {
  const outputRow = {
    rowKey: "OUTPUT:result.order_amount",
    functionParamId: 2001,
    paramName: "order_amount",
    paramPath: "",
    fullPath: "result.order_amount",
    paramType: "STRING",
    typeLabel: "字符串",
    depth: 1,
    isObject: false,
    hasChildren: false,
  };
  const inputRow = {
    rowKey: "INPUT:order_no",
    functionParamId: 1001,
    paramName: "order_no",
    paramPath: "",
    fullPath: "order_no",
    paramType: "STRING",
    typeLabel: "字符串",
    depth: 0,
    isObject: false,
    hasChildren: false,
  };
  const seeds = mapApplicationActionInfoBindingSeeds(
    [
      {
        functionParamId: 2001,
        category: "OUTPUT",
        parameterName: "order_amount",
        outputMode: "WRITE_PROPERTY",
        propertyUniqueIdentifier: "phone",
        ontologyUniqueIdentifier: "person",
      },
      {
        functionParamId: 2001,
        category: "OUTPUT",
        parameterName: "order_amount",
        outputMode: "WRITE_PROPERTY",
        groupIndex: 1,
        propertyUniqueIdentifier: "amount",
        ontologyUniqueIdentifier: "order",
      },
      {
        functionParamId: 1001,
        category: "INPUT",
        parameterName: "order_no",
        sourceType: "PROPERTY",
        propertyUniqueIdentifier: "prop-no",
        ontologyUniqueIdentifier: "onto-order",
      },
    ],
    [],
  );
  const applied = applyApplicationActionInfoBindings(seeds, [inputRow], [outputRow]);
  const inputSeed = seeds.find((seed) => seed.category === "INPUT");

  assert.equal(applied.applicationOutputBindingGroups.length, 2);
  assert.equal(applied.applicationOutputBindingGroups[0]?.["OUTPUT:result.order_amount"]?.propertyUniqueIdentifier, "phone");
  assert.equal(applied.applicationOutputBindingGroups[1]?.["OUTPUT:result.order_amount"]?.propertyUniqueIdentifier, "amount");
  assert.equal(applied.applicationOutputBindings["OUTPUT:result.order_amount"]?.propertyUniqueIdentifier, "phone");
  assert.equal(applied.applicationInputBindings["INPUT:order_no"]?.propertyUniqueIdentifier, "prop-no");
  assert.equal(Object.hasOwn(inputSeed ?? {}, "outputGroupIndex"), false);
});
