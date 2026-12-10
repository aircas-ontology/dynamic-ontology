# 本体助手 iframe user 改用当前登录用户名

## 需求理解

iframe `user` 传当前登录用户名；`AGENT_SCOPE_URL` / `AGENT_SCOPE_SERVE` 仍从配置读取。

## 修改范围

登录用户名持久化、embed URL 拼装、导航菜单接线与相关测试；不修改 `public/`。

## 新增、修改和删除文件

- 修改：`authToken.ts`、`loginApi.ts`、`buildAgentScopeEmbedUrl.ts`、`NavigationMenu.vue`、`runtimeConfigType.ts`、相关测试
- 新增：本 Plan
- 删除：无

## 核心实现方式

登录成功写入 session 用户名，登出随令牌清除；拼装 URL 时 `user` 取该用户名。

## 新增依赖及必要性

无

## 验证方式

auth/login/embed/layout 相关测试、`format:check`
