import assert from "node:assert/strict";
import { test } from "node:test";
import { reconcileChildForeignKeys } from "../src/views/OntologyObjectAttributePanel/utils/reconcileChildForeignKeys.ts";

/**
 * @description 构造一个已加载字段的子表分组。
 * @param {Partial<{ storageGroup: string; tableName: string; fields: { id: string; name: string; isPrimary: boolean }[] }>} [overrides] 覆盖项。
 * @returns {import("../src/views/OntologyObjectAttributePanel/utils/collectBoundChildStorageGroups.ts").BoundChildStorageGroupOption} 子表分组。
 */
function createGroup(overrides = {}) {
  return {
    storageGroup: "order",
    databaseId: "db",
    tableId: "orders",
    tableName: "orders",
    tableLabel: "db.orders",
    fields: [
      { id: "person_id", name: "person_id", isPrimary: false },
      { id: "order_id", name: "order_id", isPrimary: true },
    ],
    ...overrides,
  };
}

test("reconcileChildForeignKeys keeps the saved foreign key while columns are still loading", () => {
  const reconciled = reconcileChildForeignKeys(
    { current: { order: "order_id" }, saved: { order: "order_id" } },
    [createGroup({ fields: [] })],
    [{ targetTableName: "orders", targetColumnName: "person_id" }],
  );
  assert.deepEqual(reconciled, {
    current: { order: "order_id" },
    saved: { order: "order_id" },
  });
});

test("reconcileChildForeignKeys adopts the latest mapping when the selection is not dirty", () => {
  const reconciled = reconcileChildForeignKeys(
    { current: { order: "order_id" }, saved: { order: "order_id" } },
    [createGroup()],
    [{ targetTableName: "orders", targetColumnName: "person_id" }],
  );
  assert.deepEqual(reconciled, {
    current: { order: "person_id" },
    saved: { order: "person_id" },
  });
});

test("reconcileChildForeignKeys keeps a manual foreign key edit", () => {
  const reconciled = reconcileChildForeignKeys(
    { current: { order: "order_id" }, saved: { order: "person_id" } },
    [createGroup()],
    [{ targetTableName: "orders", targetColumnName: "person_id" }],
  );
  assert.deepEqual(reconciled, {
    current: { order: "order_id" },
    saved: { order: "person_id" },
  });
});

test("reconcileChildForeignKeys does not clear an existing foreign key when mappings are empty", () => {
  const reconciled = reconcileChildForeignKeys({ current: { order: "person_id" }, saved: { order: "person_id" } }, [createGroup()], []);
  assert.deepEqual(reconciled, {
    current: { order: "person_id" },
    saved: { order: "person_id" },
  });
});

test("reconcileChildForeignKeys fills both current and saved values on the first echo", () => {
  const reconciled = reconcileChildForeignKeys({ current: {}, saved: {} }, [createGroup()], [{ targetTableName: "orders", targetColumnName: "person_id" }]);
  assert.deepEqual(reconciled, {
    current: { order: "person_id" },
    saved: { order: "person_id" },
  });
});

test("reconcileChildForeignKeys keeps a cleared selection instead of refilling it from mappings", () => {
  const reconciled = reconcileChildForeignKeys(
    { current: { order: "" }, saved: { order: "person_id" } },
    [createGroup()],
    [{ targetTableName: "orders", targetColumnName: "person_id" }],
  );
  assert.deepEqual(reconciled, {
    current: {},
    saved: { order: "person_id" },
  });
});

test("reconcileChildForeignKeys drops foreign keys for groups that are no longer bound", () => {
  const reconciled = reconcileChildForeignKeys(
    { current: { gone: "person_id", order: "  person_id  " }, saved: { gone: "person_id", order: "person_id" } },
    [createGroup()],
    [],
  );
  assert.deepEqual(reconciled, {
    current: { order: "person_id" },
    saved: { order: "person_id" },
  });
});

test("reconcileChildForeignKeys replaces a column missing from the loaded fields when the selection is not dirty", () => {
  const reconciled = reconcileChildForeignKeys(
    { current: { order: "missing_col" }, saved: { order: "missing_col" } },
    [createGroup()],
    [{ targetTableName: "orders", targetColumnName: "person_id" }],
  );
  assert.deepEqual(reconciled, {
    current: { order: "person_id" },
    saved: { order: "person_id" },
  });
});
