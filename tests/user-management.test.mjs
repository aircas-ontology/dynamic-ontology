import * as userPermissionAdmin from "../src/utils/userPermissionAdmin.ts";
import * as isPlatformAdminUserModule from "../src/views/UserPermission/utils/isPlatformAdminUser.ts";
import * as spacePermissions from "../src/utils/spacePermissions.ts";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import test from "node:test";
import { compileScript, parse } from "@vue/compiler-sfc";
import { ModuleKind, transpileModule } from "typescript";
import * as Vue from "vue";
import * as icons from "@element-plus/icons-vue";
import { renderToString } from "vue/server-renderer";
import { effectScope } from "vue";
import { userPermissionRoleListMock, userPermissionSpaceOptionMock, userPermissionUserListMock } from "../src/mocks/userPermissionMock/userPermissionMock.ts";
import {
  createUserManagementUser,
  deleteUserManagementUser,
  formatUserManagementCreatedTime,
  formatUserManagementSpaceRoleSummary,
  formatUserManagementUserKindLabel,
  listUserManagementUsers,
  resetUserManagementMockStore,
  resolveUserManagementRowKey,
  updateUserManagementUser,
  validateUserManagementCreateDraft,
} from "../src/views/UserPermission/utils/userManagementMockStore.ts";

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "@/apis") {
      return {
        shortCircuit: true,
        url:
          "data:text/javascript," +
          encodeURIComponent(`
            export const queries=[];
            export async function getOntologyAdminUsersInterface(params) { queries.push(params); return { data: [] }; }
            export async function deleteOntologyAdminUserInterface() {}
            export const updates=[];
            export async function putOntologyAdminUserInterface(id,body) { updates.push({id,body}); return { data: {} }; }
            export async function putOntologyAdminUserPasswordInterface() {}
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

const { useUserManagement } = await import("../src/views/UserPermission/composables/useUserManagement.ts");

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
 * @description 构造合法的新增用户草稿，便于测试覆盖校验分支。
 * @param {Partial<import("../src/types/pages/userPermissionType.ts").UserPermissionCreateUserDraft>} [overrides] 覆盖字段。
 * @returns {import("../src/types/pages/userPermissionType.ts").UserPermissionCreateUserDraft} 新增用户草稿。
 */
/**
 * @description 按展示名查找 mock 角色，找不到时失败。
 * @param {string} displayName 角色展示名。
 * @returns {import("../src/types/pages/userPermissionType.ts").UserPermissionRoleItem} 角色项。
 */
function findMockRole(displayName) {
  const role = userPermissionRoleListMock.find((item) => item.displayName === displayName);
  assert.ok(role, `missing mock role: ${displayName}`);
  return role;
}

function createUserDraft(overrides = {}) {
  return {
    userKind: "ui",
    username: "demo-user",
    password: "secret",
    spaceRoles: [{ spaceId: userPermissionSpaceOptionMock[0].spaceId, roleId: findMockRole("空间读").id }],
    ...overrides,
  };
}

/**
 * @description 在独立作用域中创建用户管理状态，便于测试后释放。
 * @param {Parameters<typeof useUserManagement>[0]} [options] 可选的列表和新增实现。
 * @returns {{ scope: import("vue").EffectScope, management: ReturnType<typeof useUserManagement> }} 作用域与用户管理状态。
 */
function createUserManagementScope(options = {}) {
  const scope = effectScope();
  const management = scope.run(() =>
    useUserManagement({
      listUsers: async () => listUserManagementUsers(),
      ...options,
    }),
  );
  assert.ok(management);
  return { scope, management };
}

/**
 * @description 编译并渲染用户管理面板，供结构与文案断言。
 * @param {string} username 当前登录用户名。
 * @param {string} rowUsername 要渲染操作列的用户名。
 * @param {object} login 登录权限。
 * @param {import("../src/types/pages/userPermissionType.ts").UserPermissionUserItem[]} [users] 要渲染的用户列表。
 * @returns {Promise<string>} 面板 HTML。
 */
async function renderUserManagementPanel(username = "", rowUsername = "operator-a", login = {}, users = userPermissionUserListMock) {
  const source = readSource("src/views/UserPermission/components/UserManagementPanel.vue");
  const { descriptor } = parse(source);
  const compiled = compileScript(descriptor, { id: "user-management-panel", inlineTemplate: true });
  const { outputText } = transpileModule(compiled.content, { compilerOptions: { module: ModuleKind.CommonJS } });
  const exports = {};

  new Function("require", "exports", outputText)((id) => {
    if (id === "vue") return Vue;
    if (id === "@element-plus/icons-vue") return icons;
    if (id === "@/utils/userPermissionAdmin") return userPermissionAdmin;
    if (id.includes("isPlatformAdminUser")) return isPlatformAdminUserModule;
    if (id === "@/utils/authToken") return { getLoginPermissions: () => login, getLoginUsername: () => username };
    if (id === "@/utils/spacePermissions") return spacePermissions;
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
    if (id.includes("UserManagementCreateDialog")) {
      return {
        __esModule: true,
        default: {
          props: ["modelValue", "busy", "error", "spaceOptions", "roleOptions", "editingUser"],
          setup: () => () => Vue.h("div", { class: "user-management-create-dialog" }),
        },
      };
    }
    if (id === "@/apis") {
      return {
        getOntologyAdminRolesInterface: async () => ({ data: [] }),
        getOntologySpaceListInterface: async () => ({ data: [] }),
      };
    }
    if (id === "@/types") {
      return {};
    }
    if (id.includes("createOntologyAdminUser")) {
      return {
        createOntologyAdminUser: async (draft) => draft,
      };
    }
    if (id.includes("UserManagementPermissionDialog")) {
      return {
        __esModule: true,
        default: {
          props: ["modelValue", "user"],
          setup: () => () => Vue.h("div", { class: "user-management-permission-dialog" }),
        },
      };
    }
    if (id.includes("userManagementMockStore")) {
      return {
        formatUserManagementUserKindLabel: (kind) => (kind === "ui" ? "界面用户" : "openApi用户"),
        formatUserManagementSpaceRoleSummary: () => "xxx战场 / 空间admin",
        listUserManagementSpaces: () => userPermissionSpaceOptionMock,
        resolveUserManagementRowKey: (user) => user.username || user.apiKey,
      };
    }
    if (id.includes("roleManagementMockStore")) {
      return {
        listRoleManagementRoles: () => userPermissionRoleListMock,
        mapOntologyAdminRoleVoToRoleItem: (role) => role,
      };
    }
    if (id.includes("useUserManagement")) {
      return {
        useUserManagement: (options) => ({
          ...useUserManagement(options),
          users: Vue.ref(users),
          listStatus: Vue.ref("success"),
          listError: Vue.ref(""),
          createStatus: Vue.ref("idle"),
          createError: Vue.ref(""),
          editStatus: Vue.ref("idle"),
          editError: Vue.ref(""),
          deleteStatus: Vue.ref("idle"),
          deleteError: Vue.ref(""),
          loadUserManagementUsers: async () => {},
          submitCreateUserManagementUser: async () => true,
          submitUpdateUserManagementUser: async () => true,
          submitDeleteUserManagementUser: async () => true,
        }),
      };
    }
    throw new Error(`Unexpected import: ${id}`);
  }, exports);

  const app = Vue.createSSRApp(exports.default);
  app.component("el-select", {
    setup:
      (_, { slots }) =>
      () =>
        Vue.h("select", slots.default?.()),
  });
  app.component("el-option", { props: ["label", "value"], setup: (props) => () => Vue.h("option", { value: props.value }, props.label) });
  app.component("el-button", {
    props: ["disabled"],
    setup:
      (props, { slots }) =>
      () =>
        Vue.h("button", { type: "button", disabled: props.disabled }, slots.default?.()),
  });
  app.component("el-icon", {
    setup:
      (_, { slots }) =>
      () =>
        Vue.h("span", { class: "el-icon" }, slots.default?.()),
  });
  app.component("el-table", {
    props: ["data"],
    setup:
      (props, { slots }) =>
      () =>
        Vue.h("table", [
          slots.default?.(),
          ...(props.data ?? []).flatMap((row) => [Vue.h("td", row.username), Vue.h("td", row.userKind), Vue.h("td", row.createdTime)]),
        ]),
  });
  app.component("el-table-column", {
    props: ["label", "prop"],
    setup:
      (props, { slots }) =>
      () =>
        Vue.h("th", [props.label ?? props.prop ?? "", slots.default?.({ row: users.find((user) => user.username === rowUsername) })]),
  });
  return renderToString(app);
}

/**
 * @description 编译用户管理面板脚本，供头像失败状态断言。
 * @param {object} [login] 登录权限。
 * @param {import("../src/types/pages/userPermissionType.ts").UserPermissionUserItem[]} [users] 用户列表。
 * @returns {{ scope: import("vue").EffectScope, panel: Record<string, unknown> }} 作用域与面板状态。
 */
function createUserManagementPanelScope(login = { role: "PLATFORM_ADMIN" }, users = userPermissionUserListMock) {
  const source = readSource("src/views/UserPermission/components/UserManagementPanel.vue");
  const compiled = compileScript(parse(source).descriptor, { id: "user-management-avatar" });
  const { outputText } = transpileModule(compiled.content, { compilerOptions: { module: ModuleKind.CommonJS } });
  const exports = {};
  new Function("require", "exports", outputText)((id) => {
    if (id === "vue") return { ...Vue, onMounted: () => {} };
    if (id === "@element-plus/icons-vue") return icons;
    if (id === "@/utils/userPermissionAdmin") return userPermissionAdmin;
    if (id.includes("isPlatformAdminUser")) return isPlatformAdminUserModule;
    if (id === "@/utils/authToken") return { getLoginPermissions: () => login, getLoginUsername: () => "operator" };
    if (id === "@/utils/spacePermissions") return spacePermissions;
    if (id === "@/apis") {
      return {
        getOntologyAdminRolesInterface: async () => ({ data: [] }),
        getOntologySpaceListInterface: async () => ({ data: [] }),
      };
    }
    if (id.includes("useUserManagement")) {
      return {
        useUserManagement: (options) => ({
          ...useUserManagement(options),
          users: Vue.ref(users),
          listStatus: Vue.ref("success"),
          listError: Vue.ref(""),
          createStatus: Vue.ref("idle"),
          createError: Vue.ref(""),
          editStatus: Vue.ref("idle"),
          editError: Vue.ref(""),
          deleteStatus: Vue.ref("idle"),
          deleteError: Vue.ref(""),
          loadUserManagementUsers: async () => {},
        }),
      };
    }
    if (id.includes("userManagementMockStore")) {
      return { formatUserManagementUserKindLabel: () => "界面用户", resolveUserManagementRowKey };
    }
    return {};
  }, exports);
  const scope = effectScope();
  const panel = scope.run(() => exports.default.setup({}, { expose: () => {} }));
  assert.ok(panel);
  return { scope, panel };
}

/**
 * @description 编译新增/编辑用户弹窗脚本，供头像预览失败状态断言。
 * @param {import("../src/types/pages/userPermissionType.ts").UserPermissionUserItem | null} [editingUser] 编辑中的用户。
 * @returns {{ scope: import("vue").EffectScope, form: Record<string, unknown> }} 作用域与表单状态。
 */
function createUserManagementCreateDialogScope(editingUser = null) {
  const source = readSource("src/views/UserPermission/components/UserManagementCreateDialog.vue");
  const script = compileScript(parse(source).descriptor, { id: "user-avatar-preview" }).content;
  const exports = {};
  new Function("require", "exports", transpileModule(script, { compilerOptions: { module: ModuleKind.CommonJS } }).outputText)(
    (id) => (id === "vue" ? { ...Vue, useModel: () => Vue.ref(true) } : id === "@element-plus/icons-vue" ? icons : {}),
    exports,
  );
  const scope = effectScope();
  const form = scope.run(() =>
    exports.default.setup(
      { editingUser, spaceOptions: userPermissionSpaceOptionMock, roleOptions: userPermissionRoleListMock, busy: false },
      { expose: () => {}, emit: () => {} },
    ),
  );
  assert.ok(form);
  return { scope, form };
}

test("user management mock provides ui and openapi users with space roles", () => {
  assert.ok(userPermissionSpaceOptionMock.length >= 2);
  const uiUsers = userPermissionUserListMock.filter((user) => user.userKind === "ui");
  const openApiUsers = userPermissionUserListMock.filter((user) => user.userKind === "openapi");
  assert.ok(uiUsers.length > 0);
  assert.ok(openApiUsers.length > 0);
  for (const user of userPermissionUserListMock) {
    assert.equal(typeof user.username, "string");
    assert.equal(typeof user.apiKey, "string");
    assert.match(user.createdTime, /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
    assert.ok(user.spaceRoles.length >= 1);
    for (const assignment of user.spaceRoles) {
      assert.ok(userPermissionSpaceOptionMock.some((space) => space.spaceId === assignment.spaceId));
      const assignedRole = userPermissionRoleListMock.find((role) => role.id === assignment.roleId);
      assert.ok(assignedRole);
      assert.equal(assignedRole.audience, user.userKind);
    }
    assert.equal("password" in user, false);
  }
  for (const uiUser of uiUsers) {
    assert.ok(uiUser.username.trim());
    assert.equal(uiUser.apiKey, "");
  }
  for (const openApiUser of openApiUsers) {
    assert.equal(openApiUser.username, "");
    assert.match(openApiUser.apiKey, /^oak_/);
  }
});

test("user management mock store lists initial users and creates a trimmed ui user", () => {
  resetUserManagementMockStore();
  assert.deepEqual(
    listUserManagementUsers().map((user) => user.username),
    userPermissionUserListMock.map((user) => user.username),
  );

  const created = createUserManagementUser(createUserDraft({ username: "  demo-user  " }), new Date(2026, 11, 22, 10, 28));
  assert.equal(created.username, "demo-user");
  assert.equal(created.apiKey, "");
  assert.equal(created.userKind, "ui");
  assert.equal(created.createdTime, "2026-12-22 10:28:00");
  assert.deepEqual(created.spaceRoles, [{ spaceId: userPermissionSpaceOptionMock[0].spaceId, roleId: findMockRole("空间读").id }]);
  assert.equal("password" in created, false);
  assert.equal(listUserManagementUsers().at(-1)?.username, "demo-user");
  resetUserManagementMockStore();
});

test("user management mock store generates an openapi apiKey", () => {
  resetUserManagementMockStore();
  const created = createUserManagementUser(
    createUserDraft({
      userKind: "openapi",
      username: "  openapi-user  ",
      password: "",
      spaceRoles: [
        { spaceId: userPermissionSpaceOptionMock[0].spaceId, roleId: findMockRole("openApi空间读").id },
        { spaceId: userPermissionSpaceOptionMock[1].spaceId, roleId: findMockRole("openApi空间写").id },
      ],
    }),
    new Date(2026, 11, 22, 10, 28),
  );
  assert.equal(created.userKind, "openapi");
  assert.equal(created.username, "openapi-user");
  assert.match(created.apiKey, /^oak_\d+$/);
  assert.equal(created.spaceRoles.length, 2);
  assert.equal("password" in created, false);
  resetUserManagementMockStore();
});

test("user management rejects invalid create drafts", () => {
  resetUserManagementMockStore();
  const users = listUserManagementUsers();
  const spaces = userPermissionSpaceOptionMock;
  const roles = userPermissionRoleListMock;
  assert.equal(validateUserManagementCreateDraft(createUserDraft({ username: "   " }), users, spaces, roles), "请输入用户名");
  assert.equal(validateUserManagementCreateDraft(createUserDraft({ username: users[0].username }), users, spaces, roles), "用户名已存在");
  assert.equal(
    validateUserManagementCreateDraft(
      createUserDraft({
        userKind: "openapi",
        username: users[0].username,
        password: "",
        spaceRoles: [{ spaceId: spaces[0].spaceId, roleId: findMockRole("openApi空间读").id }],
      }),
      users,
      spaces,
      roles,
    ),
    "用户名已存在",
  );
  assert.equal(validateUserManagementCreateDraft(createUserDraft({ password: "" }), users, spaces, roles), "请输入密码");
  assert.equal(validateUserManagementCreateDraft(createUserDraft({ spaceRoles: [] }), users, spaces, roles), "");
  assert.equal(
    validateUserManagementCreateDraft(createUserDraft({ spaceRoles: [{ spaceId: spaces[0].spaceId, roleId: "" }] }), users, spaces, roles),
    "请为每个空间选择角色",
  );
  assert.equal(
    validateUserManagementCreateDraft(
      createUserDraft({
        spaceRoles: [
          { spaceId: spaces[0].spaceId, roleId: roles[0].id },
          { spaceId: spaces[0].spaceId, roleId: roles[1].id },
        ],
      }),
      users,
      spaces,
      roles,
    ),
    "同一空间不能重复选择",
  );
  assert.equal(validateUserManagementCreateDraft(createUserDraft({ userKind: "openapi", username: "", password: "" }), users, spaces, roles), "请输入用户名");
  assert.equal(
    validateUserManagementCreateDraft(createUserDraft({ userKind: "openapi", username: "openapi-user", password: "" }), users, spaces, roles),
    "openApi用户只能使用openApi角色",
  );
  assert.equal(
    validateUserManagementCreateDraft(
      createUserDraft({
        spaceRoles: [{ spaceId: spaces[0].spaceId, roleId: findMockRole("openApi空间读").id }],
      }),
      users,
      spaces,
      roles,
    ),
    "界面用户不能使用openApi角色",
  );
  assert.equal(
    validateUserManagementCreateDraft(
      createUserDraft({
        userKind: "openapi",
        username: "openapi-user",
        password: "",
        spaceRoles: [{ spaceId: spaces[0].spaceId, roleId: findMockRole("openApi空间写").id }],
      }),
      users,
      spaces,
      roles,
    ),
    "",
  );
  assert.throws(() => createUserManagementUser(createUserDraft({ username: "" })), /请输入用户名/);
  const createdWithoutSpaceRole = createUserManagementUser(createUserDraft({ spaceRoles: [] }));
  assert.deepEqual(createdWithoutSpaceRole.spaceRoles, []);
  resetUserManagementMockStore();
});

test("created time formatter uses local date and second precision", () => {
  assert.equal(formatUserManagementCreatedTime(new Date(2026, 11, 22, 10, 28, 7)), "2026-12-22 10:28:07");
  assert.equal(formatUserManagementCreatedTime("2026-12-22T10:32"), "2026-12-22 10:32:00");
  assert.equal(formatUserManagementCreatedTime("2026-12-08 10:30:00"), "2026-12-08 10:30:00");
});

test("user kind and space role formatters use display labels", () => {
  assert.equal(formatUserManagementUserKindLabel("ui"), "界面用户");
  assert.equal(formatUserManagementUserKindLabel("openapi"), "openApi用户");
  assert.equal(
    formatUserManagementSpaceRoleSummary([
      { spaceId: userPermissionSpaceOptionMock[0].spaceId, roleId: findMockRole("空间admin").id },
      { spaceId: userPermissionSpaceOptionMock[1].spaceId, roleId: findMockRole("空间读").id },
    ]),
    `${userPermissionSpaceOptionMock[0].displayName} / ${findMockRole("空间admin").displayName}；${userPermissionSpaceOptionMock[1].displayName} / ${findMockRole("空间读").displayName}`,
  );
});

test("user management mock store protects platform admin while allowing edits and deletion of other users", () => {
  resetUserManagementMockStore();
  const operator = listUserManagementUsers().find((user) => user.username === "operator-a");
  assert.ok(operator);
  const updated = updateUserManagementUser(resolveUserManagementRowKey(operator), [
    { spaceId: userPermissionSpaceOptionMock[0].spaceId, roleId: findMockRole("空间读").id },
    { spaceId: userPermissionSpaceOptionMock[1].spaceId, roleId: findMockRole("空间写").id },
  ]);
  assert.equal(updated.username, "operator-a");
  assert.equal(updated.spaceRoles.length, 2);
  assert.equal(updated.spaceRoles[1].spaceId, userPermissionSpaceOptionMock[1].spaceId);

  const admin = listUserManagementUsers().find((user) => user.username === "admin");
  assert.ok(admin);
  assert.equal(
    admin.spaceRoles.some((assignment) => assignment.roleCode === "PLATFORM_ADMIN"),
    true,
  );
  assert.throws(() => updateUserManagementUser("admin", operator.spaceRoles), /管理员不可修改/);
  assert.throws(() => deleteUserManagementUser("admin"), /管理员不可删除/);
  assert.ok(listUserManagementUsers().some((user) => user.username === "admin"));

  deleteUserManagementUser(resolveUserManagementRowKey(operator));
  assert.equal(
    listUserManagementUsers().some((user) => user.username === "operator-a"),
    false,
  );
  resetUserManagementMockStore();
});

test("user management composable loads mock users and creates a ui user", async () => {
  resetUserManagementMockStore();
  const { scope, management } = createUserManagementScope();
  await management.loadUserManagementUsers();
  assert.equal(management.listStatus.value, "success");
  assert.equal(management.users.value.length, userPermissionUserListMock.length);
  assert.equal(
    management.users.value.some((user) => user.username === "admin"),
    true,
  );

  const created = await management.submitCreateUserManagementUser(createUserDraft({ username: "created-user" }));
  assert.equal(created, true);
  assert.equal(management.createStatus.value, "success");
  assert.equal(management.users.value.at(-1)?.username, "created-user");
  assert.equal(management.users.value.at(-1)?.userKind, "ui");
  scope.stop();
  resetUserManagementMockStore();
});

test("user management composable reports empty, error and duplicate create states", async () => {
  const emptyScope = createUserManagementScope({
    listUsers: async () => [],
    createUser: async () => {
      throw new Error("unused");
    },
  });
  await emptyScope.management.loadUserManagementUsers();
  assert.equal(emptyScope.management.listStatus.value, "empty");
  emptyScope.scope.stop();

  const errorScope = createUserManagementScope({
    listUsers: async () => {
      throw new Error("用户列表加载失败");
    },
  });
  await errorScope.management.loadUserManagementUsers();
  assert.equal(errorScope.management.listStatus.value, "error");
  assert.equal(errorScope.management.listError.value, "用户列表加载失败");
  errorScope.scope.stop();

  resetUserManagementMockStore();
  const duplicateScope = createUserManagementScope();
  await duplicateScope.management.loadUserManagementUsers();
  const created = await duplicateScope.management.submitCreateUserManagementUser(createUserDraft({ username: userPermissionUserListMock[0].username }));
  assert.equal(created, false);
  assert.equal(duplicateScope.management.createStatus.value, "error");
  assert.equal(duplicateScope.management.createError.value, "用户名已存在");
  duplicateScope.scope.stop();
  resetUserManagementMockStore();
});

test("user management composable ignores overlapping list loads and create submits", async () => {
  let resolveList;
  let listCalls = 0;
  const pendingList = new Promise((resolve) => {
    resolveList = resolve;
  });
  let resolveCreate;
  let createCalls = 0;
  const pendingCreate = new Promise((resolve) => {
    resolveCreate = resolve;
  });
  const { scope, management } = createUserManagementScope({
    listUsers: () => {
      listCalls += 1;
      return pendingList;
    },
    createUser: (draft) => {
      createCalls += 1;
      return pendingCreate.then(() => ({
        username: draft.username,
        apiKey: "",
        userKind: draft.userKind,
        createdTime: "2026-12-22 10:28:00",
        spaceRoles: draft.spaceRoles,
      }));
    },
  });

  const firstLoad = management.loadUserManagementUsers();
  const secondLoad = management.loadUserManagementUsers();
  resolveList([
    {
      username: "only-user",
      apiKey: "",
      userKind: "ui",
      createdTime: "2026-12-01 09:00:00",
      spaceRoles: [{ spaceId: userPermissionSpaceOptionMock[0].spaceId, roleId: findMockRole("空间读").id }],
    },
  ]);
  await Promise.all([firstLoad, secondLoad]);
  assert.equal(listCalls, 1);
  assert.equal(management.users.value.length, 1);

  const firstCreate = management.submitCreateUserManagementUser(createUserDraft({ username: "created-user" }));
  const secondCreate = management.submitCreateUserManagementUser(createUserDraft({ username: "created-user" }));
  resolveCreate();
  const createResults = await Promise.all([firstCreate, secondCreate]);
  assert.equal(createCalls, 1);
  assert.deepEqual(createResults, [true, false]);
  scope.stop();
});

test("user management composable updates space roles and deletes visible users", async () => {
  resetUserManagementMockStore();
  const { scope, management } = createUserManagementScope({
    updateUser: async (_rowKey, spaceRoles) => {
      const current = listUserManagementUsers().find((user) => user.username === "operator-a");
      assert.ok(current);
      return updateUserManagementUser(resolveUserManagementRowKey(current), spaceRoles);
    },
    deleteUser: async () => {
      const current = listUserManagementUsers().find((user) => user.username === "operator-a");
      assert.ok(current);
      deleteUserManagementUser(resolveUserManagementRowKey(current));
    },
  });
  await management.loadUserManagementUsers();
  const operator = management.users.value.find((user) => user.username === "operator-a");
  assert.ok(operator);
  const updated = await management.submitUpdateUserManagementUser(
    resolveUserManagementRowKey(operator),
    [{ spaceId: userPermissionSpaceOptionMock[0].spaceId, roleId: findMockRole("空间读").id }],
    "",
    "",
  );
  assert.equal(updated, true);
  assert.equal(management.editStatus.value, "success");
  assert.equal(management.users.value.find((user) => user.username === "operator-a")?.spaceRoles[0].roleId, findMockRole("空间读").id);

  const deleted = await management.submitDeleteUserManagementUser(resolveUserManagementRowKey(operator));
  assert.equal(deleted, true);
  assert.equal(
    management.users.value.some((user) => user.username === "operator-a"),
    false,
  );

  scope.stop();
  resetUserManagementMockStore();
});

test("user management composable reports overlapping update and delete states", async () => {
  let resolveUpdate;
  let updateCalls = 0;
  const pendingUpdate = new Promise((resolve) => {
    resolveUpdate = resolve;
  });
  const operator = userPermissionUserListMock.find((user) => user.username === "operator-a");
  assert.ok(operator);
  const updateScope = createUserManagementScope({
    listUsers: async () => [operator],
    updateUser: async (rowKey, spaceRoles) => {
      updateCalls += 1;
      await pendingUpdate;
      return { ...operator, spaceRoles };
    },
  });
  await updateScope.management.loadUserManagementUsers();
  const firstUpdate = updateScope.management.submitUpdateUserManagementUser(resolveUserManagementRowKey(operator), operator.spaceRoles);
  const secondUpdate = updateScope.management.submitUpdateUserManagementUser(resolveUserManagementRowKey(operator), operator.spaceRoles);
  resolveUpdate();
  assert.deepEqual(await Promise.all([firstUpdate, secondUpdate]), [true, false]);
  assert.equal(updateCalls, 1);
  updateScope.scope.stop();

  let resolveDelete;
  let deleteCalls = 0;
  const pendingDelete = new Promise((resolve) => {
    resolveDelete = resolve;
  });
  const deleteScope = createUserManagementScope({
    listUsers: async () => [operator],
    deleteUser: async () => {
      deleteCalls += 1;
      await pendingDelete;
    },
  });
  await deleteScope.management.loadUserManagementUsers();
  const firstDelete = deleteScope.management.submitDeleteUserManagementUser(resolveUserManagementRowKey(operator));
  const secondDelete = deleteScope.management.submitDeleteUserManagementUser(resolveUserManagementRowKey(operator));
  resolveDelete();
  assert.deepEqual(await Promise.all([firstDelete, secondDelete]), [true, false]);
  assert.equal(deleteCalls, 1);
  deleteScope.scope.stop();
});

test("user permission page mounts the user management panel on the admin tab", () => {
  const source = readSource("src/views/UserPermission/index.vue");
  assert.match(source, /UserManagementPanel/);
  assert.match(source, /user-management/);
  const panelSource = readSource("src/views/UserPermission/components/UserManagementPanel.vue");
  assert.match(panelSource, /新增用户/);
  assert.match(panelSource, /用户名/);
  assert.doesNotMatch(panelSource, /prop="apiKey"/);
  assert.match(panelSource, /用户类型/);
  assert.doesNotMatch(panelSource, /label="空间角色"/);
  assert.match(panelSource, /创建时间/);
  assert.match(panelSource, /查看权限/);
  assert.match(panelSource, /UserManagementPermissionDialog/);
  assert.match(panelSource, /picture/);
  const dialogSource = readSource("src/views/UserPermission/components/UserManagementCreateDialog.vue");
  assert.match(dialogSource, /用户类型/);
  assert.match(dialogSource, /界面用户/);
  assert.match(dialogSource, /openApi用户/);
  assert.match(dialogSource, /用户名/);
  assert.doesNotMatch(dialogSource, /v-if="userKind === 'ui'" label="用户名"/);
  assert.match(dialogSource, /v-if="userKind === 'ui'"[\s\S]*密码/);
  assert.match(dialogSource, /密码/);
  assert.match(dialogSource, /空间与角色/);
  assert.match(dialogSource, /添加空间/);
  assert.match(dialogSource, /请选择空间/);
  assert.match(dialogSource, /请选择角色/);
  assert.match(dialogSource, /placeholder="请选择空间"[\s\S]*?filterable|filterable[\s\S]*?placeholder="请选择空间"/);
  assert.match(dialogSource, /placeholder="请选择角色"[\s\S]*?filterable|filterable[\s\S]*?placeholder="请选择角色"/);
  assert.doesNotMatch(dialogSource, /collapse-tags/);
  assert.doesNotMatch(dialogSource, /selectedSpaceIds/);
  assert.match(dialogSource, /visibleRoleOptions/);
  assert.match(dialogSource, /role\.audience === userKind/);
  assert.doesNotMatch(dialogSource, /无需填写/);
  assert.doesNotMatch(dialogSource, /user-management-create-dialog__hint/);
  assert.match(panelSource, /label="操作"/);
  assert.match(panelSource, />编辑</);
  assert.match(panelSource, />删除</);
  assert.match(panelSource, /ElMessageBox/);
  assert.match(dialogSource, /编辑用户/);
  assert.match(dialogSource, /editingUser/);
});

test("user management panel renders list columns and the create action", async () => {
  const html = await renderUserManagementPanel();
  assert.match(html, /新增用户/);
  assert.match(html, /用户名/);
  assert.doesNotMatch(html, />apiKey</);
  assert.match(html, /用户类型/);
  assert.doesNotMatch(html, />空间角色</);
  assert.match(html, /创建时间/);
  assert.match(html, /界面用户/);
  assert.match(html, /操作/);
  assert.match(html, /查看权限/);
  assert.match(html, /operator-a/);
  assert.match(html, />admin</);
  const openApiUser = userPermissionUserListMock.find((user) => user.userKind === "openapi");
  assert.ok(openApiUser);
  assert.doesNotMatch(html, new RegExp(openApiUser.apiKey));
  assert.doesNotMatch(html, /password/);
});

test("user management gates OpenAPI creation and user type filter by platform role", () => {
  const panelSource = readSource("src/views/UserPermission/components/UserManagementPanel.vue");
  const dialogSource = readSource("src/views/UserPermission/components/UserManagementCreateDialog.vue");
  assert.match(panelSource, /isPlatformAdmin/);
  assert.match(panelSource, /v-if="isPlatformAdmin"[\s\S]*user-management-panel__user-type-filter/);
  assert.match(panelSource, /:allow-open-api-user="isPlatformAdmin"/);
  assert.match(dialogSource, /allowOpenApiUser/);
  assert.match(dialogSource, /v-if="allowOpenApiUser"/);
});

test("user permission dialog is a readonly apiKey and space-role viewer", () => {
  const dialogSource = readSource("src/views/UserPermission/components/UserManagementPermissionDialog.vue");
  assert.match(dialogSource, /查看权限/);
  assert.match(dialogSource, /用户名/);
  assert.match(dialogSource, /user\.username\.trim\(\)/);
  assert.match(dialogSource, /OpenAPI apiKey/);
  assert.match(dialogSource, /apiKey/);
  assert.match(dialogSource, /空间角色/);
});

test("new and edited users only get managed spaces and keep other bindings on replacement", async () => {
  const source = readSource("src/views/UserPermission/components/UserManagementPanel.vue");
  const compiled = compileScript(parse(source).descriptor, { id: "create-space-options" });
  const { outputText } = transpileModule(compiled.content, { compilerOptions: { module: ModuleKind.CommonJS } });
  const spaces = [
    { spaceId: 1, displayName: "对象空间" },
    { spaceId: 2, displayName: "普通用户空间" },
    { spaceId: 3, displayName: "主题空间" },
  ];
  const { updates } = await import("@/apis");
  const target = {
    ...userPermissionUserListMock[0],
    username: "edited",
    id: 72,
    userKind: "ui",
    spaceRoles: spaces.map(({ spaceId }) => ({ spaceId: String(spaceId), roleId: "9", roleCode: "ORIGINAL" })),
  };
  const mixed = {
    spacePermissions: [
      { spaceId: 1, role: "SPACE_ADMIN" },
      { spaceId: 2, role: "EDITOR", permissions: ["SPACE_WRITE"] },
      { spaceId: 3, role: "SPACE_ADMIN" },
    ],
  };
  for (const [login, ids] of [
    [mixed, ["1", "3"]],
    [{ role: "PLATFORM_ADMIN" }, ["1", "2", "3"]],
    [{}, []],
  ]) {
    const scope = effectScope();
    const exports = {};
    const submissions = [];
    const modules = {
      vue: { ...Vue, onMounted: () => {} },
      "@/apis": {
        getOntologySpaceListInterface: async () => ({ data: spaces }),
        getOntologyAdminRolesInterface: async () => ({ data: userPermissionRoleListMock.map((role) => ({ ...role, roleCode: "UPDATED" })) }),
      },
      "@/utils/authToken": { getLoginPermissions: () => login, getLoginUsername: () => "operator" },
      "@/utils/userPermissionAdmin": userPermissionAdmin,
      "../utils/isPlatformAdminUser": isPlatformAdminUserModule,
      "@/utils/spacePermissions": spacePermissions,
      "../composables/useUserManagement": { useUserManagement },
      "../utils/userManagementMockStore": { resolveUserManagementRowKey },
      "../utils/roleManagementMockStore": { mapOntologyAdminRoleVoToRoleItem: (role) => role },
      "../utils/createOntologyAdminUser": {
        createOntologyAdminUser: async (draft) => {
          submissions.push(draft);
          return draft;
        },
      },
    };
    new Function("require", "exports", outputText)((id) => modules[id] ?? {}, exports);
    try {
      const panel = scope.run(() => exports.default.setup({}, { expose: () => {} }));
      await panel.loadUserCreationOptions();
      assert.deepEqual(
        panel.spaceOptions.value.map((space) => space.spaceId),
        ids,
      );
      panel.users.value = [target];
      const adminRow = { ...target, username: "admin", spaceRoles: [{ spaceId: "1", roleId: "9", roleCode: "PLATFORM_ADMIN" }] };
      panel.openEditUserDialog(adminRow);
      panel.openPermissionDialog(adminRow);
      assert.equal(panel.userDialogVisible.value, false);
      assert.equal(panel.permissionDialogVisible.value, false);
      if (login === mixed) {
        updates.length = 0;
        const self = { ...target, username: "operator" };
        panel.users.value = [self];
        panel.openEditUserDialog(self);
        assert.equal(panel.userDialogVisible.value, false);
        assert.equal(await panel.submitUpdateUserManagementUser(resolveUserManagementRowKey(self), [], "", ""), false);
        assert.equal(panel.editError.value, "空间管理员不能编辑自己");
        assert.deepEqual(updates, []);
        panel.users.value = [target];
      }
      panel.openEditUserDialog(target);
      assert.deepEqual(
        panel.spaceOptions.value.map((space) => space.spaceId),
        ids,
      );
      assert.deepEqual(
        panel.editingUser.value.spaceRoles.map((row) => row.spaceId),
        ids,
      );
      updates.length = 0;
      if (!ids.includes("2")) {
        assert.equal(
          await panel.submitUpdateUserManagementUser(resolveUserManagementRowKey(target), [{ spaceId: "2", roleId: findMockRole("空间读").id }], "", ""),
          false,
        );
        assert.equal(updates.length, 0);
      }
      await panel.submitUserForm(createUserDraft({ spaceRoles: [], picture: "avatar", password: "" }));
      const preserved = spaces.filter((space) => !ids.includes(String(space.spaceId))).map((space) => ({ spaceId: space.spaceId, roleCode: "ORIGINAL" }));
      assert.deepEqual(updates, [{ id: 72, body: { picture: "avatar", spaceRoles: preserved } }]);
      if (login === mixed) {
        panel.users.value = [target];
        const selected = [{ spaceId: "1", roleId: findMockRole("空间读").id, roleCode: "IGNORED" }];
        assert.equal(await panel.submitUpdateUserManagementUser(resolveUserManagementRowKey(target), selected, "", ""), true);
        assert.deepEqual(updates[1].body.spaceRoles, [
          { spaceId: 1, roleCode: "UPDATED" },
          { spaceId: 2, roleCode: "ORIGINAL" },
        ]);
      }
      panel.openCreateUserDialog();
      assert.deepEqual(
        panel.spaceOptions.value.map((space) => space.spaceId),
        ids,
      );
      for (const userKind of ["ui", "openapi"]) {
        const roleId = findMockRole(userKind === "ui" ? "空间读" : "openApi空间读").id;
        const draft = createUserDraft({
          userKind,
          username: userKind === "ui" ? "demo-user" : "openapi-user",
          spaceRoles: [{ spaceId: "2", roleId }],
        });
        assert.equal(await panel.submitCreateUserManagementUser(draft), ids.includes("2"));
      }
      assert.equal(submissions.length, ids.includes("2") ? 2 : 0);
      if (login === mixed) {
        const managedDraft = createUserDraft({ spaceRoles: [{ spaceId: "3", roleId: findMockRole("空间读").id }] });
        assert.equal(await panel.submitCreateUserManagementUser(managedDraft), true);
        assert.deepEqual(submissions[0].spaceRoles, managedDraft.spaceRoles);
      }
      assert.equal(await panel.submitCreateUserManagementUser(createUserDraft({ username: "unbound", spaceRoles: [] })), true);
    } finally {
      scope.stop();
    }
  }
});

test("last space can be removed, submitted empty and added again in both dialog modes", () => {
  const source = readSource("src/views/UserPermission/components/UserManagementCreateDialog.vue");
  const script = compileScript(parse(source).descriptor, { id: "space-rows" }).content;
  const exports = {};
  new Function("require", "exports", transpileModule(script, { compilerOptions: { module: ModuleKind.CommonJS } }).outputText)(
    (id) => (id === "vue" ? { ...Vue, useModel: () => Vue.ref(true) } : {}),
    exports,
  );
  for (const editingUser of [null, createUserDraft()]) {
    const scope = effectScope();
    try {
      const submissions = [];
      const props = { editingUser, spaceOptions: userPermissionSpaceOptionMock, roleOptions: userPermissionRoleListMock, busy: false };
      const form = scope.run(() => exports.default.setup(props, { expose: () => {}, emit: (_, draft) => submissions.push(draft) }));
      form.applyEditingUser();
      form.username.value = "demo";
      form.password.value = "secret";
      const key = form.spaceRoleRows.value[0].rowKey;
      props.busy = true;
      form.removeSpaceRoleRow(key);
      assert.equal(form.spaceRoleRows.value.length, 1);
      props.busy = false;
      form.removeSpaceRoleRow(key);
      assert.deepEqual(form.spaceRoleRows.value, []);
      form.submitCreateUserForm();
      assert.deepEqual(submissions[0].spaceRoles, []);
      form.addSpaceRoleRow();
      form.spaceRoleRows.value[0].spaceId = "1";
      form.submitCreateUserForm();
      assert.equal(submissions.length, 1);
      assert.ok(form.spaceError.value);
    } finally {
      scope.stop();
    }
  }
});

test("current user moves first without changing other rows or adding missing search results", async () => {
  const rows = ["first", "second", "myself", "last"].map((username, id) => ({ username, id, apiKey: "", spaceRoles: [] }));
  const { scope, management } = createUserManagementScope({
    currentUsername: "myself",
    listUsers: async (keyword) => rows.filter((row) => row.username.includes(keyword)),
  });
  try {
    await management.loadUserManagementUsers();
    assert.deepEqual(
      management.users.value.map((user) => user.id),
      [2, 0, 1, 3],
    );
    assert.deepEqual(
      rows.map((user) => user.id),
      [0, 1, 2, 3],
    );
    await management.loadUserManagementUsers("s");
    assert.deepEqual(
      management.users.value.map((user) => user.id),
      [2, 0, 1, 3],
    );
    await management.loadUserManagementUsers("first");
    assert.deepEqual(
      management.users.value.map((user) => user.id),
      [0],
    );
    await management.loadUserManagementUsers("missing");
    assert.deepEqual(management.users.value, []);
  } finally {
    scope.stop();
  }
});

test("self deletion is disabled in the panel and rejected before calling the delete API", async () => {
  const html = await renderUserManagementPanel("operator-a");
  assert.match(html, /<button[^>]*disabled[^>]*>删除/);
  assert.doesNotMatch(html, /<button[^>]*disabled[^>]*>(编辑|查看权限)/);
  assert.doesNotMatch(await renderUserManagementPanel("viewer-b"), /<button[^>]*disabled[^>]*>删除/);
  const deleted = [];
  const { scope, management } = createUserManagementScope({ currentUsername: "operator-a", deleteUser: async (id) => deleted.push(id) });
  try {
    await management.loadUserManagementUsers();
    assert.equal(await management.submitDeleteUserManagementUser("operator-a"), false);
    assert.equal(management.deleteError.value, "不能删除当前登录用户");
    assert.deepEqual(deleted, []);
    assert.equal(await management.submitDeleteUserManagementUser("viewer-b"), true);
    assert.equal(deleted.length, 1);
  } finally {
    scope.stop();
  }
});

test("missing current user does not pin or protect blank OpenAPI usernames", async () => {
  const rows = [
    { id: 1, username: "operator", apiKey: "" },
    { id: 2, username: "", apiKey: "example" },
  ];
  const { scope, management } = createUserManagementScope({ currentUsername: null, listUsers: async () => rows, deleteUser: async () => {} });
  try {
    await management.loadUserManagementUsers();
    assert.deepEqual(
      management.users.value.map((row) => row.id),
      [1, 2],
    );
    assert.equal(await management.submitDeleteUserManagementUser("example"), true);
  } finally {
    scope.stop();
  }
});

test("role display follows role codes and late options without overwriting manual choices", () => {
  const source = readSource("src/views/UserPermission/components/UserManagementCreateDialog.vue");
  const script = compileScript(parse(source).descriptor, { id: "edit-role-display" }).content;
  const exports = {};
  new Function("require", "exports", transpileModule(script, { compilerOptions: { module: ModuleKind.CommonJS } }).outputText)(
    (id) => (id === "vue" ? { ...Vue, useModel: () => Vue.ref(true) } : {}),
    exports,
  );
  const scope = effectScope();
  try {
    const submissions = [];
    const editingUser = createUserDraft({
      spaceRoles: [
        { spaceId: "1", roleId: "4", roleCode: "VIEW", roleName: "旧名称" },
        { spaceId: "2", roleId: "7" },
        { spaceId: "3", roleId: "4", roleCode: "LEGACY", roleName: "历史角色" },
      ],
    });
    const props = Vue.reactive({ editingUser, spaceOptions: [], roleOptions: [], busy: false });
    const form = scope.run(() => exports.default.setup(props, { expose: () => {}, emit: (_, draft) => submissions.push(draft) }));
    form.applyEditingUser();
    assert.equal(form.resolvedSpaceRows.value[0].originalLabel, "旧名称");
    props.roleOptions = [
      { id: "4", roleCode: "EDIT", audience: "ui", displayName: "编辑" },
      { id: "6", roleCode: "VIEW", audience: "openapi", displayName: "接口读" },
      { id: "9", roleCode: "VIEW", audience: "ui", displayName: "空间读" },
      { id: "7", roleCode: "ADMIN", audience: "ui", displayName: "空间管理员" },
    ];
    const [first, second, third] = form.resolvedSpaceRows.value;
    assert.equal(first.roleId, "9");
    assert.equal(second.roleId, "7");
    assert.equal(third.originalLabel, "历史角色");
    form.submitCreateUserForm();
    assert.deepEqual(submissions[0].spaceRoles, [
      { spaceId: "1", roleId: "9" },
      { spaceId: "2", roleId: "7" },
      { spaceId: "3", roleId: "", roleCode: "LEGACY" },
    ]);
    form.updateSpaceRoleRowRole(first.rowKey, "4");
    form.removeSpaceRoleRow(second.rowKey);
    form.updateSpaceRoleRowRole(third.rowKey, "9");
    props.roleOptions = [...props.roleOptions];
    form.submitCreateUserForm();
    assert.deepEqual(submissions[1].spaceRoles, [
      { spaceId: "1", roleId: "4" },
      { spaceId: "3", roleId: "9" },
    ]);
  } finally {
    scope.stop();
  }
});

test("original binding with a missing option can only be retained on its own space", async () => {
  const { updates } = await import("@/apis");
  updates.length = 0;
  const target = { ...createUserDraft(), id: 84, spaceRoles: [{ spaceId: "1", roleId: "4", roleCode: "LEGACY" }] };
  const { scope, management } = createUserManagementScope({
    listUsers: async () => [target],
    listSpaces: () => [{ spaceId: "1" }, { spaceId: "2" }],
    listRoles: () => [],
  });
  try {
    await management.loadUserManagementUsers();
    const original = { spaceId: "1", roleId: "", roleCode: "LEGACY" };
    for (const row of [
      { ...original, spaceId: "2" },
      { ...original, roleCode: "OTHER" },
    ]) {
      assert.equal(await management.submitUpdateUserManagementUser(target.username, [row], "", ""), false);
    }
    assert.equal(updates.length, 0);
    assert.equal(await management.submitUpdateUserManagementUser(target.username, [original], "photo", ""), true);
    assert.deepEqual(updates, [{ id: 84, body: { picture: "photo", spaceRoles: [{ spaceId: 1, roleCode: "LEGACY" }] } }]);
  } finally {
    scope.stop();
  }
});

test("isPlatformAdminUser detects PLATFORM_ADMIN in any space role", () => {
  const { isPlatformAdminUser } = isPlatformAdminUserModule;
  assert.equal(isPlatformAdminUser(null), false);
  assert.equal(isPlatformAdminUser(undefined), false);
  assert.equal(
    isPlatformAdminUser({
      username: "admin",
      apiKey: "",
      userKind: "ui",
      createdTime: "2026-12-01 09:00:00",
      spaceRoles: [{ spaceId: "space-1", roleId: "role-space-admin" }],
    }),
    false,
  );
  assert.equal(
    isPlatformAdminUser({
      username: "operator-a",
      apiKey: "",
      userKind: "ui",
      createdTime: "2026-12-08 10:30:00",
      spaceRoles: [
        { spaceId: "space-1", roleId: "role-space-write" },
        { spaceId: "space-2", roleId: "role-space-admin", roleCode: "PLATFORM_ADMIN" },
      ],
    }),
    true,
  );
});

test("platform admin row disables all three actions for self and other users", async () => {
  const platformAdmin = {
    ...userPermissionUserListMock.find((user) => user.username === "operator-a"),
    username: "platform-ops",
    spaceRoles: [{ spaceId: "space-1", roleId: "role-space-admin", roleCode: "PLATFORM_ADMIN" }],
  };
  const namedAdminWithoutRole = {
    ...userPermissionUserListMock.find((user) => user.username === "admin"),
    spaceRoles: [{ spaceId: "space-1", roleId: "role-space-write" }],
  };
  for (const login of ["operator-a", "platform-ops"]) {
    const html = await renderUserManagementPanel(login, "platform-ops", {}, [platformAdmin]);
    for (const label of ["查看权限", "编辑", "删除"]) {
      const button = html.match(new RegExp("<button([^>]*)>" + label + "</button>"));
      assert.ok(button);
      assert.equal(button[1].includes("disabled"), true);
    }
  }
  const namedAdminHtml = await renderUserManagementPanel("operator-a", "admin", {}, [namedAdminWithoutRole]);
  for (const label of ["查看权限", "编辑", "删除"]) {
    const button = namedAdminHtml.match(new RegExp("<button([^>]*)>" + label + "</button>"));
    assert.ok(button);
    assert.equal(button[1].includes("disabled"), false);
  }
});

test("platform admin updates and deletes never reach the service", async () => {
  for (const currentUsername of ["platform-ops", "operator-a"]) {
    const admin = {
      ...userPermissionUserListMock.find((user) => user.username === "operator-a"),
      username: "platform-ops",
      id: 42,
      spaceRoles: [{ spaceId: "space-1", roleId: "role-space-admin", roleCode: "PLATFORM_ADMIN" }],
    };
    const calls = [];
    const { scope, management } = createUserManagementScope({
      currentUsername,
      listUsers: async () => [admin],
      updateUser: async (id) => {
        calls.push(["edit", id]);
        return admin;
      },
      deleteUser: async (id) => {
        calls.push(["delete", id]);
      },
      resetPassword: async (id) => {
        calls.push(["password", id]);
      },
    });
    try {
      await management.loadUserManagementUsers();
      assert.equal(await management.submitUpdateUserManagementUser("platform-ops", [], "", "new-password"), false);
      assert.equal(management.editError.value, "管理员不可修改");
      assert.equal(await management.submitDeleteUserManagementUser("platform-ops"), false);
      assert.equal(management.deleteError.value, "管理员不可删除");
      assert.deepEqual(calls, []);
    } finally {
      scope.stop();
    }
  }
});

test("username admin without PLATFORM_ADMIN can be updated and deleted", async () => {
  const namedAdmin = {
    ...userPermissionUserListMock.find((user) => user.username === "operator-a"),
    username: "admin",
    id: 43,
    spaceRoles: [{ spaceId: "1", roleId: "9", roleCode: "SPACE_WRITE" }],
  };
  const calls = [];
  const { scope, management } = createUserManagementScope({
    currentUsername: "operator-a",
    listUsers: async () => [namedAdmin],
    listSpaces: () => [{ spaceId: "1" }],
    listRoles: () => [{ id: "9", audience: "ui", roleCode: "SPACE_WRITE" }],
    updateUser: async (id) => {
      calls.push(["edit", id]);
      return namedAdmin;
    },
    deleteUser: async (id) => {
      calls.push(["delete", id]);
    },
  });
  try {
    await management.loadUserManagementUsers();
    assert.equal(management.getEditRestriction(namedAdmin), "");
    assert.equal(await management.submitUpdateUserManagementUser("admin", namedAdmin.spaceRoles, "", ""), true);
    assert.equal(await management.submitDeleteUserManagementUser("admin"), true);
    assert.deepEqual(calls, [
      ["edit", "43"],
      ["delete", "43"],
    ]);
  } finally {
    scope.stop();
  }
});

test("space admins can view themselves and edit others, platform admins can edit themselves", async () => {
  const login = { spacePermissions: [{ spaceId: 1, role: "SPACE_ADMIN" }] };
  const html = await renderUserManagementPanel("operator-a", "operator-a", login);
  assert.doesNotMatch(html, /<button[^>]*disabled[^>]*>查看权限/);
  assert.match(html, /<button[^>]*disabled[^>]*>编辑/);
  assert.match(html, /<button[^>]*disabled[^>]*>删除/);
  assert.doesNotMatch(await renderUserManagementPanel("operator-b", "operator-a", login), /<button[^>]*disabled[^>]*>编辑/);
  assert.doesNotMatch(await renderUserManagementPanel("operator-a", "operator-a", { ...login, role: "PLATFORM_ADMIN" }), /<button[^>]*disabled[^>]*>编辑/);
});

test("user type filter renders all supported options", async () => {
  const html = await renderUserManagementPanel();
  assert.match(html, /<option value(?:="")?>全部用户<\/option>/);
  assert.match(html, /<option value="SYSTEM_USER">界面用户<\/option>/);
  assert.match(html, /<option value="OPENAPI_USER">openApi用户<\/option>/);
});

test("user type filter sends combined parameters, persists on refresh and clears independently", async () => {
  const { queries } = await import("@/apis");
  queries.length = 0;
  const { scope, management } = createUserManagementScope({ listUsers: undefined });
  try {
    await management.loadUserManagementUsers("  sj ", "SYSTEM_USER");
    await management.loadUserManagementUsers();
    await management.loadUserManagementUsers("  ", "OPENAPI_USER");
    await management.loadUserManagementUsers("sj", "");
    await management.loadUserManagementUsers("", "");
    assert.deepEqual(queries, [
      { username: "sj", userType: "SYSTEM_USER" },
      { username: "sj", userType: "SYSTEM_USER" },
      { userType: "OPENAPI_USER" },
      { username: "sj" },
      {},
    ]);
  } finally {
    scope.stop();
  }
});

test("user type filter ignores stale results and deduplicates matching requests", async () => {
  const first = Promise.withResolvers();
  const calls = [];
  const { scope, management } = createUserManagementScope({
    listUsers: async (keyword, type) => {
      calls.push(type);
      return calls.length === 1 ? first.promise : [];
    },
  });
  try {
    const old = management.loadUserManagementUsers("sj", "SYSTEM_USER");
    const next = management.loadUserManagementUsers("sj", "OPENAPI_USER");
    const repeat = management.loadUserManagementUsers("sj", "OPENAPI_USER");
    assert.deepEqual(calls, ["SYSTEM_USER", "OPENAPI_USER"]);
    await Promise.all([next, repeat]);
    first.resolve(userPermissionUserListMock);
    await old;
    assert.deepEqual(management.users.value, []);
    assert.equal(management.listStatus.value, "empty");
  } finally {
    scope.stop();
  }
});

test("user type filter refreshes after creating a user of another type", async () => {
  resetUserManagementMockStore();
  const calls = [];
  const { scope, management } = createUserManagementScope({
    listUsers: async (keyword, type) => {
      calls.push(type);
      return [];
    },
  });
  try {
    await management.loadUserManagementUsers("", "OPENAPI_USER");
    assert.equal(await management.submitCreateUserManagementUser(createUserDraft({ username: "created-user" })), true);
    assert.deepEqual(calls, ["OPENAPI_USER", "OPENAPI_USER"]);
    assert.deepEqual(management.users.value, []);
  } finally {
    scope.stop();
    resetUserManagementMockStore();
  }
});

test("user list avatar uses empty alt text and keeps an empty placeholder without a picture", async () => {
  const picturedUsers = userPermissionUserListMock.map((user) =>
    user.username === "operator-a" ? { ...user, picture: "https://example.com/operator-a.png" } : user,
  );
  const picturedHtml = await renderUserManagementPanel("", "operator-a", {}, picturedUsers);
  assert.match(picturedHtml, /<img[^>]*src="https:\/\/example\.com\/operator-a\.png"/);
  assert.match(picturedHtml, /<img[^>]*\salt(?:=""|(?=[\s>]))/);
  assert.doesNotMatch(picturedHtml, /用户头像/);
  const emptyHtml = await renderUserManagementPanel();
  assert.match(emptyHtml, /user-management-panel__avatar--empty/);
  assert.doesNotMatch(emptyHtml, /头像无法访问/);
});

test("user list avatar load failure records the broken url and leaves other urls intact", () => {
  const { scope, panel } = createUserManagementPanelScope();
  try {
    assert.equal(typeof panel.markUserAvatarLoadFailed, "function");
    assert.equal(typeof panel.isUserAvatarLoadFailed, "function");
    panel.markUserAvatarLoadFailed("https://example.com/broken-a.png");
    assert.equal(panel.isUserAvatarLoadFailed("https://example.com/broken-a.png"), true);
    assert.equal(panel.isUserAvatarLoadFailed("https://example.com/ok-b.png"), false);
  } finally {
    scope.stop();
  }
});

test("user list and dialog replace a broken avatar with an inaccessible icon instead of avatar copy", () => {
  const panelSource = readSource("src/views/UserPermission/components/UserManagementPanel.vue");
  const dialogSource = readSource("src/views/UserPermission/components/UserManagementCreateDialog.vue");
  assert.doesNotMatch(panelSource, /alt="用户头像"/);
  assert.doesNotMatch(dialogSource, /alt="用户头像预览"/);
  assert.match(panelSource, /@error="markUserAvatarLoadFailed/);
  assert.match(dialogSource, /@error="markPictureLoadFailed"/);
  assert.match(panelSource, /aria-label="头像无法访问"/);
  assert.match(dialogSource, /aria-label="头像无法访问"/);
  assert.match(panelSource, /<Picture/);
  assert.match(dialogSource, /<Picture/);
});

test("edit dialog avatar preview uses empty alt text and resets the failed state when the url changes", async () => {
  const dialogSource = readSource("src/views/UserPermission/components/UserManagementCreateDialog.vue");
  assert.match(dialogSource, /<img[^>]*alt=""/);
  assert.doesNotMatch(dialogSource, /alt="用户头像预览"/);

  const editingUser = {
    ...userPermissionUserListMock[1],
    picture: "https://example.com/preview.png",
  };
  const { scope, form } = createUserManagementCreateDialogScope(editingUser);
  try {
    form.applyEditingUser();
    assert.equal(form.picture.value, "https://example.com/preview.png");
    assert.equal(form.pictureLoadFailed.value, false);
    form.markPictureLoadFailed();
    assert.equal(form.pictureLoadFailed.value, true);
    form.picture.value = "https://example.com/preview-next.png";
    await Vue.nextTick();
    assert.equal(form.pictureLoadFailed.value, false);
    form.markPictureLoadFailed();
    form.picture.value = "";
    await Vue.nextTick();
    assert.equal(form.pictureLoadFailed.value, false);
  } finally {
    scope.stop();
  }
});

test("openapi create and edit dialogs show username and create requires it", () => {
  const dialogSource = readSource("src/views/UserPermission/components/UserManagementCreateDialog.vue");
  assert.match(dialogSource, /label="用户名"/);
  assert.doesNotMatch(dialogSource, /v-if="userKind === 'ui'" label="用户名"/);

  const source = readSource("src/views/UserPermission/components/UserManagementCreateDialog.vue");
  const script = compileScript(parse(source).descriptor, { id: "openapi-username" }).content;
  const exports = {};
  new Function("require", "exports", transpileModule(script, { compilerOptions: { module: ModuleKind.CommonJS } }).outputText)(
    (id) => (id === "vue" ? { ...Vue, useModel: () => Vue.ref(true) } : id === "@element-plus/icons-vue" ? icons : {}),
    exports,
  );
  const scope = effectScope();
  const submissions = [];
  const form = scope.run(() =>
    exports.default.setup(
      {
        editingUser: null,
        spaceOptions: userPermissionSpaceOptionMock,
        roleOptions: userPermissionRoleListMock,
        busy: false,
        allowOpenApiUser: true,
      },
      { expose: () => {}, emit: (_, draft) => submissions.push(draft) },
    ),
  );
  try {
    form.userKind.value = "openapi";
    form.username.value = "";
    form.password.value = "";
    form.submitCreateUserForm();
    assert.equal(form.usernameError.value, "请输入用户名");
    assert.equal(submissions.length, 0);
    form.username.value = "  openapi-user  ";
    form.submitCreateUserForm();
    assert.equal(form.usernameError.value, "");
    assert.equal(submissions.length, 1);
    assert.equal(submissions[0].userKind, "openapi");
    assert.equal(submissions[0].username, "  openapi-user  ");
  } finally {
    scope.stop();
  }

  const editingUser = {
    ...userPermissionUserListMock.find((user) => user.userKind === "openapi"),
    username: "openapi-edit",
  };
  const editScope = createUserManagementCreateDialogScope(editingUser);
  try {
    editScope.form.applyEditingUser();
    assert.equal(editScope.form.userKind.value, "openapi");
    assert.equal(editScope.form.username.value, "openapi-edit");
  } finally {
    editScope.scope.stop();
  }
});
