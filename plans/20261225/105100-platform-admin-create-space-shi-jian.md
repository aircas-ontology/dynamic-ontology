# 平台管理员新建空间权限

## 需求理解

仅平台管理员可以新建对象空间。非平台管理员仍看到“新建空间”按钮，但按钮置灰，且无法通过页面事件或提交方法绕过限制。空间浏览页继续隐藏新建入口，编辑、导入、删除和其他空间操作保持现有规则。

## 修改范围

- 在空间权限工具中增加平台管理员新建空间判断。
- 在对象空间管理欢迎面板传递禁用状态，并在新建入口和提交逻辑中进行双重拦截。
- 增加权限判断、按钮禁用和提交拦截测试。

## 文件变更

- 修改 `src/utils/spacePermissions.ts`。
- 修改 `src/views/OntologySpaceManagement/index.vue`。
- 修改 `src/views/OntologySpaceManagement/components/WelcomePanel.vue`。
- 修改 `src/views/OntologySpaceManagement/composables/useSpaceManagementActions.ts`。
- 修改 `tests/space-permissions.test.mjs` 和相关空间管理测试。
- 不新增依赖，不删除文件。

## 核心实现方式

复用登录权限中的 `role === "PLATFORM_ADMIN"` 判断。管理页计算新建能力，非浏览模式显示按钮并设置 disabled。组合式操作在打开新建表单和提交创建请求前再次校验，拒绝时保持弹窗关闭并给出错误提示。

## 验证方式

先运行新增测试确认旧实现失败，再运行 `npm test`、`npm run test:coverage`、`npm run type-check`、`npm run build:verify`、相关文件格式检查和 `git diff --check`。全量测试中的既有失败单独记录。
