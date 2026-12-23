# 空间用户权限 Tab

## 需求理解

在用户管理右侧增加空间用户 Tab。空间用户页先加载可管理空间列表，展开空间行后调用空间用户权限接口展示该空间下的用户、角色和权限。

## 修改范围

- 新增空间列表和空间用户接口及类型。
- 新增空间用户 Tab 和面板组件。
- 处理空间及空间用户的 loading、empty、error、retry 和过期请求。
- 保持用户管理和角色管理现有功能不变。

## 文件变更

- 新增：空间接口类型、`ontologyPermissionApi.ts`、`SpaceUserManagementPanel.vue`
- 修改：`src/apis/index.ts`、`src/types/index.ts`、`src/views/UserPermission/index.vue`

## 核心实现方式

空间列表使用 `GET /ontology/permission/spaces`。空间用户按展开行懒加载 `GET /ontology/permission/spaces/{spaceId}/users`，每个空间独立缓存请求结果，切换或重复展开时防止过期结果覆盖当前状态。

## 新增依赖

无。

## 验证方式

- 执行格式检查、类型检查和 `npm run build:verify`。
- 执行 `git diff --check`。
