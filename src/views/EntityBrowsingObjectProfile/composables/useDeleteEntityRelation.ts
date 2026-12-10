import { computed, onScopeDispose, ref, watch } from "vue";
import { deleteEntityRelationInterface } from "@/apis";
import type { DeleteEntityRelationParams } from "@/types";

/**
 * @description 删除查询返回的单条实体关系，隔离切换实例和卸载后的响应。
 * @param getParams 获取当前行的原始删除参数。
 * @param getIdentity 获取当前实体身份。
 * @param onSuccess 删除成功后的刷新回调。
 * @returns 可删除状态、请求状态、错误和删除方法。
 */
export function useDeleteEntityRelation(getParams: () => DeleteEntityRelationParams | undefined, getIdentity: () => string, onSuccess: () => void) {
  const status = ref<"idle" | "submitting" | "success" | "error">("idle");
  const error = ref("");
  let revision = 0;
  let disposed = false;
  const canDelete = computed(() => {
    const data = getParams();
    return (
      Boolean(data?.linkUniqIdentifier?.trim()) &&
      data?.entityPrimaryKeyFrom != null &&
      data?.entityPrimaryKeyTo != null &&
      data.entityPrimaryKeyFrom !== "" &&
      data.entityPrimaryKeyTo !== ""
    );
  });

  /** @description 重置命令状态并使未结束的请求失效。 */
  function resetDeletionState(): void {
    ++revision;
    status.value = "idle";
    error.value = "";
  }

  /** @description 使用当前行原始参数删除，重复点击不重复请求。 @returns 删除处理结束。 */
  async function deleteEntityRelation(): Promise<void> {
    if (disposed || status.value === "submitting" || !canDelete.value) return;
    const params = getParams();
    if (!params) return;
    const identity = getIdentity();
    const snapshot = JSON.stringify(params);
    const requestRevision = ++revision;
    status.value = "submitting";
    error.value = "";
    try {
      const response = await deleteEntityRelationInterface({ ...params });
      if (disposed || revision !== requestRevision || identity !== getIdentity() || snapshot !== JSON.stringify(getParams())) return;
      if (response.code !== 200) throw new Error(response.message || "删除实体关系失败");
      status.value = "success";
      onSuccess();
    } catch (cause) {
      if (disposed || revision !== requestRevision || identity !== getIdentity() || snapshot !== JSON.stringify(getParams())) return;
      error.value = cause instanceof Error ? cause.message : "删除实体关系失败";
      status.value = "error";
    }
  }
  watch(() => JSON.stringify([getIdentity(), getParams()]), resetDeletionState);
  onScopeDispose(() => {
    disposed = true;
    resetDeletionState();
  });
  return { status, error, canDelete, deleteEntityRelation };
}
