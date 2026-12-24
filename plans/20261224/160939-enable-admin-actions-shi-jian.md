# 放开用户管理中的 admin 行操作

取消用户名 admin 专属的查看权限、编辑、删除限制。保留禁止自删、删除确认、提交防重、空间管理范围和后端错误提示。菜单、接口、最后一个平台管理员的后端保护不变。

修改 UserManagementPanel.vue、useUserManagement.ts、userManagementMockStore.ts 及 tests/user-management.test.mjs，统一真实与模拟操作行为。仅新增本计划，无删除文件或新增依赖。

先用模拟账号验证旧逻辑失败，再验证本人和他人操作、提交、后端拒绝反馈。执行定向与全量测试、覆盖率、类型检查、临时构建、格式及差异检查，不操作真实账号。
