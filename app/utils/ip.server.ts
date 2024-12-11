import ky from 'ky'
import {z} from 'zod'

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
	console.log({
		ipAddress,
		HTTP_FLY_CLIENT_IP: request.headers.get('HTTP_FLY_CLIENT_IP'),
		'X-Forwarded-For': request.headers.get('X-Forwarded-For'),
		FlyClientIP: request.headers.get('Fly-Client-IP'),
	})
	console.log(request)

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
