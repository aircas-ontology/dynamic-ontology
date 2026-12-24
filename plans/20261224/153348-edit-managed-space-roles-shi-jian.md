# 新增和编辑用户统一空间管理范围

两种模式只展示当前操作者管理的空间，平台管理员可选全部。允许删除最后一行并以空绑定保存，保留半填、重复空间和角色类型校验。

修改 UserManagementPanel.vue、UserManagementCreateDialog.vue、useUserManagement.ts、userManagementMockStore.ts、createOntologyAdminUser.ts、userPermissionType.ts 及 tests/user-management.test.mjs。复用空间管理员判断，编辑时仅回填可管理的绑定，保留原角色编码，提交前将不可管理的原绑定合并到整体替换请求。平台管理员清空时发送空数组。保持接口不变，仅新增本计划，无文件删除或新增依赖。

先补失败测试，再验证新增和编辑清空、重新添加、越权选项过滤、保留其他绑定和空数组请求。执行测试、覆盖率、类型规范、类型检查、临时构建、格式检查及 Git 差异检查。
