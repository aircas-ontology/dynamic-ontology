# 实体关系列表删除 Plan

## 需求与实现

用户已确认：列表右侧增加操作列和删除按钮，直接使用 /ontology/entity/link 返回的 linkUniqIdentifier、entityPrimaryKeyFrom、entityPrimaryKeyTo 作为 DELETE 请求体，不从名称或分类推导。使用 DOMAIN_CONFIG.ONTOLOGYMANAGE_URL + /ontology/entity/delete_relation，按 code 200 判断成功，不生成 Mock。

保留原始主键，缺参数时禁用删除。删除中防重复，失败保留行并提示，成功刷新当前实体关系，卸载或实例切换后忽略旧响应。

## 文件范围

- 修改 src/types/apis/postOntologyEntityLinksType.ts、ontologyEntityRelationType.ts 及 src/types/pages/ontologySpaceRelationType.ts、类型公共出口。
- 修改 src/apis/ontologyEntityRelationApi.ts 和 API 公共出口。
- 修改页面 utils/entityDetailData.ts，给关系行保留删除参数。
- 修改 ObjectProfileEntityDetail.vue 的列表列，新增私有 ObjectProfileDeleteRelationButton.vue 及 composables/useDeleteEntityRelation.ts。
- 新增 tests/delete-entity-relation.test.mjs 和本 Plan。
- 无删除文件、无依赖变化，不触碰用户已有文档内容。

## 验证

TDD 测试真实行映射、原始键、DELETE 配置、缺参数、重复请求、失败重试、成功刷新及失效响应。执行 npm test、test:coverage、类型规范、type-check、build:verify、限定文件格式检查与 git diff --check。全局已有失败独立报告。浏览器不可用时报告暗亮主题、焦点及实际交互验证缺口，人工验收待用户完成。
