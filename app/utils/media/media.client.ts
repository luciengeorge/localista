import RecordRTC from 'recordrtc'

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

export async function uploadImage(file: Blob) {
	const formData = new FormData()
	formData.append('file', file)
	const response = await fetch('/api/image/upload', {
		method: 'POST',
		body: formData,
	})
	const data = await response.json()
	return data.url as string | undefined
}
