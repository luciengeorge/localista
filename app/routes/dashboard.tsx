import {Rsvp} from '@prisma/client'
import {type LoaderFunctionArgs, type MetaFunction} from '@remix-run/node'
import {useLoaderData} from '@remix-run/react'
import {H1} from '~/components/h1'
import {Card, CardContent} from '~/components/ui/card'
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'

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
			title: 'Dashboard | Localista',
		},
		{
			name: 'og:title',
			property: 'og:title',
			content: 'Dashboard | Localista',
		},
		{
			name: 'og:url',
			property: 'og:url',
			content: 'https://app.localista.ai/dashboard',
		},
	]
}

export async function loader({request}: LoaderFunctionArgs) {
	const {client} = await requireUser(request)

	const rsvps = await prisma.guest.count({
		where: {
			event: {clientId: client.id},
			OR: [{rsvp: Rsvp.YES}, {rsvp: Rsvp.MAYBE}],
		},
	})

	const checkins = await prisma.guest.count({
		where: {
			event: {clientId: client.id},
			eventCheckIns: {some: {NOT: {checkedInAt: null}}},
		},
	})

	const noshows = await prisma.guest.count({
		where: {
			event: {clientId: client.id},
			OR: [{rsvp: Rsvp.YES}, {rsvp: Rsvp.MAYBE}],
			eventCheckIns: {none: {}},
		},
	})

	const noShowsPercentage = noshows / rsvps
	return {rsvps, checkins, noshows, noShowsPercentage}
}

export default function Dashboard() {
	const {rsvps, checkins, noshows, noShowsPercentage} =
		useLoaderData<typeof loader>()
	return (
		<div className="flex flex-col justify-between grow">
			<H1 className="mb-10">Dashboard</H1>
			<div className="grid gap-4 grid-cols-2 grid-rows-2 w-full max-w-screen-lg mx-auto">
				<Card className="relative flex flex-col gap-3 items-center justify-center">
					<CardContent className="p-6">
						<h3 className="text-mega tabular-nums font-aeonik">{rsvps}</h3>
						<span className="absolute bottom-3 left-3 font-semibold text-gray-500 uppercase">
							Total RSVPs
						</span>
					</CardContent>
				</Card>
				<Card className="relative flex flex-col gap-3 items-center justify-center">
					<CardContent className="p-6">
						<h3 className="text-mega tabular-nums font-aeonik">{checkins}</h3>
						<span className="absolute bottom-3 left-3 font-semibold text-gray-500 uppercase">
							Event participations
						</span>
					</CardContent>
				</Card>
				<Card className="relative flex flex-col gap-3 items-center justify-center">
					<CardContent className="p-6">
						<h3 className="text-mega tabular-nums font-aeonik">{noshows}</h3>
						<span className="absolute bottom-3 left-3 font-semibold text-gray-500 uppercase">
							No shows
						</span>
					</CardContent>
				</Card>
				<Card className="relative flex flex-col gap-3 items-center justify-center">
					<CardContent className="p-6">
						<h3 className="text-mega tabular-nums font-aeonik">
							{noShowsPercentage}%
						</h3>
						<span className="absolute bottom-3 left-3 font-semibold text-gray-500 uppercase">
							% of no shows
						</span>
					</CardContent>
				</Card>
			</div>
			<div />
		</div>
	)
}
