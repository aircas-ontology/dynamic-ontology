import type { ApiResponse, GetOntologyTableFieldMappingData, GetOntologyTableFieldMappingParams } from "@/types";
import { request } from "@/utils/request";

/**
 * @description 查询对象主表在数据湖中的主子表字段映射。
 *
 * 请求方式：GET `/ontology/meta/table_field_mapping`
 *
 * @param params 查询参数。
 * @param params.ontologyUniqueIdentifier 对象唯一标识。
 * @returns 标准 API 响应，data 为主子表字段映射列表。
 */
export function getOntologyTableFieldMappingInterface(params: GetOntologyTableFieldMappingParams): Promise<ApiResponse<GetOntologyTableFieldMappingData>> {
  return request<GetOntologyTableFieldMappingData>({
    url: DOMAIN_CONFIG.ONTOLOGYMANAGE_URL + "/ontology/meta/table_field_mapping",
    method: "get",
    params,
  });
}
