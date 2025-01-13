import {FileAudioIcon} from '@hugeicons/react'
import {useRef, useState} from 'react'
import {cn} from '~/utils/misc'
import {Button} from './ui/button'

interface AudioRecorderProps {
	onSubmit: (audioDataUrl: string) => void
}

export default function AudioRecorder({onSubmit}: AudioRecorderProps) {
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
				const reader = new FileReader()
				reader.onloadend = () => {
					setAudioUrl(reader.result as string)
				}
				reader.readAsDataURL(blob)
			}

			mediaRecorderRef.current.start()
			setIsRecording(true)
		} catch (err) {
			console.error('Error accessing microphone:', err)
		}
	}

	const stopRecording = () => {
		if (mediaRecorderRef.current && isRecording) {
			mediaRecorderRef.current.stop()
			mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop())
			setIsRecording(false)
		}
	}

	const resetRecording = () => {
		setAudioUrl(null)
		chunksRef.current = []
	}

	const handleSubmit = () => {
		if (audioUrl) {
			onSubmit(audioUrl)
			setOpen(false)
			resetRecording()
		}
	}

	return (
		<div className="relative">
			<Button
				variant="primary"
				onClick={() => setOpen(true)}
				className="p-2 text-white rounded"
			>
				<FileAudioIcon className="size-4" />
			</Button>

			{open ? (
				<div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center">
					<div className="bg-white p-6 rounded-lg shadow-lg">
						<div className="space-y-4">
							{!audioUrl ? (
								<Button
									variant="default"
									onClick={isRecording ? stopRecording : startRecording}
									className={cn(isRecording ? 'bg-red-500' : 'bg-green-500')}
								>
									{isRecording ? 'Stop' : 'Start'} Recording
								</Button>
							) : (
								<>
									<audio src={audioUrl} controls />
									<div className="flex space-x-2">
										<Button
											variant="default"
											onClick={resetRecording}
											className="px-4 py-2 bg-gray-500 text-white rounded"
										>
											Reset
										</Button>
										<Button
											onClick={handleSubmit}
											className="px-4 py-2 bg-blue-500 text-white rounded"
										>
											Submit
										</Button>
									</div>
								</>
							)}
						</div>
						<button
							onClick={() => setOpen(false)}
							className="absolute top-2 right-2 text-gray-500"
						>
							✕
						</button>
					</div>
				</div>
			) : null}
		</div>
	)
}
