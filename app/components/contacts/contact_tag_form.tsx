import {Cancel01Icon} from '@hugeicons/react'
import {type ContactTag, type Tag} from '@prisma/client'
import {useFetcher} from '@remix-run/react'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {type action as deleteContactTagAction} from '~/routes/contactTags+/$id'
import {Badge} from '../ui/badge'

export function ContactTagForm({
	contactTag,
}: {
	contactTag: Pick<ContactTag, 'id'> & {
		tag: Pick<Tag, 'name'>
	}
}) {
	const fetcher = useFetcher<typeof deleteContactTagAction>()
	return (
		<Badge key={contactTag.id} className="flex gap-1">
			<fetcher.Form method="POST" action={`/contactTags/${contactTag.id}`}>
				<AuthenticityTokenInput />
				<HoneypotInputs />
				<button type="submit" className="flex items-center">
					<span className="sr-only">delete tag</span>
					<Cancel01Icon className="size-3" />
				</button>
			</fetcher.Form>
			{contactTag.tag.name}
		</Badge>
	)
}
