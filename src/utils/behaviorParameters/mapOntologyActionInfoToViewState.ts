import type {
  BehaviorApplicationParamTreeNode,
  GetOntologyActionInfoData,
  GetOntologyActionInfoFunctionParam,
  GetOntologyActionInfoLinkMapping,
  GetOntologyActionInfoMappingIn,
  SpaceBehaviorStatus,
} from "@/types";
import type { SpaceBehaviorActionInfoViewParamRow } from "@/types";
import { formatActionInfoLinkSummary, joinActionInfoLinkIdentifiers, listActionInfoLinkMappings } from "./listActionInfoLinkMappings.ts";
export type { SpaceBehaviorActionInfoViewParamRow } from "@/types";

/** 行为查看详情展示状态。 */
export interface SpaceBehaviorActionInfoViewState {
  id: string;
  actionApi: string;
  displayName: string;
  description: string;
  status: SpaceBehaviorStatus;
  actionKindLabel: string;
  subjectTypeLabel: string;
  operationLabel: string;
  ontologyUniqIdentifier: string;
  createTime: string;
  storageGroup: string;
  functionApi: string;
  functionDescription: string;
  outputMode: string;
  linkRelationId: string;
  /** 关系展示名称。 */
  linkRelationName: string;
  /** 关系 api 名称。 */
  linkRelationApiName: string;
  /** 关系起点对象名称。 */
  linkOntologyNameFrom: string;
  /** 关系终点对象名称。 */
  linkOntologyNameTo: string;
  linkTargetStatus: string;
  /** 详情关系列表。兼容单个对象时长度为 1。 */
  linkMappings: GetOntologyActionInfoLinkMapping[];
  /** 每条关系的回显文案。 */
  linkRelationSummaries: string[];
  inputRows: SpaceBehaviorActionInfoViewParamRow[];
  outputRows: SpaceBehaviorActionInfoViewParamRow[];
  /** 按 functionParams.fields 构建的入参树，供详情/测试层级回显。 */
  inputParamTree: BehaviorApplicationParamTreeNode[];
  /** 按 functionParams.fields 构建的出参树，供详情/测试层级回显。 */
  outputParamTree: BehaviorApplicationParamTreeNode[];
}

/**
 * @description 将详情状态码映射为工作区行为状态。
 * @param status 接口状态：1 已发布，其余按草稿。
 * @returns published 或 draft。
 */
function mapActionInfoStatus(status: number): SpaceBehaviorStatus {
  return status === 1 ? "published" : "draft";
}

/**
 * @description 映射行为类别展示文案。
 * @param actionKind 接口行为类别。
 * @returns 中文标签。
 */
function mapActionKindLabel(actionKind: string): string {
  if (actionKind === "APPLICATION") return "应用行为";
  if (actionKind === "BASE") return "基础行为";
  if (actionKind === "TREE") return "行为树";
  return actionKind || "—";
}

/**
 * @description 映射主体类型展示文案。
 * @param subjectType 接口主体类型。
 * @returns 中文标签。
 */
function mapSubjectTypeLabel(subjectType: string): string {
  if (subjectType === "PROPERTY_VALUE") return "属性值";
  if (subjectType === "LINK") return "关系实例";
  if (subjectType === "BASIC_FUNCTION" || subjectType === "BASIC_OPERATOR") return "基础函数";
  return subjectType || "—";
}

/**
 * @description 映射操作类型展示文案。
 * @param operation 接口操作。
 * @returns 中文标签。
 */
function mapOperationLabel(operation: string): string {
  if (operation === "CREATE") return "新增";
  if (operation === "UPDATE") return "修改";
  if (operation === "DELETE") return "删除";
  if (operation === "QUERY") return "查询";
  return operation || "—";
}

/**
 * @description 按 functionParamId 查找函数参数定义。
 * @param functionParams 函数参数列表。
 * @param functionParamId 参数 id。
 * @returns 参数定义；未找到为 null。
 */
function findFunctionParam(
  functionParams: GetOntologyActionInfoFunctionParam[],
  functionParamId: number | null | undefined,
): GetOntologyActionInfoFunctionParam | null {
  if (typeof functionParamId !== "number" || !Number.isInteger(functionParamId)) return null;
  return functionParams.find((item) => item.paramId === functionParamId) ?? null;
}

/**
 * @description 按 functionParamId 与 parameterName 匹配 mappingIns 行。
 * @param mappingIns mapping 列表。
 * @param functionParamId 所属函数参数 id。
 * @param parameterName 参数名。
 * @returns 匹配行；未找到为 null。
 */
function findMappingByFunctionParam(
  mappingIns: GetOntologyActionInfoMappingIn[],
  functionParamId: number | null | undefined,
  parameterName: string,
): GetOntologyActionInfoMappingIn | null {
  const name = parameterName.trim();
  if (!name) return null;
  if (typeof functionParamId !== "number" || !Number.isInteger(functionParamId)) return null;
  return mappingIns.find((item) => item.functionParamId === functionParamId && (item.parameterName ?? "").trim() === name) ?? null;
}

/**
 * @description 解析参数树节点展示类型：优先节点自身 paramType，空时用 mappingIns 补齐。
 * @param node 函数参数节点。
 * @param ownerParamId 所属顶层 paramId。
 * @param mappingIns mapping 列表。
 * @returns 展示类型。
 */
function resolveParamTreeType(
  node: GetOntologyActionInfoFunctionParam,
  ownerParamId: number | null | undefined,
  mappingIns: GetOntologyActionInfoMappingIn[],
): string {
  const selfType = (node.paramType ?? "").trim();
  if (selfType) return selfType;
  const matched = findMappingByFunctionParam(mappingIns, ownerParamId, node.paramName);
  return (matched?.paramType ?? "").trim();
}

/**
 * @description 将 functionParams 节点递归映射为脚本参数树节点。
 * @param node 函数参数节点。
 * @param ownerParamId 所属顶层 paramId。
 * @param mappingIns mapping 列表。
 * @returns 树节点。
 */
function mapFunctionParamToTreeNode(
  node: GetOntologyActionInfoFunctionParam,
  ownerParamId: number | null | undefined,
  mappingIns: GetOntologyActionInfoMappingIn[],
): BehaviorApplicationParamTreeNode {
  const childFields = Array.isArray(node.fields) ? node.fields : [];
  const mappedFields = childFields
    .slice()
    .sort((left, right) => left.paramOrder - right.paramOrder)
    .map((child) => mapFunctionParamToTreeNode(child, ownerParamId, mappingIns));
  const selfParamId = typeof node.paramId === "number" && Number.isInteger(node.paramId) ? node.paramId : undefined;
  const treeNode: BehaviorApplicationParamTreeNode = {
    paramName: (node.paramName ?? "").trim(),
    paramType: resolveParamTreeType(node, ownerParamId, mappingIns),
    category: (node.category ?? "").trim(),
    paramOrder: node.paramOrder,
    referenceType: (node.referenceType ?? "").trim(),
    description: (node.description ?? "").trim() || undefined,
  };
  if (selfParamId !== undefined) treeNode.paramId = selfParamId;
  if (mappedFields.length > 0) treeNode.fields = mappedFields;
  return treeNode;
}

/**
 * @description 按类别从 functionParams 构建入出参树。
 * @param functionParams 函数参数列表。
 * @param mappingIns mapping 列表。
 * @param category INPUT 或 OUTPUT。
 * @returns 参数树。
 */
function buildFunctionParamTree(
  functionParams: GetOntologyActionInfoFunctionParam[],
  mappingIns: GetOntologyActionInfoMappingIn[],
  category: "INPUT" | "OUTPUT",
): BehaviorApplicationParamTreeNode[] {
  return functionParams
    .filter((item) => (item.category ?? "").trim().toUpperCase() === category)
    .slice()
    .sort((left, right) => left.paramOrder - right.paramOrder)
    .map((item) => mapFunctionParamToTreeNode(item, item.paramId, mappingIns));
}

/**
 * @description 无 functionParams 时，用 mapping 扁平行合成单层树，避免详情空白。
 * @param rows 入或出参扁平行。
 * @param category INPUT 或 OUTPUT。
 * @returns 单层参数树。
 */
function synthesizeParamTreeFromRows(rows: SpaceBehaviorActionInfoViewParamRow[], category: "INPUT" | "OUTPUT"): BehaviorApplicationParamTreeNode[] {
  return rows.map((row, index) => {
    const node: BehaviorApplicationParamTreeNode = {
      paramName: row.paramName,
      paramType: row.paramType,
      category,
      paramOrder: index + 1,
      referenceType: "",
      description: row.description || undefined,
    };
    if (typeof row.functionParamId === "number" && Number.isInteger(row.functionParamId)) {
      node.paramId = row.functionParamId;
    }
    return node;
  });
}

/**
 * @description 判断 mappingIns 行属于入参还是出参。
 * @param item mapping 行。
 * @param functionParam 对应函数参数定义。
 * @returns INPUT 或 OUTPUT。
 */
function resolveMappingCategory(item: GetOntologyActionInfoMappingIn, functionParam: GetOntologyActionInfoFunctionParam | null): "INPUT" | "OUTPUT" {
  const rawCategory = (item.category ?? "").trim().toUpperCase();
  if (rawCategory === "OUTPUT") return "OUTPUT";
  if (rawCategory === "INPUT") return "INPUT";
  const paramCategory = (functionParam?.category ?? "").trim().toUpperCase();
  if (paramCategory === "OUTPUT") return "OUTPUT";
  if (paramCategory === "INPUT") return "INPUT";
  const expression = (item.functionParamExpression ?? "").trim();
  const outputMode = (item.outputMode ?? "").trim().toUpperCase();
  if (expression || outputMode === "WRITE_PROPERTY" || outputMode === "RESULT_ONLY") return "OUTPUT";
  return "INPUT";
}

/**
 * @description 读取 mapping 行的属性展示名，优先 propertyDisplayName。
 * @param item mapping 行。
 * @returns 展示名。
 */
function readMappingPropertyDisplayName(item: GetOntologyActionInfoMappingIn): string {
  return (item.propertyDisplayName ?? item.displayName ?? "").trim();
}

/**
 * @description 组装入出参绑定摘要。
 * @param item mapping 行。
 * @param category 入出参类别。
 * @returns 摘要文案。
 */
function buildBindSummary(item: GetOntologyActionInfoMappingIn, category: "INPUT" | "OUTPUT"): string {
  if (category === "OUTPUT") {
    const outputMode = (item.outputMode ?? "").trim().toUpperCase();
    const propertyId = (item.propertyUniqueIdentifier ?? "").trim();
    const propertyDisplayName = readMappingPropertyDisplayName(item);
    const ontologyName = (item.ontologyName ?? "").trim();
    if (outputMode === "WRITE_PROPERTY" || propertyId) {
      const name = [ontologyName, propertyDisplayName].filter(Boolean).join(" ") || propertyId;
      return name ? `写回属性 ${name}` : "写回属性";
    }
    return "仅返回结果";
  }
  const sourceType = (item.sourceType ?? "").trim().toUpperCase();
  const sourceConfig = (item.sourceConfig ?? "").trim();
  const propertyId = (item.propertyUniqueIdentifier ?? "").trim();
  const propertyDisplayName = readMappingPropertyDisplayName(item);
  const ontologyName = (item.ontologyName ?? "").trim();
  const parameterName = (item.parameterName ?? "").trim();
  if (sourceType === "PROPERTY") {
    const summary = [ontologyName, propertyDisplayName].filter(Boolean).join(" ");
    if (summary) return summary;
    return propertyId || "—";
  }
  if (sourceType === "FIXED") return sourceConfig ? `固定值 ${sourceConfig}` : "固定值";
  if (sourceType === "EXTERNAL") return parameterName || "—";
  if (sourceType === "OBJECT") return propertyId ? `对象 ${propertyId}` : "对象";
  if (sourceType === "LIST") return propertyId ? `列表 ${propertyId}` : "列表";
  if (propertyId) return `属性 ${propertyId}`;
  if (sourceConfig) return sourceConfig;
  return "—";
}

/**
 * @description 将 mappingIns 行映射为查看表格行。
 * @param item mapping 行。
 * @param index 行序号。
 * @param functionParam 函数参数定义。
 * @param category 入出参类别。
 * @returns 查看表格行。
 */
/**
 * @description 生成测试请求参数键：子字段为 顶层名.参数名。
 * @param paramName mapping 参数名。
 * @param functionParam 顶层函数参数。
 * @returns 请求键。
 */
function buildRequestParamKey(paramName: string, functionParam: GetOntologyActionInfoFunctionParam | null): string {
  const name = paramName.trim();
  if (!name) return "—";
  const parentName = (functionParam?.paramName ?? "").trim();
  const childFields = Array.isArray(functionParam?.fields) ? functionParam.fields : [];
  const isNestedField = Boolean(parentName) && childFields.some((field) => (field.paramName ?? "").trim() === name) && parentName !== name;
  return isNestedField ? `${parentName}.${name}` : name;
}

function mapMappingToViewRow(
  item: GetOntologyActionInfoMappingIn,
  index: number,
  functionParam: GetOntologyActionInfoFunctionParam | null,
  category: "INPUT" | "OUTPUT",
): SpaceBehaviorActionInfoViewParamRow {
  const paramName = (item.parameterName ?? "").trim() || (functionParam?.paramName ?? "").trim() || "—";
  const paramPath = (item.paramPath ?? "").trim();
  const propertyDisplayName = readMappingPropertyDisplayName(item);
  const propertyType = (item.propertyType ?? "").trim();
  const mappingParamType = (item.paramType ?? "").trim();
  const functionParamId = item.functionParamId;
  const rowKey =
    typeof functionParamId === "number" && Number.isInteger(functionParamId)
      ? `${category}-${functionParamId}-${paramPath || paramName}-${index}`
      : `${category}-${paramName}-${index}`;
  return {
    rowKey,
    functionParamId: typeof functionParamId === "number" && Number.isInteger(functionParamId) ? functionParamId : null,
    paramName,
    requestParamKey: buildRequestParamKey(paramName, functionParam),
    paramPath,
    paramType: mappingParamType || (functionParam?.paramType ?? "").trim() || propertyType || "—",
    propertyDisplayName,
    propertyType,
    description: (functionParam?.description ?? "").trim(),
    sourceType: (item.sourceType ?? "").trim() || "—",
    sourceConfig: (item.sourceConfig ?? "").trim(),
    propertyUniqueIdentifier: (item.propertyUniqueIdentifier ?? "").trim(),
    ontologyUniqueIdentifier: (item.ontologyUniqueIdentifier ?? "").trim(),
    ontologyName: (item.ontologyName ?? "").trim(),
    functionParamExpression: (item.functionParamExpression ?? "").trim(),
    outputMode: (item.outputMode ?? "").trim(),
    storageGroup: (item.storageGroup ?? "").trim(),
    groupIndex: readMappingGroupIndex(item),
    bindSummary: buildBindSummary(item, category),
  };
}

/**
 * @description 读取 mapping 分组序号。缺省、负数和非整数归入第 0 组。
 * @param item mapping 行。
 * @returns 从 0 开始的分组序号。
 */
function readMappingGroupIndex(item: GetOntologyActionInfoMappingIn): number {
  const value = item.groupIndex ?? item.outputGroupIndex;
  if (typeof value === "number" && Number.isInteger(value) && value >= 0) return value;
  return 0;
}

/**
 * @description 将行为详情接口 data 映射为查看抽屉展示状态。
 * @param data 行为详情。
 * @returns 查看展示状态。
 */
export function mapOntologyActionInfoToViewState(data: GetOntologyActionInfoData): SpaceBehaviorActionInfoViewState {
  const functionParams = Array.isArray(data.functionParams) ? data.functionParams : [];
  const mappingIns = Array.isArray(data.mappingIns) ? data.mappingIns : [];
  const inputRows: SpaceBehaviorActionInfoViewParamRow[] = [];
  const outputRows: SpaceBehaviorActionInfoViewParamRow[] = [];

  mappingIns.forEach((item, index) => {
    const functionParam = findFunctionParam(functionParams, item.functionParamId);
    const category = resolveMappingCategory(item, functionParam);
    const row = mapMappingToViewRow(item, index, functionParam, category);
    if (category === "OUTPUT") outputRows.push(row);
    else inputRows.push(row);
  });

  const linkMappings = listActionInfoLinkMappings(data.linkMapping);
  const linkMapping = linkMappings[0];
  const inputParamTree = buildFunctionParamTree(functionParams, mappingIns, "INPUT");
  const outputParamTree = buildFunctionParamTree(functionParams, mappingIns, "OUTPUT");
  return {
    id: String(data.id),
    actionApi: (data.actionApi ?? "").trim(),
    displayName: (data.displayName ?? "").trim() || (data.actionApi ?? "").trim() || "行为详情",
    description: (data.description ?? "").trim(),
    status: mapActionInfoStatus(data.status),
    actionKindLabel: mapActionKindLabel((data.actionKind ?? "").trim()),
    subjectTypeLabel: mapSubjectTypeLabel((data.subjectType ?? "").trim()),
    operationLabel: mapOperationLabel((data.operation ?? "").trim()),
    ontologyUniqIdentifier: (data.ontologyUniqIdentifier ?? "").trim(),
    createTime: (data.createTime ?? "").trim(),
    storageGroup: (data.storageGroup ?? "").trim(),
    functionApi: (data.functionApi ?? "").trim(),
    functionDescription: (data.functionDescription ?? "").trim(),
    outputMode: (data.outputMode ?? "").trim(),
    linkRelationId: joinActionInfoLinkIdentifiers(linkMappings),
    linkRelationName: linkMappings
      .map((item) => (item.ontologyLinkName ?? "").trim())
      .filter(Boolean)
      .join("、"),
    linkRelationApiName: (linkMapping?.ontologyLinkApiName ?? "").trim(),
    linkOntologyNameFrom: (linkMapping?.ontologyNameFrom ?? "").trim(),
    linkOntologyNameTo: (linkMapping?.ontologyNameTo ?? "").trim(),
    linkTargetStatus: (linkMapping?.targetStatus ?? "").trim(),
    linkMappings,
    linkRelationSummaries: linkMappings.map((item) => formatActionInfoLinkSummary(item)),
    inputRows,
    outputRows,
    inputParamTree: inputParamTree.length > 0 ? inputParamTree : synthesizeParamTreeFromRows(inputRows, "INPUT"),
    outputParamTree: outputParamTree.length > 0 ? outputParamTree : synthesizeParamTreeFromRows(outputRows, "OUTPUT"),
  };
}
