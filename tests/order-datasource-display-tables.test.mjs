import assert from "node:assert/strict";
import { test } from "node:test";
import { orderDatasourceDisplayTables } from "../src/views/OntologyObjectAttributePanel/utils/orderDatasourceDisplayTables.ts";

test("orderDatasourceDisplayTables puts the main table first and keeps the other tables in their original order", () => {
  const ordered = orderDatasourceDisplayTables(
    [
      { id: "orders", role: "子表" },
      { id: "person", role: "主表" },
      { id: "logs", role: "表" },
    ],
    (table) => table.role,
  );
  assert.deepEqual(
    ordered.map((table) => table.id),
    ["person", "orders", "logs"],
  );
});

test("orderDatasourceDisplayTables keeps the original order among multiple main tables", () => {
  const ordered = orderDatasourceDisplayTables(
    [
      { id: "child", role: "子表" },
      { id: "person", role: "主表" },
      { id: "account", role: "主表" },
    ],
    (table) => table.role,
  );
  assert.deepEqual(
    ordered.map((table) => table.id),
    ["person", "account", "child"],
  );
});

test("orderDatasourceDisplayTables leaves a list without a main table unchanged", () => {
  const ordered = orderDatasourceDisplayTables(
    [
      { id: "orders", role: "子表" },
      { id: "logs", role: "表" },
    ],
    (table) => table.role,
  );
  assert.deepEqual(
    ordered.map((table) => table.id),
    ["orders", "logs"],
  );
});
