import type { UserPermissionResourceAccess, UserPermissionRoleItem, UserPermissionSpaceOption, UserPermissionUserItem } from "@/types";

/** 用户管理页可选空间演示列表；后续接入真实接口后删除。 */
export const userPermissionSpaceOptionMock: UserPermissionSpaceOption[] = [
  { spaceId: "space-1", displayName: "xxx战场" },
  { spaceId: "space-2", displayName: "演示空间" },
  { spaceId: "space-3", displayName: "试验空间" },
];

/**
 * @description 创建六类资源均为读的角色权限。
 * @returns 只读权限配置。
 */
function createReadRoleAccess(): UserPermissionResourceAccess {
  return {
    space: "read",
    object: "read",
    relation: "read",
    function: "read",
    behavior: "read",
    behaviorSchedule: "read",
  };
}

/**
 * @description 创建六类资源均为写的角色权限。
 * @returns 全写权限配置。
 */
function createWriteRoleAccess(): UserPermissionResourceAccess {
  return {
    space: "write",
    object: "write",
    relation: "write",
    function: "write",
    behavior: "write",
    behaviorSchedule: "write",
  };
}

/** 角色管理页初始演示角色；后续接入真实接口后删除。 */
export const userPermissionRoleListMock: UserPermissionRoleItem[] = [
  {
    id: "role-space-read",
    displayName: "空间读",
    kind: "builtin",
    audience: "ui",
    permissions: createReadRoleAccess(),
  },
  {
    id: "role-space-write",
    displayName: "空间写",
    kind: "builtin",
    audience: "ui",
    permissions: {
      ...createReadRoleAccess(),
      space: "write",
    },
  },
  {
    id: "role-space-admin",
    displayName: "空间admin",
    kind: "builtin",
    audience: "ui",
    permissions: createWriteRoleAccess(),
  },
  {
    id: "role-openapi-space-read",
    displayName: "openApi空间读",
    kind: "builtin",
    audience: "openapi",
    permissions: createReadRoleAccess(),
  },
  {
    id: "role-openapi-space-write",
    displayName: "openApi空间写",
    kind: "builtin",
    audience: "openapi",
    permissions: {
      ...createReadRoleAccess(),
      space: "write",
    },
  },
];

/** 用户管理页初始演示用户列表；后续接入真实接口后删除。 */
export const userPermissionUserListMock: UserPermissionUserItem[] = [
  {
    username: "admin",
    apiKey: "",
    userKind: "ui",
    createdTime: "2026-12-01 09:00:00",
    spaceRoles: [{ spaceId: "space-1", roleId: "role-space-admin", roleCode: "PLATFORM_ADMIN" }],
  },
  {
    username: "operator-a",
    apiKey: "",
    userKind: "ui",
    createdTime: "2026-12-08 10:30:00",
    spaceRoles: [{ spaceId: "space-1", roleId: "role-space-write" }],
  },
  {
    username: "viewer-b",
    apiKey: "",
    userKind: "ui",
    createdTime: "2026-12-15 16:45:00",
    spaceRoles: [{ spaceId: "space-1", roleId: "role-space-read" }],
  },
  {
    username: "",
    apiKey: "oak_001",
    userKind: "openapi",
    createdTime: "2026-12-02 09:15:00",
    spaceRoles: [{ spaceId: "space-1", roleId: "role-openapi-space-write" }],
  },
  {
    username: "",
    apiKey: "oak_002",
    userKind: "openapi",
    createdTime: "2026-12-10 14:20:00",
    spaceRoles: [{ spaceId: "space-2", roleId: "role-openapi-space-read" }],
  },
];
