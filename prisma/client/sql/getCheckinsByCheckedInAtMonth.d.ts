import * as $runtime from "../runtime/library"

/**
 * @param clientId
 */
export const getCheckinsByCheckedInAtMonth: (clientId: string) => $runtime.TypedSql<getCheckinsByCheckedInAtMonth.Parameters, getCheckinsByCheckedInAtMonth.Result>

export namespace getCheckinsByCheckedInAtMonth {
  export type Parameters = [clientId: string]
  export type Result = {
    month: Date | null
    total_checkins: number | null
    fill: string | null
  }
}
