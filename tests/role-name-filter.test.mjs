import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import test from "node:test";
import { compileScript, parse } from "@vue/compiler-sfc";
import { ModuleKind, transpileModule } from "typescript";
import * as Vue from "vue";

const apiUrl =
  "data:text/javascript," +
  encodeURIComponent(`
export const queries=[];
export async function getOntologyAdminRolesInterface(params){ queries.push(params); return {data:[]}; }
export async function putOntologyAdminRoleInterface(){}
export async function deleteOntologyAdminRoleInterface(){}
`);
const hooks = registerHooks({
  resolve: (specifier, context, nextResolve) => (specifier === "@/apis" ? { shortCircuit: true, url: apiUrl } : nextResolve(specifier, context)),
});
const { useRoleManagement } = await import("../src/views/UserPermission/composables/useRoleManagement.ts");
const { queries } = await import("@/apis");
hooks.deregister();

test("role filters submit trimmed names and optional types and persist after creation", async () => {
  const scope = Vue.effectScope();
  try {
    const management = scope.run(() => useRoleManagement({ createRole: async () => ({}) }));
    await management.loadRoleManagementRoles("USER", "  管理员 ");
    assert.equal(await management.submitCreateRoleManagementRole("测试管理员", undefined, "TEST_ADMIN"), true);
    await management.loadRoleManagementRoles(undefined, "空间");
    await management.loadRoleManagementRoles("OPENAPI", "  ");
    await management.loadRoleManagementRoles(undefined, "");
    assert.deepEqual(queries, [
      { roleType: "USER", roleName: "管理员" },
      { roleType: "USER", roleName: "管理员" },
      { roleName: "空间" },
      { roleType: "OPENAPI" },
      {},
    ]);
  } finally {
    scope.stop();
  }
});

test("role filters reuse matching requests and ignore stale failures", async () => {
  const scope = Vue.effectScope();
  const old = Promise.withResolvers();
  const current = Promise.withResolvers();
  const calls = [];
  try {
    const management = scope.run(() =>
      useRoleManagement({
        listRoles: async (type, name) => {
          calls.push([type, name]);
          return calls.length === 1 ? old.promise : current.promise;
        },
      }),
    );
    const first = management.loadRoleManagementRoles("USER", "读");
    const second = management.loadRoleManagementRoles("USER", "写");
    const repeat = management.loadRoleManagementRoles("USER", " 写 ");
    assert.deepEqual(calls, [
      ["USER", "读"],
      ["USER", "写"],
    ]);
    current.resolve([]);
    await Promise.all([second, repeat]);
    old.reject(new Error("过期"));
    await first;
    assert.equal(management.listStatus.value, "empty");
    assert.equal(management.listError.value, "");
  } finally {
    scope.stop();
  }
});

test("role panel sends both inputs on submit, type change and clear", () => {
  const file = "src/views/UserPermission/components/RoleManagementPanel.vue";
  const { descriptor } = parse(readFileSync(file, "utf8"));
  const script = compileScript(descriptor, { id: "role-filter", inlineTemplate: true });
  const { outputText } = transpileModule(script.content, { compilerOptions: { module: ModuleKind.CommonJS } });
  const exports = {};
  const calls = [];
  const modules = {
    vue: { ...Vue, onMounted: () => {}, resolveComponent: (name) => ({ name }) },
    "@/utils/authToken": { getLoginPermissions: () => ({ role: "PLATFORM_ADMIN" }) },
    "../composables/useRoleManagement": {
      useRoleManagement: () => ({
        createStatus: Vue.ref("idle"),
        createError: Vue.ref(""),
        listStatus: Vue.ref("empty"),
        loadRoleManagementRoles: (...args) => calls.push(args),
      }),
    },
  };
  new Function("require", "exports", outputText)((id) => modules[id] ?? {}, exports);
  const render = exports.default.setup({}, { expose: () => {} });
  const form = render({}, []).children[0].children[0];
  assert.equal(form.type, "form");
  assert.deepEqual(
    form.children.map((child) => child.type.name),
    ["el-input", "el-select", "el-button"],
  );
  const select = form.children.find((child) => child.type.name === "el-select");
  const input = form.children.find((child) => child.type.name === "el-input");
  input.props["onUpdate:modelValue"]("空间");
  form.props.onSubmit({ preventDefault: () => {} });
  select.props["onUpdate:modelValue"]("OPENAPI");
  select.props.onChange("OPENAPI");
  input.props["onUpdate:modelValue"]("");
  input.props.onClear();
  assert.deepEqual(calls, [
    [undefined, "空间"],
    ["OPENAPI", "空间"],
    ["OPENAPI", ""],
  ]);
});

test("role edits and deletions refresh the filtered list", async () => {
  const scope = Vue.effectScope();
  const calls = [];
  const role = { id: "7", kind: "custom", displayName: "空间访问" };
  try {
    const management = scope.run(() =>
      useRoleManagement({
        listRoles: async (type, name) => {
          calls.push([type, name]);
          return [role];
        },
        updateRole: async () => role,
        deleteRole: async () => {},
        hasRoleAssignment: () => false,
      }),
    );
    await management.loadRoleManagementRoles("USER", "空间");
    assert.equal(await management.submitUpdateRoleManagementRole("7", "空间编辑", {}), true);
    assert.equal(await management.submitDeleteRoleManagementRole("7"), true);
    assert.deepEqual(calls, Array(3).fill(["USER", "空间"]));
  } finally {
    scope.stop();
  }
});
