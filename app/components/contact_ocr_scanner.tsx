import {Camera01Icon} from '@hugeicons/react'
import {ScanLineIcon} from 'lucide-react'
import pluralize from 'pluralize'
import {useCallback, useEffect, useRef, useState} from 'react'
import {useAuthenticityToken} from 'remix-utils/csrf/react'
import {toast} from 'sonner'
import {createWorker} from 'tesseract.js'
import {type z} from 'zod'
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle,
} from '~/components/ui/sheet'
import {useAsyncFetcher} from '~/hooks/use_async_fetcher'
import {type action as parseContactTextAction} from '~/routes/api+/contacts+/parse_text'
import {type AiParseTextSchema} from '~/utils/anthropic.server'
import {getDeviceMediaStream} from '~/utils/media'
import {ScannerFrameIcon} from './icons/scanner_frame_icon'
import {Spinner} from './spinner'
import {Button} from './ui/button'
import {Tooltip, TooltipContent, TooltipTrigger} from './ui/tooltip'

export type ParseTextMatch = z.infer<
	typeof AiParseTextSchema
>['matches'][number]

export function ContactOCRScanner({
	onMatches,
}: {
	onMatches: (matches: ParseTextMatch[]) => void
}) {
	const stream = useRef<MediaStream | null>(null)
	const videoEl = useRef<HTMLVideoElement | null>(null)
	const fullResVideoEl = useRef<HTMLVideoElement | null>(null)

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
				const worker = await createWorker('eng')
				// const ret = await worker.recognize(imageUrl)
				// const text = ret.data.text
				// TEMP
				const text = `
        willIam neve -- software developr
        1234 Main St, Apt 1
        San Francisco, CA 94123
        +(44)776965247B
        Establishement - Localista
        Team: Engineering
        Role: Software Developer

        `
				const data = await aiParseTextFetcher.submit(
					{text, csrf: csrfToken},
					{method: 'POST', action: '/api/contacts/parse_text'},
				)
				if (data && data.status === 'success') {
					if (data.textQuality === 'good') {
						onMatches(data.matches)
						setImageUrl('')
						setOpen(false)
						res(
							`Document scanned successfully, ${data.matches.length} ${pluralize('field', data.matches.length)} found`,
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
				await worker.terminate()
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
			<Sheet
				open={open}
				onOpenChange={open => {
					if (!open) {
						setOpen(false)
					}
				}}
			>
				<SheetContent
					className="flex flex-col bg-white max-h-[80vh]"
					side={'bottom'}
					forceMount
				>
					<SheetHeader className="flex items-center gap-x-2">
						<SheetTitle>Document Scanner</SheetTitle>
						<SheetDescription>
							Scan any text document to prefill contact information from
						</SheetDescription>
					</SheetHeader>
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
					<div className="max-w-md mx-auto grid grid-cols-2 gap-2 mt-6">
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
					</div>
				</SheetContent>
			</Sheet>
		</>
	)
}
