## 需求描述

在系统左侧菜单右下角 智能管理助手上边添加一个按钮图标，点击图标调出智能对话框用于通过对话方式调用系统的功能。技术使用DeepSeek Harness的 iframe 嵌入方式

可能需要的配置

# Your patch layer for this dsh profile, applied after every bundle layer:

# a top-level YAML array of loader patch entries (id-targeted config

# overrides, disables, and insert lists; `!!js` expressions allowed).

- id: agent-default-model
  name: "@deepseek-ai/dsh-agent-default-model"
  config:
  provider: deepseek-account
  model: deepseek-flash
  reasoningEffort: high
- id: ui-settings-account
  name: "@deepseek-ai/dsh-client-ui-settings-account"
  config:
  version: 1
  step: done
  purpose: both
  process: detailed
  completion: completed
  usage: detailed
  developerTools: true
- id: ui-chat
  name: "@deepseek-ai/dsh-client-ui-chat"
  config:
  transcriptView: detailed
  performanceUsage: detailed
- id: ui-settings
  name: "@deepseek-ai/dsh-client-ui-settings"
  config:
  enabled: true
- id: mcp-manager
  name: "@deepseek-ai/dsh-mcp-manager"
  config:
  servers:
  internal:
  transport: streamable-http
  url: http://172.16.18.58:37002/ontology/mcp?token=foundry-mcp-internal-token-2026

评估该需求实现工作量以及可用性
