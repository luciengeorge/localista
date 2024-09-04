import * as build from '@remix-run/dev/server-build'
import {createRequestHandler} from '@vercel/remix/server'
import crypto from 'crypto'

export default createRequestHandler({
	build,
	mode: process.env.NODE_ENV,
	getLoadContext() {
		return {
			nodeLoadContext: true,
			nonce: crypto.randomBytes(16).toString('hex'),
		}
	},
})
