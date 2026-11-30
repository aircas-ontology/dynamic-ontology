## 应用行为测试回显与执行需求修改

需求描述
应用行为的测试执行有三种模式，分别是对象模式-"OBJECT"，笛卡尔-"CARTESIAN", 分组-"GROUP",三种模式的表单展示和执行参数有一些区别。

先描述分组模式

开发数据参考：应用行为详情数据示例在actionInfo.json中，可能和之前的数据格式有一些区别。

1应用行为回显
首先修改一个点：
行为的入参和出参要展示出层级的结构，和脚本函数测试的参数展示类似。
参数结构信息在functionParams中，fields下为属性值。
参数的类型存放在mappingIns 对象下，需要拿functionParams下的paramId，paramName和
mappingIns下的functionParamId，parameterName进行匹配就能确认。

现在完善分组模式的表单和接口对接。
先在表单上方提供分组，对象和笛卡尔的选项，默认为分组模式。
分组模式介绍：
可以添加多组，添加一组即为添加一整套参数，包括入参和关系选择（如果有的话）
分组模式的应用行为执行传参参考docs\20261127\actionGroup.json中的格式（两组）
如果有疑问可以抛出

现在对接入参模式为对象的测试功能，对象模式不需要添加组，根据文档docs\20261127\api.md进行对接，需要注意一点是listReadRules参数有变化，结构如下
"listReadRules": {
"tracks.time": { "rowCount": 20, "orderByProperty": "create_time", "sort": "ASC" }
}

"tracks.time"为参数名注意保留完整对象属性路径，rowCount为填写的值，orderByProperty为子表的属性（可下拉选择），sort为下拉选项，目前只保留一个ASC选项即可。

listReadRules参数 三种模式均可传递，在需要选择子表数据行时传递，其他情况不需要展示该表单也不需要传递。
