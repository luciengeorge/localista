import {getFormProps, useForm} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {invariantResponse} from '@epic-web/invariant'
import {MinusSignIcon, PlusSignIcon} from '@hugeicons/react'
import {type LoaderFunctionArgs, type MetaFunction} from '@remix-run/node'
import {useFetcher, useLoaderData} from '@remix-run/react'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {ContactEdit} from '~/components/contact_edit'
import {Button} from '~/components/ui/button'
import {type action as guestPlusOneAction} from '~/routes/api+/guests+/$id+/plusOnes'
import {prisma} from '~/utils/db.server'
import {getGuestlistFieldInfos} from '~/utils/guests.server'
import {GuestPlusOneSchema} from '~/utils/guests/schemas'
export const handle = {
	breadcrumb: 'edit',
}

export const meta: MetaFunction<typeof loader> = ({matches, data}) => {
	const parentMeta = matches
		.flatMap(match => (match.id === 'root' ? (match.meta ?? []) : []))
		.filter(
			meta =>
				!('title' in meta) &&
				'name' in meta &&
				!['og:title', 'og:url'].includes(meta.name as string),
		)

	return [
		...parentMeta,
		{
			title: 'Edit Guest | Localista',
		},
		{
			name: 'og:title',
			property: 'og:title',
			content: 'Edit Guest | Localista',
		},
		{
			name: 'og:url',
			property: 'og:url',
			content: `https://app.localista.ai/events/${data?.guest.eventId}/guests/${data?.guest.id}/edit`,
		},
	]
}

export async function loader({params}: LoaderFunctionArgs) {
	const guestId = params.guestId
	invariantResponse(guestId, 'Guest ID is required', {status: 400})
	const guest = await prisma.guest.findUnique({
		where: {
			id: guestId,
		},
		select: {
			id: true,
			eventId: true,
			plusOnes: true,
			contact: {
				omit: {createdAt: true, updatedAt: true},
				include: {
					client: {
						select: {
							customFields: {
								select: {
									id: true,
									label: true,
									name: true,
									datatype: true,
									defaultData: true,
									contactCustomFields: {
										where: {contact: {guests: {some: {id: guestId}}}},
										select: {
											id: true,
											data: true,
											customFieldId: true,
											contactId: true,
										},
									},
								},
							},
						},
					},
					image: {
						select: {
							id: true,
							variants: {
								select: {url: true},
							},
						},
					},
					contactTags: {
						select: {
							id: true,
							tag: {
								select: {
									id: true,
									name: true,
								},
							},
						},
					},
				},
			},
		},
	})
	invariantResponse(guest, 'Guest not found', {status: 404})

	const guestListFieldInfos = await getGuestlistFieldInfos(guest.eventId)
	return {guest, guestListFieldInfos}
}

export default function GuestEdit() {
	const {guest, guestListFieldInfos} = useLoaderData<typeof loader>()
	const [form] = useForm({
		id: `guest-plus-one-form-${guest.id}`,
		constraint: getZodConstraint(GuestPlusOneSchema),
		onValidate({formData}) {
			return parseWithZod(formData, {schema: GuestPlusOneSchema})
		},
	})
	const fetcher = useFetcher<typeof guestPlusOneAction>()
	const contact = guest.contact

	return (
		<>
			<fetcher.Form
				{...getFormProps(form)}
				method="POST"
				action={`/api/guests/${guest.id}/plusOnes`}
				className="flex items-center gap-2"
			>
				<AuthenticityTokenInput />
				<HoneypotInputs />
				<Button
					variant="default"
					disabled={guest.plusOnes === 0 || fetcher.state !== 'idle'}
					name="intent"
					value="decrement"
				>
					<MinusSignIcon className="size-4" />
					<span className="sr-only">Add Plus One</span>
				</Button>
				{fetcher.state === 'idle' && fetcher.data?.status === 'success'
					? fetcher.data.result.plusOnes
					: guest.plusOnes}
				<Button
					name="intent"
					value="increment"
					disabled={fetcher.state !== 'idle'}
				>
					<PlusSignIcon className="size-4" />
					<span className="sr-only">Add Plus One</span>
				</Button>
			</fetcher.Form>
			<ContactEdit
				contact={contact}
				guestListFieldInfos={guestListFieldInfos}
			/>
		</>
	)
}
