import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import test from "node:test";
import { compileScript, parse } from "@vue/compiler-sfc";
import { ModuleKind, transpileModule } from "typescript";
import * as Vue from "vue";
import { effectScope } from "vue";
import { renderToString } from "vue/server-renderer";

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "@/apis") {
      return {
        shortCircuit: true,
        url:
          "data:text/javascript," +
          encodeURIComponent(`
            export async function getOntologyAdminRolesInterface() { return { data: [] }; }
            export async function putOntologyAdminRoleInterface() { return { data: {} }; }
            export async function deleteOntologyAdminRoleInterface() {}
          `),
      };
    }
    if (specifier === "@/types") {
      specifier = new URL("../src/types/index.ts", import.meta.url).href;
    } else if (specifier.startsWith("@/")) {
      const bare = specifier.slice(2);
      const withTs = new URL(`../src/${bare}${bare.endsWith(".ts") ? "" : ".ts"}`, import.meta.url);
      const withIndex = new URL(`../src/${bare}/index.ts`, import.meta.url);
      if (existsSync(withTs)) specifier = withTs.href;
      else if (existsSync(withIndex)) specifier = withIndex.href;
    }
    return nextResolve(specifier, context);
  },
});

import { userPermissionRoleListMock } from "../src/mocks/userPermissionMock/userPermissionMock.ts";
const { useRoleManagement } = await import("../src/views/UserPermission/composables/useRoleManagement.ts");
import {
  createDefaultRoleResourceAccess,
  createRoleManagementRole,
  deleteRoleManagementRole,
  formatRoleManagementAudienceLabel,
  formatRoleManagementKindLabel,
  formatRoleManagementUpdateTime,
  listRoleManagementRoles,
  mapOntologyAdminRoleVoToRoleItem,
  mapResourceAccessToPermissionCodes,
  resetRoleManagementMockStore,
  updateRoleManagementAccess,
  updateRoleManagementRole,
  USER_PERMISSION_RESOURCE_OPTIONS,
  validateRoleManagementDisplayName,
  validateRoleManagementPermissionAccess,
  validateRoleManagementRoleCode,
} from "../src/views/UserPermission/utils/roleManagementMockStore.ts";
import {
  createUserManagementUser,
  hasUserManagementRoleAssignment,
  resetUserManagementMockStore,
} from "../src/views/UserPermission/utils/userManagementMockStore.ts";

/**
 * @description 读取相对仓库根目录的源文件文本。
 * @param {string} relativePath 相对路径。
 * @returns {string} 文件内容。
 */
function readSource(relativePath) {
  const fileUrl = new URL(`../${relativePath}`, import.meta.url);
  assert.equal(existsSync(fileUrl), true, `missing file: ${relativePath}`);
  return readFileSync(fileUrl, "utf8");
}

/**
 * @description 在独立作用域中创建角色管理状态。
 * @param {Parameters<typeof useRoleManagement>[0]} [options] 可选实现。
 * @returns {{ scope: import("vue").EffectScope, management: ReturnType<typeof useRoleManagement> }} 作用域与状态。
 */
function createRoleManagementScope(options = {}) {
  const scope = effectScope();
  const management = scope.run(() =>
    useRoleManagement({
      listRoles: async () => listRoleManagementRoles(),
      createRole: async (displayName, permissions, roleCode) => createRoleManagementRole(displayName, permissions, roleCode),
      updateRole: async (roleId, displayName, permissions) => updateRoleManagementRole(roleId, displayName, permissions),
      deleteRole: async (roleId) => {
        deleteRoleManagementRole(roleId);
      },
      ...options,
    }),
  );
  assert.ok(management);
  return { scope, management };
}

/**
 * @description 编译并渲染角色管理面板。
 * @param {object} [login] 登录权限。
 * @param {typeof userPermissionRoleListMock} [roles] 要渲染的角色列表。
 * @returns {Promise<string>} 面板 HTML。
 */
async function renderRoleManagementPanel(login = { role: "PLATFORM_ADMIN" }, roles = userPermissionRoleListMock) {
  const source = readSource("src/views/UserPermission/components/RoleManagementPanel.vue");
  const { descriptor } = parse(source);
  const compiled = compileScript(descriptor, { id: "role-management-panel", inlineTemplate: true });
  const { outputText } = transpileModule(compiled.content, { compilerOptions: { module: ModuleKind.CommonJS } });
  const exports = {};

  new Function("require", "exports", outputText)((id) => {
    if (id === "vue") return Vue;
    if (id === "@/utils/authToken") return { getLoginPermissions: () => login };
    if (id.includes("AircasLoading")) {
      return {
        __esModule: true,
        default: {
          setup:
            (_, { slots }) =>
            () =>
              Vue.h("span", slots.default?.()),
        },
      };
    }
    if (id === "element-plus") {
      return {
        ElMessageBox: { confirm: async () => {} },
        ElMessage: { error: () => {} },
      };
    }
    if (id.includes("RoleCreateDialog")) {
      return {
        __esModule: true,
        default: {
          props: ["modelValue", "busy", "error", "editingRole"],
          setup: () => () => Vue.h("div", { class: "role-create-dialog" }),
        },
      };
    }
    if (id.includes("useRoleManagement")) {
      return {
        useRoleManagement: () => ({
          roles: Vue.ref(roles),
          listStatus: Vue.ref("success"),
          listError: Vue.ref(""),
          createStatus: Vue.ref("idle"),
          createError: Vue.ref(""),
          editStatus: Vue.ref("idle"),
          editError: Vue.ref(""),
          deleteStatus: Vue.ref("idle"),
          deleteError: Vue.ref(""),
          loadRoleManagementRoles: async () => {},
          submitCreateRoleManagementRole: async () => true,
          submitUpdateRoleManagementRole: async () => true,
          submitDeleteRoleManagementRole: async () => true,
          updateRoleAccess: () => {},
        }),
      };
    }
    if (id.includes("roleManagementMockStore")) {
      return {
        USER_PERMISSION_RESOURCE_OPTIONS,
        formatRoleManagementAudienceLabel,
        formatRoleManagementKindLabel,
        formatRoleManagementUpdateTime,
      };
    }
    if (id.includes("createOntologyAdminRole")) {
      return { createOntologyAdminRole: async () => userPermissionRoleListMock[0] };
    }
    throw new Error(`Unexpected import: ${id}`);
  }, exports);

  const app = Vue.createSSRApp(exports.default);
  app.component("el-button", {
    setup:
      (_, { slots }) =>
      () =>
        Vue.h("button", { type: "button" }, slots.default?.()),
  });
  app.component("el-table", {
    props: ["data"],
    setup:
      (props, { slots }) =>
      () =>
        Vue.h("table", [slots.default?.(), ...(props.data ?? []).flatMap((row) => [Vue.h("td", row.displayName), Vue.h("td", row.kind)])]),
  });
  app.component("el-table-column", {
    props: ["label", "prop"],
    setup:
      (props, { slots }) =>
      () =>
        Vue.h("th", [props.label ?? props.prop ?? "", slots.default?.({ row: roles[0] })]),
  });
  app.component("el-radio-group", {
    props: ["modelValue"],
    setup:
      (_, { slots }) =>
      () =>
        Vue.h("div", slots.default?.()),
  });
  app.component("el-radio-button", {
    props: ["value"],
    setup:
      (props, { slots }) =>
      () =>
        Vue.h("span", slots.default?.() ?? props.value),
  });
  return renderToString(app);
}

test("role mock includes builtin space read write and admin roles", () => {
  assert.equal(userPermissionRoleListMock.length, 5);
  assert.deepEqual(
    userPermissionRoleListMock.map((item) => item.displayName),
    ["空间读", "空间写", "空间admin", "openApi空间读", "openApi空间写"],
  );
  for (const item of userPermissionRoleListMock) {
    assert.equal(item.kind, "builtin");
  }
  const [spaceRead, spaceWrite, spaceAdmin, openApiSpaceRead, openApiSpaceWrite] = userPermissionRoleListMock;
  assert.equal(spaceRead.audience, "ui");
  assert.equal(spaceWrite.audience, "ui");
  assert.equal(spaceAdmin.audience, "ui");
  assert.equal(openApiSpaceRead.audience, "openapi");
  assert.equal(openApiSpaceWrite.audience, "openapi");
  assert.equal(spaceRead.permissions.space, "read");
  assert.equal(spaceWrite.permissions.space, "write");
  assert.equal(spaceAdmin.permissions.space, "write");
  assert.equal(spaceAdmin.permissions.object, "write");
  assert.equal(spaceAdmin.permissions.behaviorSchedule, "write");
  assert.equal(openApiSpaceRead.permissions.space, "read");
  assert.equal(openApiSpaceWrite.permissions.space, "write");
  assert.equal(openApiSpaceWrite.permissions.object, "read");
});

test("role mock store lists builtin roles and creates a custom role", () => {
  resetRoleManagementMockStore();
  assert.equal(listRoleManagementRoles().length, userPermissionRoleListMock.length);

  const created = createRoleManagementRole("自定义巡检", createDefaultRoleResourceAccess(), "CUSTOM_INSPECT");
  assert.equal(created.kind, "custom");
  assert.equal(created.audience, "ui");
  assert.equal(created.displayName, "自定义巡检");
  assert.equal(created.roleCode, "CUSTOM_INSPECT");
  assert.equal(created.permissions.space, "none");
  assert.equal(listRoleManagementRoles().at(-1)?.displayName, "自定义巡检");
  resetRoleManagementMockStore();
});

test("role mock store rejects empty duplicate names and builtin edits", () => {
  resetRoleManagementMockStore();
  assert.equal(validateRoleManagementDisplayName("   ", listRoleManagementRoles()), "请输入角色名称");
  assert.equal(validateRoleManagementDisplayName("空间读", listRoleManagementRoles()), "角色名称已存在");
  assert.throws(() => createRoleManagementRole(""), /请输入角色名称/);
  assert.throws(() => createRoleManagementRole("空间写"), /角色名称已存在/);
  assert.throws(() => updateRoleManagementAccess(userPermissionRoleListMock[0].id, "object", "write"), /内置角色不可修改/);
  const created = createRoleManagementRole("可编辑角色");
  const updated = updateRoleManagementAccess(created.id, "object", "write");
  assert.equal(updated.permissions.object, "write");
  assert.equal(validateRoleManagementDisplayName("可编辑角色", listRoleManagementRoles(), created.id), "");
  assert.equal(validateRoleManagementDisplayName("空间读", listRoleManagementRoles(), created.id), "角色名称已存在");
  const renamed = updateRoleManagementRole(created.id, "可编辑角色", { ...created.permissions, space: "write" });
  assert.equal(renamed.displayName, "可编辑角色");
  assert.equal(renamed.permissions.space, "write");
  assert.throws(() => updateRoleManagementRole(userPermissionRoleListMock[0].id, "内置改名", created.permissions), /内置角色不可修改/);
  assert.throws(() => deleteRoleManagementRole(userPermissionRoleListMock[0].id), /内置角色不可删除/);
  deleteRoleManagementRole(created.id);
  assert.equal(
    listRoleManagementRoles().some((role) => role.id === created.id),
    false,
  );
  resetRoleManagementMockStore();
});

test("role composable loads roles creates custom role and updates access", async () => {
  resetRoleManagementMockStore();
  const { scope, management } = createRoleManagementScope();
  await management.loadRoleManagementRoles();
  assert.equal(management.listStatus.value, "success");
  assert.equal(management.roles.value.length, userPermissionRoleListMock.length);

  const created = await management.submitCreateRoleManagementRole("值班角色", createDefaultRoleResourceAccess(), "DUTY_ROLE");
  assert.equal(created, true);
  const custom = management.roles.value.at(-1);
  assert.equal(custom?.displayName, "值班角色");
  assert.equal(custom?.kind, "custom");
  management.updateRoleAccess(custom.id, "function", "write");
  assert.equal(management.roles.value.at(-1)?.permissions.function, "write");
  scope.stop();
  resetRoleManagementMockStore();
});

test("role composable reports empty error duplicate and overlapping create states", async () => {
  const emptyScope = createRoleManagementScope({
    listRoles: async () => [],
  });
  await emptyScope.management.loadRoleManagementRoles();
  assert.equal(emptyScope.management.listStatus.value, "empty");
  emptyScope.scope.stop();

  const errorScope = createRoleManagementScope({
    listRoles: async () => {
      throw new Error("角色列表加载失败");
    },
  });
  await errorScope.management.loadRoleManagementRoles();
  assert.equal(errorScope.management.listStatus.value, "error");
  assert.equal(errorScope.management.listError.value, "角色列表加载失败");
  errorScope.scope.stop();

  resetRoleManagementMockStore();
  const duplicateScope = createRoleManagementScope();
  await duplicateScope.management.loadRoleManagementRoles();
  const duplicate = await duplicateScope.management.submitCreateRoleManagementRole("空间admin", createDefaultRoleResourceAccess(), "SPACE_ADMIN_DUP");
  assert.equal(duplicate, false);
  assert.equal(duplicateScope.management.createStatus.value, "error");
  assert.equal(duplicateScope.management.createError.value, "角色名称已存在");
  duplicateScope.scope.stop();
  resetRoleManagementMockStore();

  let resolveCreate;
  let createCalls = 0;
  const pendingCreate = new Promise((resolve) => {
    resolveCreate = resolve;
  });
  const overlapScope = createRoleManagementScope({
    listRoles: async () => userPermissionRoleListMock,
    createRole: async (displayName, permissions, roleCode) => {
      createCalls += 1;
      await pendingCreate;
      return {
        id: "role-overlap",
        displayName,
        roleCode,
        kind: "custom",
        audience: "ui",
        permissions,
      };
    },
  });
  await overlapScope.management.loadRoleManagementRoles();
  const firstCreate = overlapScope.management.submitCreateRoleManagementRole("并行角色", createDefaultRoleResourceAccess(), "PARALLEL_ROLE");
  const secondCreate = overlapScope.management.submitCreateRoleManagementRole("并行角色", createDefaultRoleResourceAccess(), "PARALLEL_ROLE");
  resolveCreate();
  const results = await Promise.all([firstCreate, secondCreate]);
  assert.equal(createCalls, 1);
  assert.deepEqual(results, [true, false]);
  overlapScope.scope.stop();
});

test("role composable updates custom role name and permissions", async () => {
  resetRoleManagementMockStore();
  const { scope, management } = createRoleManagementScope();
  await management.loadRoleManagementRoles();
  const created = await management.submitCreateRoleManagementRole(
    "值班角色",
    {
      ...userPermissionRoleListMock[0].permissions,
      space: "read",
    },
    "DUTY_ROLE",
  );
  assert.equal(created, true);
  const custom = management.roles.value.at(-1);
  assert.ok(custom);
  const updated = await management.submitUpdateRoleManagementRole(custom.id, "值班角色", {
    ...custom.permissions,
    object: "write",
  });
  assert.equal(updated, true);
  assert.equal(management.editStatus.value, "success");
  assert.equal(management.roles.value.at(-1)?.permissions.object, "write");
  const renamed = await management.submitUpdateRoleManagementRole(custom.id, "巡检角色", custom.permissions);
  assert.equal(renamed, true);
  assert.equal(management.roles.value.at(-1)?.displayName, "巡检角色");
  const builtinRejected = await management.submitUpdateRoleManagementRole(
    userPermissionRoleListMock[0].id,
    "空间读",
    userPermissionRoleListMock[0].permissions,
  );
  assert.equal(builtinRejected, false);
  assert.equal(management.editError.value, "内置角色不可修改");
  scope.stop();
  resetRoleManagementMockStore();
});

test("role composable deletes unused custom roles and rejects in-use or builtin roles", async () => {
  resetRoleManagementMockStore();
  resetUserManagementMockStore();
  const { scope, management } = createRoleManagementScope();
  await management.loadRoleManagementRoles();
  await management.submitCreateRoleManagementRole("临时角色", createDefaultRoleResourceAccess(), "TEMP_ROLE");
  const custom = management.roles.value.at(-1);
  assert.ok(custom);
  assert.equal(hasUserManagementRoleAssignment(custom.id), false);
  const deleted = await management.submitDeleteRoleManagementRole(custom.id);
  assert.equal(deleted, true);
  assert.equal(
    management.roles.value.some((role) => role.id === custom.id),
    false,
  );

  const builtinRejected = await management.submitDeleteRoleManagementRole(userPermissionRoleListMock[0].id);
  assert.equal(builtinRejected, false);
  assert.equal(management.deleteError.value, "内置角色不可删除");

  await management.submitCreateRoleManagementRole("占用角色", createDefaultRoleResourceAccess(), "OCCUPIED_ROLE");
  const occupied = management.roles.value.at(-1);
  assert.ok(occupied);
  createUserManagementUser({
    userKind: "ui",
    username: "role-user",
    password: "secret",
    spaceRoles: [{ spaceId: "space-1", roleId: occupied.id }],
  });
  assert.equal(hasUserManagementRoleAssignment(occupied.id), true);
  const inUseRejected = await management.submitDeleteRoleManagementRole(occupied.id);
  assert.equal(inUseRejected, false);
  assert.equal(management.deleteError.value, "角色使用中，无法删除");
  scope.stop();
  resetRoleManagementMockStore();
  resetUserManagementMockStore();
});

test("role composable reports overlapping update and delete states", async () => {
  let resolveUpdate;
  let updateCalls = 0;
  const pendingUpdate = new Promise((resolve) => {
    resolveUpdate = resolve;
  });
  const updateScope = createRoleManagementScope({
    listRoles: async () => userPermissionRoleListMock,
    updateRole: async (roleId, displayName, permissions) => {
      updateCalls += 1;
      await pendingUpdate;
      return {
        id: roleId,
        displayName,
        kind: "custom",
        audience: "ui",
        permissions,
      };
    },
  });
  await updateScope.management.loadRoleManagementRoles();
  updateScope.management.roles.value = [
    ...userPermissionRoleListMock,
    {
      id: "role-custom-edit",
      displayName: "可编辑角色",
      kind: "custom",
      audience: "ui",
      permissions: userPermissionRoleListMock[0].permissions,
    },
  ];
  const firstUpdate = updateScope.management.submitUpdateRoleManagementRole("role-custom-edit", "可编辑角色", userPermissionRoleListMock[0].permissions);
  const secondUpdate = updateScope.management.submitUpdateRoleManagementRole("role-custom-edit", "可编辑角色", userPermissionRoleListMock[0].permissions);
  resolveUpdate();
  assert.deepEqual(await Promise.all([firstUpdate, secondUpdate]), [true, false]);
  assert.equal(updateCalls, 1);
  updateScope.scope.stop();

  let resolveDelete;
  let deleteCalls = 0;
  const pendingDelete = new Promise((resolve) => {
    resolveDelete = resolve;
  });
  const deleteScope = createRoleManagementScope({
    listRoles: async () => userPermissionRoleListMock,
    hasRoleAssignment: () => false,
    deleteRole: async () => {
      deleteCalls += 1;
      await pendingDelete;
    },
  });
  await deleteScope.management.loadRoleManagementRoles();
  deleteScope.management.roles.value = [
    ...userPermissionRoleListMock,
    {
      id: "role-custom-delete",
      displayName: "可删除角色",
      kind: "custom",
      audience: "ui",
      permissions: userPermissionRoleListMock[0].permissions,
    },
  ];
  const firstDelete = deleteScope.management.submitDeleteRoleManagementRole("role-custom-delete");
  const secondDelete = deleteScope.management.submitDeleteRoleManagementRole("role-custom-delete");
  resolveDelete();
  assert.deepEqual(await Promise.all([firstDelete, secondDelete]), [true, false]);
  assert.equal(deleteCalls, 1);
  deleteScope.scope.stop();
});

test("user permission page mounts the role management panel", () => {
  const source = readSource("src/views/UserPermission/index.vue");
  assert.match(source, /RoleManagementPanel/);
  assert.match(source, /role-management/);
  const panelSource = readSource("src/views/UserPermission/components/RoleManagementPanel.vue");
  assert.match(panelSource, /新建角色/);
  assert.match(panelSource, /角色名称/);
  assert.match(panelSource, /类型/);
  assert.match(panelSource, /标识/);
  assert.match(panelSource, /formatRoleManagementAudienceLabel/);
  assert.match(panelSource, /formatRoleManagementKindLabel/);
  assert.doesNotMatch(panelSource, /不读也不写/);
  assert.match(panelSource, /postOntologyAdminRolesInterface|createOntologyAdminRole/);
  const dialogSource = readSource("src/views/UserPermission/components/RoleCreateDialog.vue");
  assert.match(dialogSource, /新建角色/);
  assert.match(dialogSource, /el-input/);
  assert.match(dialogSource, /el-radio/);
  assert.match(dialogSource, /value="read"/);
  assert.match(dialogSource, /value="write"/);
  assert.match(dialogSource, /value="none"/);
  assert.match(dialogSource, /不可查看/);
  assert.match(dialogSource, /角色编码/);
  assert.match(dialogSource, /roleCode/);
  assert.doesNotMatch(dialogSource, /不读也不写/);
  assert.match(panelSource, /label="操作"/);
  assert.match(panelSource, />编辑</);
  assert.match(panelSource, />删除</);
  assert.match(panelSource, /kind === ["']custom["']/);
  assert.match(panelSource, /ElMessageBox/);
  const composableSource = readSource("src/views/UserPermission/composables/useRoleManagement.ts");
  assert.match(composableSource, /角色使用中，无法删除/);
  assert.match(composableSource, /roleCode/);
  const createRoleSource = readSource("src/views/UserPermission/utils/createOntologyAdminRole.ts");
  assert.match(createRoleSource, /postOntologyAdminRolesInterface/);
  assert.match(createRoleSource, /roleType:\s*"USER"/);
  assert.match(dialogSource, /编辑角色/);
  assert.match(dialogSource, /editingRole/);
});

test("role audience and kind labels distinguish user type and builtin custom", () => {
  assert.equal(formatRoleManagementAudienceLabel("ui"), "界面用户角色");
  assert.equal(formatRoleManagementAudienceLabel("openapi"), "openApi用户角色");
  assert.equal(formatRoleManagementKindLabel("builtin"), "内置");
  assert.equal(formatRoleManagementKindLabel("custom"), "自定义");
});

test("role panel renders builtin roles and the create action", async () => {
  const html = await renderRoleManagementPanel();
  assert.match(html, /新建角色/);
  assert.match(html, /角色名称/);
  assert.match(html, /类型/);
  assert.match(html, /标识/);
  assert.match(html, /界面用户角色/);
  assert.match(html, /内置/);
  assert.match(html, /空间读/);
  assert.match(html, /空间写/);
  assert.match(html, /空间admin/);
  assert.match(html, /openApi空间读/);
  assert.match(html, /openApi空间写/);
  assert.match(html, /操作/);
  assert.doesNotMatch(html, /不读也不写/);
});

test("role create maps access levels to permission codes and RoleVO back to list items", () => {
  assert.deepEqual(createDefaultRoleResourceAccess(), {
    space: "none",
    object: "none",
    relation: "none",
    function: "none",
    behavior: "none",
    behaviorSchedule: "none",
  });
  assert.deepEqual(mapResourceAccessToPermissionCodes(createDefaultRoleResourceAccess()), []);
  assert.deepEqual(
    mapResourceAccessToPermissionCodes({
      space: "read",
      object: "write",
      relation: "read",
      function: "none",
      behavior: "none",
      behaviorSchedule: "write",
    }),
    ["SPACE_READ", "OBJECT_WRITE", "RELATION_READ", "SCHEDULE_WRITE"],
  );
  const mapped = mapOntologyAdminRoleVoToRoleItem({
    id: 88,
    roleCode: "ANALYST_01",
    roleName: "分析员",
    roleType: "USER",
    isBuiltin: false,
    permissionCodes: ["SPACE_READ"],
    permissions: [
      { permissionCode: "SPACE_READ", resourceType: "SPACE", operation: "READ", selected: true },
      { permissionCode: "SPACE_WRITE", resourceType: "SPACE", operation: "WRITE", selected: false },
      { permissionCode: "OBJECT_READ", resourceType: "OBJECT", operation: "READ", selected: false },
      { permissionCode: "OBJECT_WRITE", resourceType: "OBJECT", operation: "WRITE", selected: false },
      { permissionCode: "RELATION_READ", resourceType: "RELATION", operation: "READ", selected: false },
      { permissionCode: "RELATION_WRITE", resourceType: "RELATION", operation: "WRITE", selected: false },
      { permissionCode: "FUNCTION_READ", resourceType: "FUNCTION", operation: "READ", selected: false },
      { permissionCode: "FUNCTION_WRITE", resourceType: "FUNCTION", operation: "WRITE", selected: false },
      { permissionCode: "ACTION_READ", resourceType: "ACTION", operation: "READ", selected: false },
      { permissionCode: "ACTION_WRITE", resourceType: "ACTION", operation: "WRITE", selected: false },
      { permissionCode: "SCHEDULE_READ", resourceType: "SCHEDULE", operation: "READ", selected: false },
      { permissionCode: "SCHEDULE_WRITE", resourceType: "SCHEDULE", operation: "WRITE", selected: false },
    ],
  });
  assert.equal(mapped.id, "88");
  assert.equal(mapped.roleCode, "ANALYST_01");
  assert.equal(mapped.displayName, "分析员");
  assert.equal(mapped.kind, "custom");
  assert.equal(mapped.audience, "ui");
  assert.equal(mapped.permissions.space, "read");
  assert.equal(mapped.permissions.object, "none");
});

test("role code and action write dependency validation", () => {
  assert.equal(validateRoleManagementRoleCode(""), "请输入角色编码");
  assert.equal(validateRoleManagementRoleCode("a1"), "角色编码只能包含大写字母、数字和下划线");
  assert.equal(validateRoleManagementRoleCode("A"), "角色编码只能包含大写字母、数字和下划线");
  assert.equal(validateRoleManagementRoleCode("ANALYST_01"), "");
  assert.equal(
    validateRoleManagementPermissionAccess({
      ...createDefaultRoleResourceAccess(),
      behavior: "write",
    }),
    "权限 行为写 需要同时选择 OBJECT_WRITE",
  );
  assert.equal(
    validateRoleManagementPermissionAccess({
      ...createDefaultRoleResourceAccess(),
      object: "write",
      behavior: "write",
    }),
    "权限 行为写 需要同时选择 RELATION_WRITE",
  );
  assert.equal(
    validateRoleManagementPermissionAccess({
      ...createDefaultRoleResourceAccess(),
      object: "write",
      relation: "write",
      behavior: "write",
    }),
    "",
  );
});

test("role composable rejects invalid role code before create", async () => {
  resetRoleManagementMockStore();
  const { scope, management } = createRoleManagementScope();
  await management.loadRoleManagementRoles();
  const rejected = await management.submitCreateRoleManagementRole("值班角色", createDefaultRoleResourceAccess(), "bad");
  assert.equal(rejected, false);
  assert.equal(management.createError.value, "角色编码只能包含大写字母、数字和下划线");
  scope.stop();
  resetRoleManagementMockStore();
});

test("space administrators can view roles without create edit or delete actions", async () => {
  const customRole = {
    ...userPermissionRoleListMock[0],
    id: "role-custom-view",
    displayName: "自定义只读角色",
    kind: "custom",
  };
  const platformHtml = await renderRoleManagementPanel({ role: "PLATFORM_ADMIN" }, [customRole]);
  assert.match(platformHtml, /新建角色/);
  assert.match(platformHtml, />编辑</);
  assert.match(platformHtml, />删除</);
  assert.match(platformHtml, /查看权限/);

  const spaceAdminHtml = await renderRoleManagementPanel({ spacePermissions: [{ spaceId: 1, role: "SPACE_ADMIN" }] }, [customRole]);
  assert.match(spaceAdminHtml, /查看权限/);
  assert.match(spaceAdminHtml, /自定义只读角色/);
  assert.doesNotMatch(spaceAdminHtml, /新建角色/);
  assert.doesNotMatch(spaceAdminHtml, />编辑</);
  assert.doesNotMatch(spaceAdminHtml, />删除</);
});
