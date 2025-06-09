import {
	Drawer,
	DrawerContent,
	DrawerDescription,
	DrawerHeader,
	DrawerTitle,
} from '@/components/ui/drawer'
import {Label} from '@/components/ui/label'
import {Switch} from '@/components/ui/switch'
import {useCssSafeId} from '@/hooks/use-css-safe-id'
import {type action as checkInAction} from '@/routes/api+/guests+/check-in'
import {getDeviceMediaStream} from '@/utils/media/media'
import QrScanner from 'qr-scanner'
import {useCallback, useEffect, useRef, useState} from 'react'
import {useFetcher} from 'react-router'

export function GuestCheckInScanner({
	open,
	close,
	onScan,
	fetcherKey,
}: {
	open: boolean
	close: () => void
	onScan: (scanData: string, speedCheckinEnabled: boolean) => void
	fetcherKey: string
}) {
	const id = useCssSafeId()
	const fetcher = useFetcher<typeof checkInAction>({key: fetcherKey})
	const stream = useRef<MediaStream | null>(null)
	const qrScanner = useRef<QrScanner | null>(null)
	const isScanning = fetcher.state !== 'idle'
	const [speedCheckinEnabled, setSpeedCheckinEnabled] = useState(false)

	const disconnectQrScanner = useCallback(() => {
		if (qrScanner.current) qrScanner.current.destroy()
	}, [])

	const disconnectMediaStream = useCallback(() => {
		if (stream.current) {
			stream.current.getTracks().forEach(track => track.stop())
		}
	}, [])

	const startVideoFeed = useCallback(
		async function () {
			disconnectQrScanner()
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

				const newScanner = new QrScanner(
					videoEl,
					result => {
						if (qrScanner.current) {
							qrScanner.current.pause()
						}
						setSpeedCheckinEnabled(current => {
							onScan(result.data, current)
							if (!current) {
								close()
							}
							return current
						})
					},
					{
						highlightScanRegion: true,
						highlightCodeOutline: true,
					},
				)
				if (!isScanning) {
					newScanner.start()
				}
				qrScanner.current = newScanner
			}
		},
		[disconnectQrScanner, id, onScan, close, isScanning],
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
	}, [open, stream, startVideoFeed, disconnectQrScanner, disconnectMediaStream])

	useEffect(() => {
		if (!isScanning && qrScanner.current) {
			qrScanner.current.start()
		}
	}, [isScanning])

	return (
		<Drawer
			open={open}
			onOpenChange={open => {
				if (!open) {
					close()
				}
			}}
		>
			<DrawerContent forceMount>
				<DrawerHeader className="flex flex-col items-center justify-center gap-2">
					<DrawerTitle>Scan Guest Pass</DrawerTitle>
					<DrawerDescription>
						Scan QR code on a guest pass to check them in/out
					</DrawerDescription>
				</DrawerHeader>
				<div className="flex items-center justify-center gap-2">
					<Switch
						checked={speedCheckinEnabled}
						onCheckedChange={setSpeedCheckinEnabled}
					/>
					<Label>Enable Speed Mode for quick scanning</Label>
				</div>
				<div className="relative mx-auto mb-10 mt-4 aspect-square h-auto w-4/5 max-w-[300px] overflow-hidden rounded-3xl">
					<video
						id={id}
						autoPlay
						playsInline
						className="z-0 h-full w-full animate-bg-pulse object-cover"
					>
						<track kind="captions" />
					</video>
				</div>
			</DrawerContent>
		</Drawer>
	)
}
