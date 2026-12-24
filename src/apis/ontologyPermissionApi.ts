import type {
  ApiResponse,
  GetOntologyPermissionSpacesData,
  GetOntologyPermissionSpaceUsersData,
  PutOntologyPermissionSpaceUserData,
  PutOntologyPermissionSpaceUserParams,
} from "@/types";
import { request } from "@/utils/request";

/** 查询当前用户可管理的空间列表。 */
export function getOntologyPermissionSpacesInterface(): Promise<ApiResponse<GetOntologyPermissionSpacesData>> {
  return request<GetOntologyPermissionSpacesData>({
    url: DOMAIN_CONFIG.ONTOLOGYMANAGE_URL + "/ontology/permission/spaces",
    method: "get",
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
