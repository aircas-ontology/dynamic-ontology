# 操作日志 Swagger 字段说明补充

## 1. 背景

操作日志相关接口已经可以正常返回数据，但 Knife4j 页面中请求参数和返回字段的“说明”显示为空，调用方无法直接从 Swagger 文档了解字段含义。

本次仅补充 OpenAPI/Swagger 描述，不改变日志查询、日志详情和日志存储逻辑。

## 2. 涉及接口

服务上下文路径为 `/ontology` 时，接口地址如下：

### 2.1 分页查询操作日志

```http
GET /ontology/admin/ontology-logs
```

### 2.2 查询操作日志详情

```http
GET /ontology/admin/ontology-logs/{id}
```

两个接口都要求管理员权限。

## 3. 分页查询参数

| 参数 | 类型 | 是否必填 | 说明 |
| --- | --- | --- | --- |
| `sourceType` | string | 否 | 日志来源类型：`WEB`、`MCP`、`OPENAPI` |
| `resourceType` | string | 否 | 资源类型，例如 `SPACE`、`OBJECT`、`ACTION` |
| `operationName` | string | 否 | 操作名称，支持模糊匹配 |
| `userId` | integer | 否 | 操作用户 ID |
| `username` | string | 否 | 操作用户名，支持模糊匹配 |
| `spaceId` | integer | 否 | 对象空间 ID |
| `status` | string | 否 | 操作状态：`SUCCESS` 成功、`FAIL` 失败、`DENIED` 拒绝 |
| `startTime` | date-time | 否 | 开始时间，包含该时间，格式为 `yyyy-MM-dd HH:mm:ss` |
| `endTime` | date-time | 否 | 结束时间，不包含该时间，格式为 `yyyy-MM-dd HH:mm:ss` |
| `pageNum` | integer | 否 | 页码，从 1 开始，默认值为 `1` |
| `pageSize` | integer | 否 | 每页条数，默认值为 `20`，最大值为 `100` |

查询结果按日志创建时间倒序返回。

## 4. 日志详情返回字段

分页列表和详情接口都返回 `OntologyLog` 对象，字段说明如下：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | string | 日志 ID |
| `sourceType` | string | 日志来源类型：`WEB`、`MCP`、`OPENAPI` |
| `resourceType` | string | 资源类型，例如 `SPACE`、`OBJECT`、`ACTION` |
| `operationName` | string | 操作名称，通常为 `类名#方法名` |
| `userId` | integer | 操作用户 ID |
| `username` | string | 操作用户名 |
| `operatorRole` | string | 操作用户角色 |
| `spaceId` | integer | 关联的对象空间 ID，没有空间关联时为空 |
| `requestId` | string | 请求追踪 ID |
| `requestUri` | string | 请求 URI |
| `requestParams` | string | 请求参数 JSON 字符串，敏感字段已脱敏 |
| `status` | string | 操作状态：`SUCCESS`、`FAIL`、`DENIED` |
| `message` | string | 失败或拒绝时的消息 |
| `durationMs` | integer | 请求耗时，单位为毫秒 |
| `clientIp` | string | 客户端 IP 地址 |
| `createTime` | date-time | 日志创建时间 |

## 5. 代码修改位置

- 查询接口参数和详情接口 `id` 的描述：
  [`OntologyLogController.java`](../ontology/ontology-server/src/main/java/com/aircas/ptr/foundry/ontology/controller/OntologyLogController.java)
- 日志详情返回对象字段描述：
  [`OntologyLog.java`](../ontology/ontology-server/src/main/java/com/aircas/ptr/foundry/ontology/model/po/OntologyLog.java)

## 6. 验证和部署说明

- 已执行 `git diff --check`，没有发现空白字符或补丁格式问题。
- Swagger/Knife4j 页面只有在服务重新打包并重启后才会显示新的描述。
- 项目要求使用 JDK 21 构建。当前开发环境的 JDK 不支持 Java 21，因此本地 Maven 编译未完成；部署打包时请使用 JDK 21。

