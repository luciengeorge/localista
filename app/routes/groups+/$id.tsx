import {invariantResponse} from '@epic-web/invariant'
import {Delete02Icon, PencilEdit01Icon, UserGroupIcon} from '@hugeicons/react'
import {
	type Contact,
	type ContactImage,
	type ContactImageVariant,
	type GroupMember,
} from '@prisma/client'
import {
	type ActionFunctionArgs,
	type LoaderFunctionArgs,
	type MetaFunction,
} from '@remix-run/node'
import {Link, Outlet, useLoaderData} from '@remix-run/react'
import {capitalCase} from 'change-case'
import {useState} from 'react'
import {ConfirmDeleteDialog} from '~/components/confirm_delete_dialog'
import {GroupMemberCard} from '~/components/group_member_card'
import {Button, buttonVariants} from '~/components/ui/button'
import {Card, CardContent, CardFooter, CardHeader} from '~/components/ui/card'
import {H1} from '~/components/ui/heading'
import {requireUser} from '~/utils/auth/auth.server'
import {redirectWithToast} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/data/db.server'
import {validatePostRequest} from '~/utils/forms/forms.server'
import {cn} from '~/utils/misc/misc'

export type Member = Pick<GroupMember, 'id'> & {
	contact: Pick<Contact, 'id' | 'firstName' | 'lastName' | 'email'> & {
		image:
			| (Pick<ContactImage, 'id'> & {
					variants: Array<Pick<ContactImageVariant, 'url'>>
			  })
			| null
	}
}

export type LoaderReturnType = Awaited<ReturnType<typeof loader>>

export const handle = {
	breadcrumb: (data: LoaderReturnType) => data.group?.name,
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
			title: 'Group | Localista',
		},
		{
			name: 'og:title',
			property: 'og:title',
			content: 'Group | Localista',
		},
		{
			name: 'og:url',
			property: 'og:url',
			content: `https://app.localista.ai/groups/${data?.group.id}`,
		},
	]
}

export async function loader({request, params}: LoaderFunctionArgs) {
	const {user, client} = await requireUser(request)

	const id = params.id
	invariantResponse(id, 'Group ID is required', {status: 400})

	const group = await prisma.group.findUnique({
		where: {id, clientId: client.id},
		select: {
			id: true,
			name: true,
			members: {
				select: {
					id: true,
					contact: {
						select: {
							id: true,
							firstName: true,
							lastName: true,
							preferredCommunicationChannel: true,
							image: {
								select: {
									id: true,
									variants: {
										select: {
											id: true,
											url: true,
										},
									},
								},
							},
						},
					},
				},
			},
		},
	})
	invariantResponse(group, 'Not Found', {status: 404})

	return {group, user}
}

export async function action({request, params}: ActionFunctionArgs) {
	const {client} = await requireUser(request)
	await validatePostRequest(request)

	const id = params.id
	invariantResponse(id, 'Group ID is required', {status: 400})

	await prisma.group.delete({
		where: {id, clientId: client.id},
		select: {
			id: true,
		},
	})

	return await redirectWithToast('/groups', {
		status: 'success',
		description: 'Group deleted successfully.',
	})
}

export default function Group() {
	const {group, user} = useLoaderData<typeof loader>()

	const [open, setOpen] = useState(false)
	const redirectTo = new URLSearchParams({
		redirectTo: `/groups/${group.id}`,
	})
	const flows = [
		{
			id: 'sample-contacts',
			title: 'Add from CRM',
			icon: UserGroupIcon,
			to: ['/contacts', redirectTo].join('?'),
			cta: 'Add contacts',
		},
	]

	return (
		<>
			<div className="flex flex-col">
				<div className="flex items-center justify-between mb-3 grow">
					<H1>{group.name}</H1>
					<div className="flex items-center justify-end gap-3">
						<Link
							to="./edit"
							className={cn(
								buttonVariants({variant: 'link', size: 'icon'}),
								'px-0 bg-accent text-secondary-700 hover:text-primary',
							)}
						>
							<PencilEdit01Icon className="size-6" />
						</Link>
						<Button
							type="button"
							variant="link-destructive"
							size="icon"
							onClick={() => setOpen(true)}
							className="p-0 bg-accent flex items-center justify-center text-destructive group focus:outline-none text-xs"
						>
							<span className="sr-only">delete group</span>
							<Delete02Icon className="size-6" />
						</Button>
						<ConfirmDeleteDialog
							id={group.id}
							open={open}
							setOpen={setOpen}
							resource="group"
						/>
					</div>
				</div>
				{group.members.length === 0 ? (
					<div className="flex flex-col grow mx-auto items-center justify-center gap-10">
						<h2>
							Welcome {capitalCase(user.firstName)} 👋 Let's add contacts to
							your group
						</h2>
						<div className="grid grid-cols-1 w-full gap-6">
							{flows.map(flow => (
								<Card key={flow.id}>
									<CardHeader className="items-center">
										<div className="mx-auto flex size-20 flex-shrink-0 items-center justify-center rounded-full bg-background sm:mx-0">
											<flow.icon
												className="size-10 text-primary"
												aria-hidden="true"
											/>
										</div>
									</CardHeader>
									<CardContent className="flex flex-col gap-10 items-center justify-center">
										<span>{flow.title}</span>
									</CardContent>
									<CardFooter>
										<Link
											to={flow.to}
											className={cn(buttonVariants(), 'w-full')}
										>
											{flow.cta}
										</Link>
									</CardFooter>
								</Card>
							))}
						</div>
					</div>
				) : (
					<div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5 gap-3">
						{group.members.map(member => (
							<GroupMemberCard key={member.id} member={member} />
						))}
					</div>
				)}
			</div>
			<Outlet />
		</>
	)
}
