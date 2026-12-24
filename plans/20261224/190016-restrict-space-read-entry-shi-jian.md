# 限制仅有 SPACE_READ 的空间入口

按当前空间判断，只有 SPACE_READ 的非管理员保留列表展示，禁用空间和主题的浏览、管理进入按钮及卡片点击和回车。平台和当前空间管理员保留权限，其他授权组合及缺失数据沿用原入口规则。直接访问 URL 的路由、接口不变。

修改 spacePermissions.ts、SpaceActions.vue、SpaceCardGrid.vue、useSpaceManagementActions.ts、ThemeSpaceManagement/index.vue 和 space-permissions.test.mjs、space-browse.test.mjs。复用授权记录和管理员判断，入口及跳转双重校验。仅新增本计划，无文件删除或新增依赖。

先验证权限组合、管理员例外、跨空间隔离、按钮卡片及跳转测试失败，再实施并运行定向及全量测试、覆盖率、类型、构建、格式和差异检查。
