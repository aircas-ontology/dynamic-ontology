/** 左右分栏中被收回的一侧。 */
export type OntologySplitCollapsedSide = "left" | "right";

/** 左右分栏抽屉的收回状态。 */
export interface OntologySplitPaneCollapseState {
  /** 左侧本体助手是否已收回。 */
  leftCollapsed: boolean;
  /** 右侧地球是否已收回。 */
  rightCollapsed: boolean;
  /** 本次收回的一侧；两侧都将收回时用于展开对侧。 */
  collapsedSide?: OntologySplitCollapsedSide;
}

/** 左右分栏抽屉的规范化展示状态。 */
export interface OntologySplitPaneState {
  /** 左侧本体助手是否已收回。 */
  leftCollapsed: boolean;
  /** 右侧地球是否已收回。 */
  rightCollapsed: boolean;
}

/**
 * @description 根据两侧抽屉收回状态计算分栏展示结果；收回最后一侧时展开对侧，避免两侧同时收回。
 * @param state 当前左右收回状态及本次收回侧。
 * @returns 规范化后的分栏状态。
 */
export function resolveOntologySplitPaneState(state: OntologySplitPaneCollapseState): OntologySplitPaneState {
  let leftCollapsed = state.leftCollapsed === true;
  let rightCollapsed = state.rightCollapsed === true;
  if (leftCollapsed && rightCollapsed) {
    if (state.collapsedSide === "right") {
      leftCollapsed = false;
    } else {
      rightCollapsed = false;
    }
  }
  return {
    leftCollapsed,
    rightCollapsed,
  };
}
