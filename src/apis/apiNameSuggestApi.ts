import type { ApiNameSuggestParam, ApiNameSuggestVO, ApiResponse } from "@/types";
import { request } from "@/utils/request";

/**
 * @description 根据中文显示名称建议英文 apiName，仅供前端编辑参考。
 *
 * 请求方式：POST `/ontology/api_name/suggest`
 *
 * @param params 建议参数。
 * @param params.displayName 中文名称。
 * @param params.kind apiName 所属类型，决定查重作用域。
 * @param params.spaceId 对象空间 ID；META / LINK_GROUP / FUNCTION / ACTION 时必传。
 * @param params.ontologyId 对象 uniqueIdentifier；PROPERTY 时必传。
 * @returns 标准 API 响应，data 为建议结果。
 */
export function postApiNameSuggestInterface(params: ApiNameSuggestParam): Promise<ApiResponse<ApiNameSuggestVO>> {
  return request<ApiNameSuggestVO>({
    url: DOMAIN_CONFIG.ONTOLOGYMANAGE_URL + "/ontology/api_name/suggest",
    method: "post",
    data: params,
  });
}
