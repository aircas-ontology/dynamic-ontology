import type { MapConfig } from "../map/configType";

declare global {
  interface DomainConfig {
    readonly ontology_server: string;
    readonly MAP_SERVER_WMTS_URL: string;
    readonly MAP_SERVER_TMS_URL: string;
    readonly OCEAN_SERVER_URL: string;
    readonly OCEAN_ANALYSIS_SERVER_URL: string;
    readonly LOGIN_URL: string;
    readonly ONTOLOGYMANAGE_URL: string;
    /** Agent 对话服务地址，由开发人员在 domainConfig.js 中维护。 */
    readonly AGENT_URL?: string;
    /** 本体助手 iframe 页面地址，由开发人员在 domainConfig.js 中维护。 */
    readonly AGENT_SCOPE_URL?: string;
    /** 本体助手连接服务器地址（iframe server 查询参数），由开发人员在 domainConfig.js 中维护。 */
    readonly AGENT_SCOPE_SERVE?: string;
    /** Cesium 上球 iframe 页面地址，由开发人员在 domainConfig.js 中维护。 */
    readonly CESIUM_GLOBE_URL?: string;
    /** 历史配置项；iframe user 已改为当前登录用户名，代码不再读取本字段。 */
    readonly AGENT_SCOPE_USER?: string;
    /** 本地 HTTP Mock 服务地址，由开发人员在 domainConfig.js 中维护。 */
    readonly MOCK_SERVER_URL?: string;
    /** 为 true 时将登录与对象管理请求改写到 MOCK_SERVER_URL。 */
    readonly USE_MOCK?: boolean;
    /** 为 false 时隐藏韧性标准应用数、属性填充率与标准应用情况；未配置时保持展示。 */
    readonly SHOW_STANDARD_CONTENT?: boolean;
  }

  interface SystemConfig {
    readonly systemTitle: string;
    readonly version: string;
  }

  /** 部署时由 `/configs/domainConfig.js` 注入的后端服务地址配置。 */
  const DOMAIN_CONFIG: DomainConfig;

  /** 部署时由 `/configs/mapConfig.js` 注入的 Mars3D 地图配置。 */
  const MAP_CONFIG: MapConfig;

  /** 部署时由 `/configs/systemConfig.js` 注入的系统展示配置。 */
  const SYSTEM_CONFIG: SystemConfig;
}

export {};
