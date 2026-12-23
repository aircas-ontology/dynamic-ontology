import assert from "node:assert/strict";
import test from "node:test";
import { resolveOntologySplitPaneState } from "../src/layout/utils/resolveOntologySplitPaneState.ts";

test("resolveOntologySplitPaneState keeps both panes expanded by default", () => {
  assert.deepEqual(resolveOntologySplitPaneState({ leftCollapsed: false, rightCollapsed: false }), {
    leftCollapsed: false,
    rightCollapsed: false,
  });
});

test("resolveOntologySplitPaneState lets one collapsed pane leave the other expanded", () => {
  assert.deepEqual(resolveOntologySplitPaneState({ leftCollapsed: true, rightCollapsed: false, collapsedSide: "left" }), {
    leftCollapsed: true,
    rightCollapsed: false,
  });
  assert.deepEqual(resolveOntologySplitPaneState({ leftCollapsed: false, rightCollapsed: true, collapsedSide: "right" }), {
    leftCollapsed: false,
    rightCollapsed: true,
  });
});

test("resolveOntologySplitPaneState expands the globe when the assistant retracts alone", () => {
  assert.deepEqual(resolveOntologySplitPaneState({ leftCollapsed: true, rightCollapsed: true, collapsedSide: "left" }), {
    leftCollapsed: true,
    rightCollapsed: false,
  });
});

test("resolveOntologySplitPaneState expands the assistant when the globe retracts alone", () => {
  assert.deepEqual(resolveOntologySplitPaneState({ leftCollapsed: true, rightCollapsed: true, collapsedSide: "right" }), {
    leftCollapsed: false,
    rightCollapsed: true,
  });
});
