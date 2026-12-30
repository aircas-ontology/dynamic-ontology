import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";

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

test("ontology admin ontology logs types follow the page contract", () => {
  const apiTypeSource = readSource("../src/types/apis/getOntologyAdminOntologyLogsType.ts");
  const typeBarrelSource = readSource("../src/types/index.ts");
  assert.match(apiTypeSource, /export interface GetOntologyAdminOntologyLogsParams/);
  assert.match(apiTypeSource, /username\?:\s*string/);
  assert.match(apiTypeSource, /pageNum\?:\s*number/);
  assert.match(apiTypeSource, /pageSize\?:\s*number/);
  assert.match(apiTypeSource, /export interface OntologyLog/);
  assert.match(apiTypeSource, /username\?:\s*string/);
  assert.match(apiTypeSource, /status\?:\s*string/);
  assert.match(apiTypeSource, /operatorRole\?:\s*string/);
  assert.match(apiTypeSource, /spaceName\?:\s*string/);
  assert.match(apiTypeSource, /export interface GetOntologyAdminOntologyLogsData/);
  assert.match(apiTypeSource, /records:\s*OntologyLog\[\]/);
  assert.match(
    typeBarrelSource,
    /export type \{[\s\S]*GetOntologyAdminOntologyLogsData[\s\S]*GetOntologyAdminOntologyLogsParams[\s\S]*OntologyLog[\s\S]*\} from "\.\/apis\/getOntologyAdminOntologyLogsType";/,
  );
});

test("ontology admin ontology logs api issues GET /ontology/admin/ontology-logs", () => {
  const apiSource = readSource("../src/apis/ontologyLogApi.ts");
  const apiBarrelSource = readSource("../src/apis/index.ts");
  const fn = apiSource.match(/export function getOntologyAdminOntologyLogsInterface[\s\S]*?\n\}/);
  assert.ok(fn, "missing get ontology admin ontology logs interface");
  assert.match(fn[0], /Promise<ApiResponse<GetOntologyAdminOntologyLogsData>>/);
  assert.match(fn[0], /request<GetOntologyAdminOntologyLogsData>\(\{/);
  assert.match(fn[0], /url:\s*DOMAIN_CONFIG\.ONTOLOGYMANAGE_URL \+ "\/ontology\/admin\/ontology-logs"/);
  assert.match(fn[0], /method:\s*"get"/);
  assert.match(fn[0], /params,/);
  assert.match(apiSource, /@description/);
  assert.match(apiBarrelSource, /import \{ getOntologyAdminOntologyLogsInterface \} from "\.\/ontologyLogApi";/);
  assert.match(apiBarrelSource, /getOntologyAdminOntologyLogsInterface/);
});

test("mock route and fixture register GET /ontology/admin/ontology-logs", () => {
  const routes = readSource("../src/mockData/routes.json");
  const fixture = readSource("../src/mockData/fixtures/ontology/admin/ontology-logs.get.json");
  assert.match(routes, /"method": "GET"[\s\S]*"path": "\/ontology\/admin\/ontology-logs"[\s\S]*admin\/ontology-logs\.get\.json/);
  assert.match(fixture, /"code": 200/);
  assert.match(fixture, /"message": "SUCCESS"/);
  assert.match(fixture, /"username": "admin"/);
  assert.match(fixture, /"status": "FAIL"/);
  assert.match(fixture, /"status": "SUCCESS"/);
  assert.match(fixture, /"operatorRole": "PLATFORM_ADMIN"/);
  assert.match(fixture, /"spaceName": "测试空间"/);
  assert.match(fixture, /"total": 2/);
});
