# 登录请求改为使用对象管理服务地址

## 需求理解

`DOMAIN_CONFIG.LOGIN_URL` 目前被登录接口和 Mock 改写使用。用户确认登录改为使用 `DOMAIN_CONFIG.ONTOLOGYMANAGE_URL`。不修改受保护的 `public/configs/domainConfig.js`。

## 修改范围

- 登录接口
- Mock 请求改写
- 运行时配置类型
- 对应测试

## 新增、修改和删除文件

- 修改：`src/apis/loginApi.ts`
- 修改：`src/utils/request.ts`
- 修改：`src/utils/resolveServiceRequestUrl.ts`
- 修改：`src/types/global/runtimeConfigType.ts`
- 修改：`tests/login-api.test.mjs`
- 修改：`tests/request-mock-switch.test.mjs`
- 修改：`tests/space-permissions.test.mjs`
- 新增：本 Plan 文件
- 删除：无

## 核心实现方式

- `postLoginInterface` 请求 `DOMAIN_CONFIG.ONTOLOGYMANAGE_URL + "/ontology/user/login"`。
- Mock 改写只识别 `ONTOLOGYMANAGE_URL` 的 origin。
- `DomainConfig.LOGIN_URL` 改为可选，兼容现有配置文件仍保留该字段。
- 登录路径、令牌处理和页面流程不变。

## 新增依赖及必要性

无。

## 验证方式

TDD：先改测试。然后跑任务测试、`npm test`、`test:coverage`、`type-check`、`build:verify`、任务文件 format。浏览器验证登录是否请求对象管理地址。
