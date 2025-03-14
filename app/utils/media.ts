import RecordRTC from 'recordrtc'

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

export function getAudioWavRecorder(stream: MediaStream) {
	return new RecordRTC(stream, {
		type: 'audio',
		mimeType: 'audio/wav',
		recorderType: RecordRTC.StereoAudioRecorder,
		numberOfAudioChannels: 1,
		desiredSampRate: 16000,
		disableLogs: true,
	})
}
