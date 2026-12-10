import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const readSource = (relativePath) => readFileSync(new URL(relativePath, import.meta.url), "utf8");

test("batch update ontology properties api puts ontologyUniqueIdentifier on the query string", () => {
  const typeSource = readSource("../src/types/apis/batchUpdateOntologyPropertiesType.ts");
  assert.match(typeSource, /ontologyUniqueIdentifier: string/);
  assert.match(typeSource, /properties: BatchUpdateOntologyPropertyItem\[\]/);

  const apiSource = readSource("../src/apis/ontologyPropertyApi.ts");
  assert.match(apiSource, /export function putBatchUpdateOntologyPropertiesInterface\(/);
  assert.match(apiSource, /DOMAIN_CONFIG\.ONTOLOGYMANAGE_URL \+ "\/ontology\/property\/batch"/);
  assert.match(apiSource, /method: "put"/);
  assert.match(apiSource, /params: \{ ontologyUniqueIdentifier \}/);
  assert.match(apiSource, /data: \{\s*properties,/);

  const panel = readSource("../src/views/OntologyObjectAttributePanel/index.vue");
  const submitSource = panel.match(/async function handleDataSourceSubmit[\s\S]*?\n}/)?.[0] ?? "";
  assert.match(submitSource, /ontologyUniqueIdentifier,/);
  assert.match(submitSource, /String\(route\.params\.objectId/);
});
