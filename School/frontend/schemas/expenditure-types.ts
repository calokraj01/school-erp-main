export interface Expenditure {
  id: number
  reason: string
  amount: number
  date: string
  createdby?: string | null
  created_timestamp: string
}

export interface ExpenditureCreate {
  reason: string
  amount: number
  date: string
  createdby?: string | null
}

export interface ExpenditureUpdate {
  reason?: string
  amount?: number
  date?: string
}

export interface MonthlyExpenditureSummary {
  month: string
  total_amount: number
}
