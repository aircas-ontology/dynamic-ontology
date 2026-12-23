# 角色表格更新时间与权限查看

## 需求理解

角色管理表格增加 `updateTime` 更新时间展示，并将六组权限从表格主体移到操作列的“查看权限”只读弹窗中。弹窗直接展示接口返回的全部 12 项权限及 `selected` 状态。

## 修改范围

- 扩展角色页面列表项，保留更新时间和权限明细。
- 调整角色表格列，移除权限开关列并增加更新时间列。
- 新增查看权限弹窗，按 `sortOrder` 展示权限明细和点亮状态。
- 保留现有角色新建、编辑、删除流程。

## 文件变更

- 修改：`src/types/pages/userPermissionType.ts`
- 修改：`src/views/UserPermission/utils/roleManagementMockStore.ts`
- 修改：`src/views/UserPermission/components/RoleManagementPanel.vue`
- 修改或新增：角色管理测试

## 核心实现方式

接口角色映射时将 `updateTime` 和按 `sortOrder` 排序后的 `permissions` 明细写入页面模型。表格通过当前行打开权限弹窗，弹窗显示权限名称、资源、操作和选中状态。无权限明细时显示空状态。

## 新增依赖

无。

## 验证方式

- 运行角色管理相关测试。
- 执行涉及文件格式检查、`npm run type-check`、`npm run build:verify`。
- 执行 `git diff --check` 并检查工作区状态。
