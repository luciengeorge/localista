import QrScanner from 'qr-scanner'
import {useCallback, useEffect, useId, useRef} from 'react'
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle,
} from '~/components/ui/sheet'
import {getDeviceMediaStream} from '~/utils/media'
import {ScannerFrameIcon} from './icons/scanner_frame_icon'

export function GuestQRScanner({
	open,
	close,
	onScan,
}: {
	open: boolean
	close: () => void
	onScan: (scanData: string) => void
}) {
	const id = useId().replaceAll(':', '')

	const stream = useRef<MediaStream | null>(null)
	const qrScanner = useRef<QrScanner | null>(null)

	function disconnectQrScanner() {
		if (qrScanner.current) qrScanner.current.destroy()
	}

	function disconnectMediaStream() {
		if (stream.current)
			stream.current.getTracks().forEach(track => track.stop())
	}

	const startVideoFeed = useCallback(
		async function () {
			disconnectQrScanner()
			// ? given the mounting behaviour of <Sheet> contents the video element isnt...
			// ? ... mounted when this component renders, wait before getting it
			await new Promise(function (res) {
				setTimeout(res, 100)
			})

			const videoEl = document.getElementById(id) as HTMLVideoElement | null
			if (videoEl) {
				const isMobile = /Mobi|Android/i.test(navigator.userAgent)

				const deviceStream = await getDeviceMediaStream({
					mobile: isMobile,
					audio: false,
				})
				stream.current = deviceStream
				videoEl.srcObject = deviceStream

				const newScanner = new QrScanner(videoEl, (data: string) => {
					onScan(data)
					close()
				})
				newScanner.start()
				qrScanner.current = newScanner
			}
		},
		[id, onScan, close],
	)

	useEffect(() => {
		const streamObj = stream.current

		if (open && !streamObj) {
			startVideoFeed()
		} else if (!open && streamObj) {
			disconnectQrScanner()
			disconnectMediaStream()
			stream.current = null
		}
	}, [open, stream, startVideoFeed])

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
				forceMount
			>
				<SheetHeader className="flex items-center gap-x-2">
					<SheetTitle>Scan Guest Pass</SheetTitle>
					<SheetDescription>
						Scan QR code on a guest pass to check them in/out
					</SheetDescription>
				</SheetHeader>
				<div className="relative w-4/5 mt-4 mx-auto max-w-[300px] h-auto aspect-square rounded-3xl overflow-hidden">
					<ScannerFrameIcon className="absolute left-1/2 top-1/2 w-3/4 h-3/4 -translate-x-1/2 -translate-y-1/2 opacity-75 z-10 stroke-primary" />
					<video
						id={id}
						autoPlay
						playsInline
						className="w-full h-full object-cover animate-bg-pulse z-0"
					/>
				</div>
			</SheetContent>
		</Sheet>
	)
}
