/** apiName 建议所属类型，决定查重作用域。 */
export type ApiNameSuggestKind = "SPACE" | "META" | "PROPERTY" | "LINK_GROUP" | "FUNCTION" | "ACTION";

/** 分词来源。 */
export type ApiNameSuggestSegmentSource = "TERM" | "DICT" | "LITERAL" | "UNKNOWN";

/** 根据中文名称建议 apiName 的请求参数。 */
export interface ApiNameSuggestParam {
  /** 中文显示名称。 */
  displayName: string;
  /** apiName 所属类型。 */
  kind: ApiNameSuggestKind;
  /** 对象空间 ID；META / LINK_GROUP / FUNCTION / ACTION 时必传。 */
  spaceId?: number;
  /** 对象 uniqueIdentifier；PROPERTY 时必传。 */
  ontologyId?: string;
}

/** 分词与取词明细。 */
export interface ApiNameSuggestSegment {
  /** 中文片段。 */
  zh?: string;
  /** 英文译词；source 为 UNKNOWN 时为空。 */
  en?: string;
  /** 取值来源。 */
  source?: ApiNameSuggestSegmentSource;
}

/** apiName 自动生成结果。 */
export interface ApiNameSuggestVO {
  /** 建议的英文 apiName；无可翻译内容时为空字符串。 */
  apiName?: string;
  /** 是否因超过 63 个字符被截断。 */
  truncated?: boolean;
  /** 分词与取词明细。 */
  segments?: ApiNameSuggestSegment[];
}
