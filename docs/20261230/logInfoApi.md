# 接口名称

- 查询操作日志详情

## 编译位置

apis 与 types 文件名自行语义化命名

- apis：`src/apis/`
- types：`src/types/apis/`
- mocks：`src/mocks/`（如需）

## 接口描述

- 查询操作日志详情。
- 对应后端接口文档：`GET /admin/ontology-logs/{id}`。
- 相关模型：`RestResultOntologyLog`、`OntologyLog`。
- 来源：用户提供的接口文档截图，整理日期 2026-12-30。
- 请求参数通过 `path` 传递。
- OpenAPI 路径为 `/admin/ontology-logs/{id}`，服务前缀为 `/ontology`。项目请求路径使用加前缀后的完整路径。

## 接口 domain

- `DOMAIN_CONFIG.ONTOLOGYMANAGE_URL`

## 接口 uri

- `/ontology/admin/ontology-logs/{id}`

## 请求方式

- GET

## 输入参数

- 传参方式：以 **path parameters** 传递（非 request body）。

| 参数名 | 位置 | 类型   | 必填 | 说明 |
| ------ | ---- | ------ | ---- | ---- |
| `id`   | path | string | 是   | -    |

请求示例：

```http
GET /ontology/admin/ontology-logs/{id}
```

## 输出参数

响应模型：`RestResultOntologyLog`。截图未提供响应字段和成功/失败样例。

相关模型：`OntologyLog`。截图未提供该模型字段。

## 待确认事项

- `id` 的业务含义截图说明为 `-`，保持缺失。
- 响应结构、字段说明和响应样例截图未提供。
- 失败响应样例未提供。
