import {Mic01Icon, RecordIcon, StopIcon} from '@hugeicons/react'
import {useRef, useState} from 'react'
import {useAuthenticityToken} from 'remix-utils/csrf/react'
import {useAsyncFetcher} from '~/hooks/use_async_fetcher'
import {type action as transcribeAudioAction} from '~/routes/api+/notes+/transcribe_audio'
import {cn} from '~/utils/misc'
import {Button} from './ui/button'
import {Dialog, DialogContent, DialogTitle} from './ui/dialog'

interface AudioRecorderProps {
	onResult: (audioDataUrl: string) => void
	buttonClassName?: string
	overlayClassName?: string
}

export default function AudioRecorder({
	onResult,
	buttonClassName,
	overlayClassName,
}: AudioRecorderProps) {
	const [open, setOpen] = useState(false)

	const [isRecording, setIsRecording] = useState(false)
	const [audioUrl, setAudioUrl] = useState<string | null>(null)
	const mediaRecorderRef = useRef<MediaRecorder | null>(null)
	const chunksRef = useRef<Blob[]>([])

	const csrfToken = useAuthenticityToken()
	const fetcher = useAsyncFetcher<typeof transcribeAudioAction>()

	const startRecording = async () => {
		try {
			const stream = await navigator.mediaDevices.getUserMedia({audio: true})
			mediaRecorderRef.current = new MediaRecorder(stream)
			chunksRef.current = []

			mediaRecorderRef.current.ondataavailable = e => {
				chunksRef.current.push(e.data)
			}

			mediaRecorderRef.current.onstop = async () => {
				const blob = new Blob(chunksRef.current, {type: 'audio/webm'})
				const reader = new FileReader()

				const getBase64 = new Promise<string>(resolve => {
					reader.onloadend = () => {
						const result = reader.result as string
						resolve(result)
					}
				})

				reader.readAsDataURL(blob)

				setAudioUrl(await getBase64)
			}

			mediaRecorderRef.current.start()
			setIsRecording(true)
		} catch (err) {
			console.error('Error accessing microphone:', err)
		}
	}

	function stopRecording() {
		if (mediaRecorderRef.current && isRecording) {
			mediaRecorderRef.current.stop()
			mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop())
			setIsRecording(false)
		}
	}

	function resetRecording() {
		setAudioUrl(null)
		chunksRef.current = []
	}

	async function transcribe() {
		if (audioUrl && fetcher.state === 'idle') {
			const data = await fetcher.submit(
				{csrf: csrfToken, base64WavString: audioUrl},
				{action: '/api/notes/transcribe_audio', method: 'POST'},
			)
			if (data?.status !== 'error') {
				console.log('transcribed audio:', data?.transcription)
			}
		}
	}

	return (
		<>
			<Button
				type="button"
				variant="primary"
				onClick={() => setOpen(true)}
				className={cn(buttonClassName, 'p-2 text-white rounded')}
			>
				<Mic01Icon className="size-4" />
			</Button>

			<Dialog open={open} onOpenChange={newOpen => setOpen(newOpen)}>
				<DialogContent
					placement="bottom-right"
					className={cn(
						overlayClassName,
						'bg-white p-8 rounded-lg shadow-lg max-w-[unset] w-fit',
					)}
				>
					<DialogTitle className="text-sm">Record Audio</DialogTitle>
					<div className="space-y-4">
						{!audioUrl ? (
							<div className="flex items-center gap-x-2">
								<Button
									type="button"
									variant="default"
									onClick={startRecording}
									disabled={isRecording}
								>
									<RecordIcon className="size-8 text-primary fill-primary" />
								</Button>
								<Button
									type="button"
									variant="default"
									onClick={stopRecording}
									disabled={!isRecording}
								>
									<StopIcon className="size-8 text-red-500 fill-red-500" />
								</Button>
							</div>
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
									<Button type="button" onClick={transcribe}>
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
