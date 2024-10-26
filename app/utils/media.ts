export async function getDeviceMediaStream({
	video = true,
	audio = true,
}: {
	video?: boolean
	audio?: boolean
}) {
	return await navigator.mediaDevices.getUserMedia({video, audio})
}
