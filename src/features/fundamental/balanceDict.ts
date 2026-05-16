export type BalanceFieldMeta = {
  /** 中文名称 */
  label: string;
  /** 口径/补充说明（可选） */
  desc?: string;
  /** 展示格式 */
  format?: "text" | "moneyYi" | "percent" | "number" | "code";
  /** 分组（用于详情分区展示） */
  group?:
    | "股票与市场标识"
    | "报告期与数据状态"
    | "资产类项目"
    | "负债类项目"
    | "所有者权益"
    | "比率类指标"
    | "银行/保险字段（通常为空）"
    | "未知比率";
};

export const BALANCE_FIELD_DICT: Record<string, BalanceFieldMeta> = {
  // 一、股票与市场标识
  MARKET: { label: "市场代码", desc: "如 cyb=创业板、szzb=深市主板等", format: "code", group: "股票与市场标识" },
  ORG_CODE: { label: "机构内部编码", format: "code", group: "股票与市场标识" },
  SECUCODE: { label: "证券完整代码", desc: "带交易所后缀，例如 300539.SZ", format: "text", group: "股票与市场标识" },
  SECURITY_CODE: { label: "证券代码", desc: "不带交易所后缀，例如 300539", format: "text", group: "股票与市场标识" },
  SECURITY_NAME_ABBR: { label: "证券简称", format: "text", group: "股票与市场标识" },
  TRADE_MARKET_CODE: { label: "交易市场内部编码", format: "code", group: "股票与市场标识" },
  SECURITY_TYPE_CODE: { label: "证券类型编码", desc: "通常指股票", format: "code", group: "股票与市场标识" },
  INDUSTRY_CODE: { label: "行业代码", format: "code", group: "股票与市场标识" },
  INDUSTRY_NAME: { label: "行业名称", format: "text", group: "股票与市场标识" },

  // 二、报告期与数据状态
  REPORT_DATE: { label: "报告期", desc: "报表所属期末日期", format: "text", group: "报告期与数据状态" },
  NOTICE_DATE: { label: "公告日期", desc: "披露日期", format: "text", group: "报告期与数据状态" },
  DATE_TYPE_CODE: { label: "日期类型", desc: "如 001 通常代表年报（口径以数据源为准）", format: "code", group: "报告期与数据状态" },
  REPORT_TYPE_CODE: { label: "报告类型", desc: "如 001 代表合并报表（口径以数据源为准）", format: "code", group: "报告期与数据状态" },
  DATA_STATE: { label: "数据状态", desc: "可能为已调整/最终版（口径以数据源为准）", format: "code", group: "报告期与数据状态" },

  // 三、资产类项目（单位：元）
  TOTAL_ASSETS: { label: "资产总计", desc: "公司全部资产规模", format: "moneyYi", group: "资产类项目" },
  MONETARYFUNDS: { label: "货币资金", format: "moneyYi", group: "资产类项目" },
  ACCOUNTS_RECE: { label: "应收账款", format: "moneyYi", group: "资产类项目" },
  INVENTORY: { label: "存货", format: "moneyYi", group: "资产类项目" },
  FIXED_ASSET: { label: "固定资产", format: "moneyYi", group: "资产类项目" },
  AVAILABLE_SALE_FINASSET: { label: "可供出售金融资产", format: "moneyYi", group: "资产类项目" },
  SETTLE_EXCESS_RESERVE: { label: "结算备付金", format: "moneyYi", group: "银行/保险字段（通常为空）" },
  CASH_DEPOSIT_PBC: { label: "存放中央银行款项", desc: "银行专用字段", format: "moneyYi", group: "银行/保险字段（通常为空）" },
  SELL_REPO_FINASSET: { label: "卖出回购金融资产", format: "moneyYi", group: "资产类项目" },
  AGENT_TRADE_SECURITY: { label: "代理买卖证券款", format: "moneyYi", group: "资产类项目" },
  LOAN_ADVANCE: { label: "贷款及垫款", desc: "银行专用字段", format: "moneyYi", group: "银行/保险字段（通常为空）" },
  LOAN_PBC: { label: "向央行借款", desc: "银行专用字段（在资产负债表中也可能出现）", format: "moneyYi", group: "银行/保险字段（通常为空）" },

  // 四、负债类项目（单位：元）
  TOTAL_LIABILITIES: { label: "负债总计", format: "moneyYi", group: "负债类项目" },
  ACCOUNTS_PAYABLE: { label: "应付账款", format: "moneyYi", group: "负债类项目" },
  SHORT_LOAN: { label: "短期借款", format: "moneyYi", group: "负债类项目" },
  BORROW_FUND: { label: "拆入资金", format: "moneyYi", group: "负债类项目" },
  ACCEPT_DEPOSIT: { label: "吸收存款", desc: "银行专用字段", format: "moneyYi", group: "银行/保险字段（通常为空）" },
  PREMIUM_RECE: { label: "应收保费", desc: "保险专用字段", format: "moneyYi", group: "银行/保险字段（通常为空）" },
  ADVANCE_PREMIUM: { label: "预收保费", desc: "保险专用字段", format: "moneyYi", group: "银行/保险字段（通常为空）" },
  ADVANCE_RECEIVABLES: { label: "预付款项", format: "moneyYi", group: "资产类项目" },

  // 五、所有者权益
  TOTAL_EQUITY: { label: "所有者权益合计", format: "moneyYi", group: "所有者权益" },

  // 六、比率类指标（%）
  CURRENT_RATIO: { label: "流动比率", desc: "衡量短期偿债能力（口径以数据源为准）", format: "percent", group: "比率类指标" },
  DEBT_ASSET_RATIO: { label: "资产负债率", desc: "总负债占总资产比例（口径以数据源为准）", format: "percent", group: "比率类指标" },
  TOTAL_ASSETS_RATIO: { label: "总资产比率", desc: "口径需核实", format: "percent", group: "比率类指标" },
  TOTAL_EQUITY_RATIO: { label: "所有者权益比率", desc: "口径需核实", format: "percent", group: "比率类指标" },
  TOTAL_LIAB_RATIO: { label: "总负债比率", desc: "口径需核实（出现负值时建议核对）", format: "percent", group: "比率类指标" },
  MONETARYFUNDS_RATIO: { label: "货币资金比率", desc: "口径需核实", format: "percent", group: "比率类指标" },
  ACCOUNTS_RECE_RATIO: { label: "应收账款比率", desc: "口径需核实", format: "percent", group: "比率类指标" },
  ACCOUNTS_PAYABLE_RATIO: { label: "应付账款比率", desc: "口径需核实", format: "percent", group: "比率类指标" },
  INVENTORY_RATIO: { label: "存货比率/变动", desc: "负值可能代表同比变动率（口径需核实）", format: "percent", group: "比率类指标" },

  // 未知比率（待补充）
  ASF_RATIO: { label: "未知比率（ASF）", desc: "口径待补充", format: "percent", group: "未知比率" },
  ATS_RATIO: { label: "未知比率（ATS）", desc: "口径待补充", format: "percent", group: "未知比率" },
  CDP_RATIO: { label: "未知比率（CDP）", desc: "口径待补充", format: "percent", group: "未知比率" },
  SER_RATIO: { label: "未知比率（SER）", desc: "口径待补充", format: "percent", group: "未知比率" },
  SRF_RATIO: { label: "未知比率（SRF）", desc: "口径待补充", format: "percent", group: "未知比率" },

  // 银行/保险字段比率（通常为空）
  LOAN_PBC_RATIO: { label: "向央行借款比率", desc: "银行专用字段", format: "percent", group: "银行/保险字段（通常为空）" },
  SHORT_LOAN_RATIO: { label: "短期借款比率", format: "percent", group: "比率类指标" },
  BORROW_FUND_RATIO: { label: "拆入资金比率", format: "percent", group: "比率类指标" },
  ACCEPT_DEPOSIT_RATIO: { label: "吸收存款比率", desc: "银行专用字段", format: "percent", group: "银行/保险字段（通常为空）" },
  LOAN_ADVANCE_RATIO: { label: "贷款及垫款比率", desc: "银行专用字段", format: "percent", group: "银行/保险字段（通常为空）" },
  PREMIUM_RECE_RATIO: { label: "应收保费比率", desc: "保险专用字段", format: "percent", group: "银行/保险字段（通常为空）" },
  ADVANCE_PREMIUM_RATIO: { label: "预收保费比率", desc: "保险专用字段", format: "percent", group: "银行/保险字段（通常为空）" },
  ADVANCE_RECEIVABLES_RATIO: { label: "预付款项比率", format: "percent", group: "比率类指标" },
};

