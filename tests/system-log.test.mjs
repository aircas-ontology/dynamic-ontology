import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import test from "node:test";
import { compileScript, parse } from "@vue/compiler-sfc";
import { ModuleKind, transpileModule } from "typescript";
import * as Vue from "vue";
import { effectScope } from "vue";
import { createMemoryHistory, createRouter } from "vue-router";

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "@/apis") {
      return {
        shortCircuit: true,
        url:
          "data:text/javascript," +
          encodeURIComponent(`
            export const queries = [];
            export const spaceQueries = [];
            export const state = {
              nextResponse: { data: { records: [], total: 0, size: 20, current: 1, pages: 0 } },
              nextError: null,
              nextSpaceResponse: { data: [{ spaceId: 26, displayName: "测试空间" }] },
              nextSpaceError: null,
            };
            export async function getOntologyAdminOntologyLogsInterface(params) {
              queries.push(params);
              if (state.nextError) throw state.nextError;
              return state.nextResponse;
            }
            export async function getOntologySpaceListInterface(params) {
              spaceQueries.push(params);
              if (state.nextSpaceError) throw state.nextSpaceError;
              return state.nextSpaceResponse;
            }
          `),
      };
    }
    if (specifier === "@/types") {
      specifier = new URL("../src/types/index.ts", import.meta.url).href;
    } else if (specifier.startsWith("@/")) {
      const bare = specifier.slice(2);
      const withTs = new URL(`../src/${bare}${bare.endsWith(".ts") ? "" : ".ts"}`, import.meta.url);
      if (existsSync(withTs)) specifier = withTs.href;
    }
    return nextResolve(specifier, context);
  },
});

const { workspaceRoutes } = await import("../src/router/modules/workspaceRoutes.ts");
const { canShowSystemLogMenu, resolveSystemLogRouteRedirect } = await import("../src/utils/spacePermissions.ts");
const { useSystemLog } = await import("../src/views/SystemLog/composables/useSystemLog.ts");
const { formatSystemLogCreateTime } = await import("../src/views/SystemLog/utils/formatSystemLogCreateTime.ts");
const { formatSystemLogStatusLabel, resolveSystemLogStatusTagType } = await import("../src/views/SystemLog/utils/formatSystemLogStatus.ts");
const apiMock = await import("@/apis");

/**
 * @description 读取仓库源码。
 * @param {string} relativePath 相对路径。
 * @returns {string} 文件内容。
 */
function readSource(relativePath) {
  return readFileSync(new URL(`../${relativePath}`, import.meta.url), "utf8");
}

test("system log menu and route are limited to platform admin", async () => {
  const navigation = readSource("src/layout/components/NavigationMenu.vue");
  const page = readSource("src/views/SystemLog/index.vue");
  assert.match(navigation, /用户权限[\s\S]*系统日志/);
  assert.match(navigation, /name:\s*['"]SystemLog['"]/);
  assert.match(navigation, /v-if="showSystemLogMenu"/);
  assert.match(page, /username/);
  assert.match(page, /status/);
  assert.match(page, /operatorRole/);
  assert.match(page, /spaceName/);
  assert.match(page, /clientIp/);
  assert.match(page, /createTime/);
  assert.match(page, /el-pagination/);
  assert.match(page, /label="操作"/);
  assert.match(page, /查看/);
  assert.doesNotMatch(page, /label="请求接口"/);

  assert.equal(canShowSystemLogMenu({ role: "PLATFORM_ADMIN" }), true);
  assert.equal(canShowSystemLogMenu({ role: "SPACE_ADMIN" }), false);
  assert.equal(canShowSystemLogMenu({}), false);
  assert.deepEqual(resolveSystemLogRouteRedirect({ role: "PLATFORM_ADMIN" }), undefined);
  assert.deepEqual(resolveSystemLogRouteRedirect({}), { name: "OntologySpaceManagement" });

  const router = createRouter({ history: createMemoryHistory(), routes: workspaceRoutes });
  const route = router.getRoutes().find((item) => item.name === "SystemLog");
  assert.ok(route);
  assert.equal(route.path, "/workspace/system-log");
});

test("system log list queries username and paginates with default page size 20", async () => {
  apiMock.queries.length = 0;
  apiMock.state.nextError = null;
  apiMock.state.nextResponse = {
    data: {
      records: [
        { id: "1", username: "admin", status: "FAIL", operatorRole: "PLATFORM_ADMIN" },
        { id: "2", username: "admin", status: "SUCCESS", operatorRole: "PLATFORM_ADMIN" },
      ],
      total: 2,
      size: 20,
      current: 1,
      pages: 1,
    },
  };

  const scope = effectScope();
  const log = scope.run(() => useSystemLog());
  assert.ok(log);
  await log.loadSystemLogs();
  assert.deepEqual(apiMock.queries[0], { pageNum: 1, pageSize: 20 });
  assert.equal(log.listStatus.value, "success");
  assert.equal(log.records.value.length, 2);
  assert.equal(log.total.value, 2);

  await log.searchSystemLogs({ username: "  admin  " });
  assert.deepEqual(apiMock.queries.at(-1), { username: "admin", pageNum: 1, pageSize: 20 });

  await log.changeSystemLogPage(2);
  assert.deepEqual(apiMock.queries.at(-1), { username: "admin", pageNum: 2, pageSize: 20 });

  await log.changeSystemLogPageSize(50);
  assert.deepEqual(apiMock.queries.at(-1), { username: "admin", pageNum: 1, pageSize: 50 });
  scope.stop();
});

test("system log list queries time status and space filters", async () => {
  apiMock.queries.length = 0;
  apiMock.state.nextError = null;
  apiMock.state.nextResponse = {
    data: {
      records: [{ id: "1", username: "admin", status: "FAIL", operatorRole: "PLATFORM_ADMIN", clientIp: "172.24.0.1", requestUri: "/ontology/meta" }],
      total: 1,
      size: 20,
      current: 1,
      pages: 1,
    },
  };

  const scope = effectScope();
  const log = scope.run(() => useSystemLog());
  assert.ok(log);
  await log.searchSystemLogs({
    username: "admin",
    status: "FAIL",
    spaceId: 26,
    startTime: "2026-12-30 10:00:00",
    endTime: "2026-12-30 12:00:00",
  });
  assert.deepEqual(apiMock.queries.at(-1), {
    username: "admin",
    status: "FAIL",
    spaceId: 26,
    startTime: "2026-12-30 10:00:00",
    endTime: "2026-12-30 12:00:00",
    pageNum: 1,
    pageSize: 20,
  });

  await log.changeSystemLogPage(2);
  assert.deepEqual(apiMock.queries.at(-1), {
    username: "admin",
    status: "FAIL",
    spaceId: 26,
    startTime: "2026-12-30 10:00:00",
    endTime: "2026-12-30 12:00:00",
    pageNum: 2,
    pageSize: 20,
  });

  const queryCount = apiMock.queries.length;
  await log.searchSystemLogs({
    startTime: "2026-12-30 12:00:00",
    endTime: "2026-12-30 10:00:00",
  });
  assert.equal(apiMock.queries.length, queryCount);
  assert.equal(log.searchError.value, "开始时间不能晚于结束时间");
  scope.stop();
});

test("system log space options load independently from the log list", async () => {
  apiMock.spaceQueries.length = 0;
  apiMock.state.nextSpaceError = null;
  apiMock.state.nextSpaceResponse = { data: [{ spaceId: 26, displayName: "测试空间" }] };

  const scope = effectScope();
  const log = scope.run(() => useSystemLog());
  assert.ok(log);
  await log.loadSystemLogSpaces();
  assert.deepEqual(apiMock.spaceQueries[0], { type: 2 });
  assert.equal(log.spaceListStatus.value, "success");
  assert.deepEqual(log.spaceOptions.value, [{ spaceId: 26, displayName: "测试空间" }]);

  apiMock.state.nextSpaceError = new Error("空间列表加载失败");
  await log.loadSystemLogSpaces();
  assert.equal(log.spaceListStatus.value, "error");
  assert.equal(log.spaceListError.value, "空间列表加载失败");
  assert.deepEqual(log.spaceOptions.value, []);
  scope.stop();
});

test("system log list reports empty error duplicate and stale responses", async () => {
  const scope = effectScope();
  const log = scope.run(() => useSystemLog());
  assert.ok(log);

  apiMock.state.nextError = null;
  apiMock.state.nextResponse = { data: { records: [], total: 0, size: 20, current: 1, pages: 0 } };
  await log.loadSystemLogs();
  assert.equal(log.listStatus.value, "empty");

  apiMock.state.nextError = new Error("日志加载失败");
  await log.loadSystemLogs();
  assert.equal(log.listStatus.value, "error");
  assert.equal(log.listError.value, "日志加载失败");

  let resolveFirst;
  apiMock.state.nextError = null;
  const first = new Promise((resolve) => {
    resolveFirst = resolve;
  });
  apiMock.state.nextResponse = first;
  const pending = log.loadSystemLogs();
  apiMock.state.nextResponse = {
    data: { records: [{ id: "3", username: "sj", status: "SUCCESS", operatorRole: "PLATFORM_ADMIN" }], total: 1, size: 20, current: 1, pages: 1 },
  };
  await log.searchSystemLogs({ username: "sj" });
  resolveFirst({
    data: { records: [{ id: "old", username: "old", status: "FAIL", operatorRole: "PLATFORM_ADMIN" }], total: 1, size: 20, current: 1, pages: 1 },
  });
  await pending;
  assert.equal(log.records.value[0]?.username, "sj");
  scope.stop();
});

test("system log list reuses in-flight queries and falls back when response fields are missing", async () => {
  const scope = effectScope();
  const log = scope.run(() => useSystemLog());
  assert.ok(log);

  apiMock.queries.length = 0;
  apiMock.state.nextError = null;
  let resolveFirst;
  apiMock.state.nextResponse = new Promise((resolve) => {
    resolveFirst = resolve;
  });
  const first = log.loadSystemLogs();
  const second = log.loadSystemLogs();
  assert.equal(apiMock.queries.length, 1);
  resolveFirst({ data: {} });
  await Promise.all([first, second]);
  assert.equal(log.listStatus.value, "empty");
  assert.equal(log.total.value, 0);

  apiMock.state.nextError = "boom";
  await log.loadSystemLogs();
  assert.equal(log.listStatus.value, "error");
  assert.equal(log.listError.value, "系统日志加载失败");
  scope.stop();
});

test("system log page source keeps query pagination and display columns", () => {
  const source = readSource("src/views/SystemLog/index.vue");
  const compiled = compileScript(parse(source).descriptor, { id: "system-log" });
  const { outputText } = transpileModule(compiled.content, { compilerOptions: { module: ModuleKind.CommonJS } });
  assert.match(outputText, /useSystemLog/);
  assert.match(source, /请输入用户名/);
  assert.match(source, /开始时间/);
  assert.match(source, /结束时间/);
  assert.match(source, /请选择状态/);
  assert.match(source, /请选择空间/);
  assert.match(source, /label="用户名"/);
  assert.match(source, /label="状态"/);
  assert.match(source, /el-tag/);
  assert.match(source, /formatSystemLogStatusLabel/);
  assert.match(source, /resolveSystemLogStatusTagType/);
  assert.match(source, /label="操作角色"/);
  assert.match(source, /label="空间名称"/);
  assert.match(source, /label="客户端IP"/);
  assert.match(source, /label="操作时间"/);
  assert.match(source, /label="操作"/);
  assert.match(source, /查看/);
  assert.match(source, /SystemLogDetailDialog/);
  assert.doesNotMatch(source, /label="请求接口"/);
});

test("system log detail dialog shows current row fields without calling detail api", () => {
  const dialog = readSource("src/views/SystemLog/components/SystemLogDetailDialog.vue");
  assert.match(dialog, /用户名/);
  assert.match(dialog, /状态/);
  assert.match(dialog, /操作角色/);
  assert.match(dialog, /空间名称/);
  assert.match(dialog, /客户端IP/);
  assert.match(dialog, /操作时间/);
  assert.match(dialog, /请求接口/);
  assert.match(dialog, /请求参数/);
  assert.match(dialog, /requestParams/);
  assert.match(dialog, /formatSystemLogStatusLabel/);
  assert.match(dialog, /formatSystemLogCreateTime/);
  assert.doesNotMatch(dialog, /getOntologyAdminOntologyLog/);
});

test("system log create time formats valid values and keeps invalid text", () => {
  assert.equal(formatSystemLogCreateTime(""), "");
  assert.equal(formatSystemLogCreateTime(undefined), "");
  assert.equal(formatSystemLogCreateTime("not-a-time"), "not-a-time");
  assert.match(formatSystemLogCreateTime("2026-12-30T02:54:39.304Z"), /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
});

test("system log status labels and tag types distinguish success fail and denied", () => {
  assert.equal(formatSystemLogStatusLabel("SUCCESS"), "成功");
  assert.equal(formatSystemLogStatusLabel("FAIL"), "失败");
  assert.equal(formatSystemLogStatusLabel("DENIED"), "拒绝");
  assert.equal(formatSystemLogStatusLabel("UNKNOWN"), "UNKNOWN");
  assert.equal(formatSystemLogStatusLabel(""), "");
  assert.equal(formatSystemLogStatusLabel(undefined), "");
  assert.equal(resolveSystemLogStatusTagType("SUCCESS"), "success");
  assert.equal(resolveSystemLogStatusTagType("FAIL"), "danger");
  assert.equal(resolveSystemLogStatusTagType("DENIED"), "warning");
  assert.equal(resolveSystemLogStatusTagType("UNKNOWN"), "info");
  assert.equal(resolveSystemLogStatusTagType(""), "info");
});
