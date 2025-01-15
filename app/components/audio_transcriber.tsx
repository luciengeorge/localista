import {Mic01Icon, RecordIcon, StopIcon} from '@hugeicons/react'
import {useRef, useState} from 'react'
import type RecordRTC from 'recordrtc'
import {useAuthenticityToken} from 'remix-utils/csrf/react'
import {toast} from 'sonner'
import {useAsyncFetcher} from '~/hooks/use_async_fetcher'
import {type action as transcribeAudioAction} from '~/routes/api+/notes+/transcribe_audio'
import {cn} from '~/utils/misc'
import {getAudioWavRecorder} from '~/utils/recordrtc.client'
import {Button} from './ui/button'
import {Dialog, DialogContent, DialogTitle} from './ui/dialog'
import {Tooltip, TooltipContent, TooltipTrigger} from './ui/tooltip'

interface AudioTranscriberProps {
	onResult: (audioDataUrl: string) => void
	buttonClassName?: string
	overlayClassName?: string
}

export default function AudioTranscriber({
	onResult,
	buttonClassName,
	overlayClassName,
}: AudioTranscriberProps) {
	const [open, setOpen] = useState(false)

	const [isRecording, setIsRecording] = useState(false)
	const [audioUrl, setAudioUrl] = useState<string | null>(null)
	const recorderRef = useRef<RecordRTC | null>(null)
	const [loading, setLoading] = useState(false)
	const streamRef = useRef<MediaStream>()

	const csrfToken = useAuthenticityToken()
	const fetcher = useAsyncFetcher<typeof transcribeAudioAction>()

	function disconnectMediaStream() {
		if (streamRef.current)
			streamRef.current.getTracks().forEach(track => track.stop())
	}

	const startRecording = async () => {
		try {
			const stream = await navigator.mediaDevices.getUserMedia({audio: true})
			streamRef.current = stream

			const recorder = getAudioWavRecorder(stream)

			recorder.startRecording()

			recorderRef.current = recorder

			setIsRecording(true)
		} catch (err) {
			console.error('Error accessing microphone:', err)
		}
	}

	function stopRecording() {
		if (recorderRef.current && isRecording) {
			const recorder = recorderRef.current
			recorder.stopRecording(() => {
				const wavBlob = recorder.getBlob()
				const reader = new FileReader()

				reader.onloadend = () => {
					const result = reader.result as string
					setAudioUrl(result)
				}

				reader.readAsDataURL(wavBlob)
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

				if (data && data.status !== 'error') {
					onResult(data.transcription)
					setOpen(false)
					res('Audio transcribed successfully')
				}
				rej('Something went wrong, please try again')
			}).catch()

			toast.promise(transcribePromise, {
				loading: 'Transcribing...',
				success: msg => {
					return msg
				},
				error: msg => {
					return msg
				},
			})
			await transcribePromise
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
							'rounded-full hover:text-primary opacity-75 hover:opacity-100',
						)}
					>
						<Mic01Icon className="size-4 aspect-square" />
					</Button>
				</TooltipTrigger>
				<TooltipContent>Transcribe Audio</TooltipContent>
			</Tooltip>

			<Dialog open={open} onOpenChange={newOpen => setOpen(newOpen)}>
				<DialogContent
					placement="bottom-right"
					className={cn(
						overlayClassName,
						'bg-white p-8 rounded-lg shadow-lg max-w-[unset] w-fit',
					)}
				>
					<DialogTitle className="text-sm">
						{audioUrl ? 'Review Audio' : 'Record Audio'}
					</DialogTitle>
					<div
						className={cn('flex flex-col gap-y-2', {'items-center': !audioUrl})}
					>
						{!audioUrl ? (
							isRecording ? (
								<Button
									type="button"
									variant="default"
									onClick={stopRecording}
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
								<div className="flex items-center gap-x-2">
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
