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
