import { onScopeDispose, readonly, ref, toValue, type MaybeRefOrGetter } from "vue";
import { postApiNameSuggestInterface } from "@/apis";
import type { ApiNameSuggestKind } from "@/types";
import { buildApiNameSuggestParam } from "@/utils/apiNameSuggest/buildApiNameSuggestParam";

/** apiName 建议查询状态。 */
export type ApiNameSuggestStatus = "idle" | "loading" | "success" | "empty" | "error";

/** 建议成功回调元数据。 */
export interface ApiNameSuggestSuccessMeta {
  /** 是否因超长被截断。 */
  truncated: boolean;
}

/** useApiNameSuggest 配置。 */
export interface UseApiNameSuggestOptions {
  /** apiName 所属类型。 */
  kind: MaybeRefOrGetter<ApiNameSuggestKind>;
  /** 对象空间 ID；META / LINK_GROUP / FUNCTION / ACTION 时必传。 */
  spaceId?: MaybeRefOrGetter<number | string | null | undefined>;
  /** 对象 uniqueIdentifier；PROPERTY 时必传。 */
  ontologyId?: MaybeRefOrGetter<string | null | undefined>;
  /** 为 false 时不请求（例如 apiName 禁用）。默认 true。 */
  enabled?: MaybeRefOrGetter<boolean>;
  /** 防抖毫秒数，默认 400。 */
  debounceMs?: number;
  /**
   * 建议成功且 apiName 非空时回调；调用方可在新建态直接写入表单。
   * 过期响应不会触发。
   */
  onSuggestSuccess?: (apiName: string, meta: ApiNameSuggestSuccessMeta) => void;
}

/**
 * @description 根据显示名称防抖请求 apiName 建议；可选通过 onSuggestSuccess 自动写入，或由调用方点选 Hint 写入。
 * @param options kind 与可选的 spaceId / ontologyId / enabled / onSuggestSuccess。
 * @returns 建议值、截断标记、状态，以及调度/重置方法。
 */
export function useApiNameSuggest(options: UseApiNameSuggestOptions) {
  const suggestedApiName = ref("");
  const truncated = ref(false);
  const status = ref<ApiNameSuggestStatus>("idle");
  const errorMessage = ref("");
  const debounceMs = options.debounceMs ?? 400;

  let requestToken = 0;
  let debounceTimer: ReturnType<typeof setTimeout> | null = null;

  /**
   * @description 清空当前建议与进行中的调度。
   */
  function resetApiNameSuggest(): void {
    if (debounceTimer !== null) {
      clearTimeout(debounceTimer);
      debounceTimer = null;
    }
    requestToken += 1;
    suggestedApiName.value = "";
    truncated.value = false;
    status.value = "idle";
    errorMessage.value = "";
  }

  /**
   * @description 根据最新显示名称调度建议请求；空名称或禁用时重置。
   * @param displayName 当前名称输入。
   */
  function scheduleApiNameSuggest(displayName: string): void {
    if (debounceTimer !== null) {
      clearTimeout(debounceTimer);
      debounceTimer = null;
    }

    const enabled = options.enabled === undefined ? true : Boolean(toValue(options.enabled));
    const trimmed = typeof displayName === "string" ? displayName.trim() : "";
    if (!enabled || !trimmed) {
      resetApiNameSuggest();
      return;
    }

    const token = ++requestToken;
    debounceTimer = setTimeout(() => {
      debounceTimer = null;
      void runApiNameSuggest(trimmed, token);
    }, debounceMs);
  }

  /**
   * @description 执行一次建议请求，并用 token 丢弃过期响应。
   * @param displayName 已 trim 的显示名称。
   * @param token 本次请求序号。
   */
  async function runApiNameSuggest(displayName: string, token: number): Promise<void> {
    const enabled = options.enabled === undefined ? true : Boolean(toValue(options.enabled));
    if (!enabled || token !== requestToken) return;

    const params = buildApiNameSuggestParam({
      displayName,
      kind: toValue(options.kind),
      spaceId: options.spaceId === undefined ? undefined : toValue(options.spaceId),
      ontologyId: options.ontologyId === undefined ? undefined : toValue(options.ontologyId),
    });
    if (!params) {
      if (token === requestToken) {
        suggestedApiName.value = "";
        truncated.value = false;
        status.value = "idle";
        errorMessage.value = "";
      }
      return;
    }

    status.value = "loading";
    errorMessage.value = "";
    try {
      const response = await postApiNameSuggestInterface(params);
      if (token !== requestToken) return;
      if (response.code !== 200) {
        suggestedApiName.value = "";
        truncated.value = false;
        status.value = "error";
        errorMessage.value = response.message?.trim() || "获取 API 名称建议失败";
        return;
      }
      const nextApiName = typeof response.data?.apiName === "string" ? response.data.apiName.trim() : "";
      const nextTruncated = response.data?.truncated === true;
      suggestedApiName.value = nextApiName;
      truncated.value = nextTruncated;
      status.value = nextApiName ? "success" : "empty";
      if (nextApiName) {
        options.onSuggestSuccess?.(nextApiName, { truncated: nextTruncated });
      }
    } catch (cause) {
      if (token !== requestToken) return;
      suggestedApiName.value = "";
      truncated.value = false;
      status.value = "error";
      errorMessage.value = cause instanceof Error && cause.message.trim() ? cause.message : "获取 API 名称建议失败";
    }
  }

  onScopeDispose(() => {
    resetApiNameSuggest();
  });

  return {
    suggestedApiName: readonly(suggestedApiName),
    truncated: readonly(truncated),
    status: readonly(status),
    errorMessage: readonly(errorMessage),
    scheduleApiNameSuggest,
    resetApiNameSuggest,
  };
}
