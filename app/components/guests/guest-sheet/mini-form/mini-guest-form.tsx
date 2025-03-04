import {PencilEdit02Icon} from '@hugeicons/react'
import {useParams} from '@remix-run/react'
import {motion} from 'motion/react'
import {useQueryState} from 'nuqs'
import {useCallback, useEffect, useState} from 'react'
import {useAuthenticityToken} from 'remix-utils/csrf/react'
import {useDebouncedCallback} from 'use-debounce'
import {useAsyncFetcher} from '~/hooks/use-async-fetcher'
import {type action as ratingAction} from '~/routes/api+/guests+/$id+/rating'
import {type loader as guestViewLoader} from '~/routes/api+/mini_guest_forms+/$id'
import {cn} from '~/utils/misc'
import RatingInput from '../../../rating_input'
import {Button} from '../../../ui/button'
import {ScrollArea} from '../../../ui/scroll-area'
import {Skeleton} from '../../../ui/skeleton'
import {MiniGuestFormField} from './mini-guest-form-field'
import {type MiniGuestFormType} from './mini-guest-form-form'

type MiniGuestFormData = Awaited<ReturnType<typeof guestViewLoader>>['data']
type CoreField = MiniGuestFormData['coreFields'][number]
type CustomField = MiniGuestFormData['customFields'][number]

interface MiniGuestFormProps {
	miniGuestFormId: string
	setExistingForm: (form: MiniGuestFormType | null) => void
	guestId?: string
	guestRating?: number
	contactId?: string
}

export function MiniGuestForm({
	miniGuestFormId,
	contactId,
	guestId,
	guestRating,
	setExistingForm,
}: MiniGuestFormProps) {
	const [isFirstRender, setIsFirstRender] = useState(true)

	const fetcher = useAsyncFetcher<typeof guestViewLoader>()
	const params = useParams()
	const [detailsTab, setDetailsTab] = useQueryState('detailsTab')

	const [title, setTitle] = useState('')
	const [showRating, setShowRating] = useState(false)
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
			setShowRating(data?.showRating !== undefined ? data.showRating : false)
		}
	}

	const ratingFetcher = useAsyncFetcher<typeof ratingAction>()
	const [rating, setRating] = useState(guestRating?.toString())
	const csrfToken = useAuthenticityToken()
	const editSubmit = useCallback(
		async function () {
			if (ratingFetcher.state === 'idle' && guestId) {
				await ratingFetcher.submit(
					{
						rating: String(rating),
						guestId,
						csrf: csrfToken,
					},
					{
						action: `/api/guests/${guestId}/rating`,
						method: 'POST',
					},
				)
			}
		},
		[ratingFetcher, guestId, rating, csrfToken],
	)

	const debouncedEditSubmit = useDebouncedCallback(editSubmit, 1000)

	useEffect(() => {
		if (!isFirstRender) {
			debouncedEditSubmit()
		} else {
			setIsFirstRender(false)
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [rating])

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
				showRating,
			})
		}
	}, [
		detailsTab,
		coreFields,
		customFields,
		miniGuestFormId,
		setExistingForm,
		title,
		showRating,
	])

	return !contactId ? (
		Array.from({length: 5}).map((_v, i) => (
			<Skeleton className="rounded-md w-full h-9 mb-3" key={i} />
		))
	) : (
		<motion.div
			initial={{opacity: 0}}
			animate={{opacity: detailsTab === title ? 1 : 0}}
			transition={{duration: 0.1, ease: 'easeInOut'}}
			className={cn(
				'relative flex flex-col justify-between outline-none bg-accent border rounded-md px-2 mt-0 !h-[0px]',
				detailsTab === title ? 'grow' : 'order-last',
			)}
		>
			<Button
				type="button"
				variant="ghost"
				size="sm"
				onClick={() => setDetailsTab(title + '-edit')}
				tooltipText="Edit your event form"
				className="absolute z-10 top-1 right-1 text-muted-foreground hover:text-primary"
			>
				<span>Edit Form</span>
				<PencilEdit02Icon className="size-4" />
			</Button>
			<ScrollArea className="mt-10">
				{showRating ? (
					<RatingInput
						value={rating}
						onValueChange={value => setRating(value)}
					/>
				) : null}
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
		</motion.div>
	)
}
