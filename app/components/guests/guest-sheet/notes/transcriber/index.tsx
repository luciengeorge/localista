import {Mic01Icon, RecordIcon, StopIcon} from '@hugeicons/react'
import {useRef, useState} from 'react'
import type RecordRTC from 'recordrtc'
import {useAuthenticityToken} from 'remix-utils/csrf/react'
import {toast} from 'sonner'
import type {z} from 'zod'

import {LanguageSelectDropdown} from '@/components/language-select-dropdown'
import {Button} from '@/components/ui/button'
import {
	ResponsiveDialog,
	ResponsiveDialogContent,
	ResponsiveDialogDescription,
	ResponsiveDialogTitle,
} from '@/components/ui/responsive-dialog'
import {Tooltip, TooltipContent, TooltipTrigger} from '@/components/ui/tooltip'
import {useAsyncFetcher} from '@/hooks/use-async-fetcher'
import {type action as transcribeAudioAction} from '@/routes/api+/notes+/transcribe_audio'
import {formatSecondsToTimer} from '@/utils/date-time/date-time'
import {getAudioWavRecorder} from '@/utils/media/media.client'
import {
	DeepgramSupportedLanguageCodes,
	TranscribeAudioServices,
} from '@/utils/media/stt/schemas'
import {cn} from '@/utils/misc/misc'
import {ServiceSelectDropdown} from './service-select'

interface NoteTranscriberProps {
	onResult: (audioDataUrl: string) => void
	onClick: (e: React.MouseEvent<HTMLButtonElement, MouseEvent>) => void
	buttonClassName?: string
	isAdmin?: boolean
}

export default function NoteTranscriber({
	onResult,
	onClick,
	buttonClassName,
	isAdmin,
}: NoteTranscriberProps) {
	const streamRef = useRef<MediaStream>()
	const recorderRef = useRef<RecordRTC | null>(null)

	const [open, setOpen] = useState(false)
	const [isRecording, setIsRecording] = useState(false)
	const [loading, setLoading] = useState(false)
	const [audioUrl, setAudioUrl] = useState<string | null>(null)

	const [service, setService] = useState<
		z.infer<typeof TranscribeAudioServices>
	>(TranscribeAudioServices.Values.deepgram)
	const [languageCode, setLanguageCode] = useState('fr')

	const [errorMessage, setErrorMessage] = useState('')

	const csrfToken = useAuthenticityToken()
	const fetcher = useAsyncFetcher<typeof transcribeAudioAction>()

	function disconnectMediaStream() {
		if (streamRef.current)
			streamRef.current.getTracks().forEach(track => track.stop())
	}

	const [recordingTimerInterval, setRecordingTimerInterval] =
		useState<NodeJS.Timeout | null>(null)
	const [recordingSecondsElapsed, setRecordingSecondsElapsed] = useState(0)

	function startTimer() {
		setRecordingSecondsElapsed(0)
		const interval = setInterval(() => {
			setRecordingSecondsElapsed(prev => prev + 1)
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
			const transcribePromise = new Promise<string>((res, rej) => {
				const formData = new FormData()
				formData.append('csrf', csrfToken)
				formData.append('audioBase64', audioUrl)
				formData.append('service', 'deepgram')
				formData.append('language', languageCode)

				fetcher
					.submit(formData, {
						action: '/api/notes/transcribe_audio',
						method: 'POST',
					})
					.then(data => {
						setLoading(false)
						resetRecording()

						let reqErrorMessage = ''
						if (data && data.status === 'success') {
							if (data.paragraphs?.transcript || data.transcript) {
								res(
									'We successfully transcribed your note, please review it and make any edits you need',
								)
								onResult(data?.paragraphs?.transcript || data.transcript)
								setOpen(false)
							} else {
								reqErrorMessage = `We had some trouble listening to your note. ${data.audioQuality === 'average' || data.audioQuality === 'poor' ? 'Try speaking more clearly or minimizing background noise' : 'Please try again'}`
								setErrorMessage(reqErrorMessage)
								rej(reqErrorMessage)
							}
						} else {
							rej(
								'We had some trouble listening to your note, please try again',
							)
						}
					})
					.catch(() => {
						setLoading(false)
						resetRecording()
						rej('We had some trouble listening to your note, please try again')
					})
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
						onClick={e => {
							onClick(e)
							setOpen(true)
						}}
						size={'icon'}
						className={cn(
							buttonClassName,
							'rounded-full opacity-75 hover:text-primary hover:opacity-100',
						)}
					>
						<Mic01Icon className="aspect-square size-4" />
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
					<div className="flex grow flex-col items-center justify-end py-10">
						<ResponsiveDialogTitle className="mt-8 text-center text-sm">
							{audioUrl ? 'Review Note Audio' : 'Record Note'}
						</ResponsiveDialogTitle>
						{!audioUrl && !isRecording ? (
							<ResponsiveDialogDescription className="mb-4 text-center text-xs">
								For best results, minimize noise and speak clearly into the
								microphone.
							</ResponsiveDialogDescription>
						) : null}
						<div
							className={cn('flex flex-col gap-y-2', {
								'items-center': !audioUrl,
							})}
						>
							<div className="absolute left-2 top-2 flex items-center gap-x-2">
								{isAdmin ? (
									<ServiceSelectDropdown
										services={TranscribeAudioServices.options}
										service={service}
										onServiceChange={newService => {
											const parsedService =
												TranscribeAudioServices.safeParse(newService)
											if (!parsedService.success) {
												setService(TranscribeAudioServices.Values.deepgram)
											} else {
												setService(parsedService.data)
											}
											if (
												newService === TranscribeAudioServices.Values.openai
											) {
												setLanguageCode('en')
											}
										}}
									/>
								) : null}
								<LanguageSelectDropdown
									countryCodes={
										service === TranscribeAudioServices.Values.deepgram
											? DeepgramSupportedLanguageCodes.options
											: ['en']
									}
									code={languageCode}
									onCodeChange={setLanguageCode}
									tooltipText={'Select language for transcription'}
								/>
							</div>

							{isRecording ? (
								<span className="flex items-center gap-x-2 text-lg font-semibold uppercase text-red-400">
									{formatSecondsToTimer(recordingSecondsElapsed)}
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
										<StopIcon className="mx-auto size-8 fill-red-500 text-red-500" />
									</Button>
								) : (
									<Button
										type="button"
										variant="default"
										onClick={startRecording}
										disabled={isRecording}
									>
										Start recording{' '}
										<RecordIcon className="mx-auto size-8 fill-primary text-primary" />
									</Button>
								)
							) : (
								<>
									<audio src={audioUrl} controls>
										<track kind="captions" />
									</audio>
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
