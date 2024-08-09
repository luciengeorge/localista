import {json, type LoaderFunctionArgs} from '@remix-run/node'
import {useLoaderData} from '@remix-run/react'
import {GroupIcon} from '~/components/icons/group_icon'
import {GroupForm, action} from '~/routes/groups+/__group_form'
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'

export {action}

export async function loader({request}: LoaderFunctionArgs) {
	const {client} = await requireUser(request)

	const contacts = await prisma.contact.findMany({
		where: {
			clientId: client.id,
		},
		select: {
			id: true,
			firstName: true,
			lastName: true,
		},
	})

	return json({contacts})
}

export default function GroupNew() {
	const {contacts} = useLoaderData<typeof loader>()
	return (
		<div className="grid md:grid-cols-3 h-full">
			<div className="col-start-2 w-full my-auto border border-primary p-3 rounded-lg bg-white/50">
				<div className="flex flex-col items-start justify-center">
					<div className="flex items-center gap-3 mb-4">
						<div className="mx-auto flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-primary-100 sm:mx-0 sm:h-10 sm:w-10">
							<GroupIcon
								className="h-6 w-6 text-primary-600"
								aria-hidden="true"
							/>
						</div>
						<h1 className="heading">Create a new group</h1>
					</div>
					<GroupForm contacts={contacts} />
				</div>
			</div>
		</div>
	)
}
