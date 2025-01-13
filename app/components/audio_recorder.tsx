import {Mic01Icon, RecordIcon, StopIcon} from '@hugeicons/react'
import {useRef, useState} from 'react'
import {cn} from '~/utils/misc'
import {Button} from './ui/button'
import {Dialog, DialogContent, DialogTitle} from './ui/dialog'

interface AudioRecorderProps {
	onSubmit: (audioDataUrl: string) => void
	buttonClassName?: string
	overlayClassName?: string
}

export default function AudioRecorder({
	onSubmit,
	buttonClassName,
	overlayClassName,
}: AudioRecorderProps) {
	const [open, setOpen] = useState(false)

	const [isRecording, setIsRecording] = useState(false)
	const [audioUrl, setAudioUrl] = useState<string | null>(null)
	const mediaRecorderRef = useRef<MediaRecorder | null>(null)
	const chunksRef = useRef<Blob[]>([])

	const startRecording = async () => {
		try {
			const stream = await navigator.mediaDevices.getUserMedia({audio: true})
			mediaRecorderRef.current = new MediaRecorder(stream)
			chunksRef.current = []

			mediaRecorderRef.current.ondataavailable = e => {
				chunksRef.current.push(e.data)
			}

			mediaRecorderRef.current.onstop = () => {
				const blob = new Blob(chunksRef.current, {type: 'audio/webm'})
				const blobUrl = URL.createObjectURL(blob)
				setAudioUrl(blobUrl)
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

	function handleSubmit() {
		if (audioUrl) {
			onSubmit(audioUrl)
			setOpen(false)
			resetRecording()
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
									<RecordIcon className="size-8 text-green-500 fill-green-500" />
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
									<Button type="button" onClick={handleSubmit}>
										Submit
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
