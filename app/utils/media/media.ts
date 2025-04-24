export const MAX_FILE_SIZE = 1024 * 1024 * 5 // 5MB

export async function imageValid(url: string) {
	try {
		const response = await fetch(url, {method: 'HEAD'})
		const contentType = response.headers.get('content-type')
		return response.ok && contentType?.startsWith('image/')
	} catch {
		return false
	}
}

export function sanitizeFilename(filename: string): string {
	return filename
		.replace(/[^a-zA-Z0-9._-]/g, '_')
		.replace(/\s+/g, '_')
		.toLowerCase()
}

export async function getDeviceMediaStream({
	frontFacing = false,
	video = true,
	audio = true,
}: {
	frontFacing?: boolean
	mobile?: boolean
	video?: boolean
	audio?: boolean
}) {
	return await navigator.mediaDevices.getUserMedia({
		video: video
			? {
					facingMode: frontFacing ? 'user' : 'environment',
				}
			: false,
		audio,
	})
}
