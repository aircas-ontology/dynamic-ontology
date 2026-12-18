import assert from "node:assert/strict";
import test from "node:test";

import { ontologySearchTypeCode, pickOntologyGlobalSearchHit } from "../src/utils/pickOntologyGlobalSearchHit.ts";
import { parseOntologyAssistantSearchRequest } from "../src/layout/utils/parseOntologyAssistantSearchItem.ts";

test("ontology search type codes match the global search contract", () => {
  assert.equal(ontologySearchTypeCode("空间"), 1);
  assert.equal(ontologySearchTypeCode("对象"), 2);
  assert.equal(ontologySearchTypeCode("关系"), 3);
  assert.equal(ontologySearchTypeCode("关系分组"), 3);
  assert.equal(ontologySearchTypeCode("属性"), 4);
  assert.equal(ontologySearchTypeCode("实例"), 5);
});

test("pickOntologyGlobalSearchHit opens one exact name and leaves duplicates for the search page", () => {
  const items = [
    { name: "人员", type: "对象", spaceId: 12, spaceName: "ID测试空间", uniqueIdentifier: "abc" },
    { name: "人员编制", type: "对象", spaceId: 12, spaceName: "ID测试空间", uniqueIdentifier: "def" },
    { name: "人员", type: "对象", spaceId: 8, spaceName: "另一空间", uniqueIdentifier: "ghi" },
  ];
  assert.equal(pickOntologyGlobalSearchHit([items[0]], "人员", "对象").status, "one");
  assert.equal(pickOntologyGlobalSearchHit(items, "人员", "对象").status, "many");
  assert.equal(pickOntologyGlobalSearchHit(items, "没有这个", "对象").status, "none");
  assert.deepEqual(parseOntologyAssistantSearchRequest({ keyword: "人员", searchType: "对象" }), {
    keyword: "人员",
    searchType: "对象",
  });
});
