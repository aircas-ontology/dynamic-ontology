/** 创建行为请求中的行为类别。 */
export type CreateOntologyActionKind = "BASE" | "APPLICATION";

/** 创建行为请求中的主体类型。 */
export type CreateOntologyActionSubjectType = "PROPERTY_VALUE" | "LINK" | "BASIC_OPERATOR" | "BASIC_FUNCTION";

/** 基础函数行为 mode。 */
export type CreateOntologyActionBasicFunctionMode = "AGGREGATE" | "QUERY";

/** 基础函数行为过滤条件（行为契约不传 dataType）。 */
export interface CreateOntologyActionBasicFunctionFilterCondition {
  propertyApiName: string;
  op: string;
  /** 取值来源：FIXED 固定值（默认）/ EXTERNAL 外部输入。 */
  source?: string;
  value?: string | number | boolean;
  values?: Array<string | number | boolean>;
}

/** 基础函数行为过滤节点。 */
export interface CreateOntologyActionBasicFunctionFilterNode {
  type: "FILTER" | "GROUP";
  filter?: CreateOntologyActionBasicFunctionFilterCondition;
  group?: CreateOntologyActionBasicFunctionFilters;
}

/** 基础函数行为 filters。 */
export interface CreateOntologyActionBasicFunctionFilters {
  logic: "AND" | "OR";
  children: CreateOntologyActionBasicFunctionFilterNode[];
}

/** 基础函数行为 writeBack.bindings 单项。 */
export interface CreateOntologyActionBasicFunctionWriteBackBinding {
  /** 查询回写时必填；对应 selectFields 中的 apiName。 */
  sourceField?: string;
  /** 回写目标属性 uniqueIdentifier。 */
  targetPropertyIdentifier: string;
}

/** 基础函数行为结果回写配置。 */
export interface CreateOntologyActionBasicFunctionWriteBack {
  /** 回写目标对象 uniqueIdentifier。 */
  targetOntologyIdentifier: string;
  /** 详情回显：回写目标对象名称；创建/更新请求不传。 */
  targetOntologyName?: string;
  /** 回写子表时必填；回写主表（main）时不传。 */
  targetStorageGroup?: string;
  bindings: CreateOntologyActionBasicFunctionWriteBackBinding[];
}

/** 基础函数行为 basicFunction 配置。 */
export interface CreateOntologyActionBasicFunction {
  ontologyIdentifiers: string[];
  /** 详情回显：与 ontologyIdentifiers 同序的对象名称；创建/更新请求不传。 */
  ontologyNames?: string[];
  mode: CreateOntologyActionBasicFunctionMode;
  aggFunc?: string;
  targetField?: string;
  selectFields?: string[];
  /** QUERY 模式分页号；默认 1。 */
  pageNum?: number;
  /** QUERY 模式每页条数；默认 10。 */
  pageSize?: number;
  filters?: CreateOntologyActionBasicFunctionFilters;
  /** 结果回写；无回写时不传。 */
  writeBack?: CreateOntologyActionBasicFunctionWriteBack;
}

/** 创建行为请求中的基础操作。 */
export type CreateOntologyActionOperation = "CREATE" | "UPDATE" | "DELETE";

/** 创建行为 mappingIns 的取值来源类型。 */
export type CreateOntologyActionSourceType = "PROPERTY" | "EXTERNAL" | "FIXED";

/** 创建行为 mappingIns 参数类别。 */
export type CreateOntologyActionMappingCategory = "INPUT" | "OUTPUT";

/** 创建行为输出模式。 */
export type CreateOntologyActionOutputMode = "RESULT_ONLY" | "WRITE_PROPERTY";

/** 创建行为 mappingIns 单项（属性值 / 基础算子 / 应用行为按字段选用）。 */
export interface CreateOntologyActionMappingIn {
  /** 属性唯一标识；属性值行为及 PROPERTY / WRITE_PROPERTY 绑定必填。 */
  propertyUniqueIdentifier?: string;
  /** 本体标识；属性值行为及 PROPERTY / WRITE_PROPERTY 常用。 */
  ontologyUniqueIdentifier?: string;
  /** 函数入参 / 出参 id；基础算子 / 应用行为绑定必填。 */
  functionParamId?: number;
  parameterName?: string;
  /** 应用行为 mappingIns 入出参类别。 */
  category?: CreateOntologyActionMappingCategory;
  sourceType?: CreateOntologyActionSourceType;
  sourceConfig?: string;
  /** 对象入参子字段路径；应用行为叶子绑定可选。 */
  paramPath?: string;
  /** 出参 JsonPath；WRITE_PROPERTY 时必填。 */
  functionParamExpression?: string;
  /** 出参输出方式；应用行为出参行使用。 */
  outputMode?: CreateOntologyActionOutputMode;
  /** 分组序号，从 0 开始。入参固定为 0；出参按界面分组重复一整套叶子。 */
  groupIndex?: number;
}

/** 关系实例行为持续时段。 */
export interface CreateOntologyActionVisibilityWindow {
  startTime: number;
  endTime: number;
}

/** 关系实例 / 应用行为 linkMapping。 */
export interface CreateOntologyActionLinkMapping {
  /** 关系唯一标识。应用行为多选时按勾选顺序用英文逗号拼接；不选则不传 linkMapping。 */
  ontologyLinkUniqIdentifier: string;
  targetStatus?: "ENABLE" | "DISABLE" | "DELETE";
  visibilityWindows?: CreateOntologyActionVisibilityWindow[];
}

/** 创建行为请求体（属性值 / 关系实例 / 基础算子 / 基础函数 / 应用行为按字段选用）。 */
export interface CreateOntologyActionParams {
  /** 对象空间 id。 */
  ontologySpaceId: number;
  actionApi: string;
  displayName: string;
  description?: string;
  categoryId: number;
  /** 属性值 / 关系实例必填；基础函数不传顶层，改用 basicFunction.ontologyIdentifiers。 */
  ontologyIdentifier?: string;
  actionKind: CreateOntologyActionKind;
  /** 基础行为必填；应用行为不传。 */
  subjectType?: CreateOntologyActionSubjectType;
  /** 属性值 / 关系实例行为必填；基础算子 / 基础函数 / 应用行为不传。 */
  operation?: CreateOntologyActionOperation;
  /** 属性值行为必填。 */
  storageGroup?: string;
  /** 基础算子 / 应用行为：绑定的函数 api。 */
  functionApi?: string;
  /** 基础算子固定 RESULT_ONLY；应用行为不传顶层 outputMode。 */
  outputMode?: CreateOntologyActionOutputMode;
  /** 属性值 / 基础算子 / 应用行为的参数绑定。 */
  mappingIns?: CreateOntologyActionMappingIn[];
  /** 关系实例 / 应用行为必填。 */
  linkMapping?: CreateOntologyActionLinkMapping;
  /** 基础函数行为配置；subjectType=BASIC_FUNCTION 时必填。 */
  basicFunction?: CreateOntologyActionBasicFunction;
}

/** 创建行为成功响应 data；文档约定为 null。 */
export type CreateOntologyActionData = null;

/** 编辑行为请求体；与创建一致，靠 actionApi 定位。 */
export type EditOntologyActionParams = CreateOntologyActionParams;

/** 编辑行为成功响应 data；文档约定为 null。 */
export type EditOntologyActionData = null;
