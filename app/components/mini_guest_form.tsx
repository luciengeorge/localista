import {Delete02Icon, PencilEdit02Icon} from '@hugeicons/react'
import {useParams} from '@remix-run/react'
import {useQueryState} from 'nuqs'
import {useEffect, useState} from 'react'
import {useAsyncFetcher} from '~/hooks/use_async_fetcher'
import {type loader as guestViewLoader} from '~/routes/api+/mini_guest_forms+/$id'
import {Form} from './forms'
import {MiniGuestFormField} from './mini_guest_form_field'
import {type MiniGuestFormType} from './mini_guest_form_form'
import {Button} from './ui/button'
import {ScrollArea} from './ui/scroll-area'
import {Skeleton} from './ui/skeleton'
import {TabsContent} from './ui/tabs'
import {Tooltip, TooltipContent, TooltipTrigger} from './ui/tooltip'

type MiniGuestFormData = Awaited<ReturnType<typeof guestViewLoader>>['data']
type CoreField = MiniGuestFormData['coreFields'][number]
type CustomField = MiniGuestFormData['customFields'][number]

interface MiniGuestFormProps {
	miniGuestFormId: string
	contactId: string | undefined
	setExistingForm: (form: MiniGuestFormType | null) => void
}

export function MiniGuestForm({
	miniGuestFormId,
	contactId,
	setExistingForm,
}: MiniGuestFormProps) {
	const fetcher = useAsyncFetcher<typeof guestViewLoader>()
	const params = useParams()
	const [detailsTab, setDetailsTab] = useQueryState('detailsTab')

	const [title, setTitle] = useState('')
	const [coreFields, setCoreFields] = useState<CoreField[]>([])
	const [customFields, setCustomFields] = useState<CustomField[]>([])

	const fields = [
		...coreFields.map(f => ({...f, type: 'core' as const})),
		...customFields.map(cf => ({...cf, type: 'custom' as const})),
	].sort((a, b) => a.order - b.order) as
		| ({
				type: 'core'
		  } & (typeof coreFields)[number])[]
		| ({
				type: 'custom'
		  } & (typeof customFields)[number])[]

	async function loadMiniGuestFormData() {
		if (fetcher.state === 'idle' && contactId) {
			const data = await fetcher.load(
				`/api/mini_guest_forms/${miniGuestFormId}?contactId=${contactId}`,
			)
			setCoreFields(data?.coreFields ?? [])
			setCustomFields(data?.customFields ?? [])
			setTitle(data?.title ?? '')
		}
	}

	useEffect(() => {
		if (
			detailsTab &&
			!['about', 'notes', 'conversations'].includes(detailsTab)
		) {
			loadMiniGuestFormData()
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [detailsTab])

	useEffect(() => {
		if (detailsTab === title || detailsTab === `${title}-edit`) {
			setExistingForm({
				id: miniGuestFormId,
				title,
				fields: [
					...coreFields.map(f => ({
						fieldType: 'CORE' as const,
						coreField: f.coreField!,
						order: f.order,
					})),
					...customFields.map(f => ({
						fieldType: 'CUSTOM' as const,
						customFieldId: f.id,
						order: f.order,
					})),
				],
			})
		}
	}, [
		detailsTab,
		coreFields,
		customFields,
		miniGuestFormId,
		setExistingForm,
		title,
	])

	return !contactId ? (
		Array.from({length: 5}).map((_v, i) => (
			<Skeleton className="rounded-md w-full h-9 mb-3" key={i} />
		))
	) : (
		<TabsContent
			value={title}
			key={miniGuestFormId}
			className="flex flex-col outline-none mt-0 !h-[0px] data-[state=active]:mt-2 data-[state=active]:grow"
		>
			<div className="flex justify-end items-center gap-x-2">
				<Tooltip>
					<TooltipTrigger asChild>
						<Button
							type="button"
							variant="ghost"
							size="icon"
							onClick={() => setDetailsTab(title + '-edit')}
						>
							<PencilEdit02Icon className="size-4" />
						</Button>
					</TooltipTrigger>
					<TooltipContent>Edit this form</TooltipContent>
				</Tooltip>
				<Form
					method="POST"
					action={`/api/mini_guest_forms/${miniGuestFormId}`}
					className="flex items-center justify-end"
				>
					<input type="hidden" value={params.guestId} name="guestId" />
					<input type="hidden" value={params.id} name="eventId" />
					<Tooltip>
						<TooltipTrigger asChild>
							<Button variant="ghost-destructive" size="icon">
								<Delete02Icon className="size-4" />
							</Button>
						</TooltipTrigger>
						<TooltipContent>Remove this form</TooltipContent>
					</Tooltip>
				</Form>
			</div>
			<ScrollArea>
				{fields.map(field =>
					field.type === 'core' ? (
						<MiniGuestFormField
							key={`base-field-${field.name}`}
							guestId={params.guestId || ''}
							miniGuestFormId={miniGuestFormId}
							name={field.name}
							initialValue={field.value}
							reload={loadMiniGuestFormData}
						/>
					) : (
						<MiniGuestFormField
							key={`custom-field-${field.name}`}
							guestId={params.guestId || ''}
							miniGuestFormId={miniGuestFormId}
							name={field.name}
							customFieldInfo={field}
							reload={loadMiniGuestFormData}
						/>
					),
				)}
			</ScrollArea>
		</TabsContent>
	)
}
