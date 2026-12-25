# 空间浏览与主题浏览 Tab 权限控制

## 需求理解

空间浏览和主题浏览中的对象、关系、函数算子、行为、行为调度 Tab，需要在当前空间既没有读权限也没有写权限时置灰，权限规则与空间管理和主题管理保持一致。

## 修改范围

- 为浏览页 `WorkspaceTypeTabs` 增加禁用 Tab 输入。
- 在实体浏览布局按当前空间资源权限生成禁用列表。
- 点击处理函数拒绝切换到无读写权限的 Tab。
- 更新空间浏览相关测试，验证空间和主题浏览共用逻辑。

## 文件变更

- 新增本计划文件。
- 修改 `src/views/EntityBrowsing/components/WorkspaceTypeTabs.vue`。
- 修改 `src/views/EntityBrowsing/index.vue`。
- 修改相关浏览页测试。

## 核心实现方式

复用 `workspaceResources` 和 `resolveSpaceAccess(spaceId, resource, loginPermissions).read`。浏览 Tab 保持展示，权限不足时使用原生 `disabled`，路由切换处理同步校验。

## 新增依赖

不新增依赖，复用现有权限工具和 Tab 组件。

## 验证方式

运行浏览页定向测试、格式检查、`npm run build:verify` 和 `git diff --check`。
