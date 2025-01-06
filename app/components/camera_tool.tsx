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
	aspectRatio,
	onCapture,
	captureMode,
}: {
	open?: boolean
	onOpenChange?: (open: boolean) => void
	onCapture: (imageUrl: string) => void
	aspectRatio: '1/1' | '3/4' | '2/3' | '9/16' | '16/9'
	title?: string
	description?: string
	captureMode?: {
		scanner?: boolean
	}
}) {
	const [imageUrl, setImageUrl] = useState('')
	const videoEl = useRef<HTMLVideoElement | null>(null)
	const fullResVideoEl = useRef<HTMLVideoElement | null>(null)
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
		if (stream.current) {
			const videoTrack = stream.current.getVideoTracks()[0]
			const settings = videoTrack.getSettings()

			const canvas = document.createElement('canvas')
			const width = settings.width || 1000
			const height = settings.height || 1000
			canvas.width = width
			canvas.height = height

			const ctx = canvas.getContext('2d')
			if (ctx && fullResVideoEl.current) {
				let filterString = ''
				if (captureMode?.scanner)
					filterString += 'grayscale(100%) contrast(150%) brightness(150%)'
				ctx.filter = filterString
				ctx.drawImage(fullResVideoEl.current, 0, 0, width, height)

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

			if (videoEl.current && fullResVideoEl.current) {
				const isMobile = /Mobi|Android/i.test(navigator.userAgent)

				const deviceStream = await getDeviceMediaStream({
					mobile: isMobile,
					audio: false,
				})
				stream.current = deviceStream
				videoEl.current.srcObject = deviceStream
				fullResVideoEl.current.srcObject = deviceStream
			}
		},
		[videoEl, fullResVideoEl],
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
		if (
			!imageUrl &&
			stream.current &&
			videoEl.current &&
			fullResVideoEl.current
		) {
			videoEl.current.srcObject = stream.current
			fullResVideoEl.current.srcObject = stream.current
		}
	}, [stream, imageUrl, videoEl, fullResVideoEl])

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
					className="flex flex-col bg-white max-h-[80vh]"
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
					<div
						className="relative w-auto h-auto grow max-w-[300px] mt-4 mx-auto  rounded-3xl overflow-hidden"
						style={{aspectRatio}}
					>
						{imageUrl ? (
							<img
								src={imageUrl}
								alt="preview"
								className="w-full h-full object-cover animate-bg-pulse z-0"
							/>
						) : (
							<>
								<div className="absolute left-0 top-0 w-full h-full p-4 opacity-75 z-10">
									<ScannerFrameIcon
										className="w-full h-full stroke-primary"
										preserveAspectRatio="none"
									/>
								</div>
								<video
									ref={videoEl}
									autoPlay
									playsInline
									className="w-full h-full object-cover animate-bg-pulse z-0"
								/>
							</>
						)}
					</div>
					<video
						ref={fullResVideoEl}
						autoPlay
						playsInline
						className="absolute w-[100vw] h-auto opacity-0 pointer-events-none touch-none z-[-1]"
						style={{aspectRatio}}
					/>
					<div className="max-w-md mx-auto grid grid-cols-2 gap-2 mt-6">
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
									onClick={() => onCapture(imageUrl)}
								>
									Accept
								</Button>
							</>
						) : (
							<Button
								type="button"
								variant="primary"
								onClick={captureImage}
								className="w-full col-span-2"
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
