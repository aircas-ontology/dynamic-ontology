import type { ApiResponse, GetOntologyAdminOntologyLogsData, GetOntologyAdminOntologyLogsParams } from "@/types";
import { request } from "@/utils/request";

/**
 * @description 分页查询操作日志。
 * 请求方式：GET `/ontology/admin/ontology-logs`
 * @param params 可选筛选条件和分页参数；未传页码和每页条数时由后端分别默认 1 和 20。
 * @returns 标准 API 响应，data 为操作日志分页结果。
 */
export function getOntologyAdminOntologyLogsInterface(params: GetOntologyAdminOntologyLogsParams = {}): Promise<ApiResponse<GetOntologyAdminOntologyLogsData>> {
  return request<GetOntologyAdminOntologyLogsData>({
    url: DOMAIN_CONFIG.ONTOLOGYMANAGE_URL + "/ontology/admin/ontology-logs",
    method: "get",
    params,
  });
}
