import {Camera01Icon} from '@hugeicons/react'
import {useCallback, useEffect, useRef, useState} from 'react'
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle,
} from '~/components/ui/sheet'
import {getDeviceMediaStream} from '~/utils/media'
import {ScannerFrameIcon} from './icons/scanner_frame_icon'
import {Button} from './ui/button'

export function CameraTool({
	open,
	onOpenChange,
	title,
	description,
	onAccept,
}: {
	open?: boolean
	onOpenChange?: (open: boolean) => void
	onAccept: (imageUrl: string) => void
	title?: string
	description?: string
}) {
	const [imageUrl, setImageUrl] = useState('')
	const videoEl = useRef<HTMLVideoElement | null>(null)
	const stream = useRef<MediaStream | null>(null)

	const [localOpen, setLocalOpen] = useState(false)

	useEffect(() => {
		setLocalOpen(open ?? false)
	}, [open])

	useEffect(() => {
		if (onOpenChange) onOpenChange(localOpen)
	}, [localOpen, onOpenChange])

	function disconnectMediaStream() {
		if (stream.current)
			stream.current.getTracks().forEach(track => track.stop())
	}

	function captureImage() {
		if (videoEl.current) {
			const canvas = document.createElement('canvas')
			const video = videoEl.current

			canvas.width = video.videoWidth
			canvas.height = video.videoHeight

			const ctx = canvas.getContext('2d')
			if (ctx) {
				ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
				const imageDataUrl = canvas.toDataURL('image/png')
				setImageUrl(imageDataUrl)
			}
		}
	}

	const startMediaStream = useCallback(
		async function () {
			await new Promise(function (res) {
				setTimeout(res, 100)
			})

			if (videoEl.current) {
				const isMobile = /Mobi|Android/i.test(navigator.userAgent)

				const deviceStream = await getDeviceMediaStream({
					mobile: isMobile,
					audio: false,
				})
				stream.current = deviceStream
				videoEl.current.srcObject = deviceStream
			}
		},
		[videoEl],
	)

	useEffect(() => {
		const streamObj = stream.current

		if (localOpen && !streamObj) {
			startMediaStream()
		} else if (!localOpen && streamObj) {
			disconnectMediaStream()
			stream.current = null
		}
	}, [localOpen, stream, startMediaStream])

	useEffect(() => {
		if (!imageUrl && stream.current && videoEl.current) {
			videoEl.current.srcObject = stream.current
		}
	}, [stream, imageUrl, videoEl])

	return (
		<>
			<Button
				type="button"
				variant="ghost"
				className="px-0"
				onClick={() => setLocalOpen(true)}
			>
				<Camera01Icon className="size-6 h-auto aspect-square text-primary" />
			</Button>
			<Sheet
				open={localOpen}
				onOpenChange={open => {
					if (!open) {
						setLocalOpen(false)
					}
				}}
			>
				<SheetContent
					className="bg-white max-h-[80vh]"
					side={'bottom'}
					forceMount
				>
					<SheetHeader className="flex items-center gap-x-2">
						<SheetTitle>{title ?? 'Camera'}</SheetTitle>
						{description ? (
							<SheetDescription>{description}</SheetDescription>
						) : (
							''
						)}
					</SheetHeader>
					<div className="relative w-4/5 mt-4 mx-auto max-w-[300px] h-auto aspect-square rounded-3xl overflow-hidden">
						{imageUrl ? (
							<img
								src={imageUrl}
								alt="preview"
								className="w-full h-full object-cover animate-bg-pulse z-0"
							/>
						) : (
							<>
								<ScannerFrameIcon className="absolute left-1/2 top-1/2 w-3/4 h-3/4 -translate-x-1/2 -translate-y-1/2 opacity-75 z-10 stroke-primary" />
								<video
									ref={videoEl}
									autoPlay
									playsInline
									className="w-full h-full object-cover animate-bg-pulse z-0"
								/>
							</>
						)}
					</div>
					<div className="max-w-md mx-auto grid grid-cols-1 sm:grid-cols-2 gap-2 mt-6">
						{imageUrl ? (
							<>
								<Button
									type="button"
									variant="default"
									onClick={() => setImageUrl('')}
								>
									Try again
								</Button>
								<Button
									type="button"
									variant="primary"
									onClick={() => onAccept(imageUrl)}
								>
									Accept
								</Button>
							</>
						) : (
							<Button
								type="button"
								variant="primary"
								onClick={captureImage}
								className="col-span-2"
							>
								<span className="sr-only">Capture Image</span>
								<Camera01Icon className="size-6" />
							</Button>
						)}
					</div>
				</SheetContent>
			</Sheet>
		</>
	)
}
