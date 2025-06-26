import {parseAcceptLanguage} from 'intl-parse-accept-language'
import ky from 'ky'
import {z} from 'zod'

export function isBotUserAgent(userAgent: string): boolean {
	const botPatterns = [
		'whatsapp',
		'facebookexternalhit',
		'twitterbot',
		'telegrambot',
		'discordbot',
		'slackbot',
		'linkedinbot',
		'skype',
		'googlebot',
		'bingbot',
		'yandexbot',
		'duckduckbot',
		'baiduspider',
		'applebot',
		'ia_archiver',
		'crawler',
		'spider',
		'bot/',
		'preview',
	]

	const ua = userAgent.toLowerCase()
	console.log('Request user agent:', ua)
	return botPatterns.some(pattern => ua.includes(pattern))
}

export function getLocaleFromRequest(req: Request) {
	const acceptLanguage = req.headers.get('accept-language')
	const locales = parseAcceptLanguage(acceptLanguage)
	const locale = locales[0] || 'en-US'

	return locale
}

export function getReferrerUrl(request: Request) {
	const referer = request.headers.get('Referer')

	if (!referer) {
		throw new Error('No referrer found')
	}

	const url = new URL(referer)
	const pathName = url.pathname
	const searchParams = url.searchParams
	return {
		url: `${pathName}?${searchParams.toString()}`,
		pathName,
		searchParams,
	}
}

const ResponseSchema = z.object({
	time_zone: z.object({
		id: z.string(),
		current_time: z.string().datetime(),
		gmt_offset: z.number(),
		code: z.string(),
		is_daylight_saving: z.boolean(),
	}),
})

export async function getClientTimezone(request: Request) {
	const ipAddress = (
		request.headers.get('Fly-Client-IP') ||
		request.headers.get('X-Forwarded-For')
	)?.split(',')[0]

	if (ipAddress) {
		const response = await ky
			.get(`http://api.ipstack.com/${ipAddress}`, {
				searchParams: {
					access_key: process.env.IPSTACK_API_KEY,
					fields: 'time_zone',
				},
			})
			.json<z.infer<typeof ResponseSchema>>()
			.catch(() => null)

		return response
	}

	return null
}
