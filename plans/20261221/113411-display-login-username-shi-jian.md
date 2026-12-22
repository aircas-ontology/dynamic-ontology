# 顶栏与欢迎区展示登录用户名

## 需求理解

顶栏右上角和空间管理欢迎区目前写死显示「访客」。登录成功后用户名已保存在会话存储中，需要改为展示当前登录用户名。用户确认顶栏与欢迎区一并修改。

## 修改范围

- 顶栏 `HeaderBar.vue` 读取并展示登录用户名。
- 欢迎区 `WelcomePanel.vue` 同步展示登录用户名，对象空间与主题空间共用该组件。
- 更新对应测试，并补充用户名展示的行为测试。
- 不改登录接口、令牌存储、退出登录流程。
- 不改 `public/`、`html/`。
- 保留工作区中与本任务无关的已有修改。

## 新增、修改和删除文件

- 修改：`src/layout/components/HeaderBar.vue`
- 修改：`src/views/OntologySpaceManagement/components/WelcomePanel.vue`
- 修改：`tests/header-logout.test.mjs`
- 修改：`tests/ontology-space-management-structure.test.mjs`
- 新增：`tests/login-username-display.test.mjs`
- 新增：本 Plan 文件
- 删除：无

## 核心实现方式

1. 顶栏和欢迎区调用已有 `getLoginUsername()` 读取会话中的登录用户名。
2. 用户名为空时回退显示「访客」，兼容仅有令牌、没有用户名的旧会话。
3. 顶栏按钮可访问名称改为「用户菜单」；过长用户名省略显示，避免撑开顶栏。
4. 布局只读取会话工具，不新增 Store。

## 新增依赖及必要性

无

## 验证方式

先更新或新增测试并确认失败，再实现。随后运行 `npm test`、`npm run test:coverage`、`npm run type-check`、`npm run build:verify`，并对任务文件执行格式检查。浏览器登录后核对顶栏和欢迎区显示真实用户名，退出后仍能回到登录页。登录受阻时记录为未完成冒烟。
