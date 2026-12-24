# 修复编辑用户时的角色回显

按用户类型筛选角色，优先以 roleCode 匹配，缺少编码时才按 roleId 匹配。选项异步加载后显示匹配的名称，保存使用所选角色。手动修改或删除的行不被刷新覆盖。

修改 UserManagementCreateDialog.vue、UserManagementPanel.vue、useUserManagement.ts、userManagementMockStore.ts 和 tests/user-management.test.mjs。无匹配项时展示原名称或提示；只允许保留同一空间已有的原始编码，支持改选及移除。保留管理范围、不可管理绑定和清空逻辑。不改接口，仅新增本计划，无删除文件或新增依赖。

先运行失败测试，覆盖编码和 ID 不一致、无编码、选项晚到、类型隔离、未匹配绑定的保留和替换、删除及提交。执行定向与全量测试、覆盖率、类型、临时构建、格式和差异检查。
