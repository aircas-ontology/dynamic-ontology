/** 拼装本体助手 iframe 地址时使用的配置片段。 */
export interface AgentScopeEmbedConfig {
  /** iframe 页面基址。 */
  AGENT_SCOPE_URL?: string;
  /** 嵌入页 server 查询参数。 */
  AGENT_SCOPE_SERVE?: string;
}

/** 拼装本体助手 iframe 地址时使用的运行时选项。 */
export interface AgentScopeEmbedOptions {
  /** 当前登录用户名，写入 user 查询参数。 */
  username?: string | null;
  /** 系统请求头 access-token 的值，写入 token 查询参数。 */
  accessToken?: string | null;
  /** 宿主页面源，写入 parent 查询参数，供 iframe 回传跳转消息。 */
  parentOrigin?: string | null;
}

/**
 * @description 把宿主地址收成 origin，避免把路径写进 postMessage 的目标源。
 * @param value 调用方传入的宿主地址。
 * @returns 合法 origin；缺失或非法时返回空串。
 */
function readEmbedParentOrigin(value: string | null | undefined): string {
  const text = typeof value === "string" ? value.trim() : "";
  if (!text) return "";
  try {
    return new URL(text).origin;
  } catch {
    return "";
  }
}

/**
 * @description 按约定将当前登录用户、access-token 与配置中的 server 写入本体助手 iframe 地址。
 * @param config DOMAIN_CONFIG 中的 Agent Scope 配置。
 * @param options 运行时选项，含当前登录用户名与 access-token。
 * @returns 带自动登录查询参数的完整 URL；基址缺失时返回空串。
 */
export function buildAgentScopeEmbedUrl(config: AgentScopeEmbedConfig, options: AgentScopeEmbedOptions = {}): string {
  const base = typeof config.AGENT_SCOPE_URL === "string" ? config.AGENT_SCOPE_URL.trim() : "";
  if (!base) return "";
  try {
    const url = new URL(base);
    const user = typeof options.username === "string" ? options.username.trim() : "";
    const server = typeof config.AGENT_SCOPE_SERVE === "string" ? config.AGENT_SCOPE_SERVE.trim() : "";
    const accessToken = typeof options.accessToken === "string" ? options.accessToken.trim() : "";
    const parentOrigin = readEmbedParentOrigin(options.parentOrigin);
    if (user) url.searchParams.set("user", user);
    if (server) url.searchParams.set("server", server);
    if (accessToken) url.searchParams.set("token", accessToken);
    if (parentOrigin) url.searchParams.set("parent", parentOrigin);
    return url.toString();
  } catch {
    return "";
  }
}
