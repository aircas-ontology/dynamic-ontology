/** 拼装 Cesium 上球 iframe 地址时使用的配置片段。 */
export interface CesiumGlobeEmbedConfig {
  /** 地球页基址，由 DOMAIN_CONFIG 维护。 */
  CESIUM_GLOBE_URL?: string;
}

/**
 * @description 判断文本是否已经带有 URL 协议头。
 * @param value 待检查地址。
 * @returns 已包含协议时为 true。
 */
function hasUrlProtocol(value: string): boolean {
  return /^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(value);
}

/**
 * @description 将候选文本解析为可嵌入的 http(s) 地址。
 * @param value 原始或补全协议后的地址。
 * @returns 规范化后的地址；非法或非 http(s) 时返回空串。
 */
function readHttpEmbedUrl(value: string): string {
  try {
    const url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:") return "";
    return url.toString();
  } catch {
    return "";
  }
}

/**
 * @description 读取并规范化 Cesium 上球 iframe 地址。
 * @param config DOMAIN_CONFIG 中的地球页配置。
 * @returns 可嵌入地址；缺失、非法或非 http(s) 时返回空串。
 */
export function buildCesiumGlobeEmbedUrl(config: CesiumGlobeEmbedConfig): string {
  const raw = typeof config.CESIUM_GLOBE_URL === "string" ? config.CESIUM_GLOBE_URL.trim() : "";
  if (!raw) return "";
  const direct = readHttpEmbedUrl(raw);
  if (direct) return direct;
  if (hasUrlProtocol(raw)) return "";
  return readHttpEmbedUrl(`http://${raw}`);
}
