import ts from "typescript";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const readSource = (relativePath) => readFileSync(new URL(relativePath, import.meta.url), "utf8");

test("ontology object create dialog exposes prototype creation modes and required fields", () => {
  const source = readSource("../src/views/ObjectWorkspacePanel/components/OntologyObjectCreateDialog.vue");
  assert.match(source, /title="新建对象"/);
  assert.match(source, /手动创建/);
  assert.match(source, /导入创建/);
  assert.match(source, /class="ontology-object-create-dialog__upload"/);
  assert.match(source, /<el-upload[\s\S]*drag/);
  assert.match(source, /大模型构建/);
  assert.match(source, /label="显示名称"[\s\S]*label="API 名称"/);
  assert.match(source, /API 名称/);
  assert.match(source, /显示名称/);
  assert.match(source, /继承对象/);
  assert.match(source, /分类/);
  assert.match(source, /el-tree-select/);
  assert.match(source, /<el-tree-select\b/);
  assert.match(source, /check-strictly/);
  assert.doesNotMatch(source, /<el-select v-model="draft\.categoryId"/);
  assert.match(source, /submitCreate/);
  assert.match(source, /const payload: OntologyObjectCreateDraft = \{ \.\.\.draft \}/);
  assert.doesNotMatch(source, /structuredClone\(draft\)/);
});

test("selecting an inherited object echoes and locks its category", () => {
  const source = readSource("../src/views/ObjectWorkspacePanel/components/OntologyObjectCreateDialog.vue");
  assert.match(source, /categoryId: string/);
  assert.match(source, /\(\) => draft\.parentId/);
  assert.match(source, /draft\.categoryId = parentOption\.categoryId/);
  assert.match(source, /:disabled="submitting \|\| Boolean\(draft\.parentId\)"/);
});

test("object workspace routes create action to the dialog and separates manual api submission", () => {
  const source = readSource("../src/views/ObjectWorkspacePanel/index.vue");
  const objectActions = readSource("../src/views/ObjectWorkspacePanel/composables/useObjectWorkspaceObjectActions.ts");
  assert.match(source, /:category-tree="workspaceTree"/);
  assert.match(source, /@submit-manual="createOntologyObject"/);
  assert.match(source, /@submit-import="importOntologyObjects"/);
  assert.match(source, /if \(action === "create"\)/);
  assert.match(source, /useObjectWorkspaceObjectActions/);
  assert.match(objectActions, /createOntologyObjectInterface/);
  assert.match(objectActions, /await load\(\)/);
});

test("category tree mapping includes ontology metadata in object sections", () => {
  const source = readSource("../src/views/ObjectWorkspacePanel/utils/mapOntologyCategoryTree.ts");
  assert.match(source, /mapOntologyCategorySections/);
  assert.match(source, /node\.ontologyMetaInfos/);
  assert.match(source, /objects:/);
  assert.match(source, /meta\.uniqueIdentifier/);
  assert.match(source, /meta\.displayName/);
  assert.match(source, /propertyCount/);
  assert.match(source, /ownObjectCount/);
  assert.match(source, /descendantObjectCount/);
  assert.match(source, /count:\s*ownObjectCount\s*\+\s*descendantObjectCount/);
});

test("concept hierarchy tree renders object names below each category node", () => {
  const source = readSource("../src/views/ObjectWorkspacePanel/components/ConceptHierarchyTree.vue");
  assert.match(source, /isObjectNode\(data\)/);
  assert.match(source, /concept-hierarchy__object-row/);
  assert.match(source, /concept-hierarchy__object-dot/);
  assert.match(source, /concept-hierarchy__object-name/);
});

test("clicking a tree object node locates the object in the list instead of navigating", () => {
  const treeSource = readSource("../src/views/ObjectWorkspacePanel/components/ConceptHierarchyTree.vue");
  assert.match(treeSource, /"select-object": \[object: OntologyConceptObjectRef\]/);
  assert.match(treeSource, /emit\("select-object", \{ uniqueIdentifier: value\.objectId, displayName: value\.label \}\)/);
  const panelSource = readSource("../src/views/ObjectWorkspacePanel/index.vue");
  assert.match(panelSource, /@select-object="locateObjectFromTree"/);
  assert.doesNotMatch(panelSource, /function openObjectDetailFromTree/);
  assert.doesNotMatch(panelSource, /缺少对象唯一标识，无法进入对象详情/);
  assert.match(panelSource, /name: "OntologyObjectDetail", params: \{ objectId: item\.id \}/);
});

test("template menu downloads only the selected local JSON or OWL resource", () => {
  const source = readSource("../src/views/ObjectWorkspacePanel/components/OntologyObjectCreateDialog.vue");
  assert.match(source, /<el-dropdown\s[^>]*trigger="click"[^>]*@command="downloadTemplate"/);
  assert.match(source, /<el-dropdown-item command="json">JSON<\/el-dropdown-item>/);
  assert.match(source, /<el-dropdown-item command="owl">OWL<\/el-dropdown-item>/);
  const body = source.match(/function downloadTemplate\([\s\S]*?\n\}/)[0];
  const assets = {};
  for (const [, name, path] of source.matchAll(/import (\w+) from "@\/assets\/(pages\/ontologyObjectCreate\/[^"]+)\?url";/g)) {
    assets[name] = new URL("../src/assets/" + path, import.meta.url);
  }
  const downloads = [];
  const document = {
    createElement: () => {
      const link = { click: () => downloads.push([link.download, link.href]) };
      return link;
    },
  };
  const props = { submitting: false };
  const select = new Function(
    "document",
    "props",
    ...Object.keys(assets),
    ts.transpile(body, { target: ts.ScriptTarget.ES2022 }) + "\nreturn downloadTemplate;",
  )(document, props, ...Object.values(assets));
  select(undefined);
  select("xml");
  props.submitting = true;
  select("owl");
  assert.deepEqual(downloads, []);
  props.submitting = false;
  for (const format of ["json", "owl"]) {
    select(format);
    const [name, url] = downloads.at(-1);
    assert.equal(name, "create_ontology_template." + format);
    const content = readFileSync(url, "utf8");
    assert.equal(content, readSource("../src/assets/pages/ontologyObjectCreate/ontologyImportTemplate." + format));
    if (format === "json") JSON.parse(content);
    else assert.match(content, /<rdf:RDF/);
  }
  assert.equal(downloads.length, 2);
});
