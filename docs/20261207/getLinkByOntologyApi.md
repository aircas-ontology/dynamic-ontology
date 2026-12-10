# 根据对象 ID 查询关系（1 跳）

## 接口说明

- 请求方法：`GET`
- 请求路径：`/ontology/link/by_ontology`
- 响应模型：`RestResultListOntologyLinkInfoVO`
- 关联模型：`OntologyLinkInfoVO`
- 来源：用户提供的接口文档截图。

## 请求参数

| 参数名                   | 位置  | 类型   | 必填 | 说明                  |
| ------------------------ | ----- | ------ | ---- | --------------------- |
| ontologyUniqueIdentifier | query | string | 是   | 对象 uniqueIdentifier |

### 请求示例

以下为按参数说明整理的示例，参数值仅作演示。

## 响应结构

截图展示 HTTP `200 OK`，媒体类型为 `*/*`。

### RestResultListOntologyLinkInfoVO

| 字段    | 类型                 | 必填 | 说明               |
| ------- | -------------------- | ---- | ------------------ |
| code    | integer / int32      | 否   | 截图未提供字段说明 |
| message | string               | 否   | 截图未提供字段说明 |
| data    | OntologyLinkInfoVO[] | 否   | 对象关系数据列表   |

`data` 为数组，截图中的 `items` 表示数组元素的模型 `OntologyLinkInfoVO`，不是响应中的额外字段。

### OntologyLinkInfoVO

对象关系数据信息。

| 字段                         | 类型            | 必填 | 说明                                     |
| ---------------------------- | --------------- | ---- | ---------------------------------------- |
| uniqueIdentifier             | string          | 否   | link 唯一标识                            |
| name                         | string          | 否   | link 名称                                |
| ontologyUniqueIdentifierFrom | string          | 否   | 开始对象 unique identifier               |
| ontologyNameFrom             | string          | 否   | 开始对象名称                             |
| ontologyIconFrom             | string          | 否   | 开始对象 icon                            |
| ontologyUniqueIdentifierTo   | string          | 否   | 结束对象 ID                              |
| ontologyNameTo               | string          | 否   | 结束对象名称                             |
| ontologyIconTo               | string          | 否   | 截图原文为“开始对象 icon”，疑似说明笔误  |
| categoryId                   | integer / int32 | 否   | 关系分类 ID（ontology_link_category.id） |
| apiName                      | string          | 否   | 关系 API 名称                            |
| description                  | string          | 否   | 关系备注/描述                            |

## 待确认事项

- 截图未展示实际响应示例、业务状态码含义及错误响应，不据此推断业务成功码。
- `ontologyIconTo` 按字段名推测对应结束对象图标，但截图说明为“开始对象 icon”，需以后端契约确认结果为准。
- 认证要求、空结果的返回形式及其他约束未在截图中展示。

## 示例数据

{
"code": 200,
"data": [
{
"apiName": "commands",
"categoryId": 24,
"description": "指挥机构对模拟旅实施训练指挥。",
"name": "指挥",
"ontologyNameFrom": "指挥机构",
"ontologyNameTo": "导弹旅",
"ontologyUniqueIdentifierFrom": "da7d3a831b2647c2a81f789e82337852",
"ontologyUniqueIdentifierTo": "fdcf6563d61744a2b998280ca33b5224",
"uniqueIdentifier": "e8c6ce50a4ad48339e10f181544d0945"
},
{
"apiName": "contains_battalion",
"categoryId": 25,
"description": "模拟旅与发射营之间的编成关系。",
"name": "编成下辖",
"ontologyNameFrom": "导弹旅",
"ontologyNameTo": "发射营",
"ontologyUniqueIdentifierFrom": "fdcf6563d61744a2b998280ca33b5224",
"ontologyUniqueIdentifierTo": "1802ed35ef764b2aa3e6a123f7d2cd7f",
"uniqueIdentifier": "5ccc7bf030ed4ef881ffad9ec33d9ec4"
},
{
"apiName": "undertakes_mission",
"categoryId": 26,
"description": "模拟旅承担演训任务。",
"name": "承担任务",
"ontologyNameFrom": "导弹旅",
"ontologyNameTo": "演训任务",
"ontologyUniqueIdentifierFrom": "fdcf6563d61744a2b998280ca33b5224",
"ontologyUniqueIdentifierTo": "f11ae4b68287495aa75b5695f5759fce",
"uniqueIdentifier": "20b6c178b9704ca6ae672a64fcde8df4"
},
{
"apiName": "supports_brigade",
"categoryId": 27,
"description": "保障节点为模拟旅提供训练保障。",
"name": "提供保障",
"ontologyNameFrom": "保障节点",
"ontologyNameTo": "导弹旅",
"ontologyUniqueIdentifierFrom": "7c2e5e9546c34bc58c1b1908fef0d81e",
"ontologyUniqueIdentifierTo": "fdcf6563d61744a2b998280ca33b5224",
"uniqueIdentifier": "97401b83a504444ca194a1a46c632521"
}
],
"message": "SUCCESS"
}
