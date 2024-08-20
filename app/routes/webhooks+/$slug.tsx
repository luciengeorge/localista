import {unstable_defineLoader as defineLoader} from '@remix-run/node'

export const loader = defineLoader(async ({request}) => {
	const searchParams = new URLSearchParams(request.url.split('?')[1])
	const challenge = searchParams.get('hub.challenge')
	return challenge ? parseInt(challenge, 10) : null
})
