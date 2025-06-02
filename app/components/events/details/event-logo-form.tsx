import PenIcon from '@/components/icons/pen-icon'
import XMarkIcon from '@/components/icons/x-mark-icon'
import {Button} from '@/components/ui/button'
import {Tooltip, TooltipContent, TooltipTrigger} from '@/components/ui/tooltip'
import {useAsyncFetcher} from '@/hooks/use-async-fetcher.ts'
import {
	ALLOWED_FILE_TYPES,
	type action as logoAction,
} from '@/routes/api+/events+/$id+/logo.tsx'
import {cn} from '@/utils/misc/misc'
import {useEffect, useRef} from 'react'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {toast} from 'sonner'
import AddImageIcon from '../../icons/add-image-icon'

export default function EventLogoForm({
	eventId,
	eventLogoAdded,
	eventLogoUrl,
	className,
	size,
}: {
	eventId: string
	eventLogoAdded: boolean
	eventLogoUrl?: string
	className?: string
	size: number
}) {
	const logoSubmitRef = useRef<HTMLButtonElement | null>(null)
	const logoInputRef = useRef<HTMLInputElement | null>(null)

	const addChangeLogoFetcher = useAsyncFetcher<typeof logoAction>()
	const removeLogoFetcher = useAsyncFetcher<typeof logoAction>()

	useEffect(() => {
		const addChangeId = 'add-change-logo-toast'
		if (['submitting', 'loading'].includes(addChangeLogoFetcher.state)) {
			toast.loading('Uploading logo...', {id: addChangeId})
		} else {
			toast.dismiss(addChangeId)
		}

		const removeId = 'remove-logo-toast'
		if (['submitting', 'loading'].includes(removeLogoFetcher.state)) {
			toast.loading('Removing logo...', {id: removeId})
		} else {
			toast.dismiss(removeId)
		}
	}, [addChangeLogoFetcher, removeLogoFetcher])

	return (
		<div className={cn('flex flex-col gap-y-3', className)}>
			<addChangeLogoFetcher.Form
				method="POST"
				encType="multipart/form-data"
				action={`/api/events/${eventId}/logo`}
				onSubmit={() =>
					setTimeout(() => {
						if (logoInputRef.current) {
							logoInputRef.current.value = ''
						}
					}, 0)
				}
				hidden
			>
				<AuthenticityTokenInput />
				<HoneypotInputs />
				<input type="hidden" name="intent" value="add-change" />
				<input
					name="logo"
					ref={logoInputRef}
					type="file"
					accept={ALLOWED_FILE_TYPES.join(', ')}
					hidden
					onChange={e => {
						if (e.target.files?.[0]) {
							logoSubmitRef.current?.click()
						}
					}}
				/>
				<button ref={logoSubmitRef} type="submit" className="hidden">
					Submit
				</button>
			</addChangeLogoFetcher.Form>
			<div className="flex items-center gap-x-2">
				{!eventLogoAdded ? (
					<>
						<Button
							type="button"
							variant="default"
							size="icon"
							onClick={() => logoInputRef.current?.click()}
							className="rounded-md"
							style={{width: `${size}px`, height: `${size}px`}}
						>
							<span className="sr-only">Add Logo</span>
							<AddImageIcon className="size-6" />
						</Button>
						<p className=" text-xs !text-muted-foreground">Add your logo</p>
					</>
				) : (
					<>
						<img
							src={eventLogoUrl}
							alt="Custom event logo"
							className="object-contain rounded-md overflow-hidden h-full border border-dashed border-muted"
							style={{maxHeight: `${size}px`}}
						/>
						<div className="flex flex-col gap-y-2 justify-between">
							<Tooltip>
								<TooltipTrigger asChild>
									<Button
										type="button"
										variant="default"
										size="xs"
										onClick={() => logoInputRef.current?.click()}
										className="gap-x-1"
									>
										<span>Edit</span>
										<PenIcon className="size-4" />
									</Button>
								</TooltipTrigger>
								<TooltipContent>Edit Logo</TooltipContent>
							</Tooltip>
							<removeLogoFetcher.Form
								method="POST"
								action={`/api/events/${eventId}/logo`}
							>
								<AuthenticityTokenInput />
								<HoneypotInputs />
								<input type="hidden" name="intent" value="remove" />

								<Tooltip>
									<TooltipTrigger asChild>
										<Button
											type="submit"
											variant="destructive"
											size="icon-sm"
											className="bg-white text-destructive border"
										>
											<span className="sr-only">Remove Logo</span>
											<XMarkIcon className="size-4" />
										</Button>
									</TooltipTrigger>
									<TooltipContent>Remove Logo</TooltipContent>
								</Tooltip>
							</removeLogoFetcher.Form>
						</div>
					</>
				)}
			</div>
		</div>
	)
}
