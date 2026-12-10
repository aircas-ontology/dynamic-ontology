import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import { ModuleKind, transpileModule } from "typescript";
import { buildEntityRelationRows } from "../src/views/EntityBrowsingObjectProfile/utils/entityDetailData.ts";
const require = createRequire(import.meta.url);

/** @description 执行真实模块并注入网络依赖。 @param {string} path 模块路径。 @param {object} dependencies 依赖。 @returns {object} 模块导出。 */
function evaluateModule(path, dependencies) {
  const { outputText } = transpileModule(readFileSync(new URL(path, import.meta.url), "utf8"), { compilerOptions: { module: ModuleKind.CommonJS } });
  const exports = {};
  new Function("require", "exports", "DOMAIN_CONFIG", outputText)((id) => dependencies[id] ?? require(id), exports, {
    ONTOLOGYMANAGE_URL: "https://example.test",
  });
  return exports;
}

test("relation row deletion metadata comes only from raw link response and preserves primary keys", () => {
  for (const key of [0, false, "001", { id: 1 }]) {
    const link = {
      linkUniqIdentifier: "raw-id",
      linkName: "指挥",
      ontologyFrom: "from-obj",
      ontologyTo: "to-obj",
      entityPrimaryKeyFrom: key,
      entityPrimaryKeyTo: 9,
      displayNameFrom: "甲",
      displayNameTo: "乙",
      visibilityWindows: [{ startTime: "2026-12-08T16:00:00.000Z", endTime: "2026-12-09T16:00:00.000Z" }],
    };
    const row = buildEntityRelationRows([link])[0];
    assert.deepEqual(row.entityRelationDeleteParams, { linkUniqIdentifier: "raw-id", entityPrimaryKeyFrom: key, entityPrimaryKeyTo: 9 });
    assert.deepEqual(row.entityRelationEditParams, {
      linkUniqIdentifier: "raw-id",
      linkName: "指挥",
      ontologyFrom: "from-obj",
      ontologyTo: "to-obj",
      entityPrimaryKeyFrom: key,
      entityPrimaryKeyTo: 9,
      displayNameFrom: "甲",
      displayNameTo: "乙",
      visibilityWindows: [{ startTime: "2026-12-08T16:00:00.000Z", endTime: "2026-12-09T16:00:00.000Z" }],
    });
  }
  const row = buildEntityRelationRows([{ linkName: "raw-id", entityPrimaryKeyFrom: 2, entityPrimaryKeyTo: 9 }])[0];
  assert.equal(row.entityRelationDeleteParams, undefined);
  assert.equal(row.entityRelationEditParams, undefined);
});

test("delete adapter passes exact raw body and propagates network errors", async () => {
  let config;
  let failure = false;
  const api = evaluateModule("../src/apis/ontologyEntityRelationApi.ts", {
    "@/utils/request": {
      request: async (value) => {
        config = value;
        if (failure) throw new Error("offline");
        return { code: 200 };
      },
    },
  });
  const body = { linkUniqIdentifier: "r", entityPrimaryKeyFrom: 0, entityPrimaryKeyTo: false };
  await api.deleteEntityRelationInterface(body);
  assert.deepEqual(config, { url: "https://example.test/ontology/entity/delete_relation", method: "delete", data: body });
  failure = true;
  await assert.rejects(api.deleteEntityRelationInterface(body), /offline/);
});

test("delete controller validates, deduplicates, retries and ignores stale and disposed responses", async () => {
  const vue = require("vue");
  const requests = [];
  const params = vue.ref();
  const identity = vue.ref("a");
  let successes = 0;
  const { useDeleteEntityRelation } = evaluateModule("../src/views/EntityBrowsingObjectProfile/composables/useDeleteEntityRelation.ts", {
    "@/apis": { deleteEntityRelationInterface: (body) => new Promise((resolve, reject) => requests.push({ body, resolve, reject })) },
  });
  const scope = vue.effectScope();
  const state = scope.run(() =>
    useDeleteEntityRelation(
      () => params.value,
      () => identity.value,
      () => {
        successes++;
      },
    ),
  );
  await state.deleteEntityRelation();
  assert.equal(requests.length, 0);
  params.value = { linkUniqIdentifier: "r", entityPrimaryKeyFrom: 0, entityPrimaryKeyTo: false };
  await vue.nextTick();
  const first = state.deleteEntityRelation();
  await state.deleteEntityRelation();
  assert.equal(requests.length, 1);
  requests[0].reject(new Error("offline"));
  await first;
  assert.equal(state.error.value, "offline");
  const denied = state.deleteEntityRelation();
  requests[1].resolve({ code: 500, message: "denied" });
  await denied;
  assert.equal(state.error.value, "denied");
  const success = state.deleteEntityRelation();
  requests[2].resolve({ code: 200 });
  await success;
  assert.equal(successes, 1);
  const stale = state.deleteEntityRelation();
  identity.value = "b";
  await vue.nextTick();
  requests[3].resolve({ code: 200 });
  await stale;
  assert.equal(successes, 1);
  const disposed = state.deleteEntityRelation();
  scope.stop();
  requests[4].resolve({ code: 200 });
  await disposed;
  assert.equal(successes, 1);
});
