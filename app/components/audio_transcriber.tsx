import {
	AlertCircleIcon,
	Mic01Icon,
	RecordIcon,
	StopIcon,
} from '@hugeicons/react'
import {useRef, useState} from 'react'
import type RecordRTC from 'recordrtc'
import {useAuthenticityToken} from 'remix-utils/csrf/react'
import {toast} from 'sonner'
import {useAsyncFetcher} from '~/hooks/use_async_fetcher'
import {useBreakpoint} from '~/hooks/use_breakpoint'
import {type action as transcribeAudioAction} from '~/routes/api+/notes+/transcribe_audio'
import {cn} from '~/utils/misc'
import {getAudioWavRecorder} from '~/utils/recordrtc.client'
import {Button} from './ui/button'
import {Dialog, DialogContent, DialogTitle} from './ui/dialog'
import {Tooltip, TooltipContent, TooltipTrigger} from './ui/tooltip'

interface NoteTranscriberProps {
	onResult: (audioDataUrl: string) => void
	buttonClassName?: string
	dialogClassName?: string
}

export default function NoteTranscriber({
	onResult,
	buttonClassName,
	dialogClassName,
}: NoteTranscriberProps) {
	const [open, setOpen] = useState(false)

	const [isRecording, setIsRecording] = useState(false)
	const [audioUrl, setAudioUrl] = useState<string | null>(null)
	const recorderRef = useRef<RecordRTC | null>(null)
	const [loading, setLoading] = useState(false)
	const streamRef = useRef<MediaStream>()
	const [errorMessage, setErrorMessage] = useState('')

	const csrfToken = useAuthenticityToken()
	const fetcher = useAsyncFetcher<typeof transcribeAudioAction>()

	const breakpoint = useBreakpoint()
	const isMobile = !breakpoint.md

	function disconnectMediaStream() {
		if (streamRef.current)
			streamRef.current.getTracks().forEach(track => track.stop())
	}

	const startRecording = async () => {
		setErrorMessage('')

		const stream = await navigator.mediaDevices.getUserMedia({audio: true})
		streamRef.current = stream

		const recorder = getAudioWavRecorder(stream)

		recorder.startRecording()

		recorderRef.current = recorder

		setIsRecording(true)
	}

	function stopRecording(reset?: boolean) {
		if (recorderRef.current && isRecording) {
			const recorder = recorderRef.current
			recorder.stopRecording(() => {
				if (!reset) {
					const wavBlob = recorder.getBlob()
					const reader = new FileReader()

					reader.onloadend = () => {
						const result = reader.result as string
						setAudioUrl(result)
					}

					reader.readAsDataURL(wavBlob)
				} else {
					setAudioUrl(null)
				}
				setIsRecording(false)
				disconnectMediaStream()
			})
		}
	}

	function resetRecording() {
		setAudioUrl(null)
	}

	async function transcribe() {
		setLoading(true)
		if (audioUrl && fetcher.state === 'idle') {
			const transcribePromise = new Promise<string>(async (res, rej) => {
				const data = await fetcher.submit(
					{csrf: csrfToken, base64WavString: audioUrl},
					{action: '/api/notes/transcribe_audio', method: 'POST'},
				)
				setLoading(false)
				resetRecording()

				let reqErrorMessage = ''
				if (data && data.status !== 'error') {
					if (data.transcription && !data.badQuality) {
						res('Audio transcribed successfully')
						onResult(data.transcription)
						setOpen(false)
					} else if (data.badQuality) {
						reqErrorMessage =
							'Audio transcription failed, audio quality insufficient'
					} else {
						reqErrorMessage =
							'Audio transcription failed, no text could be extracted'
					}
					rej(reqErrorMessage)
					setErrorMessage(reqErrorMessage)
				}

				rej('Something went wrong, please try again')
			})

			toast.promise(transcribePromise, {
				loading: 'Transcribing...',
				success: msg => {
					return msg
				},
				error: msg => {
					return msg
				},
			})

			await transcribePromise.catch(() => {})
		}
	}

	return (
		<>
			<Tooltip>
				<TooltipTrigger asChild>
					<Button
						type="button"
						variant="default"
						onClick={() => setOpen(true)}
						size={'icon'}
						className={cn(
							buttonClassName,
							'rounded-full hover:text-primary opacity-75 hover:opacity-100 audio-transcriber',
						)}
					>
						<Mic01Icon className="size-4 aspect-square" />
					</Button>
				</TooltipTrigger>
				<TooltipContent>Record Note</TooltipContent>
			</Tooltip>

			<Dialog
				open={open}
				onOpenChange={newOpen => {
					if (!newOpen) stopRecording(true)
					setOpen(newOpen)
				}}
			>
				<DialogContent
					placement={isMobile ? 'center' : 'bottom-right'}
					className={cn(
						dialogClassName,
						'bg-white p-8 rounded-lg shadow-lg max-w-[unset] w-fit audio-transcriber',
					)}
					overlayClassName="audio-transcriber"
				>
					<DialogTitle className="text-sm">
						{audioUrl ? 'Review Note Audio' : 'Record Note'}
					</DialogTitle>
					<div
						className={cn('flex flex-col gap-y-2', {'items-center': !audioUrl})}
					>
						{errorMessage ? (
							<Tooltip>
								<TooltipTrigger asChild>
									<AlertCircleIcon className="size-6 text-red-500" />
								</TooltipTrigger>
								<TooltipContent className="text-red-500">
									{errorMessage}
								</TooltipContent>
							</Tooltip>
						) : null}
						{!audioUrl ? (
							isRecording ? (
								<Button
									type="button"
									variant="default"
									onClick={() => stopRecording()}
									disabled={!isRecording}
								>
									<StopIcon className="mx-auto size-8 text-red-500 fill-red-500" />
								</Button>
							) : (
								<Button
									type="button"
									variant="default"
									onClick={startRecording}
									disabled={isRecording}
								>
									<RecordIcon className="mx-auto size-8 text-primary fill-primary" />
								</Button>
							)
						) : (
							<>
								<audio src={audioUrl} controls />
								<div className="flex items-center gap-x-2 audio-transcriber">
									<Button
										type="button"
										variant="default"
										onClick={resetRecording}
									>
										Try Again
									</Button>
									<Button type="button" onClick={transcribe} disabled={loading}>
										Transcribe
									</Button>
								</div>
							</>
						)}
					</div>
				</DialogContent>
			</Dialog>
		</>
	)
}
