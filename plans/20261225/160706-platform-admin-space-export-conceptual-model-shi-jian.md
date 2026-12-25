# 平台管理员专属空间导出与概念构建

## 需求理解

空间导出和概念构建仅允许平台管理员使用。非平台管理员仍可看到菜单项，但操作入口置灰，事件处理和直接进入概念构建页面均需拦截。

## 修改范围

- 在空间管理“更多”菜单中按平台管理员状态禁用“概念构建”和“导出”。
- 在空间操作处理函数和导出确认函数中增加平台管理员校验。
- 概念构建页面加载时校验平台管理员，非平台管理员显示错误并返回空间管理页。
- 增加相关权限行为测试。

## 文件变更

- 新增本计划文件。
- 修改 `src/views/OntologySpaceManagement/components/SpaceActions.vue`。
- 修改 `src/views/OntologySpaceManagement/composables/useSpaceManagementActions.ts`。
- 修改 `src/views/OntologyConceptualModelCreate/index.vue`。
- 修改相关测试文件。

## 核心实现方式

复用 `getLoginPermissions` 和现有平台角色字段判断 `login.role === "PLATFORM_ADMIN"`。菜单使用 `disabled` 状态，命令处理、导出提交和概念构建页面初始化再次校验，确保无法通过事件或直接路由绕过。

## 新增依赖

不新增依赖，复用现有权限工具、路由和 Element Plus 控件。

## 验证方式

先运行定向权限测试确认未实现时失败，再运行定向测试、格式检查、`npm run type-check`、`npm run build:verify` 和 `git diff --check`。
