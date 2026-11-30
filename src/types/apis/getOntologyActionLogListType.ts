/** 执行来源。 */
export type OntologyActionLogHandleType = "TASK" | "RULE" | "MANUAL";

/** 执行状态。 */
export type OntologyActionLogTaskStatus = "PENDING" | "FAILED" | "COMPLETED";

/** 按行为分页查询执行日志请求参数（扁平 query）。 */
export interface GetOntologyActionLogListParams {
  /** 对象空间 id，必填。 */
  ontologySpaceId: number;
  /** 行为 api，必填。 */
  actionApi: string;
  /** 按来源筛选；不传返回全部。 */
  type?: OntologyActionLogHandleType | string;
  /** 按执行状态筛选。 */
  taskStatus?: OntologyActionLogTaskStatus | string;
  /** 触发时间起点，格式 yyyy-MM-dd HH:mm:ss。 */
  beginTime?: string;
  /** 触发时间终点，格式 yyyy-MM-dd HH:mm:ss。 */
  endTime?: string;
  /** 页码，默认 1。 */
  pageNum?: number;
  /** 每页条数，默认 10。 */
  pageSize?: number;
}

/** 执行日志条目（ActionExecuteLogVO）。 */
export interface GetOntologyActionLogListItem {
  /** 日志 id。 */
  id?: number;
  /** 执行来源。 */
  actionHandleType?: OntologyActionLogHandleType | string | null;
  /** 记录归属 id。 */
  actionHandleId?: number | null;
  /** 调度名称；人工执行为空。 */
  schedulingName?: string | null;
  /** 执行状态。 */
  taskStatus?: OntologyActionLogTaskStatus | string | null;
  /** 日志消息。 */
  msg?: string | null;
  /** 执行结果。 */
  executeResult?: string | null;
  /** 请求参数。 */
  requestParam?: string | null;
  /** 触发时间。 */
  triggerTime?: string | null;
  /** 开始执行时间。 */
  executeStartTime?: string | null;
  /** 完成时间。 */
  completeTime?: string | null;
  /** 执行机 IP。 */
  executorIp?: string | null;
  /** 执行机主机名。 */
  executorHost?: string | null;
}

/** 按行为分页查询执行日志响应 data（PageActionExecuteLogVO）。 */
export interface GetOntologyActionLogListData {
  /** 执行日志列表。 */
  records?: GetOntologyActionLogListItem[] | null;
  /** 总条数。 */
  total?: number | null;
  /** 每页条数。 */
  size?: number | null;
  /** 当前页。 */
  current?: number | null;
  /** 总页数（已废弃）。 */
  pages?: number | null;
}
