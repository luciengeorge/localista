export async function getDeviceMediaStream({
	mobile = false,
	video = true,
	audio = true,
}: {
	mobile?: boolean
	video?: boolean
	audio?: boolean
}) {
	return await navigator.mediaDevices.getUserMedia({
		video: video
			? mobile
				? {
						facingMode: {
							exact: 'environment',
						},
					}
				: true
			: false,
		audio,
	})
}
