import type {
  ApiResponse,
  DeleteOntologyAdminRoleData,
  GetOntologyAdminRolesData,
  GetOntologyAdminRolesParams,
  PostOntologyAdminRolesData,
  PostOntologyAdminRolesParams,
  PutOntologyAdminRoleData,
  PutOntologyAdminRoleParams,
} from "@/types";
import { request } from "@/utils/request";

/**
 * @description 查询界面用户与 OpenAPI 角色列表。
 * 请求方式：GET `/ontology/admin/roles`
 * @param params 可选角色类型过滤，不传时返回全部角色。
 * @returns 标准 API 响应，data 为角色列表，每项包含全部 12 个权限及 selected 状态。
 */
export function getOntologyAdminRolesInterface(params: GetOntologyAdminRolesParams = {}): Promise<ApiResponse<GetOntologyAdminRolesData>> {
  return request<GetOntologyAdminRolesData>({
    url: DOMAIN_CONFIG.ONTOLOGYMANAGE_URL + "/ontology/admin/roles",
    method: "get",
    params,
  });
}

/**
 * @description 编辑自定义角色名称和权限。
 * 请求方式：PUT `/ontology/admin/roles/{id}`
 * @param id 角色主键。
 * @param params 编辑角色参数，权限数组整体替换。
 * @returns 标准 API 响应，data 为更新后的角色 RoleVO。
 */
export function putOntologyAdminRoleInterface(id: number, params: PutOntologyAdminRoleParams): Promise<ApiResponse<PutOntologyAdminRoleData>> {
  return request<PutOntologyAdminRoleData>({
    url: `${DOMAIN_CONFIG.ONTOLOGYMANAGE_URL}/ontology/admin/roles/${id}`,
    method: "put",
    data: params,
  });
}

/**
 * @description 删除自定义角色。
 * 请求方式：DELETE `/ontology/admin/roles/{id}`
 * @param id 角色主键。
 * @returns 标准 API 响应。
 */
export function deleteOntologyAdminRoleInterface(id: number): Promise<ApiResponse<DeleteOntologyAdminRoleData>> {
  return request<DeleteOntologyAdminRoleData>({
    url: `${DOMAIN_CONFIG.ONTOLOGYMANAGE_URL}/ontology/admin/roles/${id}`,
    method: "delete",
  });
}

/**
 * @description 新建界面用户角色。
 *
 * 请求方式：POST `/ontology/admin/roles`
 *
 * @param params 新建角色参数。
 * @param {string} params.roleCode 角色编码，大写字母开头，仅含大写字母、数字和下划线。
 * @param {string} params.roleName 角色名称。
 * @param {"USER"} [params.roleType] 角色类型，只能是 USER。
 * @param {string[]} [params.permissionCodes] 权限编码数组，可为空。
 * @returns 标准 API 响应，data 为新建角色 RoleVO。
 */
export function postOntologyAdminRolesInterface(params: PostOntologyAdminRolesParams): Promise<ApiResponse<PostOntologyAdminRolesData>> {
  return request<PostOntologyAdminRolesData>({
    url: DOMAIN_CONFIG.ONTOLOGYMANAGE_URL + "/ontology/admin/roles",
    method: "post",
    data: params,
  });
}
