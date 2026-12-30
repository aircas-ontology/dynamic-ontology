/** 系统日志状态标签类型。 */
export type SystemLogStatusTagType = "success" | "danger" | "warning" | "info";

const SYSTEM_LOG_STATUS_LABELS: Record<string, string> = {
  SUCCESS: "成功",
  FAIL: "失败",
  DENIED: "拒绝",
};

const SYSTEM_LOG_STATUS_TAG_TYPES: Record<string, SystemLogStatusTagType> = {
  SUCCESS: "success",
  FAIL: "danger",
  DENIED: "warning",
};

/**
 * @description 将系统日志操作状态转换为中文展示文案；未知状态保留原文。
 * @param status 接口返回的操作状态。
 * @returns 中文状态、原文或空串。
 */
export function formatSystemLogStatusLabel(status: string | undefined): string {
  const raw = typeof status === "string" ? status.trim() : "";
  if (!raw) {
    return "";
  }
  return SYSTEM_LOG_STATUS_LABELS[raw] ?? raw;
}

/**
 * @description 按操作状态选择列表标签颜色类型。
 * @param status 接口返回的操作状态。
 * @returns Element Plus 标签类型。
 */
export function resolveSystemLogStatusTagType(status: string | undefined): SystemLogStatusTagType {
  const raw = typeof status === "string" ? status.trim() : "";
  return SYSTEM_LOG_STATUS_TAG_TYPES[raw] ?? "info";
}
