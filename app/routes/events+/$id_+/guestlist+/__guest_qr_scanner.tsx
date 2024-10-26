import {useEffect, useId, useState} from 'react'
import {
	Sheet,
	SheetContent,
	SheetHeader,
	SheetTitle,
} from '~/components/ui/sheet'
import {getDeviceMediaStream} from '~/utils/media'

export function GuestQRScanner({
	open,
	close,
}: {
	open: boolean
	close: () => void
}) {
	const id = useId().replaceAll(':', '')
	const [stream, setStream] = useState<MediaStream | null>(null)

	async function startVideoFeed() {
		await new Promise(res => setTimeout(res, 100))

		// ? useRef isnt working likely with the timing of <Sheet/> renders on dom
		const videoEl = document.getElementById(id) as HTMLVideoElement | null

		if (videoEl) {
			const deviceStream = await getDeviceMediaStream({audio: false})

			setStream(deviceStream)
			videoEl.srcObject = stream

			console.log(videoEl, stream)
		}
	}

	useEffect(() => {
		if (open && !stream) {
			console.log('starting feed')
			startVideoFeed()
		} else if (!open && stream) {
			console.log('stopping feed')
			stream.getTracks().forEach(track => track.stop())
			setStream(null)
		}
	}, [open, stream])

	return (
		<Sheet
			open={open}
			onOpenChange={open => {
				if (!open) {
					close()
				}
			}}
		>
			<SheetContent
				className="bg-white max-h-[80vh]"
				side={'bottom'}
				forceMount={true}
			>
				<SheetHeader className="flex items-center gap-x-2">
					<SheetTitle>Scan Guest Pass</SheetTitle>
				</SheetHeader>
				<video
					id={id}
					autoPlay
					playsInline
					className="w-[200px] h-auto aspect-square"
				></video>
			</SheetContent>
		</Sheet>
	)
}
