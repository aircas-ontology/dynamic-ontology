import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { describe, test } from "node:test";

/**
 * @description 读取相对本测试文件的源码文本。
 * @param {string} relativePath 相对路径。
 * @returns {string} 文件内容。
 */
function readSource(relativePath) {
  const fileUrl = new URL(relativePath, import.meta.url);
  assert.equal(existsSync(fileUrl), true, `missing file: ${relativePath}`);
  return readFileSync(fileUrl, "utf8");
}

describe("api name suggest contract", () => {
  test("types define kind enum and request/response shapes from api contract", () => {
    const typeSource = readSource("../src/types/apis/apiNameSuggestType.ts");
    const typeBarrel = readSource("../src/types/index.ts");
    assert.match(typeSource, /export type ApiNameSuggestKind\s*=/);
    assert.match(typeSource, /"SPACE"/);
    assert.match(typeSource, /"META"/);
    assert.match(typeSource, /"PROPERTY"/);
    assert.match(typeSource, /"LINK_GROUP"/);
    assert.match(typeSource, /"FUNCTION"/);
    assert.match(typeSource, /"ACTION"/);
    assert.match(typeSource, /interface ApiNameSuggestParam/);
    assert.match(typeSource, /displayName:\s*string/);
    assert.match(typeSource, /kind:\s*ApiNameSuggestKind/);
    assert.match(typeSource, /spaceId\?:/);
    assert.match(typeSource, /ontologyId\?:/);
    assert.match(typeSource, /interface ApiNameSuggestVO/);
    assert.match(typeSource, /apiName\?:/);
    assert.match(typeSource, /truncated\?:/);
    assert.match(typeSource, /segments\?:/);
    assert.match(typeSource, /interface ApiNameSuggestSegment/);
    assert.match(typeSource, /source\?:/);
    assert.match(typeBarrel, /apiNameSuggestType/);
    assert.match(typeBarrel, /ApiNameSuggestKind/);
    assert.match(typeBarrel, /ApiNameSuggestParam/);
    assert.match(typeBarrel, /ApiNameSuggestVO/);
    assert.match(typeBarrel, /ApiNameSuggestSegment/);
  });

  test("api posts to /ontology/api_name/suggest on ontology manage domain", () => {
    const apiSource = readSource("../src/apis/apiNameSuggestApi.ts");
    const apiBarrel = readSource("../src/apis/index.ts");
    assert.match(apiSource, /export function postApiNameSuggestInterface\(/);
    assert.match(apiSource, /DOMAIN_CONFIG\.ONTOLOGYMANAGE_URL\s*\+\s*["']\/ontology\/api_name\/suggest["']/);
    assert.match(apiSource, /method:\s*["']post["']/);
    assert.match(apiSource, /data:\s*params/);
    assert.match(apiBarrel, /postApiNameSuggestInterface/);
    assert.match(apiBarrel, /apiNameSuggestApi/);
  });

  test("mock route and fixture register documented suggest sample", () => {
    const routes = readSource("../src/mockData/routes.json");
    const fixture = readSource("../src/mockData/fixtures/ontology/api_name/suggest.post.json");
    assert.match(routes, /"path":\s*"\/ontology\/api_name\/suggest"/);
    assert.match(routes, /api_name\/suggest\.post\.json/);
    assert.match(fixture, /"code":\s*200/);
    assert.match(fixture, /"apiName":\s*"maxFlightAltitude"/);
    assert.match(fixture, /"truncated":\s*false/);
    assert.match(fixture, /"source":\s*"TERM"/);
  });
});

describe("buildApiNameSuggestParam", () => {
  test("builds SPACE params and rejects blank displayName", async () => {
    const moduleUrl = new URL("../src/utils/apiNameSuggest/buildApiNameSuggestParam.ts", import.meta.url);
    const { buildApiNameSuggestParam } = await import(moduleUrl.href);
    assert.equal(buildApiNameSuggestParam({ displayName: "  ", kind: "SPACE" }), null);
    assert.deepEqual(buildApiNameSuggestParam({ displayName: " 最大高度 ", kind: "SPACE" }), {
      displayName: "最大高度",
      kind: "SPACE",
    });
  });

  test("requires spaceId for META LINK_GROUP FUNCTION ACTION", async () => {
    const moduleUrl = new URL("../src/utils/apiNameSuggest/buildApiNameSuggestParam.ts", import.meta.url);
    const { buildApiNameSuggestParam } = await import(moduleUrl.href);
    assert.equal(buildApiNameSuggestParam({ displayName: "飞机", kind: "META" }), null);
    assert.equal(buildApiNameSuggestParam({ displayName: "飞机", kind: "META", spaceId: "abc" }), null);
    assert.deepEqual(buildApiNameSuggestParam({ displayName: "飞机", kind: "META", spaceId: "120" }), {
      displayName: "飞机",
      kind: "META",
      spaceId: 120,
    });
    assert.deepEqual(buildApiNameSuggestParam({ displayName: "挂载", kind: "LINK_GROUP", spaceId: 11 }), {
      displayName: "挂载",
      kind: "LINK_GROUP",
      spaceId: 11,
    });
    assert.deepEqual(buildApiNameSuggestParam({ displayName: "识别", kind: "FUNCTION", spaceId: 11 }), {
      displayName: "识别",
      kind: "FUNCTION",
      spaceId: 11,
    });
    assert.deepEqual(buildApiNameSuggestParam({ displayName: "开火", kind: "ACTION", spaceId: 11 }), {
      displayName: "开火",
      kind: "ACTION",
      spaceId: 11,
    });
  });

  test("requires ontologyId for PROPERTY", async () => {
    const moduleUrl = new URL("../src/utils/apiNameSuggest/buildApiNameSuggestParam.ts", import.meta.url);
    const { buildApiNameSuggestParam } = await import(moduleUrl.href);
    assert.equal(buildApiNameSuggestParam({ displayName: "高度", kind: "PROPERTY", spaceId: 1 }), null);
    assert.deepEqual(
      buildApiNameSuggestParam({
        displayName: "最大飞行高度",
        kind: "PROPERTY",
        ontologyId: "ea512d439cd34c6ebbcde6b692261ab5",
        spaceId: 120,
      }),
      {
        displayName: "最大飞行高度",
        kind: "PROPERTY",
        ontologyId: "ea512d439cd34c6ebbcde6b692261ab5",
      },
    );
  });
});

describe("api name suggest shared ui and wiring", () => {
  test("composable and hint component are available for forms", () => {
    const composable = readSource("../src/composables/shared/useApiNameSuggest.ts");
    const hint = readSource("../src/components/ApiNameSuggestHint/ApiNameSuggestHint.vue");
    const register = readSource("../src/components/register.ts");
    assert.match(composable, /export function useApiNameSuggest/);
    assert.match(composable, /postApiNameSuggestInterface/);
    assert.match(composable, /buildApiNameSuggestParam/);
    assert.match(composable, /onSuggestSuccess/);
    assert.match(composable, /onScopeDispose/);
    assert.match(hint, /defineEmits/);
    assert.match(hint, /apply/);
    assert.match(hint, /truncated/);
    assert.match(hint, /interactive/);
    assert.match(register, /ApiNameSuggestHint/);
  });

  test("create flows auto-apply suggest and edit-locked flows disable requests", () => {
    const createTargets = [
      "../src/views/OntologySpaceManagement/components/SpaceFormDialog.vue",
      "../src/views/OntologySubspaceCreate/components/SubspaceCreateWorkspacePanel.vue",
      "../src/views/ObjectWorkspacePanel/components/AssetModelBuildDialog.vue",
      "../src/views/SpaceRelationWorkspace/components/SpaceRelationFormDialog.vue",
      "../src/views/FunctionOperatorPanel/components/FunctionOperatorFormDialog.vue",
      "../src/views/SpaceBehaviorWorkspace/components/BehaviorFormDialog.vue",
    ];
    for (const relativePath of createTargets) {
      const source = readSource(relativePath);
      assert.match(source, /useApiNameSuggest/, relativePath);
      assert.match(source, /onSuggestSuccess/, relativePath);
      assert.match(source, /scheduleApiNameSuggest|scheduleSuggest/, relativePath);
    }

    const objectDialog = readSource("../src/views/ObjectWorkspacePanel/components/OntologyObjectCreateDialog.vue");
    assert.match(objectDialog, /onSuggestSuccess/);
    assert.match(objectDialog, /!props\.editingItem|!editingItem/);
    assert.match(objectDialog, /apiNameSuggestEnabled/);
    assert.match(objectDialog, /apiNameLocked/);

    const attributeDialog = readSource("../src/views/OntologyObjectAttributePanel/components/AttributePropertyFormDialog.vue");
    assert.match(attributeDialog, /onSuggestSuccess/);
    assert.match(attributeDialog, /editingAttributeId === null/);
    assert.match(attributeDialog, /datasourceLocked/);

    const conceptual = readSource("../src/views/OntologyConceptualModelCreate/index.vue");
    assert.match(conceptual, /onSuggestSuccess/);
    assert.match(conceptual, /useApiNameSuggest/);
    assert.match(conceptual, /scheduleSpaceApiNameSuggest|scheduleObjectApiNameSuggest/);

    const relationWorkspace = readSource("../src/views/SpaceRelationWorkspace/index.vue");
    assert.match(relationWorkspace, /:space-id="spaceId"|:spaceId=/);
  });
});
