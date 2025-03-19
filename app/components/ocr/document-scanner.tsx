import {Camera01Icon} from '@hugeicons/react'
import {ScanLineIcon} from 'lucide-react'
import {parseAsBoolean, useQueryState} from 'nuqs'
import {useCallback, useEffect, useRef, useState} from 'react'
import {getDeviceMediaStream} from '~/utils/media/media'
import {ScannerFrameIcon} from '../icons/scanner_frame_icon'
import {Spinner} from '../spinner'
import {Button} from '../ui/button'
import {
	Drawer,
	DrawerContent,
	DrawerDescription,
	DrawerFooter,
	DrawerHeader,
	DrawerTitle,
} from '../ui/drawer'
import {Tooltip, TooltipContent, TooltipTrigger} from '../ui/tooltip'

interface DocumentScannerProps {
	onImageSubmit: (base64ImageString: string) => Promise<void>
	open?: boolean
	setOpen?: (open: boolean) => void
	title?: string
	description?: string
	hideButton?: boolean
}

export function DocumentScanner({
	onImageSubmit,
	open: externalOpen,
	setOpen: externalSetOpen,
	title,
	description,
	hideButton,
}: DocumentScannerProps) {
	const stream = useRef<MediaStream | null>(null)
	const videoEl = useRef<HTMLVideoElement | null>(null)
	const fullResVideoEl = useRef<HTMLVideoElement | null>(null)

	const [scanMode, setScanMode] = useQueryState('scan', parseAsBoolean)
	const [localOpen, localSetOpen] = useState(false)
	const open = externalOpen !== undefined ? externalOpen : localOpen
	const setOpen = externalSetOpen ?? localSetOpen

	const [scanning, setScanning] = useState(false)
	const [imageUrl, setImageUrl] = useState('')

	async function submitImage() {
		if (imageUrl) {
			setScanning(true)
			await onImageSubmit(imageUrl)
			setScanning(false)
			setOpen(false)
		}
	}

	const disconnectMediaStream = useCallback(() => {
		if (stream.current) {
			stream.current.getTracks().forEach(track => track.stop())
			if (videoEl.current) videoEl.current.srcObject = null
			if (fullResVideoEl.current) fullResVideoEl.current.srcObject = null
			stream.current = null
		}
	}, [videoEl, fullResVideoEl, stream])

	const resetScanner = useCallback(() => {
		setImageUrl('')
		setScanning(false)
		disconnectMediaStream()
	}, [disconnectMediaStream])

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
				const deviceStream = await getDeviceMediaStream({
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
		if (scanMode) {
			setOpen(true)
		}
	}, [scanMode, setOpen])

	useEffect(() => {
		setScanMode(open || null)
	}, [open, setScanMode])

	useEffect(() => {
		if (open) {
			startMediaStream()
		} else {
			resetScanner()
		}
	}, [open, resetScanner, startMediaStream])

	useEffect(() => {
		return () => {
			resetScanner()
		}
	}, [resetScanner])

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
			{!hideButton ? (
				<Tooltip>
					<TooltipTrigger asChild>
						<Button
							type="button"
							variant="ghost"
							className="px-0"
							onClick={() => setOpen(true)}
						>
							<ScanLineIcon className="size-8 h-auto aspect-square text-primary" />
						</Button>
					</TooltipTrigger>
					<TooltipContent>Scan a document</TooltipContent>
				</Tooltip>
			) : null}
			<Drawer
				open={open}
				onOpenChange={open => {
					if (!open) {
						setOpen(false)
					}
				}}
			>
				<DrawerContent className="flex flex-col bg-white" forceMount>
					<DrawerHeader className="flex flex-col justify-center items-center gap-x-2">
						<DrawerTitle>{title ?? 'Document Scanner'}</DrawerTitle>
						<DrawerDescription>
							{description ?? 'Scan any document to extract text'}
						</DrawerDescription>
					</DrawerHeader>
					<div
						className="relative w-auto h-auto grow max-w-[300px] mt-4 mx-auto  rounded-3xl overflow-hidden"
						style={{aspectRatio: '3/4'}}
					>
						{imageUrl ? (
							<div className="relative h-full w-full">
								{scanning ? (
									<div className="absolute top-0 left-0 w-full h-full pointer-events-none">
										<div className="absolute top-0 left-0 w-full h-10 animate-scan">
											<div className="w-full h-full bg-primary/40 blur-xl"></div>
											<div className="absolute top-1/2 -translate-y-1/2 left-0 w-full h-[2px] blur-sm bg-primary"></div>
										</div>
									</div>
								) : null}
								<img
									src={imageUrl}
									alt="preview"
									className="w-full h-full object-cover animate-bg-pulse z-0"
								/>
							</div>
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
						style={{aspectRatio: '3/4'}}
					/>

					<DrawerFooter className="max-w-md mx-auto grid grid-cols-2 gap-2 mt-6">
						{imageUrl ? (
							<>
								<Button
									type="button"
									variant="default"
									onClick={() => setImageUrl('')}
									disabled={scanning}
								>
									Try again
								</Button>
								<Button
									type="button"
									variant="primary"
									onClick={submitImage}
									disabled={scanning}
								>
									{scanning ? (
										<>
											<span className="sr-only">Scanning</span>
											<Spinner active className="[&>path]:fill-white size-6" />
										</>
									) : (
										'Scan'
									)}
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
					</DrawerFooter>
				</DrawerContent>
			</Drawer>
		</>
	)
}
