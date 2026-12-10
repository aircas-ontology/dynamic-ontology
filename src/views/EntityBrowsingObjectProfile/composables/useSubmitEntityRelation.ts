import { onScopeDispose, ref } from "vue";
import { putUpdateEntityRelationInterface } from "@/apis";
import type { GetOntologyEntityRowDetailParams, UpdateEntityRelationParams } from "@/types";

type EntityKey = GetOntologyEntityRowDetailParams["entityPrimaryKey"];

/**
 * @description 管理多组时间窗口及关系提交，保留失败表单并忽略失效响应。
 * @param getForm 获取当前关系标识与两端原始主键。
 * @param onSuccess 提交成功后的页面回调。
 * @returns 时间窗口、提交状态、编辑及提交方法。
 */
export function useSubmitEntityRelation(getForm: () => { relationId: string; sourceKey?: EntityKey; targetKey?: EntityKey }, onSuccess: () => void) {
  const timeWindows = ref<{ id: number; range: Array<string | number> | null }[]>([]);
  const status = ref<"idle" | "submitting" | "success" | "error">("idle");
  const error = ref("");
  let sequence = 0;
  let revision = 0;
  let disposed = false;

  /** @description 新增一组待填写的时间范围。 */
  function addVisibilityWindow(): void {
    if (status.value !== "submitting") timeWindows.value.push({ id: ++sequence, range: null });
  }

  /** @description 删除指定时间范围。 @param id 时间范围行标识。 */
  function removeVisibilityWindow(id: number): void {
    if (status.value !== "submitting") timeWindows.value = timeWindows.value.filter((item) => item.id !== id);
  }

  /** @description 重置表单提交状态及时间窗口，使旧响应失效。 */
  function resetRelationSubmission(): void {
    ++revision;
    timeWindows.value = [];
    error.value = "";
    status.value = "idle";
  }

  /**
   * @description 将日期选择器值规范为毫秒绝对时间戳。
   * @param value 选择器原始值。
   * @returns 有限毫秒时间戳；无法解析时返回 NaN。
   */
  function readRelationVisibilityTimestamp(value: unknown): number {
    if (typeof value === "number") return value;
    if (typeof value === "string") {
      const trimmed = value.trim();
      if (!trimmed) return Number.NaN;
      const asNumber = Number(trimmed);
      if (Number.isFinite(asNumber)) return asNumber;
      return Date.parse(trimmed.includes(" ") ? trimmed.replace(" ", "T") : trimmed);
    }
    return Number.NaN;
  }

  /**
   * @description 用列表返回的可见窗口回填编辑表单，ISO 字符串转为毫秒。
   * @param windows 列表行可见窗口。
   */
  function hydrateVisibilityWindows(windows: Array<{ startTime?: string | number; endTime?: string | number }> | undefined): void {
    if (status.value === "submitting") return;
    const next: { id: number; range: Array<string | number> | null }[] = [];
    for (const window of windows ?? []) {
      const startTime = readRelationVisibilityTimestamp(window.startTime);
      const endTime = readRelationVisibilityTimestamp(window.endTime);
      if (!Number.isFinite(startTime) || !Number.isFinite(endTime) || startTime >= endTime) continue;
      next.push({ id: ++sequence, range: [startTime, endTime] });
    }
    timeWindows.value = next;
    error.value = "";
    status.value = "idle";
  }

  /** @description 校验并提交实体关系，状态固定 ENABLE，空时间窗口不传。 @returns 提交处理结束。 */
  async function submitEntityRelation(): Promise<void> {
    if (disposed || status.value === "submitting") return;
    error.value = "";
    const form = getForm();
    if (!form.relationId || form.sourceKey === undefined || form.targetKey === undefined || form.sourceKey === "" || form.targetKey === "") {
      status.value = "error";
      error.value = "请选择关系名称、源实体和目标实体";
      return;
    }
    const windows: NonNullable<UpdateEntityRelationParams["visibilityWindows"]> = [];
    for (const [index, item] of timeWindows.value.entries()) {
      const range = item.range;
      const startTime = readRelationVisibilityTimestamp(range?.[0]);
      const endTime = readRelationVisibilityTimestamp(range?.[1]);
      if (!range || range.length !== 2 || !Number.isFinite(startTime) || !Number.isFinite(endTime) || startTime >= endTime) {
        status.value = "error";
        error.value = `请完整填写第 ${index + 1} 段时间，且开始时间须早于结束时间`;
        return;
      }
      windows.push({ startTime, endTime });
    }
    const data: UpdateEntityRelationParams = {
      linkUniqIdentifier: form.relationId,
      entityPrimaryKeyFrom: form.sourceKey,
      entityPrimaryKeyTo: form.targetKey,
      status: "ENABLE",
      ...(windows.length ? { visibilityWindows: windows } : {}),
    };
    const requestRevision = ++revision;
    const identity = JSON.stringify(form);
    status.value = "submitting";
    try {
      const response = await putUpdateEntityRelationInterface(data);
      if (disposed || revision !== requestRevision || identity !== JSON.stringify(getForm())) return;
      if (response.code !== 200) throw new Error(response.message || "保存实体关系失败");
      status.value = "success";
      onSuccess();
    } catch (cause) {
      if (disposed || revision !== requestRevision || identity !== JSON.stringify(getForm())) return;
      error.value = cause instanceof Error ? cause.message : "保存实体关系失败";
      status.value = "error";
    }
  }

  onScopeDispose(() => {
    disposed = true;
    resetRelationSubmission();
  });
  return {
    timeWindows,
    status,
    error,
    addVisibilityWindow,
    removeVisibilityWindow,
    resetRelationSubmission,
    hydrateVisibilityWindows,
    submitEntityRelation,
  };
}
