import {Mic01Icon, RecordIcon, StopIcon} from '@hugeicons/react'
import {useRef, useState} from 'react'
import type RecordRTC from 'recordrtc'
import {useAuthenticityToken} from 'remix-utils/csrf/react'
import {toast} from 'sonner'
import {z} from 'zod'
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from '~/components/ui/select'
import {useAsyncFetcher} from '~/hooks/use-async-fetcher'
import {
	TranscribeAudioActionSchema,
	TranscribeAudioServices,
	type action as transcribeAudioAction,
} from '~/routes/api+/notes+/transcribe_audio'
import {cn} from '~/utils/misc'
import {getAudioWavRecorder} from '~/utils/recordrtc.client'
import {DeepgramSupportedLanguageCodes} from '~/utils/speech-to-text/deepgram'
import {LanguageSelectDropdown} from '../../language-select-dropdown'
import {Button} from '../../ui/button'
import {
	ResponsiveDialog,
	ResponsiveDialogContent,
	ResponsiveDialogDescription,
	ResponsiveDialogTitle,
} from '../../ui/responsive-dialog'
import {Tooltip, TooltipContent, TooltipTrigger} from '../../ui/tooltip'

interface ServiceSelectDropdownProps {
	services: string[]
	service: string
	onServiceChange?: (value: string) => void
	className?: string
}

export function ServiceSelectDropdown({
	services,
	service,
	onServiceChange,
	className,
}: ServiceSelectDropdownProps) {
	return (
		<Select value={service} onValueChange={onServiceChange}>
			<Tooltip>
				<TooltipTrigger asChild>
					<SelectTrigger className={className}>
						<SelectValue placeholder="Select">{service}</SelectValue>
					</SelectTrigger>
				</TooltipTrigger>
				<TooltipContent>Select service for transcription</TooltipContent>
			</Tooltip>
			<SelectContent>
				{services.map(serviceOption => (
					<SelectItem key={serviceOption} value={serviceOption}>
						{serviceOption}
					</SelectItem>
				))}
			</SelectContent>
		</Select>
	)
}

interface NoteTranscriberProps {
	onResult: (audioDataUrl: string) => void
	buttonClassName?: string
}

export default function NoteTranscriber({
	onResult,
	buttonClassName,
}: NoteTranscriberProps) {
	const streamRef = useRef<MediaStream>()
	const recorderRef = useRef<RecordRTC | null>(null)

	const [open, setOpen] = useState(false)
	const [isRecording, setIsRecording] = useState(false)
	const [loading, setLoading] = useState(false)
	const [audioUrl, setAudioUrl] = useState<string | null>(null)

	const [service, setService] =
		useState<z.infer<typeof TranscribeAudioActionSchema>['service']>('deepgram')
	const [languageCode, setLanguageCode] = useState('fr')

	const [errorMessage, setErrorMessage] = useState('')

	const csrfToken = useAuthenticityToken()
	const fetcher = useAsyncFetcher<typeof transcribeAudioAction>()

	function disconnectMediaStream() {
		if (streamRef.current)
			streamRef.current.getTracks().forEach(track => track.stop())
	}

	const maxRecordingTime = 59
	const [recordingTimerInterval, setRecordingTimerInterval] =
		useState<NodeJS.Timeout | null>(null)
	const [recordingTimeElapsed, setRecordingTimeElapsed] = useState(0)

	function startTimer() {
		setRecordingTimeElapsed(0)
		const interval = setInterval(() => {
			setRecordingTimeElapsed(prev => {
				const timeElapsed = prev + 1
				if (timeElapsed >= maxRecordingTime) {
					stopRecording()
				}
				return timeElapsed
			})
		}, 1000)
		setRecordingTimerInterval(interval)
	}

	function stopTimer() {
		if (recordingTimerInterval) {
			clearInterval(recordingTimerInterval)
			setRecordingTimerInterval(null)
		}
	}

	async function startRecording() {
		setErrorMessage('')

		const stream = await navigator.mediaDevices.getUserMedia({audio: true})
		streamRef.current = stream

		const recorder = getAudioWavRecorder(stream)

		recorder.startRecording()
		startTimer()

		recorderRef.current = recorder

		setIsRecording(true)
	}

	function stopRecording(reset?: boolean) {
		if (recorderRef.current && isRecording) {
			stopTimer()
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
				const formData = new FormData()
				formData.append('csrf', csrfToken)
				formData.append('audioBase64', audioUrl)
				formData.append('service', 'deepgram')
				formData.append('language', languageCode)

				const data = await fetcher.submit(formData, {
					action: '/api/notes/transcribe_audio',
					method: 'POST',
				})
				setLoading(false)
				resetRecording()

				let reqErrorMessage = ''
				if (data && data.status !== 'error') {
					if (data.transcript) {
						res(
							`Audio transcribed successfully, audio quality: ${data.audioQuality}`,
						)
						onResult(data.transcript)
						setOpen(false)
					} else {
						reqErrorMessage = `Audio transcription failed, transcription empty, audio quality ${data.audioQuality}`
						setErrorMessage(reqErrorMessage)
						rej(reqErrorMessage)
					}
				}

				rej('Audio transcription failed, please try again')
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
							'rounded-full hover:text-primary opacity-75 hover:opacity-100',
						)}
					>
						<Mic01Icon className="size-4 aspect-square" />
					</Button>
				</TooltipTrigger>
				<TooltipContent>Record Note</TooltipContent>
			</Tooltip>

			<ResponsiveDialog
				open={open}
				onOpenChange={newOpen => {
					if (!newOpen) stopRecording(true)
					setOpen(newOpen)
				}}
			>
				<ResponsiveDialogContent>
					<div className="flex flex-col justify-end items-center grow py-10">
						<ResponsiveDialogTitle className="text-sm text-center mt-8">
							{audioUrl ? 'Review Note Audio' : 'Record Note'}
						</ResponsiveDialogTitle>
						<ResponsiveDialogDescription className="text-xs mb-4">
							For best results, minimize noise and speak clearly into the
							microphone.
						</ResponsiveDialogDescription>
						<div
							className={cn('flex flex-col gap-y-2', {
								'items-center': !audioUrl,
							})}
						>
							<div className="absolute top-2 left-2 flex items-center gap-x-2">
								<ServiceSelectDropdown
									services={[...TranscribeAudioServices]}
									service={service}
									onServiceChange={newService => {
										setService(newService)
										if (newService === 'openai') {
											setLanguageCode('en')
										}
									}}
								/>
								<Tooltip>
									<TooltipTrigger asChild>
										<LanguageSelectDropdown
											countryCodes={
												service === 'deepgram'
													? DeepgramSupportedLanguageCodes
													: ['en']
											}
											code={languageCode}
											onCodeChange={setLanguageCode}
										/>
									</TooltipTrigger>
									<TooltipContent>
										{service === 'openai'
											? 'OpenAI Whisper only supports English'
											: 'Select language for transcription'}
									</TooltipContent>
								</Tooltip>
							</div>

							{isRecording ? (
								<span className="flex items-center gap-x-2 text-red-400 text-sm">
									{recordingTimeElapsed}s
								</span>
							) : null}
							{errorMessage ? (
								<span className="text-destructive">{errorMessage}</span>
							) : null}
							{!audioUrl ? (
								isRecording ? (
									<Button
										type="button"
										variant="default"
										onClick={() => stopRecording()}
										disabled={!isRecording}
									>
										Stop recording{' '}
										<StopIcon className="mx-auto size-8 text-red-500 fill-red-500" />
									</Button>
								) : (
									<Button
										type="button"
										variant="default"
										onClick={startRecording}
										disabled={isRecording}
									>
										Start recording{' '}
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
										<Button
											type="button"
											onClick={transcribe}
											disabled={loading}
										>
											Transcribe
										</Button>
									</div>
								</>
							)}
						</div>
					</div>
				</ResponsiveDialogContent>
			</ResponsiveDialog>
		</>
	)
}
