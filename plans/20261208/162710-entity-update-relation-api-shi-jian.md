# 更新实体关系接口文档 Plan

## 需求理解

根据截图整理更新实体关系接口。用户已更正并确认目标为 `docs/20261207/entityUpdateRelationApi.md`。

## 修改范围与文件

- 填写上述已有空文档，保留用户指定路径。
- 新增本 Plan，不删除文件，不修改删除关系文档或业务源码。

## 核心实现

记录 PUT `/entity/update_relation`、请求体字段、必填约束、VisibilityWindow 和状态枚举。主键保留 unknown，日期保留 string/date-time；响应仅记录截图提供的 RestResult 模型，不推断返回内容。示例明确标记为整理示例。

## 依赖

无新增依赖。

## 验证方式

对照截图核对字段、类型与必填性，限定两个 Markdown 文件格式化及检查，检查 git diff --check 和工作区状态。纯文档修改，不执行应用测试、类型检查、构建或浏览器验证；契约由人工最终验收。
