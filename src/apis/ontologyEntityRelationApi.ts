import type { ApiResponse, DeleteEntityRelationParams, UpdateEntityRelationParams } from "@/types";
import { request } from "@/utils/request";

/**
 * @description DELETE /ontology/entity/delete_relation，按关系及两端实体原始主键删除单条边。
 * @param data 实体关系查询返回的关系标识与两端原始主键。
 * @returns 标准响应，data 的具体结构未限定。
 */
export function deleteEntityRelationInterface(data: DeleteEntityRelationParams): Promise<ApiResponse<unknown>> {
  return request<unknown>({ url: DOMAIN_CONFIG.ONTOLOGYMANAGE_URL + "/ontology/entity/delete_relation", method: "delete", data });
}

/**
 * @description PUT /ontology/entity/update_relation，更新实体关系的状态及可见时间窗口。
 * @param data 关系标识、两端实体原始主键、状态和可选时间窗口。
 * @returns 标准响应；文档未限定 data 结构。
 */
export function putUpdateEntityRelationInterface(data: UpdateEntityRelationParams): Promise<ApiResponse<unknown>> {
  return request<unknown>({ url: DOMAIN_CONFIG.ONTOLOGYMANAGE_URL + "/ontology/entity/update_relation", method: "put", data });
}
