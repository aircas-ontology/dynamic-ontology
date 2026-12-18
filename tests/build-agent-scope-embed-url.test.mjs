import assert from "node:assert/strict";
import test from "node:test";
import { buildAgentScopeEmbedUrl } from "../src/layout/utils/buildAgentScopeEmbedUrl.ts";

test("buildAgentScopeEmbedUrl appends login username and config server query params", () => {
  assert.equal(
    buildAgentScopeEmbedUrl(
      {
        AGENT_SCOPE_URL: "http://172.16.18.181:18080/",
        AGENT_SCOPE_SERVE: "http://172.16.18.181:18000",
      },
      { username: "login-user" },
    ),
    "http://172.16.18.181:18080/?user=login-user&server=http%3A%2F%2F172.16.18.181%3A18000",
  );
});

test("buildAgentScopeEmbedUrl appends the access token query param", () => {
  assert.equal(
    buildAgentScopeEmbedUrl(
      {
        AGENT_SCOPE_URL: "http://172.16.18.181:18080/",
        AGENT_SCOPE_SERVE: "http://172.16.18.181:18000",
      },
      { username: "login-user", accessToken: "Bearer abc123" },
    ),
    "http://172.16.18.181:18080/?user=login-user&server=http%3A%2F%2F172.16.18.181%3A18000&token=Bearer+abc123",
  );
  assert.equal(buildAgentScopeEmbedUrl({ AGENT_SCOPE_URL: "http://172.16.18.181:18080/" }, { accessToken: "   " }), "http://172.16.18.181:18080/");
  assert.equal(buildAgentScopeEmbedUrl({ AGENT_SCOPE_URL: "http://172.16.18.181:18080/" }, { accessToken: null }), "http://172.16.18.181:18080/");
});

test("buildAgentScopeEmbedUrl appends the host origin for assistant navigation", () => {
  assert.equal(
    buildAgentScopeEmbedUrl(
      {
        AGENT_SCOPE_URL: "http://172.16.18.181:18080/",
        AGENT_SCOPE_SERVE: "http://172.16.18.181:18000",
      },
      {
        username: "login-user",
        parentOrigin: "http://172.16.18.181:8080/workspace/ontology-space-browse",
      },
    ),
    "http://172.16.18.181:18080/?user=login-user&server=http%3A%2F%2F172.16.18.181%3A18000&parent=http%3A%2F%2F172.16.18.181%3A8080",
  );
  assert.equal(
    buildAgentScopeEmbedUrl({ AGENT_SCOPE_URL: "http://172.16.18.181:18080/" }, { parentOrigin: "not-a-url" }),
    "http://172.16.18.181:18080/",
  );
});

test("buildAgentScopeEmbedUrl keeps existing query and skips empty fields", () => {
  assert.equal(
    buildAgentScopeEmbedUrl(
      {
        AGENT_SCOPE_URL: "http://172.16.18.181:18080/?lang=zh",
        AGENT_SCOPE_SERVE: "  ",
      },
      { username: "login-user" },
    ),
    "http://172.16.18.181:18080/?lang=zh&user=login-user",
  );
  assert.equal(buildAgentScopeEmbedUrl({ AGENT_SCOPE_URL: "http://172.16.18.181:18080/" }, { username: "  " }), "http://172.16.18.181:18080/");
  assert.equal(buildAgentScopeEmbedUrl({ AGENT_SCOPE_URL: "" }), "");
  assert.equal(buildAgentScopeEmbedUrl({ AGENT_SCOPE_URL: "not-a-url" }), "");
});
