import {Camera01Icon, FocusPointIcon} from '@hugeicons/react'
import {ScanLineIcon} from 'lucide-react'
import {parseAsBoolean, useQueryState} from 'nuqs'
import {useCallback, useEffect, useRef, useState} from 'react'
import Webcam from 'react-webcam'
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
	const webcamRef = useRef<Webcam>(null)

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

	const resetScanner = useCallback(() => {
		setImageUrl('')
		setScanning(false)
	}, [])

	function captureImage() {
		if (webcamRef.current) {
			const imageSrc = webcamRef.current.getScreenshot()
			if (imageSrc) {
				setImageUrl(imageSrc)
			}
		}
	}

	useEffect(() => {
		if (scanMode) {
			setOpen(true)
		}
	}, [scanMode, setOpen])

	useEffect(() => {
		setScanMode(open || null)
	}, [open, setScanMode])

	useEffect(() => {
		return () => {
			resetScanner()
		}
	}, [resetScanner])

	// Reset scanner when drawer closes
	useEffect(() => {
		if (!open) {
			resetScanner()
		}
	}, [open, resetScanner])

	const videoConstraints = {
		width: 1280,
		height: 720,
		facingMode: 'environment',
	}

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
						className="relative w-auto h-auto grow max-w-[300px] mt-4 mx-auto rounded-3xl overflow-hidden"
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
									<FocusPointIcon
										className="w-full h-full [&>path]:!stroke-[0.5px] [&>path:last-child]:stroke-transparent animate-focus-point-pulse"
										type="sharp"
										variant="stroke"
										preserveAspectRatio="none"
									/>
								</div>
								<Webcam
									audio={false}
									ref={webcamRef}
									imageSmoothing
									forceScreenshotSourceSize
									screenshotQuality={1}
									videoConstraints={videoConstraints}
									className="w-full h-full object-cover animate-bg-pulse z-0"
									style={{aspectRatio: '3/4'}}
								/>
							</>
						)}
					</div>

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
