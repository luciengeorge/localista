import {type LoaderFunctionArgs, type MetaFunction} from '@remix-run/node'
import {useLoaderData, useNavigate} from '@remix-run/react'
import {useCallback, useEffect, useState} from 'react'
import {Dialog, DialogContent} from '~/components/ui/dialog'
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'
import {getReferrerRoute} from '~/utils/misc'
import {ContactForm, action} from './__contact_form'

export {action}

export const meta: MetaFunction<typeof loader> = ({matches}) => {
	const parentMeta = matches
		.flatMap(match => match.meta ?? [])
		.filter(meta => !('title' in meta))
		.filter(
			meta =>
				'name' in meta && !['og:title', 'og:url'].includes(meta.name as string),
		)
	return [
		...parentMeta,
		{
			title: 'New Contact | Localista',
		},
		{
			name: 'og:title',
			property: 'og:title',
			content: 'New Contact | Localista',
		},
		{
			name: 'og:url',
			property: 'og:url',
			content: 'https://app.localista.ai/contacts/new',
		},
	]
}

export async function loader({request}: LoaderFunctionArgs) {
	const {client} = await requireUser(request)

	const referrer = getReferrerRoute(request).includes('new')
		? '/contacts'
		: getReferrerRoute(request)
	const customFields = await prisma.customField.findMany({
		where: {clientId: client.id},
		select: {
			id: true,
			label: true,
			name: true,
			datatype: true,
			defaultData: true,
			contactCustomFields: {
				select: {
					id: true,
					customFieldId: true,
					data: true,
					contactId: true,
				},
			},
		},
	})
	return {referrer, customFields}
}

export default function NewContact() {
	const {referrer, customFields} = useLoaderData<typeof loader>()
	const [open, setOpen] = useState(false)
	const navigate = useNavigate()
	const onOpenChange = useCallback(
		(value: boolean) => {
			setOpen(value)
			if (!value) {
				setTimeout(() => navigate(referrer), 200)
			}
		},
		[navigate, referrer],
	)

	useEffect(() => {
		setOpen(true)
	}, [])

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="max-h-[90%] overflow-scroll max-w-4xl">
				<ContactForm referrer={referrer} clientCustomFields={customFields} />
			</DialogContent>
		</Dialog>
	)
}
