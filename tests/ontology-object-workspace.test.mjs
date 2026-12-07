import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createMemoryHistory, createRouter } from "vue-router";
import { workspaceRoutes } from "../src/router/modules/workspaceRoutes.ts";
import {
  filterConceptTree,
  findObjectWorkspace,
  makeCategoryLocationTarget,
  makeObjectLocationTarget,
} from "../src/views/ObjectWorkspacePanel/utils/objectWorkspace.ts";

const sampleWorkspaces = [
  {
    spaceId: "demo",
    tree: [
      {
        id: "ship",
        label: "舰船",
        count: 1,
        children: [
          {
            id: "carrier-group",
            label: "航母",
            count: 1,
            children: [{ id: "carrier", label: "航空母舰", count: 1, targetCategoryId: "carrier", children: [] }],
          },
        ],
      },
    ],
    sections: [
      {
        categoryId: "carrier",
        name: "航空母舰",
        items: [
          {
            id: "carrier-1",
            categoryId: "carrier",
            displayName: "福特级航空母舰(CVN)",
            apiName: "carrier_1",
            parentDisplayName: "舰船",
            createdAt: "2025-01-01 00:00",
            iconUrl: "",
            metrics: { attribute: 1, relation: 1, behavior: 1 },
          },
        ],
      },
    ],
  },
];

test("object cards and table columns display entity counts", () => {
  const source = readFileSync(new URL("../src/views/ObjectWorkspacePanel/components/OntologyObjectList.vue", import.meta.url), "utf8");
  assert.match(source, /item\.metrics\.entity/);
  assert.match(source, /objectRow\(row\)\.metrics\.entity/);
  assert.match(source, /label="实体"/);
  assert.match(source, /\.ontology-object-card dl \{[^}]*repeat\(4, minmax\(0, 1fr\)\)/);
});

test("object workspace route resolves beneath the space detail route", () => {
  const router = createRouter({ history: createMemoryHistory(), routes: workspaceRoutes });
  const route = router.resolve({ name: "OntologySpaceManagementDetailObject", params: { spaceId: "demo" } });
  assert.equal(route.path, "/workspace/ontology-space-management/demo/object");
  assert.match(String(route.matched.at(-1)?.components?.default), /ObjectWorkspacePanel/);
});

test("findObjectWorkspace matches by space id and returns undefined when missing", () => {
  assert.equal(findObjectWorkspace(sampleWorkspaces, "demo")?.sections[0]?.categoryId, "carrier");
  assert.equal(findObjectWorkspace(sampleWorkspaces, "missing"), undefined);
});

test("concept tree search retains matching ancestors and category anchor requests advance", () => {
  const workspace = findObjectWorkspace(sampleWorkspaces, "demo");
  assert.ok(workspace);
  const filtered = filterConceptTree(workspace.tree, "航空母舰");
  assert.equal(filtered.length, 1);
  assert.equal(filtered[0]?.children[0]?.children[0]?.label, "航空母舰");
  assert.deepEqual(makeCategoryLocationTarget("carrier", 3), { categoryId: "carrier", requestId: 3 });
});

test("object location target carries the object id for card level locating", () => {
  assert.deepEqual(makeObjectLocationTarget("carrier", "carrier-1", 5), { categoryId: "carrier", objectId: "carrier-1", requestId: 5 });
});

test("tree object clicks locate the object in the list instead of entering detail", () => {
  const panelSource = readFileSync(new URL("../src/views/ObjectWorkspacePanel/index.vue", import.meta.url), "utf8");
  const listSource = readFileSync(new URL("../src/views/ObjectWorkspacePanel/components/OntologyObjectList.vue", import.meta.url), "utf8");
  assert.match(panelSource, /@select-object="locateObjectFromTree"/);
  assert.match(panelSource, /function locateObjectFromTree/);
  assert.match(panelSource, /makeObjectLocationTarget/);
  assert.doesNotMatch(panelSource, /openObjectDetailFromTree/);
  assert.match(listSource, /data-object-id/);
  assert.match(listSource, /activeObjectId/);
  assert.match(listSource, /row-class-name/);
});

test("missing category tree data opens an add dialog instead of a load error", () => {
  const workspaceSource = readFileSync(new URL("../src/views/ObjectWorkspacePanel/composables/useOntologyObjectWorkspace.ts", import.meta.url), "utf8");
  const panelSource = readFileSync(new URL("../src/views/ObjectWorkspacePanel/index.vue", import.meta.url), "utf8");
  const treeSource = readFileSync(new URL("../src/views/ObjectWorkspacePanel/components/ConceptHierarchyTree.vue", import.meta.url), "utf8");
  const dialogSource = readFileSync(new URL("../src/views/ObjectWorkspacePanel/components/CategoryTreeCreateDialog.vue", import.meta.url), "utf8");
  assert.match(workspaceSource, /isMissingOntologyCategoryTreeData/);
  assert.match(workspaceSource, /createEmptyObjectWorkspace\(id\)/);
  assert.match(treeSource, /添加分类树/);
  assert.match(treeSource, /<FolderOpened \/>/);
  assert.doesNotMatch(treeSource, /CollectionTag/);
  assert.match(dialogSource, /主分类名称/);
  assert.match(dialogSource, /<el-dialog\b/);
  assert.doesNotMatch(dialogSource, /getOntology/);
});

test("root concept node opens a child category name dialog", () => {
  const treeSource = readFileSync(new URL("../src/views/ObjectWorkspacePanel/components/ConceptHierarchyTree.vue", import.meta.url), "utf8");
  const dialogSource = readFileSync(new URL("../src/views/ObjectWorkspacePanel/components/CategoryTreeChildDialog.vue", import.meta.url), "utf8");
  const panelSource = readFileSync(new URL("../src/views/ObjectWorkspacePanel/index.vue", import.meta.url), "utf8");
  const actionsSource = readFileSync(new URL("../src/views/ObjectWorkspacePanel/composables/useObjectWorkspaceCategoryActions.ts", import.meta.url), "utf8");
  assert.doesNotMatch(treeSource, /isRootConceptNode/);
  assert.match(treeSource, /openChildCategoryDialog\(data\)/);
  assert.match(treeSource, /aria-label="新建子分类"/);
  assert.match(treeSource, /aria-label="修改分类名称"/);
  assert.match(treeSource, /aria-label="删除分类"/);
  assert.match(treeSource, /\.concept-hierarchy__create-child-wrap\s*\{[^}]*opacity:\s*0/);
  assert.match(treeSource, /el-tree-node__content:hover[\s\S]*concept-hierarchy__create-child-wrap/);
  assert.match(treeSource, /emit\("createChild", categoryId\)/);
  assert.match(dialogSource, /输入子分类名称/);
  assert.match(dialogSource, /emit\("submit", name\)/);
  assert.doesNotMatch(dialogSource, /postCreateOntologyCategoryTreeInterface/);
  assert.match(panelSource, /submitCreateOntologyCategoryChild/);
  assert.match(actionsSource, /parentId: numericParentId/);
});

test("object workspace composable loads the category tree api instead of navy mock data", () => {
  const source = readFileSync(new URL("../src/views/ObjectWorkspacePanel/composables/useOntologyObjectWorkspace.ts", import.meta.url), "utf8");
  assert.match(source, /getOntologyCategoryTreeInterface/);
  assert.match(source, /mapOntologyCategoryTree/);
  assert.match(source, /mapOntologyCategorySections/);
  assert.doesNotMatch(source, /ontologySpaceObjectMock/);
  assert.match(source, /catch \(cause\)/);
  assert.match(source, /cause instanceof Error && cause\.message\.trim\(\) \? cause\.message/);
});

test("object workspace panel delegates category and object commands to split composables", () => {
  const panelSource = readFileSync(new URL("../src/views/ObjectWorkspacePanel/index.vue", import.meta.url), "utf8");
  const categoryActionsSource = readFileSync(
    new URL("../src/views/ObjectWorkspacePanel/composables/useObjectWorkspaceCategoryActions.ts", import.meta.url),
    "utf8",
  );
  const objectActionsSource = readFileSync(
    new URL("../src/views/ObjectWorkspacePanel/composables/useObjectWorkspaceObjectActions.ts", import.meta.url),
    "utf8",
  );
  assert.match(panelSource, /useObjectWorkspaceCategoryActions/);
  assert.match(panelSource, /useObjectWorkspaceObjectActions/);
  assert.match(categoryActionsSource, /postCreateOntologyCategoryTreeInterface/);
  assert.match(objectActionsSource, /createOntologyObjectInterface/);
  assert.match(objectActionsSource, /updateOntologyObjectInterface/);
  assert.match(objectActionsSource, /deleteOntologyObjectInterface/);
});
