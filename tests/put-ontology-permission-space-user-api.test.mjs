import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const apiSource = readFileSync(new URL("../src/apis/ontologyPermissionApi.ts", import.meta.url), "utf8");
const typeSource = readFileSync(new URL("../src/types/apis/putOntologyPermissionSpaceUserType.ts", import.meta.url), "utf8");

test("update space user permission api uses path ids and roleCode body", () => {
  assert.match(typeSource, /interface PutOntologyPermissionSpaceUserParams[\s\S]*roleCode:\s*string/);
  assert.match(apiSource, /putOntologyPermissionSpaceUserInterface\([\s\S]*spaceId:\s*number[\s\S]*userId:\s*number/);
  assert.match(apiSource, /ontology\/permission\/spaces\/\$\{spaceId\}\/users\/\$\{userId\}/);
  assert.match(apiSource, /method:\s*"put"/);
  assert.match(apiSource, /data:\s*params/);
});
