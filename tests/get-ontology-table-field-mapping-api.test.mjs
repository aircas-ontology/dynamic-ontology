import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const readSource = (relativePath) => readFileSync(new URL(relativePath, import.meta.url), "utf8");

test("ontology table field mapping types expose documented query and response fields", () => {
  const source = readSource("../src/types/apis/getOntologyTableFieldMappingType.ts");
  assert.match(source, /export interface GetOntologyTableFieldMappingParams/);
  assert.match(source, /ontologyUniqueIdentifier: string/);
  assert.match(source, /export interface OntologyTableFieldMapping/);
  assert.match(source, /sourceTableName\?: string/);
  assert.match(source, /sourceColumnName\?: string/);
  assert.match(source, /targetTableName\?: string/);
  assert.match(source, /targetColumnName\?: string/);
  assert.match(source, /export type GetOntologyTableFieldMappingData = OntologyTableFieldMapping\[\] \| null/);
  const barrel = readSource("../src/types/index.ts");
  assert.match(barrel, /GetOntologyTableFieldMappingData,\s*GetOntologyTableFieldMappingParams,\s*OntologyTableFieldMapping/);
});

test("ontology table field mapping api gets the prefixed ontology meta endpoint", () => {
  const source = readSource("../src/apis/ontologyTableFieldMappingApi.ts");
  assert.match(source, /export function getOntologyTableFieldMappingInterface\(/);
  assert.match(source, /DOMAIN_CONFIG\.ONTOLOGYMANAGE_URL \+ "\/ontology\/meta\/table_field_mapping"/);
  assert.match(source, /method: "get"/);
  assert.match(source, /params,/);
  const barrel = readSource("../src/apis/index.ts");
  assert.match(barrel, /getOntologyTableFieldMappingInterface/);
});

test("ontology table field mapping mock data and http fixture mirror the sample response", () => {
  const mock = readSource("../src/mocks/getOntologyTableFieldMappingMock/getOntologyTableFieldMappingMock.ts");
  assert.match(mock, /export const getOntologyTableFieldMappingMock/);
  assert.match(mock, /targetTableName: "orders"/);
  assert.match(mock, /targetColumnName: "person_id"/);
  const fixture = JSON.parse(readSource("../src/mockData/fixtures/ontology/meta/table-field-mapping.get.json"));
  assert.equal(fixture.code, 200);
  assert.equal(fixture.data[0].targetTableName, "orders");
  const routes = readSource("../src/mockData/routes.json");
  assert.match(routes, /"path": "\/ontology\/meta\/table_field_mapping"/);
});
