/** 拼装本体助手 iframe 地址时使用的配置片段。 */
export interface AgentScopeEmbedConfig {
  /** iframe 页面基址。 */
  AGENT_SCOPE_URL?: string;
  /** 嵌入页 server 查询参数。 */
  AGENT_SCOPE_SERVE?: string;
  /** 嵌入页 user 查询参数。 */
  AGENT_SCOPE_USER?: string;
}

/**
 * @description 按约定将 user、server 写入本体助手 iframe 地址。
 * @param config DOMAIN_CONFIG 中的 Agent Scope 配置。
 * @returns 带自动登录查询参数的完整 URL；基址缺失时返回空串。
 */
export function buildAgentScopeEmbedUrl(config: AgentScopeEmbedConfig): string {
  const base = typeof config.AGENT_SCOPE_URL === "string" ? config.AGENT_SCOPE_URL.trim() : "";
  if (!base) return "";
  try {
    const url = new URL(base);
    const user = typeof config.AGENT_SCOPE_USER === "string" ? config.AGENT_SCOPE_USER.trim() : "";
    const server = typeof config.AGENT_SCOPE_SERVE === "string" ? config.AGENT_SCOPE_SERVE.trim() : "";
    if (user) url.searchParams.set("user", user);
    if (server) url.searchParams.set("server", server);
    return url.toString();
  } catch {
    return "";
  }
}
