import type { TestOntologyActionInputMode } from "../apis/testOntologyActionType";
import type { OntologyEntityInfo, OntologyEntityRowDetailPagePropertyInfo, TestOntologyActionParams } from "../index";

/** 应用行为入出参层级树节点（对齐脚本函数测试展示）。 */
export interface BehaviorApplicationParamTreeNode {
  paramName: string;
  paramType: string;
  category: string;
  paramOrder: number;
  referenceType: string;
  description?: string;
  /** 顶层 functionParams.paramId；嵌套 fields 常缺省。 */
  paramId?: number;
  fields?: BehaviorApplicationParamTreeNode[];
}

/** 行为查看入出参行。 */
export interface SpaceBehaviorActionInfoViewParamRow {
  rowKey: string;
  /** mappingIns.functionParamId；用于与 functionParams 树节点匹配。 */
  functionParamId: number | null;
  paramName: string;
  /**
   * 测试请求键：嵌套字段为 `顶层paramName.parameterName`，否则为 parameterName。
   */
  requestParamKey: string;
  paramPath: string;
  paramType: string;
  /** 属性展示名称（mappingIns.displayName）。 */
  propertyDisplayName: string;
  /** 属性类型（mappingIns.propertyType）。 */
  propertyType: string;
  description: string;
  sourceType: string;
  sourceConfig: string;
  propertyUniqueIdentifier: string;
  ontologyUniqueIdentifier: string;
  /** mappingIns.ontologyName；详情绑定列展示。 */
  ontologyName: string;
  functionParamExpression: string;
  outputMode: string;
  /** mappingIns.storageGroup；应用行为测试非 main 时需选子表行。 */
  storageGroup: string;
  /** mappingIns.groupIndex；缺省按第 0 组。 */
  groupIndex?: number;
  /** 绑定摘要文案。 */
  bindSummary: string;
}

/** 测试弹窗可选的实体属性数据行。 */
export interface BehaviorTestEntityDataRow {
  rowKey: string;
  storageGroup: string;
  dataPrimaryKey: string | number | boolean | Record<string, unknown>;
  dataPrimaryKeyLabel: string;
  propertySummary: string;
  /** 分页行属性；下拉按当前入参匹配展示对应 propertyValue。 */
  props?: OntologyEntityRowDetailPagePropertyInfo[];
}

/** 关系实例测试挂载侧。 */
export type RelationMountSide = "from" | "to" | "";

/** 测试弹窗实体表格行。 */
export interface BehaviorTestEntityRow {
  rowKey: string;
  displayName: string;
  primaryKeyLabel: string;
  ontologyName: string;
  propertySummary: string;
  primaryKey: string | number;
  /** 从已保存执行参数回填的原始主键，避免复杂主键被展示字符串替代。 */
  savedPrimaryKey?: TestOntologyActionParams["entityPrimaryKey"];
  raw: OntologyEntityInfo;
}

/** 测试弹窗外部输入参数行。 */
export interface BehaviorTestParamRow {
  rowKey: string;
  /** params 提交键：嵌套为 `顶层paramName.parameterName`，顶层标量为 parameterName。 */
  paramName: string;
  /** 属性展示名称。 */
  propertyDisplayName: string;
  /** 属性类型。 */
  propertyType: string;
}

/** 应用行为 PROPERTY / WRITE_PROPERTY 对象实例选择器状态（按侧别 + requestParamKey 独立）。 */
export interface ApplicationOntologyEntityPicker {
  /** 选择器键：`input::requestParamKey` 或 `output::requestParamKey`。 */
  pickerKey: string;
  /** 叶子参数名（展示用）。 */
  paramName: string;
  /** 完整参数路径键。 */
  requestParamKey: string;
  ontologyUniqueIdentifier: string;
  label: string;
  /**
   * 入参 PROPERTY 为 multiple：表单单选草稿，经添加累加多条记录后提交；
   * 写回出参为 single：表单单选直接提交。
   */
  selectionMode: "single" | "multiple";
  loading: boolean;
  error: string;
  rows: BehaviorTestEntityRow[];
  total: number;
  page: number;
  pageSize: number;
  /** 实例列表服务端搜索关键字。 */
  keyword?: string;
  /** 已选行键（跨页保留）。 */
  selectedRowKeys: string[];
  /** 已选实体（跨页保留）。 */
  selectedEntities: BehaviorTestEntityRow[];
}

/** 非 main 存储分组下，单个已选实例对应的数据行选择槽。 */
export interface ApplicationStorageGroupEntitySlot {
  entityRowKey: string;
  entityPrimaryKey: string | number | boolean | Record<string, unknown>;
  entityDisplayName: string;
  loading: boolean;
  error: string;
  rows: BehaviorTestEntityDataRow[];
  total: number;
  page: number;
  pageSize: number;
  /** 多选数据行键；单实例可对应多行。 */
  selectedRowKeys: string[];
  /** 多选数据行；与 selectedRowKeys 对齐。 */
  selectedDataRows: BehaviorTestEntityDataRow[];
  /** 兼容字段：等同 selectedRowKeys[0]。 */
  selectedRowKey: string;
  /** 兼容字段：等同 selectedDataRows[0]。 */
  selectedDataRow: BehaviorTestEntityDataRow | null;
}

/** 应用行为非 main 存储分组数据行选择器状态（按 requestParamKey 独立）。 */
export interface ApplicationStorageGroupPicker {
  /** requestParamKey::storageGroup */
  pickerKey: string;
  /** 叶子参数名（展示用）。 */
  paramName: string;
  /** 完整参数路径键。 */
  requestParamKey: string;
  ontologyUniqueIdentifier: string;
  storageGroup: string;
  label: string;
  /** 按已选实例维护的数据行槽位。 */
  entitySlots: ApplicationStorageGroupEntitySlot[];
}

/** 入参 PROPERTY 多选经「添加」固化后的绑定记录。 */
export interface ApplicationInputBindingRecord {
  /** 稳定键：实体主键 + 可选数据行主键。 */
  recordKey: string;
  entityPrimaryKey: string | number | boolean | Record<string, unknown>;
  entityDisplayName: string;
  dataPrimaryKey?: string | number | boolean | Record<string, unknown> | null;
  dataPrimaryKeyLabel?: string;
}

/** 应用行为 GROUP 测试中的单组草稿。 */
export interface ApplicationTestGroupDraft {
  /** 组稳定键。 */
  groupKey: string;
  /** 本组 PROPERTY 入参绑定记录（按 requestParamKey / paramName）。 */
  inputBindingRecords: Record<string, ApplicationInputBindingRecord[]>;
  /** 本组 EXTERNAL 输入草稿（键为 requestParamKey / paramName）。 */
  externalValues: Record<string, string>;
  /** 本组关系 From 已选行键；空表示未选。 */
  selectedFromRowKey: string;
  /** 本组关系 To 已选行键；空表示未选。 */
  selectedToRowKey: string;
}

/** 应用行为 CARTESIAN 单个入参轴上的一个候选。 */
export interface ApplicationCartesianAxisCandidate {
  /** 候选稳定键。 */
  candidateKey: string;
  /** 该候选内 PROPERTY 绑定（按叶子 paramName）。 */
  inputBindingRecords: Record<string, ApplicationInputBindingRecord[]>;
}

/** 应用行为子表读取规则草稿（按完整参数路径）。 */
export interface ApplicationListReadRuleDraft {
  /** 读取行数文案；提交时解析为正整数或 -1（全选）。 */
  rowCount: string;
  /** 排序属性 apiName。 */
  orderByProperty: string;
  /** 排序方向。 */
  sort: "ASC" | "DESC";
}

/** 可独立恢复的行为参数配置；仅保存数据，不执行接口。 */
export interface BehaviorParameterSnapshot {
  actionApi: string;
  spaceId: string;
  request: TestOntologyActionParams;
  values: Record<string, string>;
  inputBindings: Record<string, ApplicationInputBindingRecord[]>;
  /** 应用测试入参模式；缺省视为旧扁平绑定。 */
  inputMode?: TestOntologyActionInputMode;
  /** GROUP 多组草稿；缺省时回退 inputBindings 作为第一组。 */
  testGroups?: ApplicationTestGroupDraft[];
  /** CARTESIAN 各入参轴候选；键为顶层 paramName。 */
  cartesianAxes?: Record<string, ApplicationCartesianAxisCandidate[]>;
  /** 子表读取规则草稿；键为 requestParamKey。 */
  listReadRules?: Record<string, ApplicationListReadRuleDraft>;
  ontologyPickers: ApplicationOntologyEntityPicker[];
  storagePickers: ApplicationStorageGroupPicker[];
  fromEntities: BehaviorTestEntityRow[];
  toEntities: BehaviorTestEntityRow[];
}
/** 调度可选行为类别；排除基础行为。 */
export type ScheduleBehaviorKind = "application" | "behaviorTree";

/** 调度行为选项，稳定标识与显示名称分离。 */
export interface ScheduleBehaviorOption {
  id: string;
  actionApi: string;
  displayName: string;
  ontologyUniqIdentifier: string;
  /** 应用行为或行为树；决定参数组件。 */
  kind: ScheduleBehaviorKind;
}
