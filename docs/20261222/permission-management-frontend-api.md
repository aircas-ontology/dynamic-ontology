# 用户角色权限前端对接文档

**口径**：2026-12-22 当前后端代码　**路径前缀**：`/ontology`（服务 `server.servlet.context-path`）
**鉴权**：`access-token: <登录后拿到的 accessToken>`　**Content-Type**：`application/json`

本文不包含登录接口。页面对应：**用户管理**、**角色管理**、**空间权限**（平台管理员 / 空间管理员使用）。

> 后端 `default-property-inclusion: non_null`，为 `null` 的字段不会出现在响应 JSON 里。
> 原空间 Owner 接口（`GET/PUT /ontology/permission/spaces/{spaceId}/owners`）及 `ownerUserIds` 字段已删除。

---

## 1. 通用约定

### 1.1 响应结构

```json
{
  "code": 200,
  "message": "SUCCESS",
  "data": {}
}
```

- 成功时 HTTP 200，`code` 固定 200；无返回值的写接口不返回 `data`。
- 失败时 HTTP 状态码为 400 / 401 / 403 / 404 / 409 / 500，响应体为 `{code, message}`，`message` 可直接展示。
  业务校验错误以 **HTTP 状态码**为准（部分校验异常的响应体 `code` 仍为 500），前端判断成败请用 HTTP 状态码，不要只判断 body 里的 `code`。
- 列表接口都没有分页，一次返回全部数据。

### 1.2 接口权限

| 接口范围                                         | 谁能调用                                                                          |
| ------------------------------------------------ | --------------------------------------------------------------------------------- |
| `/ontology/admin/**`（角色、权限定义、用户管理） | 仅 `PLATFORM_ADMIN` 平台管理员                                                    |
| `/ontology/permission/spaces`                    | 已登录用户；平台管理员返回全部空间，空间管理员返回自己管理的空间，其他人返回 `[]` |
| `/ontology/permission/spaces/{spaceId}/**`       | 平台管理员，或该空间的 `SPACE_ADMIN` 空间管理员                                   |
| `/ontology/space`（空间下拉）                    | 已登录用户；平台管理员返回全部，普通用户只返回已绑定空间                          |

OpenAPI Key 请求不能调用上述管理类接口（403）。

### 1.3 角色与权限编码

共 12 个权限编码，6 组资源 × 读/写：

| 资源                | 读              | 写               | 规则                                                              |
| ------------------- | --------------- | ---------------- | ----------------------------------------------------------------- |
| 空间 `SPACE`        | `SPACE_READ`    | `SPACE_WRITE`    | 读写可同时选                                                      |
| 对象 `OBJECT`       | `OBJECT_READ`   | `OBJECT_WRITE`   | **互斥**，二者只能选一个（`exclusiveGroup=OBJECT_ACCESS`）        |
| 关系 `RELATION`     | `RELATION_READ` | `RELATION_WRITE` | 读写可同时选                                                      |
| 函数 `FUNCTION`     | `FUNCTION_READ` | `FUNCTION_WRITE` | 读写可同时选                                                      |
| 行为 `ACTION`       | `ACTION_READ`   | `ACTION_WRITE`   | 选 `ACTION_WRITE` 时必须同时选 `OBJECT_WRITE` 和 `RELATION_WRITE` |
| 行为调度 `SCHEDULE` | `SCHEDULE_READ` | `SCHEDULE_WRITE` | 读写可同时选                                                      |

预置角色（`isBuiltin=true`，不可改、不可删）：

| 角色编码          | 角色名称           | 类型      | 权限                             |
| ----------------- | ------------------ | --------- | -------------------------------- |
| `PLATFORM_ADMIN`  | 平台管理员         | `USER`    | 6 个写权限；全局角色，不绑定空间 |
| `SPACE_VIEWER`    | 空间读角色         | `USER`    | 6 个读权限                       |
| `SPACE_EDITOR`    | 空间写角色         | `USER`    | 6 个写权限                       |
| `SPACE_ADMIN`     | 空间管理员         | `USER`    | 6 个写权限                       |
| `SPACE_ALL_READ`  | OpenAPI 空间读角色 | `OPENAPI` | 6 个读权限                       |
| `SPACE_ALL_WRITE` | OpenAPI 空间写角色 | `OPENAPI` | 6 个写权限                       |

用户类型与角色类型必须匹配：

- `SYSTEM_USER`（界面用户）只能绑定 `USER` 类型角色；
- `OPENAPI_USER`（openApi 用户）只能绑定 `OPENAPI` 类型角色；
- 每个用户在同一空间只能绑定一个角色。

---

## 2. 页面接口总览

### 用户管理页

| 用途                       | 方法与路径                                                     |
| -------------------------- | -------------------------------------------------------------- |
| 空间下拉                   | `GET /ontology/space?type=0`                                   |
| 角色下拉                   | `GET /ontology/admin/roles?roleType=USER` / `roleType=OPENAPI` |
| 用户列表                   | `GET /ontology/admin/users?keyword=`                           |
| 新增用户                   | `POST /ontology/admin/users`                                   |
| 编辑用户（头像、空间角色） | `PUT /ontology/admin/users/{userId}`                           |
| 删除用户                   | `DELETE /ontology/admin/users/{userId}`                        |
| 重置密码                   | `PUT /ontology/admin/users/{userId}/password`                  |

### 角色管理页

| 用途                                           | 方法与路径                            |
| ---------------------------------------------- | ------------------------------------- |
| 权限定义（可选，角色列表已自带，不需要单独调） | `GET /ontology/admin/permissions`     |
| 角色列表（含全部权限点亮状态与约束）           | `GET /ontology/admin/roles?roleType=` |
| 新建角色                                       | `POST /ontology/admin/roles`          |
| 编辑角色                                       | `PUT /ontology/admin/roles/{id}`      |
| 删除角色                                       | `DELETE /ontology/admin/roles/{id}`   |

### 空间权限页（如有）

| 用途                       | 方法与路径                                                    |
| -------------------------- | ------------------------------------------------------------- |
| 当前用户可管理的空间列表   | `GET /ontology/permission/spaces`                             |
| 空间用户及角色列表         | `GET /ontology/permission/spaces/{spaceId}/users`             |
| 单个用户的空间权限         | `GET /ontology/permission/spaces/{spaceId}/users/{userId}`    |
| 设置用户空间角色           | `PUT /ontology/permission/spaces/{spaceId}/users/{userId}`    |
| 移除用户空间角色           | `DELETE /ontology/permission/spaces/{spaceId}/users/{userId}` |
| 当前用户在某空间的生效权限 | `GET /ontology/permission/spaces/{spaceId}/my-permission`     |

---

## 3. 用户管理页

### 3.1 空间下拉：`GET /ontology/space?type=0`

`type` 可选，默认 `0`（`0`=空间，`1`=主题）。平台管理员看到全部空间，空间管理员看到自己管理的空间。

响应 `data` 为空间数组，取 `spaceId`、`displayName` 作为下拉选项：

```json
{
  "code": 200,
  "message": "SUCCESS",
  "data": [
    {
      "iconUrl": "https://example.com/icon/battlefield.png",
      "displayName": "xxx战场",
      "apiName": "battlefield_demo",
      "description": "红蓝对抗演示空间",
      "spaceId": 1,
      "type": 0,
      "username": "admin",
      "ontologyCount": 6,
      "actionCount": 3,
      "propertyCount": 42,
      "entityCount": 120,
      "linkCount": 5,
      "createTime": "2026-12-01 09:00:00",
      "updateTime": "2026-12-08 10:30:00"
    },
    {
      "iconUrl": "https://example.com/icon/demo.png",
      "displayName": "演示空间",
      "apiName": "demo_space",
      "description": "",
      "spaceId": 2,
      "type": 0,
      "username": "admin",
      "ontologyCount": 2,
      "actionCount": 1,
      "propertyCount": 16,
      "entityCount": 30,
      "linkCount": 1,
      "createTime": "2026-12-02 09:00:00",
      "updateTime": "2026-12-10 14:20:00"
    }
  ]
}
```

### 3.2 角色下拉：`GET /ontology/admin/roles`

`roleType` 可选，不传返回全部；传 `USER` 或 `OPENAPI`。

- 新增「界面用户」时请求 `?roleType=USER`；
- 新增「openApi 用户」时请求 `?roleType=OPENAPI`；
- 空间与角色行里的角色下拉，**排除 `PLATFORM_ADMIN`**（它是全局角色，不需要选空间，不能在空间权限接口里绑定）。

> 每个角色还会带 `permissions`（全部 12 个权限的展示项与 `selected` 状态），下面示例为简洁省略该字段，完整结构见 4.2。

响应示例：

```json
{
  "code": 200,
  "message": "SUCCESS",
  "data": [
    {
      "id": 1,
      "roleCode": "PLATFORM_ADMIN",
      "roleName": "平台管理员",
      "roleType": "USER",
      "isBuiltin": true,
      "permissionCodes": ["SPACE_WRITE", "OBJECT_WRITE", "RELATION_WRITE", "FUNCTION_WRITE", "ACTION_WRITE", "SCHEDULE_WRITE"],
      "createTime": "2026-12-01 09:00:00",
      "updateTime": "2026-12-01 09:00:00"
    },
    {
      "id": 3,
      "roleCode": "SPACE_EDITOR",
      "roleName": "空间写角色",
      "roleType": "USER",
      "isBuiltin": true,
      "permissionCodes": ["SPACE_WRITE", "OBJECT_WRITE", "RELATION_WRITE", "FUNCTION_WRITE", "ACTION_WRITE", "SCHEDULE_WRITE"],
      "createTime": "2026-12-01 09:00:00",
      "updateTime": "2026-12-01 09:00:00"
    },
    {
      "id": 7,
      "roleCode": "ANALYST_01",
      "roleName": "分析员",
      "roleType": "USER",
      "isBuiltin": false,
      "permissionCodes": ["SPACE_READ", "OBJECT_WRITE", "RELATION_WRITE", "FUNCTION_READ", "ACTION_READ", "ACTION_WRITE", "SCHEDULE_READ"],
      "createTime": "2026-12-21 15:00:00",
      "updateTime": "2026-12-22 09:30:00"
    }
  ]
}
```

### 3.3 用户列表：`GET /ontology/admin/users?username=&userType=`

`username` 可选，按用户名模糊匹配；按用户 ID 倒序返回。
`userType` 可选，可选值为OPENAPI_USER【openApi用户】SYSTEM_USER【界面用户】。

响应 `data` 为用户数组：

```json
{
  "code": 200,
  "message": "SUCCESS",
  "data": [
    {
      "id": 2,
      "username": "operator-a",
      "userType": "SYSTEM_USER",
      "picture": "",
      "spaceRoles": [
        {
          "id": 11,
          "spaceId": 1,
          "spaceDisplayName": "xxx战场",
          "roleId": 3,
          "roleCode": "SPACE_EDITOR",
          "roleName": "空间写角色",
          "grantedBy": 1,
          "createTime": "2026-12-08 10:30:00"
        }
      ],
      "createTime": "2026-12-08 10:30:00",
      "updateTime": "2026-12-08 10:30:00"
    },
    {
      "id": 3,
      "username": "openapi_a1b2c3d4e5f6",
      "userType": "OPENAPI_USER",
      "openapiKey": "fk_9f3a7c1e5b2d4a6f8c0e2b4d6f8a1c3e5b7d9f0a1c2e3b4d",
      "picture": "",
      "spaceRoles": [
        {
          "id": 12,
          "spaceId": 1,
          "spaceDisplayName": "xxx战场",
          "roleId": 6,
          "roleCode": "SPACE_ALL_WRITE",
          "roleName": "OpenAPI 空间写角色",
          "grantedBy": 1,
          "createTime": "2026-12-02 09:15:00"
        }
      ],
      "createTime": "2026-12-02 09:15:00",
      "updateTime": "2026-12-02 09:15:00"
    },
    {
      "id": 1,
      "username": "admin",
      "userType": "SYSTEM_USER",
      "picture": "",
      "spaceRoles": [
        {
          "id": 1,
          "spaceId": null,
          "spaceDisplayName": null,
          "roleId": 1,
          "roleCode": "PLATFORM_ADMIN",
          "roleName": "平台管理员",
          "grantedBy": null,
          "createTime": "2026-12-01 08:00:00"
        }
      ],
      "createTime": "2026-12-01 08:00:00",
      "updateTime": "2026-12-01 08:00:00"
    }
  ]
}
```

表格列取值：

- **用户名**：`username`
- **apiKey**：`openapiKey`，只有 `OPENAPI_USER` 有；`SYSTEM_USER` 为空，显示 `-`
- **用户类型**：`SYSTEM_USER` -> `界面用户`，`OPENAPI_USER` -> `openApi用户`
- **空间角色**：遍历 `spaceRoles`，`spaceId` 为空时显示 `roleName`（如平台管理员），否则显示 `spaceDisplayName / roleName`；多个用逗号或换行拼接
- **创建时间**：`createTime`，前端格式化为 `yyyy-MM-dd HH:mm` 举例
- **操作**：编辑、删除

### 3.4 新增用户：`POST /ontology/admin/users`

**界面用户（SYSTEM_USER）请求：**

```json
{
  "username": "operator-a",
  "password": "Passw0rd!",
  "userType": "SYSTEM_USER",
  "picture": "",
  "spaceRoles": [
    { "spaceId": 1, "roleCode": "SPACE_EDITOR" },
    { "spaceId": 2, "roleCode": "SPACE_VIEWER" }
  ]
}
```

**openApi 用户（OPENAPI_USER）请求：**

```json
{
  "userType": "OPENAPI_USER",
  "picture": "",
  "spaceRoles": [
    { "spaceId": 1, "roleCode": "SPACE_ALL_WRITE" },
    { "spaceId": 2, "roleCode": "SPACE_ALL_READ" }
  ]
}
```

字段说明：

| 字段                    | 必填         | 说明                                                                                      |
| ----------------------- | ------------ | ----------------------------------------------------------------------------------------- |
| `username`              | 界面用户必填 | openApi 用户可不传，后端自动生成 `openapi_` + 12 位十六进制用户名；传了则按传入值校验唯一 |
| `password`              | 界面用户必填 | openApi 用户不传，不需要密码                                                              |
| `userType`              | 否           | `SYSTEM_USER`（默认）/ `OPENAPI_USER`                                                     |
| `picture`               | 否           | 头像                                                                                      |
| `spaceRoles`            | 否           | 空间角色绑定数组，可绑定多个不同空间                                                      |
| `spaceRoles[].spaceId`  | 普通角色必填 | 全局角色 `PLATFORM_ADMIN` 可不传                                                          |
| `spaceRoles[].roleCode` | 是           | 角色编码；类型必须与用户类型匹配                                                          |

**响应（`data` 为创建后的用户，openApi 用户的 `openapiKey` 只在此时生成并明文返回）：**

```json
{
  "code": 200,
  "message": "SUCCESS",
  "data": {
    "id": 3,
    "username": "openapi_a1b2c3d4e5f6",
    "userType": "OPENAPI_USER",
    "openapiKey": "fk_9f3a7c1e5b2d4a6f8c0e2b4d6f8a1c3e5b7d9f0a1c2e3b4d",
    "picture": "",
    "spaceRoles": [
      {
        "id": 12,
        "spaceId": 1,
        "spaceDisplayName": "xxx战场",
        "roleId": 6,
        "roleCode": "SPACE_ALL_WRITE",
        "roleName": "OpenAPI 空间写角色",
        "grantedBy": 1,
        "createTime": "2026-12-22 10:00:00"
      },
      {
        "id": 13,
        "spaceId": 2,
        "spaceDisplayName": "演示空间",
        "roleId": 5,
        "roleCode": "SPACE_ALL_READ",
        "roleName": "OpenAPI 空间读角色",
        "grantedBy": 1,
        "createTime": "2026-12-22 10:00:00"
      }
    ],
    "createTime": "2026-12-22 10:00:00",
    "updateTime": "2026-12-22 10:00:00"
  }
}
```

校验与报错：

- 用户名重复：409 `用户名已存在`
- 界面用户用户名为空：400 `系统用户必须设置用户名`
- 界面用户密码为空：400 `系统用户必须设置密码`
- 用户类型非法：400 `用户类型只能是 SYSTEM_USER 或 OPENAPI_USER`
- 角色类型与用户类型不匹配：400 `用户类型与角色类型不匹配`
- 同一用户绑定同一空间两次：400 `同一用户在同一空间只能绑定一个角色`
- 空间不存在：400 `空间不存在: {spaceId}`
- `PLATFORM_ADMIN` 绑定两次：400 `平台管理员只能绑定一次`

### 3.5 编辑用户：`PUT /ontology/admin/users/{userId}`

只能改头像与空间角色，不能改用户名、用户类型、密码。

```json
{
  "picture": "https://example.com/avatar/operator-a.png",
  "spaceRoles": [
    { "spaceId": 1, "roleCode": "SPACE_VIEWER" },
    { "spaceId": 2, "roleCode": "SPACE_EDITOR" }
  ]
}
```

- `spaceRoles` 传 `null` 或不传：不修改任何空间角色；
- `spaceRoles` 传 `[]`：清空该用户全部空间角色绑定；
- 传数组：**整体替换**原有绑定（例如原来在空间 1、2，传了空间 1、2 就按本次提交覆盖）；
- 若编辑弹窗里有密码输入且用户填了新密码，另调 3.7 重置密码接口；
- 不能移除最后一个平台管理员：400 `不能移除最后一个平台管理员`。

成功响应：`{"code":200,"message":"SUCCESS"}`

### 3.6 删除用户：`DELETE /ontology/admin/users/{userId}`

成功响应：`{"code":200,"message":"SUCCESS"}`

- 不能删除当前登录用户：400 `不能删除当前登录用户`
- 不能删除最后一个平台管理员：400 `不能删除最后一个平台管理员`
- 用户不存在：404 `用户不存在`

### 3.7 重置密码：`PUT /ontology/admin/users/{userId}/password`

```json
{
  "password": "NewPassw0rd!"
}
```

- 仅 `SYSTEM_USER` 可用；对 `OPENAPI_USER` 调用返回 400 `OpenAPI 用户无需设置密码`。
- 用户不存在：404 `用户不存在`。
- 成功响应：`{"code":200,"message":"SUCCESS"}`

---

## 4. 角色管理页

### 4.1 权限定义列表：`GET /ontology/admin/permissions`

返回全部 12 个权限定义，前端按 `resourceType` 分列、按 `operation` 渲染读/写开关，按 `sortOrder` 排序。

单条完整字段示例：

```json
{
  "code": 200,
  "message": "SUCCESS",
  "data": [
    {
      "id": 9,
      "permissionCode": "ACTION_READ",
      "permissionName": "行为读",
      "resourceType": "ACTION",
      "operation": "READ",
      "sortOrder": 90
    },
    {
      "id": 10,
      "permissionCode": "ACTION_WRITE",
      "permissionName": "行为写",
      "resourceType": "ACTION",
      "operation": "WRITE",
      "requiredPermissionCodes": "OBJECT_WRITE,RELATION_WRITE",
      "sortOrder": 100
    },
    {
      "id": 3,
      "permissionCode": "OBJECT_READ",
      "permissionName": "对象读",
      "resourceType": "OBJECT",
      "operation": "READ",
      "exclusiveGroup": "OBJECT_ACCESS",
      "sortOrder": 30
    }
  ]
}
```

- `exclusiveGroup` 仅对象读写有值（`OBJECT_ACCESS`），同一分组只能选一个；
- `requiredPermissionCodes` 逗号分隔，仅 `ACTION_WRITE` 有值（`OBJECT_WRITE,RELATION_WRITE`）；
- 为 `null` 的字段不会返回。

### 4.2 角色列表：`GET /ontology/admin/roles?roleType=&roleName=`

`roleType` 可选：`USER` / `OPENAPI`，不传返回全部（含预置和自定义）。
`roleName` 可选 角色名称，不传返回全部

每个角色除了 `permissionCodes`，还返回 `permissions` 数组：**固定包含全部 12 个权限**，按 `sortOrder` 排好，每项带 `selected` 点亮状态。前端不需要再单独查权限列表接口，直接遍历角色的 `permissions` 渲染六组读写开关即可。

```json
{
  "code": 200,
  "message": "SUCCESS",
  "data": [
    {
      "id": 2,
      "roleCode": "SPACE_VIEWER",
      "roleName": "空间读角色",
      "roleType": "USER",
      "isBuiltin": true,
      "permissionCodes": ["SPACE_READ", "OBJECT_READ", "RELATION_READ", "FUNCTION_READ", "ACTION_READ", "SCHEDULE_READ"],
      "permissions": [
        {
          "permissionCode": "SPACE_READ",
          "permissionName": "空间读",
          "resourceType": "SPACE",
          "resourceName": "空间",
          "operation": "READ",
          "operationName": "读",
          "sortOrder": 10,
          "selected": true
        },
        {
          "permissionCode": "SPACE_WRITE",
          "permissionName": "空间写",
          "resourceType": "SPACE",
          "resourceName": "空间",
          "operation": "WRITE",
          "operationName": "写",
          "sortOrder": 20,
          "selected": false
        },
        {
          "permissionCode": "OBJECT_READ",
          "permissionName": "对象读",
          "resourceType": "OBJECT",
          "resourceName": "对象",
          "operation": "READ",
          "operationName": "读",
          "exclusiveGroup": "OBJECT_ACCESS",
          "sortOrder": 30,
          "selected": true
        },
        {
          "permissionCode": "OBJECT_WRITE",
          "permissionName": "对象写",
          "resourceType": "OBJECT",
          "resourceName": "对象",
          "operation": "WRITE",
          "operationName": "写",
          "exclusiveGroup": "OBJECT_ACCESS",
          "sortOrder": 40,
          "selected": false
        },
        {
          "permissionCode": "RELATION_READ",
          "permissionName": "关系读",
          "resourceType": "RELATION",
          "resourceName": "关系",
          "operation": "READ",
          "operationName": "读",
          "sortOrder": 50,
          "selected": true
        },
        {
          "permissionCode": "RELATION_WRITE",
          "permissionName": "关系写",
          "resourceType": "RELATION",
          "resourceName": "关系",
          "operation": "WRITE",
          "operationName": "写",
          "sortOrder": 60,
          "selected": false
        },
        {
          "permissionCode": "FUNCTION_READ",
          "permissionName": "函数读",
          "resourceType": "FUNCTION",
          "resourceName": "函数",
          "operation": "READ",
          "operationName": "读",
          "sortOrder": 70,
          "selected": true
        },
        {
          "permissionCode": "FUNCTION_WRITE",
          "permissionName": "函数写",
          "resourceType": "FUNCTION",
          "resourceName": "函数",
          "operation": "WRITE",
          "operationName": "写",
          "sortOrder": 80,
          "selected": false
        },
        {
          "permissionCode": "ACTION_READ",
          "permissionName": "行为读",
          "resourceType": "ACTION",
          "resourceName": "行为",
          "operation": "READ",
          "operationName": "读",
          "sortOrder": 90,
          "selected": true
        },
        {
          "permissionCode": "ACTION_WRITE",
          "permissionName": "行为写",
          "resourceType": "ACTION",
          "resourceName": "行为",
          "operation": "WRITE",
          "operationName": "写",
          "requiredPermissionCodes": "OBJECT_WRITE,RELATION_WRITE",
          "sortOrder": 100,
          "selected": false
        },
        {
          "permissionCode": "SCHEDULE_READ",
          "permissionName": "调度读",
          "resourceType": "SCHEDULE",
          "resourceName": "行为调度",
          "operation": "READ",
          "operationName": "读",
          "sortOrder": 110,
          "selected": true
        },
        {
          "permissionCode": "SCHEDULE_WRITE",
          "permissionName": "调度写",
          "resourceType": "SCHEDULE",
          "resourceName": "行为调度",
          "operation": "WRITE",
          "operationName": "写",
          "sortOrder": 120,
          "selected": false
        }
      ],
      "createTime": "2026-12-01 09:00:00",
      "updateTime": "2026-12-01 09:00:00"
    }
  ]
}
```

前端渲染规则：

- 按 `resourceType` 分组为列（`SPACE/OBJECT/RELATION/FUNCTION/ACTION/SCHEDULE` 对应 `resourceName` 六列）；
- 列内按 `operation` 排「读」「写」，`selected=true` 点亮对应按钮；
- `exclusiveGroup` 有值且相同的权限属于同一互斥组（目前只有 `OBJECT_READ`/`OBJECT_WRITE` 同为 `OBJECT_ACCESS`），只能点亮一个；
- `requiredPermissionCodes` 表示勾选该权限必须同时勾选的前置编码（目前只有 `ACTION_WRITE` 依赖 `OBJECT_WRITE,RELATION_WRITE`）。

列表列取值：

- **角色名称**：`roleName`
- **类型**：`USER` -> `界面用户角色`，`OPENAPI` -> `openApi用户角色`
- **标识**：`isBuiltin == true` -> `预置`，否则 `自定义`
- **6 列读写开关**：直接从 `permissions[].selected` 点亮；`exclusiveGroup`、`requiredPermissionCodes` 用于联动约束
- **操作**：仅 `isBuiltin == false` 显示「编辑」「删除」；预置角色不显示

### 4.3 新建角色：`POST /ontology/admin/roles`

```json
{
  "roleCode": "ANALYST_01",
  "roleName": "分析员",
  "roleType": "USER",
  "permissionCodes": []
}
```

字段说明：

| 字段              | 必填 | 说明                                                              |
| ----------------- | ---- | ----------------------------------------------------------------- |
| `roleCode`        | 是   | 大写字母开头，只能含大写字母、数字、下划线，总长度 2~64；全局唯一 |
| `roleName`        | 是   | 角色名称                                                          |
| `roleType`        | 否   | 默认 `USER`；**只能是 `USER`**，OpenAPI 角色不能新建              |
| `permissionCodes` | 否   | 权限编码数组，可为空,数组可选值为                                 |

    "SPACE_READ",
    "SPACE_WRITE",
    "OBJECT_READ",
    "OBJECT_WRITE",
    "RELATION_READ",
    "RELATION_WRITE",
    "FUNCTION_READ",
    "FUNCTION_WRITE",
    "ACTION_READ",
    "ACTION_WRITE",
    "SCHEDULE_READ",
    "SCHEDULE_WRITE"

校验错误（HTTP 状态码 400 或 409，以状态码为准，`message` 可直接提示用户）：

- 角色编码格式不合法：400 `角色编码只能包含大写字母、数字和下划线`
- 角色编码重复：409 `角色编码已存在`
- 传 `roleType=OPENAPI`：400 `OpenAPI 角色只能使用预置的 SPACE_ALL_READ 或 SPACE_ALL_WRITE`
- 同时选 `OBJECT_READ` 和 `OBJECT_WRITE`：400 `权限互斥，不能同时选择: 对象读、对象写`
- 选 `ACTION_WRITE` 但缺少依赖：400 `权限 行为写 需要同时选择 OBJECT_WRITE`（或 `RELATION_WRITE`）
- 权限编码不存在：400 `权限不存在: XXX`

成功响应 `data` 为新角色 `RoleVO`（同 4.2 单条结构）。

### 4.4 编辑角色：`PUT /ontology/admin/roles/{id}`

```json
{
  "roleName": "分析员-改",
  "permissionCodes": ["SPACE_READ", "OBJECT_READ", "RELATION_READ", "FUNCTION_READ", "ACTION_READ", "SCHEDULE_READ"]
}
```

- 不可修改 `roleCode`、`roleType`、`isBuiltin`；
- `roleName` 必填；
- `permissionCodes` 传 `null` 或不传表示不改权限；传 `[]` 表示清空权限；传数组整体替换；
- 权限规则同 4.3（对象读写互斥、行为写依赖对象写+关系写）；
- 预置角色不可修改：400 `预置角色不可修改`；
- 角色不存在：404 `角色不存在`。

成功响应 `data` 为更新后的 `RoleVO`。

### 4.5 删除角色：`DELETE /ontology/admin/roles/{id}`

成功响应：`{"code":200,"message":"SUCCESS"}`

- 预置角色不可删除：400 `预置角色不可删除`
- 已被用户绑定：400 `角色已被用户使用，不能删除`
- 角色不存在：404 `角色不存在`

---

## 5. 空间权限接口

### 5.1 可管理空间列表：`GET /ontology/permission/spaces`

```json
{
  "code": 200,
  "message": "SUCCESS",
  "data": [
    {
      "spaceId": 1,
      "displayName": "xxx战场",
      "apiName": "battlefield_demo",
      "description": "红蓝对抗演示空间",
      "iconUrl": "https://example.com/icon/battlefield.png",
      "type": 0,
      "creatorUsername": "admin",
      "createTime": "2026-12-01 09:00:00",
      "updateTime": "2026-12-08 10:30:00"
    }
  ]
}
```

### 5.2 空间用户权限列表：`GET /ontology/permission/spaces/{spaceId}/users`

返回系统内全部用户，未绑定该空间的用户只有基础字段、`permissions` 为空数组：

```json
{
  "code": 200,
  "message": "SUCCESS",
  "data": [
    {
      "spaceId": 1,
      "userId": 2,
      "username": "operator-a",
      "userType": "SYSTEM_USER",
      "roleId": 3,
      "roleCode": "SPACE_EDITOR",
      "roleName": "空间写角色",
      "permissions": ["SPACE_WRITE", "OBJECT_WRITE", "RELATION_WRITE", "FUNCTION_WRITE", "ACTION_WRITE", "SCHEDULE_WRITE"],
      "grantedBy": 1,
      "createTime": "2026-12-08 10:30:00",
      "updateTime": "2026-12-08 10:30:00"
    },
    {
      "spaceId": 1,
      "userId": 4,
      "username": "viewer-b",
      "userType": "SYSTEM_USER",
      "permissions": []
    }
  ]
}
```

### 5.3 单个用户空间权限：`GET /ontology/permission/spaces/{spaceId}/users/{userId}`

返回结构同 5.2 的单个元素；用户不存在返回 404 `用户不存在`。

### 5.4 设置空间用户角色：`PUT /ontology/permission/spaces/{spaceId}/users/{userId}`

```json
{
  "roleCode": "SPACE_VIEWER"
}
```

- 已有绑定则改角色，没有则新增绑定；
- 角色不存在：400 `角色不存在`；
- 不能绑定 `PLATFORM_ADMIN`：400 `平台管理员不能在空间中绑定，请在用户管理中设置`；
- 角色类型与用户类型不匹配：400 `用户类型与角色类型不匹配`；
- 只有平台管理员能调整 `SPACE_ADMIN`（新增、改为、改走、删除）：非平台管理员操作返回 403 `空间管理员只能由平台管理员调整`；
- 不能把最后一个空间管理员改走：400 `空间至少需要保留一个空间管理员`；
- 非平台管理员且不是该空间 `SPACE_ADMIN`：403 `只有平台管理员或空间管理员可以管理空间权限`。

成功响应：`{"code":200,"message":"SUCCESS"}`

### 5.5 移除空间用户角色：`DELETE /ontology/permission/spaces/{spaceId}/users/{userId}`

- 用户本来没有该空间绑定：直接成功（幂等）；
- 移除的是 `SPACE_ADMIN`：仅平台管理员可做，且必须是最后一个以外的空间管理员，否则 403 / 400；
- 成功响应：`{"code":200,"message":"SUCCESS"}`

### 5.6 当前用户生效权限：`GET /ontology/permission/spaces/{spaceId}/my-permission`

当前用户在指定空间实际生效的权限，前端可用它控制菜单/按钮显隐（需要空间读权限或平台管理员）：

```json
{
  "code": 200,
  "message": "SUCCESS",
  "data": {
    "spaceId": 1,
    "userId": 2,
    "roleId": 3,
    "roleCode": "SPACE_EDITOR",
    "roleName": "空间写角色",
    "permissions": ["SPACE_WRITE", "OBJECT_WRITE", "RELATION_WRITE", "FUNCTION_WRITE", "ACTION_WRITE", "SCHEDULE_WRITE"],
    "space": { "read": true, "write": true },
    "object": { "read": true, "write": true },
    "relation": { "read": true, "write": true },
    "function": { "read": true, "write": true },
    "action": { "read": true, "write": true },
    "schedule": { "read": true, "write": true }
  }
}
```

- `read` / `write` 是最终判定标记：有写权限时 `read` 也为 `true`；
- 平台管理员调用时：`roleId` 不返回，`roleCode=PLATFORM_ADMIN`，`roleName=平台管理员`，`permissions` 为全部 12 个编码，六组 `read/write` 均为 `true`；
- 无空间访问权限：403 `无权访问指定空间`。

---

## 6. 与页面截图的对接注意项

1. **openApi 用户不需要填用户名**：切换 `openApi用户` 后只显示「空间与角色」即可，后端会自动生成唯一用户名并返回；`password` 仅界面用户需要，openApi 用户不要传。
2. **新建角色缺少角色编码**：截图弹窗只有角色名称和权限开关，后端 `roleCode` 必填（大写字母开头、2~64 位、全局唯一）。前端需要增加输入项，或按规则自动生成后提交。
3. **权限开关联动**：
   - 对象读/写互斥，不能同时选中；
   - 勾选 `ACTION_WRITE`（行为写）前必须先勾选 `OBJECT_WRITE`（对象写）和 `RELATION_WRITE`（关系写）；
   - 不处理联动直接提交，后端返回 400，错误 `message` 可直接提示用户。
4. **预置角色**：`isBuiltin=true` 行不显示「编辑」「删除」；就算调用接口也会被后端拒绝。OpenAPI 类型只能使用预置的 `SPACE_ALL_READ` / `SPACE_ALL_WRITE`。
5. **编辑用户的空间角色是整体替换**：弹窗打开时用 `spaceRoles` 回显，提交时为完整数组；不传 `spaceRoles` 才表示保持不变，传 `[]` 会清空全部绑定。
6. **空间管理员特殊限制**：空间权限接口中，`SPACE_ADMIN` 的授予/收回只有平台管理员能做，且每个空间至少保留一个空间管理员；普通空间管理员只能调整其他角色。
7. **Owner 概念**：不再有独立 Owner 接口，Owner 即绑定 `SPACE_ADMIN` 角色的用户，通过用户管理或空间用户权限接口维护。
8. **时间字段**：权限相关 VO 的 `createTime` / `updateTime` 直接返回服务端日期序列化结果，前端展示时请做统一格式化（截图格式 `yyyy-MM-dd HH:mm`）。
