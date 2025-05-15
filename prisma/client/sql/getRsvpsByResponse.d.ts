import * as $runtime from "../runtime/library"
import { $DbEnums } from "./$DbEnums"

/**
 * @param clientId
 */
export const getRsvpsByResponse: (clientId: string) => $runtime.TypedSql<getRsvpsByResponse.Parameters, getRsvpsByResponse.Result>

export namespace getRsvpsByResponse {
  export type Parameters = [clientId: string]
  export type Result = {
    rsvp: $DbEnums.Rsvp
    count: number | null
    fill: string | null
  }
}
