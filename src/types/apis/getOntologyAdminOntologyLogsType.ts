/** 操作日志分页查询参数。 */
export interface GetOntologyAdminOntologyLogsParams {
  sourceType?: string;
  resourceType?: string;
  operationName?: string;
  userId?: number;
  username?: string;
  spaceId?: number;
  status?: string;
  startTime?: string;
  endTime?: string;
  pageNum?: number;
  pageSize?: number;
}

/** 操作日志记录。 */
export interface OntologyLog {
  id?: string;
  sourceType?: string;
  resourceType?: string;
  operationName?: string;
  userId?: number;
  username?: string;
  operatorRole?: string;
  spaceId?: number;
  spaceName?: string;
  requestId?: string;
  requestUri?: string;
  requestParams?: string;
  status?: string;
  message?: string;
  durationMs?: number;
  clientIp?: string;
  createTime?: string;
}

/** 操作日志分页数据。 */
export interface GetOntologyAdminOntologyLogsData {
  records: OntologyLog[];
  total: number;
  size: number;
  current: number;
  pages: number;
}
