import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

const readSource = (relativePath) => {
  const fileUrl = new URL(relativePath, import.meta.url);
  assert.equal(existsSync(fileUrl), true, `missing file: ${relativePath}`);
  return readFileSync(fileUrl, "utf8");
};

test("export ontology api types cover the required uniqueIdentifier and exportType query", () => {
  const apiTypeSource = readSource("../src/types/apis/exportOntologyType.ts");
  const typeBarrelSource = readSource("../src/types/index.ts");
  assert.match(apiTypeSource, /export type OntologyExportType = "SCHEMA" \| "INSTANCE"/);
  assert.match(apiTypeSource, /export interface ExportOntologyParams/);
  assert.match(apiTypeSource, /uniqueIdentifier:\s*string/);
  assert.match(apiTypeSource, /exportType:\s*OntologyExportType/);
  assert.match(apiTypeSource, /export interface ExportOntologyFile/);
  assert.match(apiTypeSource, /blob:\s*Blob/);
  assert.match(apiTypeSource, /contentDisposition:\s*string/);
  assert.match(apiTypeSource, /contentType:\s*string/);
  assert.match(typeBarrelSource, /export type \{ ExportOntologyFile, ExportOntologyParams, OntologyExportType \} from "\.\/apis\/exportOntologyType";/);
});

test("export ontology api gets the prefixed meta export uri as a blob", () => {
  const apiSource = readSource("../src/apis/ontologyObjectManageApi.ts");
  const fn = apiSource.match(/export async function getExportOntologyInterface[\s\S]*?\n\}/);
  assert.ok(fn, "missing export ontology interface");
  assert.match(fn[0], /Promise<ExportOntologyFile>/);
  assert.match(fn[0], /requestFull<Blob>\(\{/);
  assert.match(fn[0], /url:\s*DOMAIN_CONFIG\.ONTOLOGYMANAGE_URL \+ "\/ontology\/meta\/export"/);
  assert.match(fn[0], /method:\s*"get"/);
  assert.match(fn[0], /params,/);
  assert.match(fn[0], /responseType:\s*"blob"/);
  assert.match(fn[0], /timeout:\s*msPerDay/);
  assert.match(apiSource, /params\.exportType 导出类型，必填。SCHEMA 表示仅结构，INSTANCE 表示含实例数据。/);
  assert.match(apiSource, /import \{ msPerDay \} from "@\/utils\/constants"/);
  assert.match(apiSource, /import type \{[\s\S]*ExportOntologyFile[\s\S]*ExportOntologyParams[\s\S]*\} from "@\/types"/);
});

test("apis barrel exports the ontology export interface in dictionary order", () => {
  const apiBarrelSource = readSource("../src/apis/index.ts");
  assert.match(
    apiBarrelSource,
    /import \{[\s\S]*?deleteOntologyObjectInterface,[\s\S]*?getExportOntologyInterface,[\s\S]*?getOntologyMetaStatisticInterface[\s\S]*?\} from "\.\/ontologyObjectManageApi";/,
  );
  assert.match(apiBarrelSource, /export \{[\s\S]*?getExampleInterface,[\s\S]*?getExportOntologyInterface,[\s\S]*?getExportOntologySpaceInterface[\s\S]*?\};/);
});

test("object card and list export confirms before calling the ontology export api", () => {
  const actionsSource = readSource("../src/views/ObjectWorkspacePanel/composables/useObjectWorkspaceObjectActions.ts");
  const panelSource = readSource("../src/views/ObjectWorkspacePanel/index.vue");
  const dialogSource = readSource("../src/views/ObjectWorkspacePanel/components/OntologyObjectExportDialog.vue");
  assert.match(actionsSource, /function openOntologyObjectExportDialog/);
  assert.match(actionsSource, /function confirmExportOntologyObject\(exportType: OntologyExportType\)/);
  assert.match(actionsSource, /getExportOntologyInterface\(\{ uniqueIdentifier, exportType \}\)/);
  assert.match(actionsSource, /缺少对象标识，无法导出。/);
  assert.match(panelSource, /if \(action === "export" && item\) \{\s*openOntologyObjectExportDialog\(item\);\s*return;\s*\}/);
  assert.match(panelSource, /<OntologyObjectExportDialog/);
  assert.match(panelSource, /@confirm="confirmExportOntologyObject"/);
  assert.doesNotMatch(panelSource, /void exportOntologyObject\(item\)/);
  assert.match(dialogSource, /title="导出对象"/);
  assert.match(dialogSource, /导出「\{\{ objectName \}\}」。|导出已选的 \{\{ selectedCount \}\} 个对象/);
  assert.match(dialogSource, />仅结构<\/el-radio>/);
  assert.match(dialogSource, />含实例数据<\/el-radio>/);
  assert.match(dialogSource, /ref<OntologyExportType>\("INSTANCE"\)/);
  assert.match(dialogSource, /exportType\.value = "INSTANCE"/);
  assert.match(dialogSource, /class="ontology-object-export-dialog__export-type"/);
  assert.match(dialogSource, /value="SCHEMA"/);
  assert.match(dialogSource, /value="INSTANCE"/);
  assert.match(dialogSource, /emit\('confirm', exportType\)/);
  assert.doesNotMatch(dialogSource, /schema 与实例数据/);
  assert.match(dialogSource, />导出<\/el-button>/);
});

test("batch object export opens the shared type dialog and passes the selected exportType", () => {
  const actionsSource = readSource("../src/views/ObjectWorkspacePanel/composables/useObjectWorkspaceObjectActions.ts");
  const panelSource = readSource("../src/views/ObjectWorkspacePanel/index.vue");
  const dialogSource = readSource("../src/views/ObjectWorkspacePanel/components/OntologyObjectExportDialog.vue");
  assert.match(actionsSource, /function openBatchOntologyObjectExportDialog\(identifiers: string\[\]\)/);
  assert.match(actionsSource, /pendingBatchExportIds/);
  assert.match(actionsSource, /getExportOntologyInterface\(\{ uniqueIdentifier, exportType \}\)/);
  assert.doesNotMatch(actionsSource, /exportType:\s*"SCHEMA"/);
  assert.match(actionsSource, /批量导出文件已生成|导出文件已生成/);
  assert.match(panelSource, /@batch-export="exportSelectedObjects"/);
  assert.match(panelSource, /openBatchOntologyObjectExportDialog\(identifiers\)/);
  assert.doesNotMatch(panelSource, /exportOntologyObjects\(identifiers\)/);
  assert.match(panelSource, /:object-name="exportDialogObjectName"/);
  assert.match(panelSource, /:selected-count="pendingBatchExportIds\.length"/);
  assert.match(dialogSource, /selectedCount/);
  assert.match(dialogSource, /导出已选的 \{\{ selectedCount \}\} 个对象/);
});

test("ontology export file name prefers content disposition and falls back by content type", async () => {
  const resolverUrl = new URL("../src/views/ObjectWorkspacePanel/utils/resolveExportOntologyFileName.ts", import.meta.url);
  const { resolveExportOntologyFileName } = await import(resolverUrl.href);
  assert.equal(
    resolveExportOntologyFileName({
      contentDisposition: "attachment; filename*=UTF-8''%E8%88%B0%E8%88%B9.zip",
      contentType: "application/zip",
      apiName: "ship",
      uniqueIdentifier: "meta-1",
    }),
    "舰船.zip",
  );
  assert.equal(
    resolveExportOntologyFileName({
      contentDisposition: 'attachment; filename="object.json"',
      contentType: "application/octet-stream",
      apiName: "ship",
      uniqueIdentifier: "meta-1",
    }),
    "object.json",
  );
  assert.equal(
    resolveExportOntologyFileName({
      contentDisposition: "",
      contentType: "application/json;charset=utf-8",
      apiName: "ship",
      uniqueIdentifier: "meta-1",
    }),
    "ship.json",
  );
  assert.equal(
    resolveExportOntologyFileName({
      contentDisposition: "",
      contentType: "application/zip",
      apiName: "",
      uniqueIdentifier: "meta-1",
    }),
    "ontology-meta-1.zip",
  );
  assert.equal(
    resolveExportOntologyFileName({
      contentDisposition: "",
      contentType: "application/octet-stream",
      apiName: "ship",
      uniqueIdentifier: "meta-1",
    }),
    "ship",
  );
});
