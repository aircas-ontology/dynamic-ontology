import type {
  CreateOntologyActionBasicFunctionWriteBack,
  GetOntologyActionInfoData,
  SpaceBehaviorBasicAction,
  SpaceBehaviorBasicFunctionWriteFieldBinding,
  SpaceBehaviorKind,
  SpaceBehaviorRelationTargetStatus,
  SpaceBehaviorRelationVisibilityWindow,
  SpaceBehaviorStatus,
  SpaceBehaviorValueType,
} from "@/types";
import {
  createBlankBasicFilterDocument,
  mapActionFiltersToBasicFilterDocument,
  stringifyBasicFilterConfig,
} from "../../../utils/functionOperatorBasicFilter.ts";
import { mapApplicationActionInfoBindingSeeds, type SpaceBehaviorApplicationBindingSeed } from "./applyApplicationActionInfoBindings.ts";
import { joinActionInfoLinkIdentifiers, listActionInfoLinkMappings } from "../../../utils/behaviorParameters/listActionInfoLinkMappings.ts";

/** 基础函数 writeBack 回填表单结果。 */
interface BasicFunctionWriteBackFormState {
  basicFunctionWriteFields: Record<string, SpaceBehaviorBasicFunctionWriteFieldBinding>;
  basicFunctionMultiWriteField: SpaceBehaviorBasicFunctionWriteFieldBinding;
}

/**
 * @description 空的基础函数写入字段回填状态。
 * @returns 空写入绑定。
 */
function emptyBasicFunctionWriteBackFormState(): BasicFunctionWriteBackFormState {
  return {
    basicFunctionWriteFields: {},
    basicFunctionMultiWriteField: { ontologyUniqueIdentifier: "", propertyUniqueIdentifier: "", storageGroup: "" },
  };
}

/**
 * @description 将详情 writeBack 映射为表单写入字段（查询按 sourceField，聚合按单行）。
 * @param writeBack 详情回写配置。
 * @param selectFields 展示字段 apiName 列表。
 * @returns 表单写入字段状态。
 */
function mapBasicFunctionWriteBackToFormState(
  writeBack: CreateOntologyActionBasicFunctionWriteBack | null | undefined,
  selectFields: string[],
): BasicFunctionWriteBackFormState {
  const empty = emptyBasicFunctionWriteBackFormState();
  if (!writeBack || typeof writeBack !== "object") return empty;
  const targetOntologyIdentifier = typeof writeBack.targetOntologyIdentifier === "string" ? writeBack.targetOntologyIdentifier.trim() : "";
  const targetStorageGroup = typeof writeBack.targetStorageGroup === "string" ? writeBack.targetStorageGroup.trim() : "";
  const bindings = Array.isArray(writeBack.bindings) ? writeBack.bindings : [];
  if (!targetOntologyIdentifier || !bindings.length) return empty;

  if (selectFields.length) {
    const writeFields: Record<string, SpaceBehaviorBasicFunctionWriteFieldBinding> = {};
    for (const binding of bindings) {
      const sourceField = typeof binding?.sourceField === "string" ? binding.sourceField.trim() : "";
      const targetPropertyIdentifier = typeof binding?.targetPropertyIdentifier === "string" ? binding.targetPropertyIdentifier.trim() : "";
      if (!sourceField || !targetPropertyIdentifier) continue;
      writeFields[sourceField] = {
        ontologyUniqueIdentifier: targetOntologyIdentifier,
        propertyUniqueIdentifier: targetPropertyIdentifier,
        storageGroup: targetStorageGroup,
      };
    }
    return { ...empty, basicFunctionWriteFields: writeFields };
  }

  const firstBinding = bindings[0];
  const targetPropertyIdentifier = typeof firstBinding?.targetPropertyIdentifier === "string" ? firstBinding.targetPropertyIdentifier.trim() : "";
  if (!targetPropertyIdentifier) return empty;
  return {
    ...empty,
    basicFunctionMultiWriteField: {
      ontologyUniqueIdentifier: targetOntologyIdentifier,
      propertyUniqueIdentifier: targetPropertyIdentifier,
      storageGroup: targetStorageGroup || "main",
    },
  };
}

/** 行为详情映射后的表单回填状态。 */
export interface SpaceBehaviorActionInfoFormState {
  kind: SpaceBehaviorKind;
  valueType: SpaceBehaviorValueType;
  displayName: string;
  behaviorApiName: string;
  description: string;
  categoryId: string;
  status: SpaceBehaviorStatus;
  basicAction: SpaceBehaviorBasicAction;
  ontologyIdentifier: string;
  /** 基础函数多选对象。 */
  ontologyIdentifiers: string[];
  basicFunctionAggFunc: string;
  basicFunctionTargetField: string;
  basicFunctionSelectFields: string[];
  /** 基础函数 QUERY 模式分页号；默认 1。 */
  basicFunctionPageNum: number;
  /** 基础函数 QUERY 模式每页条数；默认 10。 */
  basicFunctionPageSize: number;
  /** 写入字段表单状态；接口未返回前回填为空对象。 */
  basicFunctionWriteFields: Record<string, SpaceBehaviorBasicFunctionWriteFieldBinding>;
  /** 多对象写入字段；接口未返回前回填为空绑定。 */
  basicFunctionMultiWriteField: SpaceBehaviorBasicFunctionWriteFieldBinding;
  basicFunctionParameterConfig: string;
  functionOperatorId: string;
  functionOperatorName: string;
  storageGroup: string;
  selectedPropertyIds: string[];
  selectedPropertyValues: Record<string, string>;
  selectedPropertyApiNames: Record<string, string>;
  selectedRelationId: string;
  relationTargetStatus: SpaceBehaviorRelationTargetStatus | "";
  relationVisibilityWindows: SpaceBehaviorRelationVisibilityWindow[];
  operatorParamBindings: Record<string, string>;
  operatorParamIds: Record<string, number>;
  /** 应用行为详情 mappingIns 回填种子。 */
  applicationBindingSeeds: SpaceBehaviorApplicationBindingSeed[];
  /** 本轮不支持远程编辑保存时的原因；空表示可保存。 */
  unsupportedEditReason: string;
}

/**
 * @description 将详情状态码映射为工作区行为状态。
 * @param status 接口状态：1 已发布，2 草稿。
 * @returns published 或 draft。
 */
function mapActionInfoStatus(status: number): SpaceBehaviorStatus {
  return status === 1 ? "published" : "draft";
}

/**
 * @description 将接口 actionKind 映射为表单类别。
 * @param actionKind 接口行为类别。
 * @returns 工作区 kind。
 */
function mapActionKind(actionKind: string): SpaceBehaviorKind {
  if (actionKind === "APPLICATION") return "application";
  if (actionKind === "TREE") return "behaviorTree";
  return "basic";
}

/**
 * @description 将接口 subjectType 映射为行为类型。
 * @param subjectType 接口主体类型。
 * @returns 工作区 valueType。
 */
function mapSubjectType(subjectType: string): SpaceBehaviorValueType {
  if (subjectType === "LINK") return "relationInstance";
  if (subjectType === "BASIC_FUNCTION" || subjectType === "BASIC_OPERATOR") return "basicFunctionOperator";
  return "attributeValue";
}

/**
 * @description 将接口 operation 映射为基础操作。
 * @param operation 接口操作。
 * @returns 工作区 basicAction。
 */
function mapOperation(operation: string): SpaceBehaviorBasicAction {
  if (operation === "UPDATE") return "update";
  if (operation === "DELETE") return "delete";
  if (operation === "QUERY") return "query";
  return "create";
}

/**
 * @description 将详情 targetStatus 收窄为表单可选值。
 * @param value 详情状态。
 * @returns ENABLE / DISABLE / DELETE 或空。
 */
function mapRelationTargetStatus(value: string | null | undefined): SpaceBehaviorRelationTargetStatus | "" {
  if (value === "ENABLE" || value === "DISABLE" || value === "DELETE") return value;
  return "";
}

/**
 * @description 将详情持续时段时间值解析为有限毫秒时间戳。
 * @param value 毫秒数字、数字字符串或 ISO 时间字符串。
 * @returns 有限毫秒；无法解析时为 NaN。
 */
function parseVisibilityWindowTimestamp(value: unknown): number {
  if (typeof value === "number") return Number.isFinite(value) ? value : Number.NaN;
  if (typeof value === "string" && value.trim()) {
    const trimmed = value.trim();
    const asNumber = Number(trimmed);
    if (Number.isFinite(asNumber)) return asNumber;
    const parsed = Date.parse(trimmed);
    return Number.isFinite(parsed) ? parsed : Number.NaN;
  }
  if (value instanceof Date) {
    const time = value.getTime();
    return Number.isFinite(time) ? time : Number.NaN;
  }
  return Number.NaN;
}

/**
 * @description 将详情 visibilityWindows 映射为表单毫秒时段列表。
 * @param windows 详情持续时段。
 * @returns 合法毫秒时段；非法项丢弃。
 */
function mapRelationVisibilityWindows(windows: Array<{ startTime?: unknown; endTime?: unknown }> | null | undefined): SpaceBehaviorRelationVisibilityWindow[] {
  if (!Array.isArray(windows)) return [];
  const result: SpaceBehaviorRelationVisibilityWindow[] = [];
  for (const item of windows) {
    if (!item || typeof item !== "object") continue;
    const startTime = parseVisibilityWindowTimestamp(item.startTime);
    const endTime = parseVisibilityWindowTimestamp(item.endTime);
    if (!Number.isFinite(startTime) || !Number.isFinite(endTime)) continue;
    result.push({ startTime, endTime });
  }
  return result;
}

/**
 * @description 读取关系实例单条关系 id，不按逗号拆开。
 * @param linkMapping 第一条关系绑定。
 * @returns 关系 id。
 */
function readLinkMappingRelationId(linkMapping: { ontologyLinkUniqIdentifier?: string | null } | undefined): string {
  return typeof linkMapping?.ontologyLinkUniqIdentifier === "string" ? linkMapping.ontologyLinkUniqIdentifier.trim() : "";
}

/**
 * @description 将行为详情接口 data 映射为编辑弹窗可回填状态。
 * @param data 行为详情。
 * @returns 表单状态；暂不支持编辑的类型会带 unsupportedEditReason。
 */
export function mapOntologyActionInfoToFormState(data: GetOntologyActionInfoData): SpaceBehaviorActionInfoFormState {
  const actionKind = typeof data.actionKind === "string" ? data.actionKind.trim() : "";
  const subjectType = typeof data.subjectType === "string" ? data.subjectType.trim() : "";
  const kind = mapActionKind(actionKind);
  const valueType = kind === "application" ? "attributeValue" : mapSubjectType(subjectType);
  const operation = typeof data.operation === "string" ? data.operation.trim() : "";
  const ontologyIdentifier = (data.ontologyUniqIdentifier ?? "").trim();
  const functionOperatorId = (data.functionApi ?? "").trim();
  const functionOperatorName = (data.functionDescription ?? "").trim() || functionOperatorId;
  const storageGroup = (data.storageGroup ?? "").trim();
  const mappingIns = Array.isArray(data.mappingIns) ? data.mappingIns : [];

  const selectedPropertyIds: string[] = [];
  const selectedPropertyValues: Record<string, string> = {};
  const selectedPropertyApiNames: Record<string, string> = {};
  const operatorParamBindings: Record<string, string> = {};
  const operatorParamIds: Record<string, number> = {};

  if (subjectType === "PROPERTY_VALUE") {
    for (const item of mappingIns) {
      const propertyId = typeof item.propertyUniqueIdentifier === "string" ? item.propertyUniqueIdentifier.trim() : "";
      if (!propertyId) continue;
      selectedPropertyIds.push(propertyId);
      selectedPropertyValues[propertyId] = typeof item.sourceConfig === "string" ? item.sourceConfig : "";
      const apiName = typeof item.parameterName === "string" ? item.parameterName.trim() : "";
      if (apiName) selectedPropertyApiNames[propertyId] = apiName;
    }
  }

  const basicFunction = data.basicFunction;
  const ontologyIdentifiers =
    subjectType === "BASIC_FUNCTION" && Array.isArray(basicFunction?.ontologyIdentifiers)
      ? basicFunction.ontologyIdentifiers.map((item) => String(item ?? "").trim()).filter(Boolean)
      : [];
  const basicFunctionAggFunc = subjectType === "BASIC_FUNCTION" && typeof basicFunction?.aggFunc === "string" ? basicFunction.aggFunc.trim() : "";
  const basicFunctionTargetField = subjectType === "BASIC_FUNCTION" && typeof basicFunction?.targetField === "string" ? basicFunction.targetField.trim() : "";
  const basicFunctionSelectFields =
    subjectType === "BASIC_FUNCTION" && Array.isArray(basicFunction?.selectFields)
      ? basicFunction.selectFields.map((item) => String(item ?? "").trim()).filter(Boolean)
      : [];
  const basicFunctionPageNum =
    subjectType === "BASIC_FUNCTION" && typeof basicFunction?.pageNum === "number" && basicFunction.pageNum > 0 ? basicFunction.pageNum : 1;
  const basicFunctionPageSize =
    subjectType === "BASIC_FUNCTION" && typeof basicFunction?.pageSize === "number" && basicFunction.pageSize > 0 ? basicFunction.pageSize : 10;
  const mappedWriteBack =
    subjectType === "BASIC_FUNCTION"
      ? mapBasicFunctionWriteBackToFormState(basicFunction?.writeBack, basicFunctionSelectFields)
      : emptyBasicFunctionWriteBackFormState();
  const basicFunctionParameterConfig =
    subjectType === "BASIC_FUNCTION"
      ? stringifyBasicFilterConfig(mapActionFiltersToBasicFilterDocument(basicFunction?.filters ?? null))
      : stringifyBasicFilterConfig(createBlankBasicFilterDocument());

  const linkMappings = listActionInfoLinkMappings(data.linkMapping);
  const firstLinkMapping = linkMappings[0];
  const selectedRelationId =
    kind === "application" ? joinActionInfoLinkIdentifiers(linkMappings) : subjectType === "LINK" ? readLinkMappingRelationId(firstLinkMapping) : "";
  const relationTargetStatus = subjectType === "LINK" ? mapRelationTargetStatus(firstLinkMapping?.targetStatus) : "";
  const relationVisibilityWindows: SpaceBehaviorRelationVisibilityWindow[] =
    subjectType === "LINK" ? mapRelationVisibilityWindows(firstLinkMapping?.visibilityWindows) : [];

  const applicationBindingSeeds = kind === "application" ? mapApplicationActionInfoBindingSeeds(data.mappingIns, data.functionParams) : [];

  let unsupportedEditReason = "";
  if (kind !== "behaviorTree" && kind !== "application" && subjectType !== "PROPERTY_VALUE" && subjectType !== "LINK" && subjectType !== "BASIC_FUNCTION") {
    unsupportedEditReason = "当前行为类型暂不支持编辑保存";
  }

  return {
    kind,
    valueType,
    displayName: (data.displayName ?? "").trim() || (data.actionApi ?? "").trim(),
    behaviorApiName: (data.actionApi ?? "").trim(),
    description: (data.description ?? "").trim(),
    categoryId: String(data.categoryId),
    status: mapActionInfoStatus(data.status),
    basicAction: mapOperation(operation),
    ontologyIdentifier,
    ontologyIdentifiers,
    basicFunctionAggFunc,
    basicFunctionTargetField,
    basicFunctionSelectFields,
    basicFunctionPageNum,
    basicFunctionPageSize,
    basicFunctionWriteFields: mappedWriteBack.basicFunctionWriteFields,
    basicFunctionMultiWriteField: mappedWriteBack.basicFunctionMultiWriteField,
    basicFunctionParameterConfig,
    functionOperatorId,
    functionOperatorName,
    storageGroup,
    selectedPropertyIds,
    selectedPropertyValues,
    selectedPropertyApiNames,
    selectedRelationId,
    relationTargetStatus,
    relationVisibilityWindows,
    operatorParamBindings,
    operatorParamIds,
    applicationBindingSeeds,
    unsupportedEditReason,
  };
}
