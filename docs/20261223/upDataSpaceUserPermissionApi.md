# 更新空间用户权限

## 接口信息

- **请求方法**：`PUT`
- **请求路径**：`/ontology/permission/spaces/{spaceId}/users/{userId}`
- **相关模型**：`SpacePermissionUpdateParam`、`RestResultObject`

## 请求参数

| 参数名    | 位置 | 类型              | 必填 | 说明    |
| --------- | ---- | ----------------- | ---- | ------- |
| `spaceId` | path | `integer / int32` | 是   | 空间 ID |
| `userId`  | path | `integer / int32` | 是   | 用户 ID |

## 请求体

请求体为 JSON 对象。

| 字段名     | 类型     | 必填 | 说明     |
| ---------- | -------- | ---- | -------- |
| `roleCode` | `string` | 是   | 角色编码 |

### 请求示例

```http
PUT /ontology/permission/spaces/1/users/2
Content-Type: application/json

{
  "roleCode": "SPACE_VIEWER"
}
```

## 响应结构

成功响应状态码为 `200`。

```json
{
  "code": 0,
  "message": "",
  "data": {}
}
```
