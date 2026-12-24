import type {
  ApiResponse,
  GetOntologyPermissionSpacesData,
  GetOntologyPermissionSpacesParams,
  GetOntologyPermissionSpaceUsersData,
  PutOntologyPermissionSpaceUserData,
  PutOntologyPermissionSpaceUserParams,
} from "@/types";
import { request } from "@/utils/request";

/**
 * @description 按名称和类型查询当前用户可管理的空间。
 * 请求方式：GET /ontology/permission/spaces
 * @param params 可选筛选条件。displayName 为空间名称，type 为 0 时查询空间，1 查询主题，省略时不限类型。
 * @returns 包含可管理空间列表的响应。
 */
export function getOntologyPermissionSpacesInterface(params: GetOntologyPermissionSpacesParams = {}): Promise<ApiResponse<GetOntologyPermissionSpacesData>> {
  return request<GetOntologyPermissionSpacesData>({
    url: DOMAIN_CONFIG.ONTOLOGYMANAGE_URL + "/ontology/permission/spaces",
    method: "get",
    params,
  });
}

/** 查询指定空间下的用户权限列表。 */
export function getOntologyPermissionSpaceUsersInterface(spaceId: number): Promise<ApiResponse<GetOntologyPermissionSpaceUsersData>> {
  return request<GetOntologyPermissionSpaceUsersData>({
    url: `${DOMAIN_CONFIG.ONTOLOGYMANAGE_URL}/ontology/permission/spaces/${spaceId}/users`,
    method: "get",
  });
}

/** 更新指定空间下用户的角色。 */
export function putOntologyPermissionSpaceUserInterface(
  spaceId: number,
  userId: number,
  params: PutOntologyPermissionSpaceUserParams,
): Promise<ApiResponse<PutOntologyPermissionSpaceUserData>> {
  return request<PutOntologyPermissionSpaceUserData>({
    url: `${DOMAIN_CONFIG.ONTOLOGYMANAGE_URL}/ontology/permission/spaces/${spaceId}/users/${userId}`,
    method: "put",
    data: params,
  });
}
