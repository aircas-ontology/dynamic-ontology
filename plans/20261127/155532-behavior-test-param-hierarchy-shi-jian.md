# 应用行为入出参对齐脚本测试层级

## 需求理解

应用行为测试弹框与详情的入/出参按脚本函数测试同款层级展示：`paramName（paramType）`、List 分组嵌套子字段；结构来自 `functionParams.fields`。

## 修改范围

- 新增 `BehaviorApplicationParamTree.vue`
- 修改 `BehaviorParameterConfig`、`useBehaviorParameters`、`BehaviorDetailDrawer`
- 修改 mock `action.info.get.json`
- 补充测试

## 新增、修改和删除文件

见已确认 Plan。

## 核心实现方式

1. 层级树组件对齐脚本测试视觉；叶子用 slot 挂 EXTERNAL/PROPERTY/FIXED
2. 暴露 input/outputParamTree；详情只读
3. mock 补 fields

## 新增依赖及必要性

无。

## 验证方式

相关测试、format、type-check、build:verify。
