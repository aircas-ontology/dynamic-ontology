import assert from "node:assert/strict";
import { test } from "node:test";
import { resolveChildForeignKeysFromMappings } from "../src/views/OntologyObjectAttributePanel/utils/resolveChildForeignKeysFromMappings.ts";

test("resolveChildForeignKeysFromMappings prefers target table column for child groups", () => {
  const groups = [
    {
      storageGroup: "order",
      databaseId: "db",
      tableId: "orders",
      tableName: "orders",
      tableLabel: "db.orders",
      fields: [
        { id: "person_id", name: "person_id", isPrimary: false },
        { id: "id", name: "id", isPrimary: true },
      ],
    },
  ];
  const resolved = resolveChildForeignKeysFromMappings(groups, [
    {
      sourceTableName: "person_main",
      sourceColumnName: "person_id",
      targetTableName: "orders",
      targetColumnName: "person_id",
    },
  ]);
  assert.deepEqual(resolved, { order: "person_id" });
});

test("resolveChildForeignKeysFromMappings falls back to source table column", () => {
  const groups = [
    {
      storageGroup: "order",
      databaseId: "db",
      tableId: "orders",
      tableName: "Orders",
      tableLabel: "db.Orders",
      fields: [{ id: "fk", name: "fk", isPrimary: false }],
    },
  ];
  const resolved = resolveChildForeignKeysFromMappings(groups, [
    {
      sourceTableName: "orders",
      sourceColumnName: "fk",
      targetTableName: "person_main",
      targetColumnName: "person_id",
    },
  ]);
  assert.deepEqual(resolved, { order: "fk" });
});

test("resolveChildForeignKeysFromMappings skips columns missing from the group fields", () => {
  const groups = [
    {
      storageGroup: "order",
      databaseId: "db",
      tableId: "orders",
      tableName: "orders",
      tableLabel: "db.orders",
      fields: [{ id: "id", name: "id", isPrimary: true }],
    },
  ];
  const resolved = resolveChildForeignKeysFromMappings(groups, [
    {
      targetTableName: "orders",
      targetColumnName: "person_id",
    },
  ]);
  assert.deepEqual(resolved, {});
});
