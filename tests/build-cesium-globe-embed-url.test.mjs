import assert from "node:assert/strict";
import test from "node:test";
import { buildCesiumGlobeEmbedUrl } from "../src/layout/utils/buildCesiumGlobeEmbedUrl.ts";

test("buildCesiumGlobeEmbedUrl keeps a valid http globe page url", () => {
  assert.equal(buildCesiumGlobeEmbedUrl({ CESIUM_GLOBE_URL: "http://192.168.147.119:9100/" }), "http://192.168.147.119:9100/");
  assert.equal(buildCesiumGlobeEmbedUrl({ CESIUM_GLOBE_URL: "  https://example.test/globe/?mode=3d  " }), "https://example.test/globe/?mode=3d");
});

test("buildCesiumGlobeEmbedUrl prefixes http for host and port without a protocol", () => {
  assert.equal(buildCesiumGlobeEmbedUrl({ CESIUM_GLOBE_URL: "192.168.147.119:9100" }), "http://192.168.147.119:9100/");
  assert.equal(buildCesiumGlobeEmbedUrl({ CESIUM_GLOBE_URL: "192.168.147.119:9100/viewer" }), "http://192.168.147.119:9100/viewer");
});

test("buildCesiumGlobeEmbedUrl returns empty for missing or invalid values", () => {
  assert.equal(buildCesiumGlobeEmbedUrl({}), "");
  assert.equal(buildCesiumGlobeEmbedUrl({ CESIUM_GLOBE_URL: "" }), "");
  assert.equal(buildCesiumGlobeEmbedUrl({ CESIUM_GLOBE_URL: "   " }), "");
  assert.equal(buildCesiumGlobeEmbedUrl({ CESIUM_GLOBE_URL: "not a url" }), "");
  assert.equal(buildCesiumGlobeEmbedUrl({ CESIUM_GLOBE_URL: "javascript:alert(1)" }), "");
});
