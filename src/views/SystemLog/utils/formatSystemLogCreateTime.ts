import dayjs from "dayjs";

/**
 * @description 将系统日志操作时间格式化为页面展示文本；无法解析时保留原文。
 * @param timeValue 接口返回的操作时间。
 * @returns 空值返回空串，合法时间返回 `YYYY-MM-DD HH:mm:ss`，非法值返回原文。
 */
export function formatSystemLogCreateTime(timeValue: string | undefined): string {
  const raw = typeof timeValue === "string" ? timeValue.trim() : "";
  if (!raw) {
    return "";
  }
  const parsed = dayjs(raw);
  return parsed.isValid() ? parsed.format("YYYY-MM-DD HH:mm:ss") : raw;
}
