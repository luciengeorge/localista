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
