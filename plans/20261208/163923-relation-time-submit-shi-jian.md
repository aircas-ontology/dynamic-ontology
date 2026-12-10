# 实体关系多时间段与提交 Plan

## 需求与核心实现

用户已确认：弹窗增加可增删的多组日期时间范围，格式为 YYYY-MM-DD HH:mm:ss。校验关系、两端实体、时间完整性及先后顺序，保留原始 key；status 固定 ENABLE。无时间段时省略 visibilityWindows。

调用 DOMAIN_CONFIG.ONTOLOGYMANAGE_URL + /ontology/entity/update_relation，PUT JSON 请求体，业务成功码按 200 判断。提交防重复，提交期间禁用编辑及关闭，错误保留表单，成功关闭并刷新关系。实例切换或卸载使旧响应失效。

## 文件范围

- 新增 src/apis/ontologyEntityRelationApi.ts、src/types/apis/ontologyEntityRelationType.ts，并更新公共出口。
- 新增页面 composables/useSubmitEntityRelation.ts，修改 ObjectProfileAddRelationDialog.vue 和父组件 ObjectProfileEntityDetail.vue。
- 更新 tests/add-entity-relation.test.mjs，新增本 Plan。
- 无删除文件，无依赖变化，不修改 API 文档。文档无响应示例，用户确认不生成 Mock，响应 data 使用 unknown。

## 验证

TDD 覆盖 API 方法路径和请求体、必填校验（包括 0/false）、多段时间和边界、重复提交、失败重试、过期响应及卸载。执行 npm test、test:coverage、类型规范、类型检查、临时构建、限定文件格式检查及 diff 检查。记录全局已有失败。浏览器工具不可用时明确报告视觉验收缺口，人工验收待用户完成。
