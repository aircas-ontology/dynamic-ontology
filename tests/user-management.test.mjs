import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import test from "node:test";
import { compileScript, parse } from "@vue/compiler-sfc";
import { ModuleKind, transpileModule } from "typescript";
import * as Vue from "vue";
import { renderToString } from "vue/server-renderer";
import { effectScope } from "vue";
import { userPermissionRoleListMock, userPermissionSpaceOptionMock, userPermissionUserListMock } from "../src/mocks/userPermissionMock/userPermissionMock.ts";
import {
  createUserManagementUser,
  deleteUserManagementUser,
  filterVisibleUserManagementUsers,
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
            export async function getOntologyAdminUsersInterface() { return { data: [] }; }
            export async function deleteOntologyAdminUserInterface() {}
            export async function putOntologyAdminUserInterface() { return { data: {} }; }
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
 * @returns {Promise<string>} 面板 HTML。
 */
async function renderUserManagementPanel() {
  const source = readSource("src/views/UserPermission/components/UserManagementPanel.vue");
  const { descriptor } = parse(source);
  const compiled = compileScript(descriptor, { id: "user-management-panel", inlineTemplate: true });
  const { outputText } = transpileModule(compiled.content, { compilerOptions: { module: ModuleKind.CommonJS } });
  const exports = {};

  new Function("require", "exports", outputText)((id) => {
    if (id === "vue") return Vue;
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
        useUserManagement: () => ({
          users: Vue.ref(filterVisibleUserManagementUsers(userPermissionUserListMock)),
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
        Vue.h("th", [props.label ?? props.prop ?? "", slots.default?.({ row: filterVisibleUserManagementUsers(userPermissionUserListMock)[0] })]),
  });
  return renderToString(app);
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
      username: "",
      password: "",
      spaceRoles: [
        { spaceId: userPermissionSpaceOptionMock[0].spaceId, roleId: findMockRole("openApi空间读").id },
        { spaceId: userPermissionSpaceOptionMock[1].spaceId, roleId: findMockRole("openApi空间写").id },
      ],
    }),
    new Date(2026, 11, 22, 10, 28),
  );
  assert.equal(created.userKind, "openapi");
  assert.equal(created.username, "");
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
  assert.equal(
    validateUserManagementCreateDraft(createUserDraft({ userKind: "openapi", username: "", password: "" }), users, spaces, roles),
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
        username: "",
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

test("user management mock store updates space roles and deletes non-admin users", () => {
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
  assert.throws(() => updateUserManagementUser(resolveUserManagementRowKey(admin), operator.spaceRoles), /管理员不可修改/);
  assert.throws(() => deleteUserManagementUser(resolveUserManagementRowKey(admin)), /管理员不可删除/);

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
  assert.equal(management.users.value.length, filterVisibleUserManagementUsers(userPermissionUserListMock).length);
  assert.equal(
    management.users.value.some((user) => user.username === "admin"),
    false,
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

  const adminRejected = await management.submitDeleteUserManagementUser("admin");
  assert.equal(adminRejected, false);
  assert.equal(management.deleteError.value, "管理员不可删除");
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
  assert.match(dialogSource, /密码/);
  assert.match(dialogSource, /空间与角色/);
  assert.match(dialogSource, /添加空间/);
  assert.match(dialogSource, /请选择空间/);
  assert.match(dialogSource, /请选择角色/);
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
  assert.doesNotMatch(html, />admin</);
  const openApiUser = userPermissionUserListMock.find((user) => user.userKind === "openapi");
  assert.ok(openApiUser);
  assert.doesNotMatch(html, new RegExp(openApiUser.apiKey));
  assert.doesNotMatch(html, /password/);
});

test("user permission dialog is a readonly apiKey and space-role viewer", () => {
  const dialogSource = readSource("src/views/UserPermission/components/UserManagementPermissionDialog.vue");
  assert.match(dialogSource, /查看权限/);
  assert.match(dialogSource, /apiKey/);
  assert.match(dialogSource, /空间角色/);
  assert.match(dialogSource, /formatUserManagementSpaceRoleSummary/);
});
