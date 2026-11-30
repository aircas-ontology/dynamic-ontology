# Plan：补充 actionSlectApi.md 属性/关系筛选参数

## 需求理解

按截图为 `docs/20261123/actionSlectApi.md` 增加 `propertyIdentifiers`、`linkIdentifiers`，并同步标题、筛选语义、types/apis/请求示例。

## 修改范围

仅 `docs/20261123/actionSlectApi.md`。不改源码。

## 新增、修改和删除文件

| 操作 | 路径                              |
| ---- | --------------------------------- |
| 修改 | `docs/20261123/actionSlectApi.md` |

## 核心实现方式

- 输入参数表追加两字段
- 标题/描述改为四维筛选，并写明交集/命中规则
- types、apis、请求示例补齐对应参数

## 新增依赖及必要性

无。

## 验证方式

`npm run format:check -- docs/20261123/actionSlectApi.md`
