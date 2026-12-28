/** 应用行为测试中单个参数的对象实例绑定。 */
export interface TestOntologyActionEntityBinding {
  /** 对象实例主键。 */
  entityPrimaryKey: string | number | boolean | Record<string, unknown>;
  /** 非 main 存储分组 → 数据行主键；main 或无需子表时省略。 */
  dataPrimaryKeys?: Record<string, string | number | boolean | Record<string, unknown>>;
}

/** 应用行为测试关系两端主键列表。 */
export interface TestOntologyActionLinkEntityPrimaryKeys {
  /** From 侧实例主键列表（可多选）。 */
  from: Array<string | number | boolean | Record<string, unknown>>;
  /** To 侧实例主键列表（可多选）。 */
  to: Array<string | number | boolean | Record<string, unknown>>;
}

/** 应用行为测试入参模式。 */
export type TestOntologyActionInputMode = "GROUP" | "OBJECT" | "CARTESIAN";

/** 子表读取规则单项；键为完整参数路径（如 tracks.time）。 */
export interface TestOntologyActionListReadRule {
  /** 每个实例读取行数；-1 表示读取全部行。 */
  rowCount: number;
  /** 排序属性 apiName；须属于该存储分组。全选时省略。 */
  orderByProperty?: string;
  /** 排序方向。全选时省略。 */
  sort?: "ASC" | "DESC";
}

/** 行为测试请求体。 */
export interface TestOntologyActionParams {
  /** 对象空间 id。 */
  ontologySpaceId: string;
  /** 行为 api。 */
  actionApi: string;
  /**
   * 应用行为入参模式；分组测试传 GROUP。
   */
  inputMode?: TestOntologyActionInputMode;
  /**
   * 行为挂载侧实体主键。
   * 属性值/关系实例等场景必填；基础函数单对象测试可选，未选实例时不传。
   */
  entityPrimaryKey?: string | number | boolean | Record<string, unknown>;
  /**
   * 实例主键映射：
   * - 应用行为关系两端：`{ from: [], to: [] }`（GROUP 时与组序对齐）
   * - 基础函数多对象：对象唯一标识 → 实例主键
   */
  entityPrimaryKeys?: TestOntologyActionLinkEntityPrimaryKeys | Record<string, string | number | boolean | Record<string, unknown>>;
  /**
   * 应用行为测试入参绑定。
   * - 默认/旧格式：参数键 → 实例绑定数组；
   * - GROUP 一级 List：参数键 → 组列表，每组为绑定数组（二维）；
   * - GROUP 一级非 List：参数键 → 与组序对齐的一维绑定数组；
   * - CARTESIAN：参数键 → 候选列表，每候选为绑定数组（二维）。
   */
  inputParams?: Record<string, TestOntologyActionEntityBinding[] | TestOntologyActionEntityBinding[][]>;
  /**
   * 应用行为测试出参绑定。
   * 新结构为数组：下标即 groupIndex，每项是参数路径 → 单个实例绑定。
   * 旧快照仍可能是参数路径 → 单个实例绑定。
   */
  outputParams?: Record<string, TestOntologyActionEntityBinding> | Array<Record<string, TestOntologyActionEntityBinding>>;
  /** 分组表行主键；属性值修改/删除必填。 */
  dataPrimaryKey?: string | number | boolean | Record<string, unknown>;
  /** 关系对端实体主键；实例关系行为必填。 */
  linkEntityPrimaryKey?: string | number | boolean | Record<string, unknown>;
  /** 基础函数回写目标实例主键；创建时配置了 writeBack 时传。 */
  writeBackEntityPrimaryKey?: string | number | boolean | Record<string, unknown>;
  /**
   * 外部输入取值。
   * - 应用行为 GROUP：与组序对齐的对象数组，每组一份参数名 → 值；
   * - 应用行为 OBJECT / CARTESIAN：参数名 → 值（各组共用）；
   * - 基础函数：过滤条件 `propertyApiName` → 值（`IN`/`NOT_IN` 为数组，`BETWEEN`/`NOT_BETWEEN` 为长度 2 的数组）。
   */
  params?: Record<string, unknown> | Array<Record<string, unknown>>;
  /**
   * 子表读取规则：完整参数路径 → 规则。
   * 三种模式均可传；未选手表数据行时使用。
   */
  listReadRules?: Record<string, TestOntologyActionListReadRule>;
}

/** 行为测试业务结果。 */
export interface TestOntologyActionResult {
  /** 行为 api。 */
  actionApi: string;
  /** 本次落库动作说明。 */
  message: string;
  /** 算子返回结果（JSON）；不绑算子时为空。 */
  result: string;
}

/** 行为测试响应 data；文档样例可为 null。 */
export type TestOntologyActionData = TestOntologyActionResult | null;
