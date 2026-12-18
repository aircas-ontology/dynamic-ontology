import assert from "node:assert/strict";
import test from "node:test";

import { parseOntologyAssistantSearchItem } from "../src/layout/utils/parseOntologyAssistantSearchItem.ts";
import { resolveOntologyGlobalSearchObjectRoute } from "../src/utils/ontologyGlobalSearchRoute.ts";

test("parseOntologyAssistantSearchItem keeps the fields global search navigation uses", () => {
  const item = parseOntologyAssistantSearchItem({
    name: "舰船",
    type: "对象",
    spaceType: 1,
    spaceId: 12,
    spaceName: "装备空间",
    uniqueIdentifier: "ship-001",
    ignored: "nope",
  });

  assert.deepEqual(item, {
    name: "舰船",
    type: "对象",
    spaceType: 1,
    spaceId: 12,
    spaceName: "装备空间",
    uniqueIdentifier: "ship-001",
  });
  assert.ok(resolveOntologyGlobalSearchObjectRoute(item));
});

test("parseOntologyAssistantSearchItem rejects a result without a type", () => {
  assert.equal(parseOntologyAssistantSearchItem({ name: "舰船", spaceId: "12" }), null);
  assert.equal(parseOntologyAssistantSearchItem({ type: "空间", spaceId: "abc" }), null);
  assert.equal(parseOntologyAssistantSearchItem(null), null);
});
