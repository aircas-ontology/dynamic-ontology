import type { ApiNameSuggestKind, ApiNameSuggestParam } from "@/types";

/** 组装 apiName 建议请求时的输入。 */
export interface BuildApiNameSuggestParamInput {
  /** 中文显示名称。 */
  displayName: string;
  /** apiName 所属类型。 */
  kind: ApiNameSuggestKind;
  /** 对象空间 ID；部分 kind 必填。 */
  spaceId?: number | string | null;
  /** 对象 uniqueIdentifier；PROPERTY 必填。 */
  ontologyId?: string | null;
}

/**
 * @description 将表单上下文组装为 apiName 建议请求体；缺必填上下文时返回 null。
 * @param input 显示名称、kind 与可选的空间/对象标识。
 * @returns 可提交的请求参数；无法请求时为 null。
 */
export function buildApiNameSuggestParam(input: BuildApiNameSuggestParamInput): ApiNameSuggestParam | null {
  const displayName = typeof input.displayName === "string" ? input.displayName.trim() : "";
  if (!displayName) return null;

  const kind = input.kind;
  if (kind === "SPACE") {
    return { displayName, kind };
  }

  if (kind === "PROPERTY") {
    const ontologyId = typeof input.ontologyId === "string" ? input.ontologyId.trim() : "";
    if (!ontologyId) return null;
    return { displayName, kind, ontologyId };
  }

  if (kind === "META" || kind === "LINK_GROUP" || kind === "FUNCTION" || kind === "ACTION") {
    const spaceId = resolveSpaceIdNumber(input.spaceId);
    if (spaceId === null) return null;
    return { displayName, kind, spaceId };
  }

  return null;
}

/**
 * @description 将空间标识解析为有限正整数；无效时返回 null。
 * @param value 原始空间标识。
 * @returns 数字 spaceId；无法解析时为 null。
 */
function resolveSpaceIdNumber(value: number | string | null | undefined): number | null {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return null;
    const parsed = Number(trimmed);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}
