export type CashflowFieldMeta = {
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
    | "经营活动"
    | "投资活动"
    | "筹资活动"
    | "现金及等价物"
    | "比率类指标"
    | "银行/保险字段（通常为空）"
    | "未知比率";
};

export const CASHFLOW_FIELD_DICT: Record<string, CashflowFieldMeta> = {
  // 一、股票与市场标识
  MARKET: { label: "市场代码", desc: "如 cyb=创业板、szzb=深市主板等", format: "code", group: "股票与市场标识" },
  ORG_CODE: { label: "机构内部编码", format: "code", group: "股票与市场标识" },
  SECUCODE: { label: "证券完整代码", desc: "带交易所后缀，例如 300053.SZ", format: "text", group: "股票与市场标识" },
  SECURITY_CODE: { label: "证券代码", desc: "不带交易所后缀，例如 300053", format: "text", group: "股票与市场标识" },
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

  // 三、经营活动（单位：元）
  SALES_SERVICES: { label: "销售商品/提供劳务收到的现金", format: "moneyYi", group: "经营活动" },
  PAY_STAFF_CASH: { label: "支付给职工以及为职工支付的现金", format: "moneyYi", group: "经营活动" },
  NETCASH_OPERATE: { label: "经营活动产生的现金流量净额", format: "moneyYi", group: "经营活动" },

  // 四、投资活动（单位：元）
  RECEIVE_INVEST_INCOME: { label: "取得投资收益收到的现金", format: "moneyYi", group: "投资活动" },
  CONSTRUCT_LONG_ASSET: { label: "购建长期资产支付的现金", desc: "购建固定资产/无形资产/其他长期资产", format: "moneyYi", group: "投资活动" },
  INVEST_PAY_CASH: { label: "投资支付的现金", format: "moneyYi", group: "投资活动" },
  NETCASH_INVEST: { label: "投资活动产生的现金流量净额", format: "moneyYi", group: "投资活动" },

  // 五、筹资活动（单位：元）
  NETCASH_FINANCE: { label: "筹资活动产生的现金流量净额", format: "moneyYi", group: "筹资活动" },

  // 六、现金及等价物
  CCE_ADD: { label: "现金及现金等价物净增加额", format: "moneyYi", group: "现金及等价物" },
  BEGIN_CCE: { label: "期初现金及现金等价物余额", format: "moneyYi", group: "现金及等价物" },
  END_CCE: { label: "期末现金及现金等价物余额", format: "moneyYi", group: "现金及等价物" },

  // 七、银行/保险字段（通常为空）
  LOAN_ADVANCE_ADD: { label: "贷款及垫款净增加额", desc: "银行专用字段", format: "moneyYi", group: "银行/保险字段（通常为空）" },
  DEPOSIT_IOFI_OTHER: { label: "存放同业和其他金融机构款项", desc: "银行专用字段", format: "moneyYi", group: "银行/保险字段（通常为空）" },
  CUSTOMER_DEPOSIT_ADD: { label: "客户存款增加额", desc: "银行专用字段", format: "moneyYi", group: "银行/保险字段（通常为空）" },
  RECEIVE_ORIGIC_PREMIUM: { label: "收到原保险合同保费", desc: "保险专用字段", format: "moneyYi", group: "银行/保险字段（通常为空）" },
  PAY_ORIGIC_COMPENSATE: { label: "支付原保险合同赔付款项", desc: "保险专用字段", format: "moneyYi", group: "银行/保险字段（通常为空）" },
  RECEIVE_INTEREST_COMMISSION: { label: "收到利息及佣金", desc: "金融专用字段", format: "moneyYi", group: "银行/保险字段（通常为空）" },

  // 八、比率类指标（%）
  SALES_SERVICES_RATIO: { label: "销售收现比率", desc: "可能相对于营业收入/营收口径（需核实）", format: "percent", group: "比率类指标" },
  NETCASH_OPERATE_RATIO: { label: "经营活动净现金流比率", desc: "可能相对于营业收入或净利润（需核实）", format: "percent", group: "比率类指标" },
  NETCASH_INVEST_RATIO: { label: "投资活动净现金流比率", desc: "口径需核实", format: "percent", group: "比率类指标" },
  NETCASH_FINANCE_RATIO: { label: "筹资活动净现金流比率", desc: "口径需核实", format: "percent", group: "比率类指标" },
  CCE_ADD_RATIO: { label: "现金净增加额比率", desc: "可能相对于期初现金余额（需核实）", format: "percent", group: "比率类指标" },
  BEGIN_CCE_RATIO: { label: "期初现金比率", desc: "期初数据为空时通常为空", format: "percent", group: "比率类指标" },
  END_CCE_RATIO: { label: "期末现金比率", desc: "期末数据为空时通常为空", format: "percent", group: "比率类指标" },

  // 九、未知比率（待补充）
  RII_RATIO: { label: "未知比率（RII）", desc: "口径待补充", format: "percent", group: "未知比率" },
  PSC_RATIO: { label: "未知比率（PSC）", desc: "口径待补充", format: "percent", group: "未知比率" },
  CLA_RATIO: { label: "未知比率（CLA）", desc: "口径待补充", format: "percent", group: "未知比率" },
  CDA_RATIO: { label: "未知比率（CDA）", desc: "口径待补充", format: "percent", group: "未知比率" },
  DIO_RATIO: { label: "未知比率（DIO）", desc: "口径待补充", format: "percent", group: "未知比率" },
  IPC_RATIO: { label: "未知比率（IPC）", desc: "口径待补充", format: "percent", group: "未知比率" },
  LAA_RATIO: { label: "未知比率（LAA）", desc: "口径待补充", format: "percent", group: "未知比率" },
  POC_RATIO: { label: "未知比率（POC）", desc: "口径待补充", format: "percent", group: "未知比率" },
  ROP_RATIO: { label: "未知比率（ROP）", desc: "口径待补充", format: "percent", group: "未知比率" },
};

