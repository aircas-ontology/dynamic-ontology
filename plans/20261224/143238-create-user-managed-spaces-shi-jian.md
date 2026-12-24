# 新增用户仅选择当前登录用户管理的空间

界面用户和 OpenAPI 用户新增时，平台管理员可选接口返回的全部空间，其他人只可选本人担任 SPACE_ADMIN 的对象空间和主题空间。普通写权限不代表管理员。允许不绑定空间创建，编辑时保留完整选项及回显。

修改 src/utils/spacePermissions.ts，复用列表的管理员判断。修改 src/views/UserPermission/components/UserManagementPanel.vue，按新增或编辑状态计算选项，供弹窗和提交校验使用。保留现有接口、角色选项及编辑逻辑。修改 tests/user-management.test.mjs，仅新增本计划，无文件删除或新增依赖。

先运行失败测试，再实现并验证角色、跨空间隔离、空列表、提交校验及新增编辑切换。执行定向测试、全量测试、覆盖率、类型检查、临时构建、格式和差异检查。
