import XCrossIcon from "@/components/icons/xcross-icon";
import {type action as deleteContactTagAction} from '@/routes/contactTags+/$id'
import {type ContactTag, type Tag} from '@prisma/client'
import {useFetcher} from 'react-router'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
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
					<XCrossIcon className="size-3" />
				</button>
			</fetcher.Form>
			{contactTag.tag.name}
		</Badge>
	)
}
