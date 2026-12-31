import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { compileScript, parse } from "@vue/compiler-sfc";
import { ModuleKind, transpileModule } from "typescript";
import * as Vue from "vue";

const source = readFileSync(new URL("../src/views/UserPermission/components/SpaceUserManagementPanel.vue", import.meta.url), "utf8");
const script = compileScript(parse(source).descriptor, { id: "space-role" });
const { outputText } = transpileModule(script.content, { compilerOptions: { module: ModuleKind.CommonJS } });
const apiRole = { id: 7, roleType: "OPENAPI", roleCode: "SPACE_ALL_WRITE", roleName: "OpenAPI 空间写角色" };
const uiRole = { id: 2, roleType: "USER", roleCode: "SPACE_VIEWER", roleName: "空间读角色" };
const user = { userId: 15, username: "openapi_a", userType: "OPENAPI_USER", roleCode: apiRole.roleCode, permissions: ["SPACE_WRITE"] };

/**
 * @description 用模拟接口运行空间用户编辑弹窗。
 * @param {Function} [listRoles] 可选角色查询实现。
 * @param {string|null} [username] 当前登录用户名。
 * @param {Record<number,object[]>} [members] 各空间的用户列表。
 * @returns {object} 面板和请求记录。
 */
function createRolePanel(listRoles = async () => ({ data: [apiRole, uiRole] }), username = null, members = {}) {
  const queries = [],
    updates = [],
    refreshes = [];
  const modules = {
    vue: { ...Vue, onMounted: () => {} },
    "@/utils/authToken": { getLoginUsername: () => username },
    "@/apis": {
      getOntologyAdminRolesInterface: (params) => {
        queries.push(params);
        return listRoles(params);
      },
      putOntologyPermissionSpaceUserInterface: async (...args) => {
        updates.push(args);
        return { code: 200 };
      },
      getOntologyPermissionSpaceUsersInterface: async (id) => {
        refreshes.push(id);
        return { data: members[id] ?? [] };
      },
    },
  };
  const exports = {};
  new Function("require", "exports", outputText)((id) => modules[id] ?? {}, exports);
  return { panel: exports.default.setup({}, { expose: () => {} }), queries, updates, refreshes };
}

test("OpenAPI role resolves by code before ID with matching options only", async () => {
  const { panel, queries } = createRolePanel();
  panel.openSpaceUserRoleDialog(3, { ...user, roleId: 2 });
  await Vue.nextTick();
  assert.deepEqual(queries, [{ roleType: "OPENAPI" }]);
  assert.deepEqual(panel.roleOptions.value, [apiRole]);
  assert.equal(panel.roleOptions.value.find((role) => role.roleCode === panel.selectedRoleCode.value)?.roleName, apiRole.roleName);
});

test("system user without a code resolves role by ID", async () => {
  const { panel, queries } = createRolePanel();
  panel.openSpaceUserRoleDialog(3, { ...user, userType: "SYSTEM_USER", roleCode: "", roleId: 2 });
  await Vue.nextTick();
  assert.deepEqual(queries, [{ roleType: "USER" }]);
  assert.deepEqual(panel.roleOptions.value, [uiRole]);
  assert.equal(panel.selectedRoleCode.value, uiRole.roleCode);
});

test("unknown code keeps original name and requires a valid replacement", async () => {
  const { panel, updates, refreshes } = createRolePanel();
  panel.openSpaceUserRoleDialog(3, { ...user, roleCode: "OLD", roleName: "旧角色", roleId: 7 });
  await Vue.nextTick();
  assert.equal(panel.selectedRoleCode.value, "");
  assert.match(panel.rolePlaceholder.value, /旧角色/);
  await panel.submitSpaceUserRole();
  panel.selectedRoleCode.value = uiRole.roleCode;
  await panel.submitSpaceUserRole();
  assert.deepEqual(updates, []);
  panel.selectedRoleCode.value = apiRole.roleCode;
  await panel.submitSpaceUserRole();
  assert.deepEqual(updates, [[3, 15, { roleCode: apiRole.roleCode }]]);
  assert.deepEqual(refreshes, [3]);
});

test("late results cannot replace newer empty options", async () => {
  const first = Promise.withResolvers();
  const { panel, updates } = createRolePanel(({ roleType }) => (roleType === "OPENAPI" ? first.promise : Promise.resolve({ data: [] })));
  panel.openSpaceUserRoleDialog(3, user);
  panel.openSpaceUserRoleDialog(4, { ...user, userType: "SYSTEM_USER", roleCode: uiRole.roleCode });
  await Vue.nextTick();
  first.resolve({ data: [apiRole] });
  await Vue.nextTick();
  assert.deepEqual(panel.roleOptions.value, []);
  assert.equal(panel.selectedRoleCode.value, "");
  assert.match(panel.rolePlaceholder.value, /暂无可选角色/);
  await panel.submitSpaceUserRole();
  assert.deepEqual(updates, []);
});

test("space lists keep the current user and unbound users with empty permissions", async () => {
  const self = { ...user, userId: 1, userType: "SYSTEM_USER", username: "sj" };
  const other = { ...self, userId: 2, username: "sj1" };
  const another = { ...self, userId: 3, username: "sj2" };
  const empty = { ...self, userId: 4, username: "empty", roleCode: "NO_PERMISSION", roleName: "无", permissions: [] };
  const { panel } = createRolePanel(undefined, "sj", { 1: [self, other, empty, user], 2: [another, self], 3: [empty, self] });
  await Promise.all([1, 2, 3].map((id) => panel.loadSpaceUsers(id)));
  assert.deepEqual(panel.userStates[1].users, [self, other, empty, user]);
  assert.deepEqual(panel.userStates[2].users, [another, self]);
  assert.equal(panel.userStates[3].status, "success");
  assert.deepEqual(panel.userStates[3].users, [empty, self]);
  assert.equal(panel.isSpaceUserEditDisabled(empty), false);
});

test("empty space user response stays empty", async () => {
  const { panel } = createRolePanel(undefined, "sj", { 1: [] });
  await panel.loadSpaceUsers(1);
  assert.equal(panel.userStates[1].status, "empty");
  assert.deepEqual(panel.userStates[1].users, []);
});

test("missing login name keeps all permitted users", async () => {
  const rows = [user, { ...user, userId: 16, username: "" }];
  const { panel } = createRolePanel(undefined, null, { 1: rows });
  await panel.loadSpaceUsers(1);
  assert.deepEqual(panel.userStates[1].users, rows);
});

test("role update refresh still keeps the current user", async () => {
  const self = { ...user, userId: 1, username: "sj", userType: "SYSTEM_USER" };
  const { panel } = createRolePanel(undefined, "sj", { 1: [user, self] });
  panel.openSpaceUserRoleDialog(1, user);
  await Vue.nextTick();
  await panel.submitSpaceUserRole();
  assert.deepEqual(panel.userStates[1].users, [user, self]);
});

test("space user edit is disabled for the current user and platform admin", async () => {
  const self = { ...user, userId: 1, userType: "SYSTEM_USER", username: "sj", roleCode: "SPACE_ADMIN" };
  const admin = { ...self, userId: 2, username: "admin", roleCode: "PLATFORM_ADMIN" };
  const other = { ...self, userId: 3, username: "sj1", roleCode: "SPACE_VIEWER" };
  const { panel, updates } = createRolePanel(undefined, "sj", { 1: [self, admin, other] });
  assert.equal(typeof panel.isSpaceUserEditDisabled, "function");
  assert.equal(panel.isSpaceUserEditDisabled(self), true);
  assert.equal(panel.isSpaceUserEditDisabled(admin), true);
  assert.equal(panel.isSpaceUserEditDisabled({ ...admin, roleCode: "" }), false);
  assert.equal(panel.isSpaceUserEditDisabled({ ...admin, roleCode: "SPACE_ADMIN" }), false);
  assert.equal(panel.isSpaceUserEditDisabled(other), false);
  panel.openSpaceUserRoleDialog(1, self);
  panel.openSpaceUserRoleDialog(1, admin);
  assert.equal(panel.roleDialogVisible.value, false);
  panel.openSpaceUserRoleDialog(1, { ...admin, roleCode: "SPACE_ADMIN" });
  assert.equal(panel.roleDialogVisible.value, true);
  panel.roleDialogVisible.value = false;
  panel.openSpaceUserRoleDialog(1, other);
  assert.equal(panel.roleDialogVisible.value, true);
  panel.editingSpaceUser.value = self;
  panel.selectedRoleCode.value = uiRole.roleCode;
  await panel.submitSpaceUserRole();
  assert.deepEqual(updates, []);
  assert.match(source, /:disabled="isSpaceUserEditDisabled\(user\)"/);
});
