import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

const readSource = (relativePath) => {
  const fileUrl = new URL(relativePath, import.meta.url);
  assert.equal(existsSync(fileUrl), true, `missing file: ${relativePath}`);
  return readFileSync(fileUrl, "utf8");
};

test("upload ontology thumbnail types expose file params and string data", () => {
  const typeSource = readSource("../src/types/apis/uploadOntologyThumbnailType.ts");
  const barrel = readSource("../src/types/index.ts");
  assert.match(typeSource, /export interface UploadOntologyThumbnailParams/);
  assert.match(typeSource, /image:\s*File/);
  assert.match(typeSource, /export type UploadOntologyThumbnailData = string/);
  assert.match(barrel, /export type \{ UploadOntologyThumbnailData, UploadOntologyThumbnailParams \} from "\.\/apis\/uploadOntologyThumbnailType";/);
});

test("upload ontology thumbnail api posts FormData image to the manage domain thumbnail uri", () => {
  const apiSource = readSource("../src/apis/ontologyManageApi.ts");
  const fn = apiSource.match(/export function postUploadOntologyThumbnailInterface[\s\S]*?\n\}/);
  assert.ok(fn, "missing upload ontology thumbnail interface");
  assert.match(fn[0], /Promise<ApiResponse<UploadOntologyThumbnailData>>/);
  assert.match(fn[0], /url:\s*DOMAIN_CONFIG\.ONTOLOGYMANAGE_URL \+ "\/ontology\/file\/thumbnail"/);
  assert.match(fn[0], /method:\s*"post"/);
  assert.match(fn[0], /FormData/);
  assert.match(fn[0], /append\(\s*"image"/);
  assert.doesNotMatch(fn[0], /timeout:/);
  assert.match(apiSource, /@description/);
});

test("apis barrel exports the thumbnail upload interface", () => {
  const barrel = readSource("../src/apis/index.ts");
  assert.match(barrel, /postUploadOntologyThumbnailInterface/);
});
