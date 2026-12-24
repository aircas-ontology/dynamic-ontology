# 完善对象导出请求参数

根据截图更新 `docs/20260923/4.exportOntologyApi.md`，说明单个和多个对象的导出方式。同步接口名称、描述、查询参数表、请求示例和文档内的 TypeScript 类型及函数注释。

明确必填的 `uniqueIdentifier` 支持英文逗号分隔，选填的 `exportType` 和 `format` 分别默认为 `INSTANCE` 和 `JSON`，列出可选值及含义。

仅新增本计划，保留响应说明和业务源码，无文件删除或依赖变更。逐项核对截图、示例和类型，执行指定文件格式检查和 Git 差异检查。
