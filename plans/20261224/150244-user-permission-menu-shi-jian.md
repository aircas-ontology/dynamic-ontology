# 用户权限菜单按管理员身份显示

平台管理员始终可见左侧用户权限菜单。其他用户仅在至少有一个空间的角色为 SPACE_ADMIN 时可见。仅有写权限或缺少授权信息时隐藏。

修改 src/layout/components/NavigationMenu.vue、src/utils/spacePermissions.ts 和 tests/user-permission.test.mjs。根据登录会话在权限工具中判断菜单显隐，不改直接访问路由、页签或后端接口。仅新增本计划，无新增依赖或文件删除。

先用导航组件渲染测试复现问题，再实现并检查菜单展开、收起、管理员、普通用户和缺少权限场景。执行定向及全量测试、覆盖率、类型检查、临时构建、指定文件格式和差异检查。
