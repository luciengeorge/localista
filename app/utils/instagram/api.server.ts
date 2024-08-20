import {type InstagramFields} from '../providers/instagram.server'

export class InstagramApi {
	private accessToken: string
	private baseUrl = 'https://graph.instagram.com/v20.0'

	constructor(accessToken: string) {
		this.accessToken = accessToken
	}

	async getUserInfo(fields: InstagramFields[] = ['user_id']) {
		const params = new URLSearchParams({
			fields: fields.join(','),
			access_token: this.accessToken,
		})
		const url = [`${this.baseUrl}/me`, params].join('?')
		const response = await fetch(url)
		return response.json()
	}
}
