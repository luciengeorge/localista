import {useFetcher, useParams} from '@remix-run/react'
import QrScanner from 'qr-scanner'
import {useCallback, useEffect, useId, useRef} from 'react'
import {useAuthenticityToken} from 'remix-utils/csrf/react'
import {toast} from 'sonner'
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle,
} from '~/components/ui/sheet'
import {getDeviceMediaStream} from '~/utils/media'
import {type action} from '../routes/api+/guestlist+/check-in'
import {ScannerFrameIcon} from './icons/scanner_frame_icon'

export function GuestQRScanner({
	open,
	close,
}: {
	open: boolean
	close: () => void
}) {
	const params = useParams()
	const eventId = params.id
	const csrfToken = useAuthenticityToken()
	const checkInFetcher = useFetcher<typeof action>()
	const id = useId().replaceAll(':', '')

	const stream = useRef<MediaStream | null>(null)
	const qrScanner = useRef<QrScanner | null>(null)

	const processGuestIdScan = useCallback(
		function (guestId: string | null) {
			const guestIdRegexp = /^c[0-9a-zA-Z]{24}$/ // ? Prisma cuid() regexp
			console.log(checkInFetcher.state)

			if (
				guestId &&
				guestIdRegexp.test(guestId) &&
				checkInFetcher.state === 'idle'
			) {
				const formData = new FormData()
				formData.append('eventId', eventId ?? '')
				formData.append('guestId', guestId)
				formData.append('csrf', csrfToken)
				checkInFetcher.submit(formData, {
					method: 'POST',
					action: `/api/guestlist/check-in`,
					encType: 'multipart/form-data',
				})
			}
		},
		[checkInFetcher, csrfToken, eventId],
	)

	useEffect(() => {
		if (
			checkInFetcher.state === 'loading' &&
			checkInFetcher.data?.status === 'success'
		) {
			toast.success('', {
				description: `${checkInFetcher.data.guestName} checked-in!`,
			})
			close()
		} else if (
			checkInFetcher.state === 'loading' &&
			checkInFetcher.data?.status === 'error'
		) {
			toast.error('', {
				description: `Error checking in guest.`,
			})
		}
	}, [close, checkInFetcher])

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

				const newScanner = new QrScanner(videoEl, processGuestIdScan)
				newScanner.start()
				qrScanner.current = newScanner
			}
		},
		[id, processGuestIdScan],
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
				forceMount={true}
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
