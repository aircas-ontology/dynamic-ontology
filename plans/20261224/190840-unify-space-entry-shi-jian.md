# 统一空间浏览和管理的进入规则

取消浏览模式自动放行。按当前空间判断，平台及本空间管理员、拥有 SPACE_WRITE 或同时拥有 SPACE_READ 和其他权限的用户可以进入。未匹配授权、空权限、只有 SPACE_READ 或只有对象权限均禁用进入。

修改 spacePermissions.ts、SpaceActions.vue、SpaceCardGrid.vue、useSpaceManagementActions.ts 和 ThemeSpaceManagement/index.vue，按钮、卡片与跳转共用判断。更新 space-permissions.test.mjs 和 space-browse.test.mjs。仅新增本计划，无新增依赖、文件删除、路由或接口变更。

先验证浏览与管理入口差异的失败测试，再实施并执行定向及全量测试、覆盖率、类型、临时构建、格式和差异检查。
