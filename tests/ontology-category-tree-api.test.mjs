import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

const readSource = (relativePath) => {
  const fileUrl = new URL(relativePath, import.meta.url);
  assert.equal(existsSync(fileUrl), true, `missing file: ${relativePath}`);
  return readFileSync(fileUrl, "utf8");
};

test("ontology category tree api issues a GET to the manage domain ontology uri with spaceId params", () => {
  const apiSource = readSource("../src/apis/ontologyManageApi.ts");
  assert.match(apiSource, /export function getOntologyCategoryTreeInterface\(/);
  assert.match(apiSource, /params: OntologyCategoryTreeParams/);
  assert.match(apiSource, /Promise<ApiResponse<OntologyCategoryTreeData>>/);
  assert.match(apiSource, /request<OntologyCategoryTreeData>\(\{/);
  assert.match(apiSource, /url:\s*DOMAIN_CONFIG\.ONTOLOGYMANAGE_URL \+ "\/ontology\/category\/tree"/);
  assert.match(apiSource, /method:\s*"get"/);
  assert.match(apiSource, /params,/);
  assert.match(apiSource, /@description/);
});

test("apis barrel exports category tree interface in dictionary order", () => {
  const apiBarrelSource = readSource("../src/apis/index.ts");
  assert.match(
    apiBarrelSource,
    /import\s*\{[\s\S]*?createOntologySpaceInterface,[\s\S]*?deleteOntologyCategoryTreeInterface,[\s\S]*?deleteOntologySpaceInterface,[\s\S]*?getOntologyCategoryTreeInterface,[\s\S]*?getOntologySpaceListInterface,[\s\S]*?postCreateOntologyCategoryTreeInterface,[\s\S]*?updateOntologySpaceInterface[\s\S]*?\}\s*from "\.\/ontologyManageApi";/,
  );
  assert.match(
    apiBarrelSource,
    /export\s*\{[\s\S]*?createOntologySpaceInterface,[\s\S]*?deleteOntologyCategoryTreeInterface,[\s\S]*?deleteOntologySpaceInterface,[\s\S]*?getExampleInterface,[\s\S]*?getOntologyCategoryTreeInterface,[\s\S]*?getOntologySpaceListInterface,[\s\S]*?postCreateOntologyCategoryTreeInterface,[\s\S]*?postLoginInterface,[\s\S]*?updateOntologySpaceInterface[\s\S]*?\};/,
  );
});

test("ontology category tree types cover params, recursive node, and meta infos", () => {
  const apiTypeSource = readSource("../src/types/apis/ontologyCategoryTreeType.ts");
  const typeBarrelSource = readSource("../src/types/index.ts");
  assert.match(apiTypeSource, /export interface OntologyCategoryTreeParams/);
  assert.match(apiTypeSource, /spaceId:\s*string/);
  assert.match(apiTypeSource, /export interface OntologyCategoryTreeNode/);
  assert.match(apiTypeSource, /categoryId:\s*number/);
  assert.match(apiTypeSource, /name\?:\s*string/);
  assert.match(apiTypeSource, /ontologyMetaInfos\?:\s*OntologyCategoryMetaInfo\[\]/);
  assert.match(apiTypeSource, /children\?:\s*OntologyCategoryTreeNode\[\]/);
  assert.match(apiTypeSource, /export interface OntologyCategoryMetaInfo/);
  assert.match(apiTypeSource, /uniqueIdentifier:\s*string/);
  assert.match(apiTypeSource, /parentOntologyUniqueIdentifier\?:\s*string/);
  assert.match(apiTypeSource, /export type OntologyCategoryTreeData = OntologyCategoryTreeNode/);
  assert.match(typeBarrelSource, /OntologyCategoryMetaInfo/);
  assert.match(typeBarrelSource, /OntologyCategoryTreeData/);
  assert.match(typeBarrelSource, /OntologyCategoryTreeNode/);
  assert.match(typeBarrelSource, /OntologyCategoryTreeParams/);
  assert.match(typeBarrelSource, /from "\.\/apis\/ontologyCategoryTreeType"/);
});

test("category tree mapper builds concept nodes with empty name and local meta count", async () => {
  const mapperUrl = new URL("../src/views/ObjectWorkspacePanel/utils/mapOntologyCategoryTree.ts", import.meta.url);
  assert.equal(existsSync(mapperUrl), true, "missing mapper file");
  const { mapOntologyCategoryTree } = await import(mapperUrl.href);
  const tree = mapOntologyCategoryTree({
    categoryId: 1,
    name: "舰船",
    ontologyMetaInfos: [{}, {}, {}],
    children: [{ categoryId: 4 }],
  });
  assert.equal(tree.length, 1);
  assert.equal(tree[0]?.id, "1");
  assert.equal(tree[0]?.label, "舰船");
  assert.equal(tree[0]?.count, 3);
  assert.equal(tree[0]?.targetCategoryId, "1");
  assert.equal(tree[0]?.children[0]?.id, "4");
  assert.equal(tree[0]?.children[0]?.label, "");
  assert.equal(tree[0]?.children[0]?.count, 0);
});

test("category tree mapper omits the synthetic all section from the right object list", async () => {
  const mapperUrl = new URL("../src/views/ObjectWorkspacePanel/utils/mapOntologyCategoryTree.ts", import.meta.url);
  const { mapOntologyCategorySections } = await import(mapperUrl.href);
  const sections = mapOntologyCategorySections({
    categoryId: 0,
    name: "全部",
    ontologyMetaInfos: [],
    children: [
      { categoryId: 1, name: "空分类", ontologyMetaInfos: [] },
      { categoryId: 2, name: "分类1", ontologyMetaInfos: [{ uniqueIdentifier: "object-1", displayName: "对象1" }] },
    ],
  });
  assert.deepEqual(
    sections.map((section) => section.name),
    ["分类1"],
  );
  assert.deepEqual(
    sections[0]?.items.map((item) => item.displayName),
    ["对象1"],
  );
});

test("category tree mapper maps entityCount into object metrics", async () => {
  const mapperUrl = new URL("../src/views/ObjectWorkspacePanel/utils/mapOntologyCategoryTree.ts", import.meta.url);
  const { mapOntologyCategorySections } = await import(mapperUrl.href);
  const sections = mapOntologyCategorySections({
    categoryId: 0,
    name: "全部",
    ontologyMetaInfos: [
      {
        uniqueIdentifier: "object-1",
        displayName: "对象1",
        propertyCount: 6,
        relationCount: 1,
        actionCount: 0,
        entityCount: 7,
      },
    ],
    children: [],
  });
  assert.deepEqual(sections[0]?.items[0]?.metrics, { attribute: 6, relation: 1, behavior: 0, entity: 7 });
});

test("category tree mapper shows objects attached to the all-categories root", async () => {
  const mapperUrl = new URL("../src/views/ObjectWorkspacePanel/utils/mapOntologyCategoryTree.ts", import.meta.url);
  const { mapOntologyCategorySections } = await import(mapperUrl.href);
  const sections = mapOntologyCategorySections({
    categoryId: 0,
    name: "全部",
    ontologyMetaInfos: [{ uniqueIdentifier: "object-root", displayName: "根分类对象" }],
    children: [{ categoryId: 1, name: "空分类", ontologyMetaInfos: [] }],
  });
  assert.deepEqual(
    sections.map((section) => section.name),
    ["全部"],
  );
  assert.deepEqual(
    sections[0]?.items.map((item) => item.displayName),
    ["根分类对象"],
  );
});

test("category tree mapper passes ontologyMetaInfos source onto object items", async () => {
  const mapperUrl = new URL("../src/views/ObjectWorkspacePanel/utils/mapOntologyCategoryTree.ts", import.meta.url);
  const { mapOntologyCategorySections } = await import(mapperUrl.href);
  const sections = mapOntologyCategorySections({
    categoryId: 2,
    name: "分类1",
    ontologyMetaInfos: [{ uniqueIdentifier: "object-1", displayName: "对象1", source: "ASSET_BUILD" }],
  });
  assert.equal(sections[0]?.items[0]?.source, "ASSET_BUILD");
});

test("object workspace loads category tree api into the left tree and maps metadata sections", () => {
  const workspaceSource = readSource("../src/views/ObjectWorkspacePanel/composables/useOntologyObjectWorkspace.ts");
  assert.match(workspaceSource, /getOntologyCategoryTreeInterface/);
  assert.match(workspaceSource, /mapOntologyCategoryTree/);
  assert.match(workspaceSource, /sections:\s*\[\]/);
  assert.doesNotMatch(workspaceSource, /ontologySpaceObjectMock/);
});
