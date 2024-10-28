import {useFetcher} from '@remix-run/react'
import QrScanner from 'qr-scanner'
import {useCallback, useEffect, useId, useRef, useState} from 'react'
import {useAuthenticityToken} from 'remix-utils/csrf/react'
import qrCodeScannerFrame from '~/assets/images/qr-code-scanner-frame.png'
import {
	Sheet,
	SheetContent,
	SheetHeader,
	SheetTitle,
} from '~/components/ui/sheet'
import {getDeviceMediaStream} from '~/utils/media'
import {type action} from './check-in'

export function GuestQRScanner({
	open,
	close,
	eventId,
}: {
	open: boolean
	close: () => void
	eventId: string
}) {
	const csrfToken = useAuthenticityToken()
	const checkInFetcher = useFetcher<typeof action>()
	const id = useId().replaceAll(':', '')
	const [stream, setStream] = useState<MediaStream | null>(null)
	const qrScanner = useRef<QrScanner | null>(null)
	const hasScanned = useRef(false)

	function processGuestIdScan(guestId: string | null) {
		const guestIdRegexp = /^c[0-9a-zA-Z]{24}$/ // ? Prisma cuid() regexp

		if (guestId && guestIdRegexp.test(guestId) && !hasScanned.current) {
			hasScanned.current = true
			const formData = new FormData()
			formData.append('eventId', eventId)
			formData.append('guestId', guestId)
			formData.append('csrf', csrfToken)
			checkInFetcher.submit(formData, {
				method: 'POST',
				action: `/events/${eventId}/guestlist/check-in`,
				encType: 'multipart/form-data',
			})
		}
	}

	useEffect(() => {
		if (checkInFetcher.data) {
			console.log(checkInFetcher.data)
			disconnectQrScanner(qrScanner.current)
		}
	}, [checkInFetcher.data])

	function disconnectQrScanner(scanner: QrScanner | null) {
		if (scanner) scanner.destroy()
	}

	function disconnectMediaStream(stream: MediaStream | null) {
		if (stream) stream.getTracks().forEach(track => track.stop())
	}

	const startVideoFeed = useCallback(
		async function () {
			await new Promise(function (res) {
				setTimeout(res, 100)
			})

			if (qrScanner.current) {
				qrScanner.current.stop()
			}

			const videoEl = document.getElementById(id) as HTMLVideoElement | null
			if (videoEl) {
				const deviceStream = await getDeviceMediaStream({audio: false})
				setStream(deviceStream)
				videoEl.srcObject = deviceStream

				const newScanner = new QrScanner(videoEl, processGuestIdScan)
				newScanner.start()
				qrScanner.current = newScanner
			}
		},
		[id, setStream],
	)

	useEffect(() => {
		if (open && !stream) {
			console.log('starting feed')
			startVideoFeed()
		} else if (!open && stream) {
			disconnectMediaStream(stream)
			setStream(null)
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
				forceMount={true}
			>
				<SheetHeader className="flex items-center gap-x-2">
					<SheetTitle>Scan Guest Pass</SheetTitle>
				</SheetHeader>
				<div className="relative w-4/5 mt-4 mx-auto max-w-[500px] h-auto aspect-square rounded-3xl overflow-hidden">
					<img
						src={qrCodeScannerFrame}
						alt="qr code scanner"
						className="absolute left-1/2 top-1/2 w-3/4 h-3/4 -translate-x-1/2 -translate-y-1/2 opacity-75"
					/>
					<video
						id={id}
						autoPlay
						playsInline
						className="w-full h-full object-cover"
					></video>
				</div>
			</SheetContent>
		</Sheet>
	)
}
