import assert from "node:assert/strict";
import test from "node:test";
import { buildAgentScopeEmbedUrl } from "../src/layout/utils/buildAgentScopeEmbedUrl.ts";

test("buildAgentScopeEmbedUrl appends user and server query params", () => {
  assert.equal(
    buildAgentScopeEmbedUrl({
      AGENT_SCOPE_URL: "http://172.16.18.181:18080/",
      AGENT_SCOPE_SERVE: "http://172.16.18.181:18000",
      AGENT_SCOPE_USER: "admin-rwl",
    }),
    "http://172.16.18.181:18080/?user=admin-rwl&server=http%3A%2F%2F172.16.18.181%3A18000",
  );
});

test("buildAgentScopeEmbedUrl keeps existing query and skips empty fields", () => {
  assert.equal(
    buildAgentScopeEmbedUrl({
      AGENT_SCOPE_URL: "http://172.16.18.181:18080/?lang=zh",
      AGENT_SCOPE_SERVE: "  ",
      AGENT_SCOPE_USER: "admin-rwl",
    }),
    "http://172.16.18.181:18080/?lang=zh&user=admin-rwl",
  );
  assert.equal(buildAgentScopeEmbedUrl({ AGENT_SCOPE_URL: "" }), "");
  assert.equal(buildAgentScopeEmbedUrl({ AGENT_SCOPE_URL: "not-a-url" }), "");
});
