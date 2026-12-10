# 实体关系操作列增加编辑

## 需求理解

列表操作列增加「编辑」；弹窗回显关系信息；关系名称与源/目标实体只读；时间段可改；保存仍调用 `PUT /entity/update_relation`。

## 修改范围

行编辑种子、添加弹窗编辑模式、操作列按钮与测试。

## 新增、修改和删除文件

- 修改：`ontologyEntityRelationType.ts`、`ontologySpaceRelationType.ts`、`entityDetailData.ts`、`ObjectProfileEntityDetail.vue`、`ObjectProfileAddRelationDialog.vue`、相关 composables 与测试
- 新增：本 Plan
- 删除：无

## 核心实现方式

行数据附带编辑种子；复用添加弹窗进入编辑模式回填并锁定身份字段；ISO 时间窗口转为毫秒；提交仍走更新接口且 `status: ENABLE`。

## 新增依赖及必要性

无

## 验证方式

相关单元测试、`format:check`
