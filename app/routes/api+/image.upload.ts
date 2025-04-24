import {data} from 'react-router'
import {requireUser} from '~/utils/auth/auth.server'
import {uploadToCloudflare} from '~/utils/providers/cloudflare.server'
import type {Route} from './+types/image.upload'

export async function action({request}: Route.ActionArgs) {
	await requireUser(request)
	const formData = await request.formData()
	const hasFile = formData.has('file')
	if (!hasFile) {
		return data({status: 'error', error: 'No file uploaded'} as const, {
			status: 400,
		})
	}
	const result = await uploadToCloudflare(formData)
	if (!result.success) {
		return data({status: 'error', error: 'Failed to upload image'} as const, {
			status: 500,
		})
	}
	const url = result.data.result?.variants[0]
	if (!url) {
		return data({status: 'error', error: 'Failed to upload image'} as const, {
			status: 500,
		})
	}
	return data({status: 'success', url} as const, {status: 200})
}
