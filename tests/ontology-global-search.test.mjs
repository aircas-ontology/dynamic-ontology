import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";

import { ontologyGlobalSearchMock } from "./fixtures/ontologyGlobalSearchMock.ts";
import {
  resolveOntologyGlobalSearchEntityPrimaryKey,
  resolveOntologyGlobalSearchInstanceRoute,
  resolveOntologyGlobalSearchObjectRoute,
  resolveOntologyGlobalSearchPropertyRoute,
  resolveOntologyGlobalSearchRoute,
} from "../src/utils/ontologyGlobalSearchRoute.ts";

/**
 * @description 读取相对 tests 的源文件文本。
 * @param relativePath 相对路径。
 * @returns 文件内容。
 */
const readSource = (relativePath) => {
  const fileUrl = new URL(relativePath, import.meta.url);
  assert.equal(existsSync(fileUrl), true, `missing file: ${relativePath}`);
  return readFileSync(fileUrl, "utf8");
};

test("global search api posts keyword and optional sizs to manage domain search uri", () => {
  const source = readSource("../src/apis/ontologySearchApi.ts");
  assert.match(source, /export function postOntologyGlobalSearchInterface\(/);
  assert.match(source, /url:\s*DOMAIN_CONFIG\.ONTOLOGYMANAGE_URL\s*\+\s*["']\/ontology\/search\/global["']/);
  assert.match(source, /method:\s*["']post["']/);
  assert.match(source, /data:\s*params/);
  assert.match(source, /sizs/);
  assert.match(source, /searchType/);
});

test("global search types and api are exported from public barrels", async () => {
  const types = readSource("../src/types/index.ts");
  assert.match(types, /ontologyGlobalSearchType/);
  assert.match(types, /OntologyGlobalSearchParams/);
  assert.match(types, /OntologyGlobalSearchItem/);
  assert.match(types, /OntologyGlobalSearchTypeCode/);
  assert.match(types, /ONTOLOGY_GLOBAL_SEARCH_TYPE_OPTIONS/);

  const typeSource = readSource("../src/types/apis/ontologyGlobalSearchType.ts");
  assert.match(typeSource, /spaceName\?:/);
  assert.match(typeSource, /uniqueIdentifier\?:/);
  assert.match(typeSource, /ontologyUniqueIdentifier\?:/);
  assert.match(typeSource, /ontologyName\?:/);
  assert.match(typeSource, /searchType\?:/);
  assert.match(typeSource, /OntologyGlobalSearchTypeCode\s*=\s*1\s*\|\s*2\s*\|\s*3\s*\|\s*4\s*\|\s*5/);
  assert.match(typeSource, /ONTOLOGY_GLOBAL_SEARCH_TYPE_OPTIONS/);

  const typeUrl = new URL("../src/types/apis/ontologyGlobalSearchType.ts", import.meta.url);
  const { ONTOLOGY_GLOBAL_SEARCH_TYPE_OPTIONS } = await import(typeUrl.href);
  assert.deepEqual(
    ONTOLOGY_GLOBAL_SEARCH_TYPE_OPTIONS.map((item) => [item.value, item.label]),
    [
      ["", "全部"],
      [1, "空间"],
      [2, "对象"],
      [3, "关系"],
      [4, "属性"],
      [5, "实例"],
    ],
  );

  const apis = readSource("../src/apis/index.ts");
  assert.match(apis, /postOntologyGlobalSearchInterface/);
});

test("global search mock mirrors the documented success sample", () => {
  assert.equal(ontologyGlobalSearchMock.code, 200);
  assert.equal(ontologyGlobalSearchMock.message, "SUCCESS");
  assert.equal(ontologyGlobalSearchMock.success, true);
  assert.ok(Array.isArray(ontologyGlobalSearchMock.data));
  assert.ok(ontologyGlobalSearchMock.data.some((item) => item.type === "空间" && item.spaceId === 37));
  assert.ok(ontologyGlobalSearchMock.data.some((item) => item.type === "对象" && item.spaceId === 11 && item.spaceName && item.uniqueIdentifier && item.name));
  assert.ok(
    ontologyGlobalSearchMock.data.some(
      (item) => item.type === "属性" && item.spaceId === 46 && item.spaceName && item.ontologyName && item.ontologyUniqueIdentifier,
    ),
  );
  assert.ok(
    ontologyGlobalSearchMock.data.some((item) => item.type === "实例" && item.spaceName && item.ontologyName && item.uniqueIdentifier && item.instanceId),
  );
  assert.ok(ontologyGlobalSearchMock.data.some((item) => item.type === "关系分组" && item.spaceId === 11 && item.spaceName));
});

test("resolveOntologyGlobalSearchEntityPrimaryKey takes last compound segment", () => {
  assert.equal(resolveOntologyGlobalSearchEntityPrimaryKey("subspace_11.airplane.uid.1"), "1");
  assert.equal(resolveOntologyGlobalSearchEntityPrimaryKey("204"), "204");
  assert.equal(resolveOntologyGlobalSearchEntityPrimaryKey("  "), "");
});

test("resolveOntologyGlobalSearchInstanceRoute maps instance to entity browsing detail deep link", () => {
  assert.deepEqual(
    resolveOntologyGlobalSearchInstanceRoute({
      name: "1",
      type: "实例",
      spaceType: 1,
      uniqueIdentifier: "4aa715b5813e47d7847884d0020aa995",
      spaceId: 113,
      objectId: 274,
      instanceId: "subspace_1791798075776_11.airplane.4aa715b5813e47d7847884d0020aa995.1",
      ontologyName: "飞机",
      spaceName: "测试-rwl子空间-11",
    }),
    {
      name: "EntityBrowsingObjectProfile",
      params: { spaceId: "113", objectId: "4aa715b5813e47d7847884d0020aa995" },
      query: {
        instanceId: "1",
        spaceName: "测试-rwl子空间-11",
        objectName: "飞机",
        entityName: "1",
        from: "theme-space-management",
        spaceType: "1",
      },
    },
  );
  assert.equal(resolveOntologyGlobalSearchInstanceRoute({ name: "缺字段", type: "实例", spaceId: 1 }), null);
  assert.equal(
    resolveOntologyGlobalSearchInstanceRoute({
      name: "对象",
      type: "对象",
      spaceId: 1,
      uniqueIdentifier: "uid",
      instanceId: "uid.1",
    }),
    null,
  );
});

test("resolveOntologyGlobalSearchRoute maps space and relation-group types", () => {
  assert.deepEqual(resolveOntologyGlobalSearchRoute({ name: "sj测试", type: "空间", spaceId: 37 }), {
    name: "OntologySpaceManagementDetailObject",
    params: { spaceId: "37" },
  });
  assert.equal(resolveOntologyGlobalSearchRoute({ name: "对象A", type: "对象", spaceId: 11, objectId: 9 }), null);
  assert.deepEqual(resolveOntologyGlobalSearchRoute({ name: "a", type: "关系分组", spaceId: 11 }), {
    name: "OntologySpaceManagementDetailRelation",
    params: { spaceId: "11" },
  });
  assert.equal(resolveOntologyGlobalSearchRoute({ name: "飞机id", type: "属性", spaceId: 46, objectId: 106 }), null);
});

test("resolveOntologyGlobalSearchRoute adds theme-space context for space and relation results", () => {
  assert.deepEqual(resolveOntologyGlobalSearchRoute({ name: "主题空间", type: "空间", spaceId: 122, spaceName: "环境本体空间主题空间1", spaceType: 1 }), {
    name: "OntologySpaceManagementDetailObject",
    params: { spaceId: "122" },
    query: { spaceName: "环境本体空间主题空间1", from: "theme-space-management", spaceType: "1" },
  });
  assert.deepEqual(resolveOntologyGlobalSearchRoute({ name: "关系", type: "关系分组", spaceId: 122, spaceName: "环境本体空间主题空间1", spaceType: 1 }), {
    name: "OntologySpaceManagementDetailRelation",
    params: { spaceId: "122" },
    query: { spaceName: "环境本体空间主题空间1", from: "theme-space-management", spaceType: "1" },
  });
});

test("resolveOntologyGlobalSearchObjectRoute uses item uniqueIdentifier spaceName and name", () => {
  assert.deepEqual(
    resolveOntologyGlobalSearchObjectRoute({
      name: "测试对象-修改",
      type: "对象",
      spaceId: 11,
      spaceName: "测试空间",
      uniqueIdentifier: "ae6cca59ced9432189da4af315554957",
    }),
    {
      name: "OntologyObjectDetailAttribute",
      params: { objectId: "ae6cca59ced9432189da4af315554957" },
      query: { spaceId: "11", spaceName: "测试空间", objectName: "测试对象-修改" },
    },
  );
  assert.equal(resolveOntologyGlobalSearchObjectRoute({ name: "缺字段", type: "对象", spaceId: 11 }), null);
  assert.deepEqual(
    resolveOntologyGlobalSearchObjectRoute({
      name: "aaa",
      type: "对象",
      spaceId: 122,
      spaceName: "环境本体空间主题空间1",
      uniqueIdentifier: "35f6b1662164495ea462afea4ed6f52e",
      spaceType: 1,
    }),
    {
      name: "OntologyObjectDetailAttribute",
      params: { objectId: "35f6b1662164495ea462afea4ed6f52e" },
      query: { spaceId: "122", spaceName: "环境本体空间主题空间1", objectName: "aaa", from: "theme-space-management", spaceType: "1" },
    },
  );
});

test("resolveOntologyGlobalSearchPropertyRoute uses item ontologyUniqueIdentifier spaceName and ontologyName", () => {
  assert.deepEqual(
    resolveOntologyGlobalSearchPropertyRoute({
      name: "飞机id",
      type: "属性",
      spaceId: 11,
      spaceName: "测试-rwl",
      ontologyName: "飞机",
      ontologyUniqueIdentifier: "246ef68e87524c33911b92af900700f9",
    }),
    {
      name: "OntologyObjectDetailAttribute",
      params: { objectId: "246ef68e87524c33911b92af900700f9" },
      query: { spaceId: "11", spaceName: "测试-rwl", objectName: "飞机" },
    },
  );
  assert.equal(resolveOntologyGlobalSearchPropertyRoute({ name: "缺字段", type: "属性", spaceId: 11 }), null);
});

test("global search click handler navigates object property and instance without meta api", () => {
  const source = readSource("../src/composables/ontology/useOntologyGlobalSearch.ts");
  assert.doesNotMatch(source, /getOntologyMetaByObjectIdInterface/);
  assert.match(source, /resolveOntologyGlobalSearchObjectRoute/);
  assert.match(source, /resolveOntologyGlobalSearchPropertyRoute/);
  assert.match(source, /resolveOntologyGlobalSearchInstanceRoute/);
  assert.match(source, /item\.type === "对象"/);
  assert.match(source, /item\.type === "属性"/);
  assert.match(source, /item\.type === "实例"/);
});

test("entity browsing object profile opens instance detail from query deep link", () => {
  const page = readSource("../src/views/EntityBrowsingObjectProfile/index.vue");
  const list = readSource("../src/views/EntityBrowsingObjectProfile/components/ObjectProfileEntityList.vue");
  assert.match(page, /initialInstanceId/);
  assert.match(page, /route\.query\.instanceId/);
  assert.match(page, /:initial-instance-id="initialInstanceId"/);
  assert.match(list, /initialInstanceId/);
  assert.match(list, /buildDeepLinkEntityRow/);
  assert.match(list, /openEntityDetail\(buildDeepLinkEntityRow/);
});

test("global search composable sends optional searchType and resets it on clear", () => {
  const source = readSource("../src/composables/ontology/useOntologyGlobalSearch.ts");
  assert.match(source, /const searchType = ref<OntologyGlobalSearchTypeCode\s*\|\s*"">\(""\)/);
  assert.match(source, /\.\.\.\(searchType\.value !== "" \? \{ searchType: searchType\.value \} : \{\}\)/);
  assert.match(source, /searchType\.value = ""/);
  assert.match(source, /searchType,/);
});

test("full text search page and header wire OntologyGlobalSearchField", () => {
  const page = readSource("../src/views/FullTextSearch/index.vue");
  const header = readSource("../src/layout/components/HeaderBar.vue");
  const field = readSource("../src/components/OntologyGlobalSearchField/OntologyGlobalSearchField.vue");
  const resultList = readSource("../src/components/OntologyGlobalSearchField/OntologyGlobalSearchResultList.vue");
  assert.match(page, /OntologyGlobalSearchField/);
  assert.match(page, /placement=["']page["']/);
  assert.match(header, /OntologyGlobalSearchField/);
  assert.match(header, /placement=["']overlay["']/);
  assert.match(header, /v-if="showHeaderSearch"/);
  assert.match(header, /route\.name !== ["']FullTextSearch["']/);
  assert.doesNotMatch(header, /全局搜索暂未开放/);
  assert.match(field, /v-if="placement === ['"]page['"]"/);
  assert.match(field, /@click="submitSearch"/);
  assert.match(field, />检索<\/el-button>/);
  assert.match(field, /<el-select\b/);
  assert.match(field, /v-model="searchType"/);
  assert.match(field, /ONTOLOGY_GLOBAL_SEARCH_TYPE_OPTIONS/);
  assert.match(field, /aria-label="检索类型"/);
  assert.match(field, /handleSearchTypeChange|@change="handleSearchTypeChange"/);
  assert.match(resultList, /<el-tag\b/);
  assert.match(resultList, /item\.spaceName/);
  assert.match(resultList, /item\.ontologyName/);
  assert.match(resultList, /item\.type === '实例'/);
  assert.match(resultList, /关系分组/);
});
