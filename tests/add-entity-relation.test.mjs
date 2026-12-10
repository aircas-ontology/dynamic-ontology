import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { createRequire } from "node:module";
import { ModuleKind, transpileModule } from "typescript";
const require = createRequire(import.meta.url);

test("relation update API sends PUT with original body", async () => {
  let request;
  const api = evaluateModule("../src/apis/ontologyEntityRelationApi.ts", {
    "@/utils/request": {
      request: async (config) => {
        request = config;
        return { code: 200 };
      },
    },
  });
  const body = { linkUniqIdentifier: "r", entityPrimaryKeyFrom: 0, entityPrimaryKeyTo: false, status: "ENABLE" };
  await api.putUpdateEntityRelationInterface(body);
  assert.deepEqual(request, { url: "https://example.test/ontology/entity/update_relation", method: "put", data: body });
});

test("relation submission validates ranges, preserves keys, deduplicates and ignores obsolete results", async () => {
  const vue = require("vue");
  const requests = [];
  let form = { relationId: "", sourceKey: undefined, targetKey: undefined };
  let successes = 0;
  const { useSubmitEntityRelation } = evaluateModule("../src/views/EntityBrowsingObjectProfile/composables/useSubmitEntityRelation.ts", {
    "@/apis": { putUpdateEntityRelationInterface: (body) => new Promise((resolve, reject) => requests.push({ body, resolve, reject })) },
  });
  const scope = vue.effectScope();
  const state = scope.run(() =>
    useSubmitEntityRelation(
      () => form,
      () => {
        successes++;
      },
    ),
  );
  await state.submitEntityRelation();
  assert.equal(requests.length, 0);
  assert.equal(state.status.value, "error");
  form = { relationId: "r", sourceKey: 0, targetKey: false };
  state.addVisibilityWindow();
  await state.submitEntityRelation();
  assert.equal(requests.length, 0);
  state.timeWindows.value[0].range = [1765155600000, 1765152000000];
  await state.submitEntityRelation();
  assert.equal(requests.length, 0);
  state.timeWindows.value[0].range = ["1765152000000", "1765155600000"];
  state.addVisibilityWindow();
  state.timeWindows.value[1].range = [1765238400000, 1765242000000];
  const first = state.submitEntityRelation();
  await state.submitEntityRelation();
  assert.equal(requests.length, 1);
  assert.deepEqual(requests[0].body, {
    linkUniqIdentifier: "r",
    entityPrimaryKeyFrom: 0,
    entityPrimaryKeyTo: false,
    status: "ENABLE",
    visibilityWindows: [
      { startTime: 1765152000000, endTime: 1765155600000 },
      { startTime: 1765238400000, endTime: 1765242000000 },
    ],
  });
  requests[0].reject(new Error("offline"));
  await first;
  assert.equal(state.error.value, "offline");
  assert.equal(state.timeWindows.value.length, 2);
  const business = state.submitEntityRelation();
  requests[1].resolve({ code: 500, message: "denied" });
  await business;
  assert.equal(state.error.value, "denied");
  state.removeVisibilityWindow(state.timeWindows.value[1].id);
  state.removeVisibilityWindow(state.timeWindows.value[0].id);
  const success = state.submitEntityRelation();
  assert.equal("visibilityWindows" in requests[2].body, false);
  requests[2].resolve({ code: 200 });
  await success;
  assert.equal(successes, 1);
  const stale = state.submitEntityRelation();
  state.resetRelationSubmission();
  requests[3].resolve({ code: 200 });
  await stale;
  assert.equal(successes, 1);
  const disposed = state.submitEntityRelation();
  scope.stop();
  requests[4].resolve({ code: 200 });
  await disposed;
  assert.equal(successes, 1);
});

test("entity directions preserve raw keys and isolate paged, searched and stale requests", async () => {
  const vue = require("vue");
  const requests = [];
  const mapper = evaluateModule("../src/views/EntityBrowsingObjectProfile/utils/mapObjectProfileEntityRows.ts", {});
  const { useRelationEntityOptions } = evaluateModule("../src/views/EntityBrowsingObjectProfile/composables/useRelationEntityOptions.ts", {
    "@/apis": { getOntologyEntitiesInterface: (params) => new Promise((resolve, reject) => requests.push({ params, resolve, reject })) },
    "../utils/mapObjectProfileEntityRows": mapper,
  });
  const scope = vue.effectScope();
  const state = scope.run(() => useRelationEntityOptions(() => ({ objectId: "a", entityName: "当前实体", entityPrimaryKey: 0 })));
  const from = { ontologyUniqueIdentifierFrom: "a", ontologyUniqueIdentifierTo: "b" };
  const opening = state.selectEntityRelation(from);
  assert.equal(state.fixedSide.value, "source");
  assert.equal(state.sourceKey.value, 0);
  assert.equal(state.fixedOption.value.label, "当前实体");
  await state.fetchEntityOptions();
  assert.equal(requests.length, 1);
  assert.equal(requests[0].params.ontologyUniqueIdentifier, "b");
  requests[0].resolve({ code: 200, data: { records: [{ primaryKey: false, displayName: "另一实体" }], total: 40 } });
  await opening;
  assert.equal(state.entityOptions.value[0].value, false);
  assert.equal(state.entityOptions.value[0].label, "另一实体");
  state.selectOtherEntity(false);
  assert.equal(state.targetKey.value, false);
  const page = state.fetchEntityOptions(2);
  requests[1].resolve({ code: 200, data: { records: [], total: 40 } });
  await page;
  assert.equal(state.page.value, 2);
  assert.equal(state.targetKey.value, false);
  const search = state.searchEntityOptions("旅");
  assert.equal(requests[2].params.keyword, "旅");
  assert.equal(requests[2].params.pageNum, 1);
  const to = state.selectEntityRelation({ ontologyUniqueIdentifierFrom: "c", ontologyUniqueIdentifierTo: "a" });
  assert.equal(state.fixedSide.value, "target");
  assert.equal(state.targetKey.value, 0);
  assert.equal(state.sourceKey.value, undefined);
  requests[2].resolve({ code: 200, data: { records: [{ primaryKey: "stale" }], total: 1 } });
  await search;
  assert.deepEqual(state.entityOptions.value, []);
  requests[3].reject(new Error("offline"));
  await to;
  assert.equal(state.error.value, "offline");
  const retry = state.fetchEntityOptions();
  requests[4].resolve({ code: 500, message: "denied" });
  await retry;
  assert.equal(state.status.value, "error");
  const self = state.selectEntityRelation({ ontologyUniqueIdentifierFrom: "a", ontologyUniqueIdentifierTo: "a" });
  assert.equal(state.fixedSide.value, "source");
  requests[5].resolve({ code: 200, data: { records: [], total: 0 } });
  await self;
  assert.equal(state.status.value, "empty");
  const pending = state.fetchEntityOptions();
  state.resetEntityOptions();
  requests[6].resolve({ code: 200, data: { records: [{ primaryKey: 4 }], total: 1 } });
  await pending;
  assert.equal(state.status.value, "idle");
  await state.selectEntityRelation({ ontologyUniqueIdentifierFrom: "x", ontologyUniqueIdentifierTo: "y" });
  assert.equal(state.status.value, "error");
  const disposed = state.selectEntityRelation(from);
  scope.stop();
  requests[7].resolve({ code: 200, data: { records: [{ primaryKey: 5 }], total: 1 } });
  await disposed;
  assert.deepEqual(state.entityOptions.value, []);
});

/** @description 转译并注入依赖以执行真实模块。 @param {string} path 模块路径。 @param {object} dependencies 注入依赖。 @returns {object} 模块导出。 */
function evaluateModule(path, dependencies) {
  const source = readFileSync(new URL(path, import.meta.url), "utf8");
  const { outputText } = transpileModule(source, { compilerOptions: { module: ModuleKind.CommonJS } });
  const exports = {};
  new Function("require", "exports", "DOMAIN_CONFIG", outputText)((id) => dependencies[id] ?? require(id), exports, {
    ONTOLOGYMANAGE_URL: "https://example.test",
  });
  return exports;
}

test("relation options API uses GET query and propagates errors", async () => {
  let config;
  let failure = false;
  const api = evaluateModule("../src/apis/ontologyLinkOptionsApi.ts", {
    "@/utils/request": {
      request: async (value) => {
        config = value;
        if (failure) throw new Error("offline");
        return { code: 200, data: [] };
      },
    },
  });
  await api.getOntologyLinkOptionsInterface({ ontologyUniqueIdentifier: "object-a" });
  assert.deepEqual(config, { url: "https://example.test/ontology/link/by_ontology", method: "get", params: { ontologyUniqueIdentifier: "object-a" } });
  failure = true;
  await assert.rejects(api.getOntologyLinkOptionsInterface({ ontologyUniqueIdentifier: "a" }), /offline/);
});

test("dialog query handles repeated opens, close, stale results, empty, errors and disposal", async () => {
  const vue = require("vue");
  const requests = [];
  const api = { getOntologyLinkOptionsInterface: (params) => new Promise((resolve, reject) => requests.push({ params, resolve, reject })) };
  const { useAddEntityRelation } = evaluateModule("../src/views/EntityBrowsingObjectProfile/composables/useAddEntityRelation.ts", { "@/apis": api });
  const scope = vue.effectScope();
  let objectId = "a";
  const state = scope.run(() => useAddEntityRelation(() => objectId));
  const opening = state.openRelationDialog();
  await state.openRelationDialog();
  assert.equal(requests.length, 1);
  assert.equal(state.status.value, "loading");
  requests[0].resolve({ code: 200, data: [{ uniqueIdentifier: "r", name: "指挥" }, { name: "invalid" }, { uniqueIdentifier: "fallback" }] });
  await opening;
  assert.deepEqual(state.options.value, [
    { value: "r", label: "指挥" },
    { value: "fallback", label: "fallback" },
  ]);
  assert.equal(state.status.value, "ready");
  state.relationId.value = "r";
  state.closeRelationDialog();
  objectId = "b";
  const stale = state.openRelationDialog();
  assert.equal(state.relationId.value, "");
  state.closeRelationDialog();
  const latest = state.openRelationDialog();
  requests[1].resolve({ code: 200, data: [{ uniqueIdentifier: "stale" }] });
  await stale;
  assert.equal(state.status.value, "loading");
  requests[2].resolve({ code: 200, data: [] });
  await latest;
  assert.equal(state.status.value, "empty");
  const failed = state.fetchRelationOptions();
  requests[3].reject(new Error("offline"));
  await failed;
  assert.equal(state.error.value, "offline");
  assert.equal(state.status.value, "error");
  const business = state.fetchRelationOptions();
  requests[4].resolve({ code: 500, message: "denied" });
  await business;
  assert.equal(state.error.value, "denied");
  const malformed = state.fetchRelationOptions();
  requests[5].resolve({ code: 200, data: {} });
  await malformed;
  assert.equal(state.status.value, "error");
  const retry = state.fetchRelationOptions();
  requests[6].resolve({ code: 200, data: null });
  await retry;
  assert.equal(state.status.value, "empty");
  const disposed = state.fetchRelationOptions();
  scope.stop();
  requests[7].resolve({ code: 200, data: [{ uniqueIdentifier: "late" }] });
  await disposed;
  assert.deepEqual(state.options.value, []);
  const missingScope = vue.effectScope();
  const missing = missingScope.run(() => useAddEntityRelation(() => ""));
  await missing.openRelationDialog();
  assert.equal(missing.status.value, "error");
  missingScope.stop();
});

test("edit mode locks relation identity, hydrates ISO windows and submits millisecond timestamps", async () => {
  const vue = require("vue");
  const requests = [];
  const { useAddEntityRelation } = evaluateModule("../src/views/EntityBrowsingObjectProfile/composables/useAddEntityRelation.ts", {
    "@/apis": { getOntologyLinkOptionsInterface: async () => ({ code: 200, data: [] }) },
  });
  const { useRelationEntityOptions } = evaluateModule("../src/views/EntityBrowsingObjectProfile/composables/useRelationEntityOptions.ts", {
    "@/apis": { getOntologyEntitiesInterface: async () => ({ code: 200, data: { records: [], total: 0 } }) },
    "../utils/mapObjectProfileEntityRows": evaluateModule("../src/views/EntityBrowsingObjectProfile/utils/mapObjectProfileEntityRows.ts", {}),
  });
  const { useSubmitEntityRelation } = evaluateModule("../src/views/EntityBrowsingObjectProfile/composables/useSubmitEntityRelation.ts", {
    "@/apis": { putUpdateEntityRelationInterface: (body) => new Promise((resolve) => requests.push({ body, resolve })) },
  });
  const scope = vue.effectScope();
  const add = scope.run(() => useAddEntityRelation(() => "from-obj"));
  const entities = scope.run(() => useRelationEntityOptions(() => ({ objectId: "from-obj", entityName: "甲", entityPrimaryKey: 1 })));
  const submit = scope.run(() =>
    useSubmitEntityRelation(
      () => ({ relationId: add.relationId.value, sourceKey: entities.sourceKey.value, targetKey: entities.targetKey.value }),
      () => {},
    ),
  );
  add.openRelationEditDialog({ linkUniqIdentifier: "rel-1", linkName: "指挥" });
  assert.equal(add.isEditing.value, true);
  assert.equal(add.relationId.value, "rel-1");
  assert.deepEqual(add.options.value, [{ value: "rel-1", label: "指挥" }]);
  entities.applyLockedEntityEndpoints({
    ontologyFrom: "from-obj",
    ontologyTo: "to-obj",
    entityPrimaryKeyFrom: 1,
    entityPrimaryKeyTo: 7,
    displayNameFrom: "联合推演指挥所-甲",
    displayNameTo: "模拟第一旅",
  });
  assert.equal(entities.fixedSide.value, "source");
  assert.equal(entities.sourceKey.value, 1);
  assert.equal(entities.targetKey.value, 7);
  assert.equal(entities.selectedOption.value.label, "模拟第一旅");
  submit.hydrateVisibilityWindows([
    { startTime: "2026-12-08T16:00:00.000Z", endTime: "2026-12-09T16:00:00.000Z" },
    { startTime: "bad", endTime: "also-bad" },
  ]);
  assert.equal(submit.timeWindows.value.length, 1);
  assert.deepEqual(submit.timeWindows.value[0].range, [Date.parse("2026-12-08T16:00:00.000Z"), Date.parse("2026-12-09T16:00:00.000Z")]);
  const saving = submit.submitEntityRelation();
  assert.equal(requests.length, 1);
  assert.deepEqual(requests[0].body, {
    linkUniqIdentifier: "rel-1",
    entityPrimaryKeyFrom: 1,
    entityPrimaryKeyTo: 7,
    status: "ENABLE",
    visibilityWindows: [{ startTime: Date.parse("2026-12-08T16:00:00.000Z"), endTime: Date.parse("2026-12-09T16:00:00.000Z") }],
  });
  requests[0].resolve({ code: 200 });
  await saving;
  const dialog = readFileSync(new URL("../src/views/EntityBrowsingObjectProfile/components/ObjectProfileAddRelationDialog.vue", import.meta.url), "utf8");
  const detail = readFileSync(new URL("../src/views/EntityBrowsingObjectProfile/components/ObjectProfileEntityDetail.vue", import.meta.url), "utf8");
  assert.match(dialog, /编辑实体关系/);
  assert.match(dialog, /defineExpose\(\{ openEdit \}\)/);
  assert.match(dialog, /isEditing/);
  assert.match(detail, /openEntityRelationEdit/);
  assert.match(detail, />编辑</);
  assert.match(detail, /label="操作" width="120"/);
  scope.stop();
});
