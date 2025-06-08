import {Camera01Icon, FocusPointIcon} from '@hugeicons/react'
import {ScanLineIcon} from 'lucide-react'
import {parseAsBoolean, useQueryState} from 'nuqs'
import {useCallback, useEffect, useRef, useState} from 'react'
import Webcam from 'react-webcam'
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
							<ScanLineIcon className="aspect-square size-8 h-auto text-primary" />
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
					<DrawerHeader className="flex flex-col items-center justify-center gap-x-2">
						<DrawerTitle>{title ?? 'Document Scanner'}</DrawerTitle>
						<DrawerDescription>
							{description ?? 'Scan any document to extract text'}
						</DrawerDescription>
					</DrawerHeader>
					<div
						className="relative mx-auto mt-4 h-auto w-auto max-w-[300px] grow overflow-hidden rounded-3xl"
						style={{aspectRatio: '3/4'}}
					>
						{imageUrl ? (
							<div className="relative h-full w-full">
								{scanning ? (
									<div className="pointer-events-none absolute left-0 top-0 h-full w-full">
										<div className="absolute left-0 top-0 h-10 w-full animate-scan">
											<div className="h-full w-full bg-primary/40 blur-xl"></div>
											<div className="absolute left-0 top-1/2 h-[2px] w-full -translate-y-1/2 bg-primary blur-sm"></div>
										</div>
									</div>
								) : null}
								<img
									src={imageUrl}
									alt="preview"
									className="z-0 h-full w-full animate-bg-pulse object-cover"
								/>
							</div>
						) : (
							<>
								<div className="absolute left-0 top-0 z-10 h-full w-full p-4 opacity-75">
									<FocusPointIcon
										className="h-full w-full animate-focus-point-pulse [&>path:last-child]:stroke-transparent [&>path]:!stroke-[0.5px]"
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
									className="z-0 h-full w-full animate-bg-pulse object-cover"
									style={{aspectRatio: '3/4'}}
								/>
							</>
						)}
					</div>

					<DrawerFooter className="mx-auto mt-6 grid max-w-md grid-cols-2 gap-2">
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
									loading={scanning}
								>
									Scan
								</Button>
							</>
						) : (
							<Button
								type="button"
								variant="primary"
								onClick={captureImage}
								className="col-span-2 w-full"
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
