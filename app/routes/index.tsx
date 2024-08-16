import {redirect} from '@remix-run/react'
import {requireUser} from '~/utils/auth.server.ts'

import {unstable_defineLoader as defineLoader} from '@remix-run/node'

export const loader = defineLoader(async ({request}) => {
	await requireUser(request)

	throw redirect('/events')
})
