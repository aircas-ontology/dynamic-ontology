# 本体助手 iframe 按 DOMAIN_CONFIG 自动登录

## 需求理解

iframe 地址拼为 `{AGENT_SCOPE_URL}?user={AGENT_SCOPE_USER}&server={AGENT_SCOPE_SERVE}`，取值来自 `DOMAIN_CONFIG`。

## 修改范围

运行时配置类型、嵌入 URL 拼装与 NavigationMenu、相关测试。不修改 `public/`。

## 新增、修改和删除文件

- 修改：`runtimeConfigType.ts`、`NavigationMenu.vue`、`tests/layout-navigation.test.mjs`
- 新增：`src/layout/utils/buildAgentScopeEmbedUrl.ts`、`tests/build-agent-scope-embed-url.test.mjs`、本 Plan
- 删除：无

## 核心实现方式

用 URL API 将 user/server 写入查询参数；缺配置时回退为空串并避免抛错。

## 新增依赖及必要性

无

## 验证方式

拼装单元测试、layout 导航测试、`format:check`
