import type { ApiResponse, OntologyLinkOptionRecord, OntologyLinkOptionsParams } from "@/types";
import { request } from "@/utils/request";

/**
 * @description GET /ontology/link/by_ontology，根据对象唯一标识查询一跳关系。
 * @param params 查询参数，ontologyUniqueIdentifier 为当前对象唯一标识。
 * @returns 标准响应，data 为对象关系数组。
 */
export function getOntologyLinkOptionsInterface(params: OntologyLinkOptionsParams): Promise<ApiResponse<OntologyLinkOptionRecord[]>> {
  return request<OntologyLinkOptionRecord[]>({
    url: DOMAIN_CONFIG.ONTOLOGYMANAGE_URL + "/ontology/link/by_ontology",
    method: "get",
    params,
  });
}
