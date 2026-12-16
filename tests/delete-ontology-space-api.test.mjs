import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

const readSource = (relativePath) => {
  const fileUrl = new URL(relativePath, import.meta.url);
  assert.equal(existsSync(fileUrl), true, `missing file: ${relativePath}`);
  return readFileSync(fileUrl, "utf8");
};

test("delete ontology space api types follow the contract spaceId only", () => {
  const apiTypeSource = readSource("../src/types/apis/deleteOntologySpaceType.ts");
  const typeBarrelSource = readSource("../src/types/index.ts");
  assert.match(apiTypeSource, /export interface DeleteOntologySpaceParams/);
  assert.match(apiTypeSource, /spaceId:\s*number/);
  assert.doesNotMatch(apiTypeSource, /icon/);
  assert.match(apiTypeSource, /export type DeleteOntologySpaceData = Record<string, unknown>/);
  assert.match(typeBarrelSource, /export type \{ DeleteOntologySpaceData, DeleteOntologySpaceParams \} from "\.\/apis\/deleteOntologySpaceType";/);
});

test("delete ontology space api issues a DELETE to the manage domain space uri with path param", () => {
  const apiSource = readSource("../src/apis/ontologyManageApi.ts");
  const fn = apiSource.match(/export function deleteOntologySpaceInterface[\s\S]*?\n\}/);
  assert.ok(fn, "missing delete ontology space interface");
  assert.match(fn[0], /Promise<ApiResponse<DeleteOntologySpaceData>>/);
  assert.match(fn[0], /request<DeleteOntologySpaceData>\(\{/);
  assert.match(fn[0], /url:\s*DOMAIN_CONFIG\.ONTOLOGYMANAGE_URL \+ "\/ontology\/space\/" \+ params\.spaceId/);
  assert.match(fn[0], /method:\s*"delete"/);
  assert.doesNotMatch(fn[0], /timeout:/);
  assert.match(apiSource, /import type \{[\s\S]*DeleteOntologySpaceData[\s\S]*\} from "@\/types"/);
  assert.match(apiSource, /@description/);
});

test("apis barrel exports the delete interface in dictionary order", () => {
  const apiBarrelSource = readSource("../src/apis/index.ts");
  assert.match(
    apiBarrelSource,
    /import \{[\s\S]*?createOntologySpaceInterface,[\s\S]*?deleteOntologySpaceInterface,[\s\S]*?getOntologyCategoryTreeInterface,[\s\S]*?getOntologySpaceListInterface,[\s\S]*?updateOntologySpaceInterface[\s\S]*?\} from "\.\/ontologyManageApi";/,
  );
  assert.match(
    apiBarrelSource,
    /export \{[\s\S]*?createOntologySpaceInterface,[\s\S]*?deleteOntologySpaceInterface,[\s\S]*?getExampleInterface,[\s\S]*?getOntologyCategoryTreeInterface,[\s\S]*?getOntologySpaceListInterface,[\s\S]*?postLoginInterface,[\s\S]*?updateOntologySpaceInterface[\s\S]*?\};/,
  );
});
