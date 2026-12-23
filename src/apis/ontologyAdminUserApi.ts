import type {
  ApiResponse,
  DeleteOntologyAdminUserData,
  GetOntologyAdminUsersData,
  GetOntologyAdminUsersParams,
  PostOntologyAdminUsersData,
  PostOntologyAdminUsersParams,
  PutOntologyAdminUserData,
  PutOntologyAdminUserParams,
  PutOntologyAdminUserPasswordData,
  PutOntologyAdminUserPasswordParams,
} from "@/types";
import { request } from "@/utils/request";

/**
 * @description 查询用户管理列表。
 * 请求方式：GET `/ontology/admin/users`
 * @param params 可选用户名模糊查询关键词。
 * @returns 标准 API 响应，data 为用户及其空间角色列表。
 */
export function getOntologyAdminUsersInterface(params: GetOntologyAdminUsersParams = {}): Promise<ApiResponse<GetOntologyAdminUsersData>> {
  return request<GetOntologyAdminUsersData>({
    url: DOMAIN_CONFIG.ONTOLOGYMANAGE_URL + "/ontology/admin/users",
    method: "get",
    params,
  });
}

/**
 * @description 新增界面用户或 OpenAPI 用户。
 * 请求方式：POST `/ontology/admin/users`
 * @param params 用户类型、身份信息、头像 URL 和空间角色绑定。
 * @returns 标准 API 响应，data 为创建后的用户信息。
 */
export function postOntologyAdminUsersInterface(params: PostOntologyAdminUsersParams): Promise<ApiResponse<PostOntologyAdminUsersData>> {
  return request<PostOntologyAdminUsersData>({
    url: DOMAIN_CONFIG.ONTOLOGYMANAGE_URL + "/ontology/admin/users",
    method: "post",
    data: params,
  });
}

/** 编辑用户头像和空间角色绑定。 */
export function putOntologyAdminUserInterface(userId: number, params: PutOntologyAdminUserParams): Promise<ApiResponse<PutOntologyAdminUserData>> {
  return request<PutOntologyAdminUserData>({
    url: `${DOMAIN_CONFIG.ONTOLOGYMANAGE_URL}/ontology/admin/users/${userId}`,
    method: "put",
    data: params,
  });
}

/** 删除用户。 */
export function deleteOntologyAdminUserInterface(userId: number): Promise<ApiResponse<DeleteOntologyAdminUserData>> {
  return request<DeleteOntologyAdminUserData>({
    url: `${DOMAIN_CONFIG.ONTOLOGYMANAGE_URL}/ontology/admin/users/${userId}`,
    method: "delete",
  });
}

/** 重置界面用户密码。 */
export function putOntologyAdminUserPasswordInterface(
  userId: number,
  params: PutOntologyAdminUserPasswordParams,
): Promise<ApiResponse<PutOntologyAdminUserPasswordData>> {
  return request<PutOntologyAdminUserPasswordData>({
    url: `${DOMAIN_CONFIG.ONTOLOGYMANAGE_URL}/ontology/admin/users/${userId}/password`,
    method: "put",
    data: params,
  });
}
