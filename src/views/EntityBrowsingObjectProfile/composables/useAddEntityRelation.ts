import { onScopeDispose, ref } from "vue";
import { getOntologyLinkOptionsInterface } from "@/apis";
import type { OntologyLinkOptionRecord } from "@/types";

/**
 * @description 管理添加实体关系弹窗，查询关系选项并隔离关闭、重复打开和销毁后的响应。
 * @param getObjectId 获取当前对象标识。
 * @returns 弹窗状态、选项与开关及重试方法。
 */
export function useAddEntityRelation(getObjectId: () => string) {
  const visible = ref(false);
  const isEditing = ref(false);
  const relationId = ref("");
  const relationRecords = ref<OntologyLinkOptionRecord[]>([]);
  const options = ref<{ value: string; label: string }[]>([]);
  const status = ref<"idle" | "loading" | "ready" | "empty" | "error">("idle");
  const error = ref("");
  let revision = 0;
  let disposed = false;

  /** @description 查询当前对象的可选关系，失败时提供重试反馈。 @returns 查询处理结束。 */
  async function fetchRelationOptions(): Promise<void> {
    if (disposed || !visible.value || status.value === "loading") return;
    const objectId = getObjectId();
    const requestRevision = ++revision;
    options.value = [];
    relationRecords.value = [];
    error.value = "";
    if (!objectId) {
      error.value = "缺少当前对象标识";
      status.value = "error";
      return;
    }
    status.value = "loading";
    try {
      const response = await getOntologyLinkOptionsInterface({ ontologyUniqueIdentifier: objectId });
      if (disposed || requestRevision !== revision || objectId !== getObjectId()) return;
      if (response.code !== 200) throw new Error(response.message || "关系名称加载失败");
      if (response.data != null && !Array.isArray(response.data)) throw new Error("关系名称响应格式错误");
      const entries = new Map<string, string>();
      relationRecords.value = response.data ?? [];
      for (const item of response.data ?? []) {
        if (item?.uniqueIdentifier) entries.set(item.uniqueIdentifier, item.name || item.uniqueIdentifier);
      }
      options.value = Array.from(entries, ([value, label]) => ({ value, label }));
      status.value = options.value.length ? "ready" : "empty";
    } catch (cause) {
      if (disposed || requestRevision !== revision || objectId !== getObjectId()) return;
      error.value = cause instanceof Error ? cause.message : "关系名称加载失败";
      status.value = "error";
    }
  }

  /** @description 打开弹窗并重置上次选择，重复打开不重复请求。 @returns 选项加载结束。 */
  async function openRelationDialog(): Promise<void> {
    if (disposed || visible.value) return;
    visible.value = true;
    isEditing.value = false;
    relationId.value = "";
    status.value = "idle";
    await fetchRelationOptions();
  }

  /**
   * @description 打开编辑弹窗并回填关系标识与展示名，锁定为编辑态。
   * @param seed 列表行的关系标识与名称。
   */
  function openRelationEditDialog(seed: { linkUniqIdentifier: string; linkName?: string }): void {
    if (disposed || visible.value || !seed.linkUniqIdentifier.trim()) return;
    visible.value = true;
    isEditing.value = true;
    relationId.value = seed.linkUniqIdentifier;
    options.value = [{ value: seed.linkUniqIdentifier, label: seed.linkName?.trim() || seed.linkUniqIdentifier }];
    relationRecords.value = [];
    status.value = "ready";
    error.value = "";
  }

  /** @description 关闭弹窗并使进行中的请求失效。 */
  function closeRelationDialog(): void {
    visible.value = false;
    isEditing.value = false;
    ++revision;
    status.value = "idle";
    relationId.value = "";
    options.value = [];
    relationRecords.value = [];
  }

  onScopeDispose(() => {
    disposed = true;
    closeRelationDialog();
  });
  return {
    visible,
    isEditing,
    relationId,
    relationRecords,
    options,
    status,
    error,
    openRelationDialog,
    openRelationEditDialog,
    closeRelationDialog,
    fetchRelationOptions,
  };
}
