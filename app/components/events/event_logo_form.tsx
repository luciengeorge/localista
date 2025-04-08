import {Cancel01Icon, Edit01Icon, ImageAdd01Icon} from '@hugeicons/react'
import {useRef} from 'react'
import {useAuthenticityToken} from 'remix-utils/csrf/react'
import {toast} from 'sonner'
import {Button} from '~/components/ui/button'
import {Tooltip, TooltipContent, TooltipTrigger} from '~/components/ui/tooltip'
import {useAsyncFetcher} from '~/hooks/use-async-fetcher.ts'
import {type action as logoAction} from '~/routes/api+/events+/$id+/logo.tsx'
import {cn} from '~/utils/misc/misc'

export default function EventLogoForm({
	eventId,
	eventLogoAdded,
	eventLogoUrl,
	className,
}: {
	eventId: string
	eventLogoAdded: boolean
	eventLogoUrl?: string
	className?: string
}) {
	const logoInputRef = useRef<HTMLInputElement | null>(null)

	const logoFetcher = useAsyncFetcher<typeof logoAction>()
	const csrfToken = useAuthenticityToken()
	async function addChangeLogo(e: React.ChangeEvent<HTMLInputElement>) {
		if (e.target.files && e.target.files[0]) {
			const formData = new FormData()
			formData.append('logo', e.target.files[0])
			formData.append('intent', 'add-change')
			formData.append('csrf', csrfToken)
			const promise = logoFetcher.submit(formData, {
				method: 'POST',
				action: `/api/events/${eventId}/logo`,
				encType: 'multipart/form-data',
			})
			toast.promise(promise, {loading: 'Uploading logo...'})
			await promise
			logoInputRef.current!.value = ''
		}
	}

	async function removeLogo() {
		const formData = new FormData()
		formData.append('intent', 'remove')
		formData.append('csrf', csrfToken)
		const promise = logoFetcher.submit(formData, {
			method: 'POST',
			action: `/api/events/${eventId}/logo`,
		})
		toast.promise(promise, {loading: 'Removing logo...'})
		await promise
	}

	return (
		<div className={cn('flex flex-col gap-y-3', className)}>
			<input
				ref={logoInputRef}
				type="file"
				hidden
				accept="image/jpeg, image/jpg, image/png, image/webp"
				onChange={addChangeLogo}
			/>
			<div className="flex items-center gap-x-2">
				{!eventLogoAdded ? (
					<>
						<Button
							type="button"
							variant="default"
							size="icon"
							onClick={() => logoInputRef.current?.click()}
							className="size-14 rounded-md"
						>
							<span className="sr-only">Add Logo</span>
							<ImageAdd01Icon className="size-6" />
						</Button>
						<p className="hidden sm:block text-xs text-muted-foreground">
							Add your logo
						</p>
					</>
				) : (
					<>
						<img
							src={eventLogoUrl}
							alt="Custom event logo"
							className="size-14 object-cover rounded-md border-1 bg-muted overflow-hidden"
						/>
						<div className="flex flex-col gap-y-2 justify-between">
							<Button
								type="button"
								variant="default"
								size="xs"
								onClick={() => logoInputRef.current?.click()}
								className="gap-x-1"
							>
								<span>Edit</span>
								<Edit01Icon className="size-4" />
							</Button>
							<Tooltip>
								<TooltipTrigger asChild>
									<Button
										type="button"
										variant="destructive"
										size="icon-sm"
										onClick={() => removeLogo()}
										className="bg-white text-destructive border"
									>
										<span className="sr-only">Remove Logo</span>
										<Cancel01Icon className="size-4" />
									</Button>
								</TooltipTrigger>
								<TooltipContent>Remove Logo</TooltipContent>
							</Tooltip>
						</div>
					</>
				)}
			</div>
		</div>
	)
}
