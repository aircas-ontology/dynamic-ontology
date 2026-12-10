import assert from "node:assert/strict";
import { test } from "node:test";
import { collectBoundChildStorageGroups } from "../src/views/OntologyObjectAttributePanel/utils/collectBoundChildStorageGroups.ts";

test("collectBoundChildStorageGroups skips main groups and unbound properties", () => {
  const bind = {
    databaseId: "db",
    databaseName: "db",
    tableId: "orders",
    tableName: "orders",
  };
  const tables = [
    {
      databaseId: "db",
      databaseName: "db",
      table: {
        id: "orders",
        name: "orders",
        fields: [
          { id: "person_id", name: "person_id", isPrimary: false },
          { id: "id", name: "id", isPrimary: true },
        ],
      },
    },
  ];
  const groups = collectBoundChildStorageGroups(
    [
      { id: "p1", storageGroup: "main" },
      { id: "p2", storageGroup: "order" },
      { id: "p3", storageGroup: "order" },
      { id: "p4", storageGroup: "items" },
    ],
    new Map([
      ["p1", bind],
      ["p2", bind],
      ["p3", bind],
      ["p4", null],
    ]),
    tables,
  );
  assert.deepEqual(groups, [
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
  ]);
});
