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

test("post ontology admin roles types follow the create role contract", () => {
  const apiTypeSource = readSource("../src/types/apis/postOntologyAdminRolesType.ts");
  const typeBarrelSource = readSource("../src/types/index.ts");
  assert.match(apiTypeSource, /export type OntologyAdminPermissionCode =/);
  assert.match(apiTypeSource, /"SPACE_READ"/);
  assert.match(apiTypeSource, /"SCHEDULE_WRITE"/);
  assert.match(apiTypeSource, /export interface PostOntologyAdminRolesParams/);
  assert.match(apiTypeSource, /roleCode:\s*string/);
  assert.match(apiTypeSource, /roleName:\s*string/);
  assert.match(apiTypeSource, /roleType\?:\s*"USER"/);
  assert.match(apiTypeSource, /permissionCodes\?:\s*OntologyAdminPermissionCode\[\]/);
  assert.match(apiTypeSource, /export interface OntologyAdminRoleVo/);
  assert.match(apiTypeSource, /isBuiltin:\s*boolean/);
  assert.match(apiTypeSource, /export type PostOntologyAdminRolesData = OntologyAdminRoleVo/);
  assert.match(
    typeBarrelSource,
    /export type \{[\s\S]*OntologyAdminPermissionCode[\s\S]*PostOntologyAdminRolesData[\s\S]*PostOntologyAdminRolesParams[\s\S]*\} from "\.\/apis\/postOntologyAdminRolesType";/,
  );
});

test("post ontology admin roles api issues POST /ontology/admin/roles", () => {
  const apiSource = readSource("../src/apis/ontologyAdminRoleApi.ts");
  const apiBarrelSource = readSource("../src/apis/index.ts");
  const fn = apiSource.match(/export function postOntologyAdminRolesInterface[\s\S]*?\n\}/);
  assert.ok(fn, "missing post ontology admin roles interface");
  assert.match(fn[0], /Promise<ApiResponse<PostOntologyAdminRolesData>>/);
  assert.match(fn[0], /request<PostOntologyAdminRolesData>\(\{/);
  assert.match(fn[0], /url:\s*DOMAIN_CONFIG\.ONTOLOGYMANAGE_URL \+ "\/ontology\/admin\/roles"/);
  assert.match(fn[0], /method:\s*"post"/);
  assert.match(fn[0], /data: params,/);
  assert.match(apiSource, /@description/);
  assert.match(apiBarrelSource, /import \{ postOntologyAdminRolesInterface \} from "\.\/ontologyAdminRoleApi";/);
  assert.match(apiBarrelSource, /postOntologyAdminRolesInterface/);
});

test("mock route and fixture register POST /ontology/admin/roles", () => {
  const routes = readSource("../src/mockData/routes.json");
  const fixture = readSource("../src/mockData/fixtures/ontology/admin/roles.post.json");
  assert.match(routes, /"method": "POST"[\s\S]*"path": "\/ontology\/admin\/roles"[\s\S]*admin\/roles\.post\.json/);
  assert.match(fixture, /"code": 200/);
  assert.match(fixture, /"message": "SUCCESS"/);
  assert.match(fixture, /"roleCode": "ANALYST_01"/);
  assert.match(fixture, /"roleName": "分析员"/);
  assert.match(fixture, /"roleType": "USER"/);
  assert.match(fixture, /"isBuiltin": false/);
  assert.match(fixture, /"permissionCodes": \[\]/);
});
