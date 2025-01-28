import {Camera01Icon} from '@hugeicons/react'
import {ScanLineIcon} from 'lucide-react'
import {parseAsBoolean, useQueryState} from 'nuqs'
import pluralize from 'pluralize'
import {useCallback, useEffect, useRef, useState} from 'react'
import {useAuthenticityToken} from 'remix-utils/csrf/react'
import {toast} from 'sonner'
import {type z} from 'zod'
import {useAsyncFetcher} from '~/hooks/use-async-fetcher'
import {type action as parseContactTextAction} from '~/routes/api+/contacts+/parse_text'
import {type AiParseTextSchema} from '~/utils/anthropic.server'
import {getDeviceMediaStream} from '~/utils/media'
import {ScannerFrameIcon} from './icons/scanner_frame_icon'
import {Spinner} from './spinner'
import {Button} from './ui/button'
import {
	Drawer,
	DrawerContent,
	DrawerDescription,
	DrawerFooter,
	DrawerHeader,
	DrawerTitle,
} from './ui/drawer'
import {Tooltip, TooltipContent, TooltipTrigger} from './ui/tooltip'

export type ParseTextMatch = z.infer<
	typeof AiParseTextSchema
>['matches'][number]

export function ContactTextScanner({
	onMatches,
}: {
	onMatches: (matches: ParseTextMatch[]) => void
}) {
	const stream = useRef<MediaStream | null>(null)
	const videoEl = useRef<HTMLVideoElement | null>(null)
	const fullResVideoEl = useRef<HTMLVideoElement | null>(null)

	const [scanMode, setScanMode] = useQueryState('scan', parseAsBoolean)
	const [open, setOpen] = useState(false)
	const [scanning, setScanning] = useState(false)
	const [imageUrl, setImageUrl] = useState('')

	function disconnectMediaStream() {
		if (stream.current)
			stream.current.getTracks().forEach(track => track.stop())
	}

	const aiParseTextFetcher = useAsyncFetcher<typeof parseContactTextAction>()
	const csrfToken = useAuthenticityToken()

	async function parseText() {
		setScanning(true)
		if (aiParseTextFetcher.state === 'idle') {
			const parsePromise = new Promise<string>(async (res, rej) => {
				const data = await aiParseTextFetcher.submit(
					{base64ImageString: imageUrl, csrf: csrfToken},
					{method: 'POST', action: '/api/contacts/parse_text'},
				)
				if (data && data.status === 'success') {
					if (data.textQuality === 'good') {
						onMatches(data.matches)
						setImageUrl('')
						setOpen(false)
						res(
							`Document scanned successfully, ${data.matches.length} ${pluralize('field', data.matches.length)} auto filled`,
						)
					} else {
						setImageUrl('')
						rej(
							'Insufficient image quality for document scan, please try again',
						)
					}
				}
				setImageUrl('')
				rej('Something went wrong, please try again')
			}).catch()
			toast.promise(parsePromise, {
				loading: 'Scanning...',
				success: msg => {
					return msg
				},
				error: msg => {
					return msg
				},
			})
			await parsePromise
		}
		setScanning(false)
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
				ctx.filter = 'grayscale(100%) contrast(150%) brightness(150%)'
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
	}, [scanMode])

	useEffect(() => {
		setScanMode(open || null)
	}, [open, setScanMode])

	useEffect(() => {
		const streamObj = stream.current

		if (open && !streamObj) {
			startMediaStream()
		} else if (!open && streamObj) {
			disconnectMediaStream()
			stream.current = null
		}
	}, [open, stream, startMediaStream])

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
						<DrawerTitle>Document Scanner</DrawerTitle>
						<DrawerDescription>
							Scan any text document to prefill contact information from
						</DrawerDescription>
					</DrawerHeader>
					<div
						className="relative w-auto h-auto grow max-w-[300px] mt-4 mx-auto  rounded-3xl overflow-hidden"
						style={{aspectRatio: '3/4'}}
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
									onClick={parseText}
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
