# 平台管理员和空间管理员使用空间工具

## 需求理解

空间导出和概念构建允许平台管理员以及当前空间的 `SPACE_ADMIN` 使用。空间详情页右上角概念构建按钮也必须按同一权限控制。

## 修改范围

- 将空间列表“更多”菜单的概念构建和导出权限改为平台管理员或当前空间管理员。
- 将空间操作处理、导出提交和概念构建页面守卫改为同一权限判断。
- 将空间详情页概念构建按钮按当前空间管理员权限启用或置灰，并拦截事件。
- 更新权限测试。

## 文件变更

- 新增本计划文件。
- 修改 `src/views/OntologySpaceManagement/components/SpaceActions.vue`。
- 修改 `src/views/OntologySpaceManagement/composables/useSpaceManagementActions.ts`。
- 修改 `src/views/OntologyConceptualModelCreate/index.vue`。
- 修改 `src/views/OntologySpaceManagementDetail/index.vue`。
- 修改 `tests/ontology-space-management.test.mjs`。

## 核心实现方式

复用 `resolveSpaceMembership(spaceId, login).isAdmin` 判断平台管理员或当前空间 `SPACE_ADMIN`。列表、详情按钮、命令处理、导出提交和概念构建页面初始化均使用该判断，保持前端入口与直接路由行为一致。

## 新增依赖

不新增依赖，复用现有权限工具和路由。

## 验证方式

运行空间权限定向测试、格式检查、`npm run type-check`、`npm run build:verify` 和 `git diff --check`。
