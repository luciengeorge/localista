import {Outlet, redirect} from 'react-router'
import {z} from 'zod'
import type {Route} from './+types/route'

export const WorkshopTypeSchema = z.enum(['workshops', 'visits'])

export type LoaderReturnType = Awaited<ReturnType<typeof loader>>

export const handle = {
	breadcrumb: (data: LoaderReturnType) => data.workshopType,
}

export async function loader({params}: Route.LoaderArgs) {
	const {id: eventId, workshopType} = params
	if (!WorkshopTypeSchema.safeParse(workshopType).success) {
		throw redirect(`/events/${eventId}/workshops`)
	}

	return {workshopType}
}

export default function WorkshopsBase() {
	return <Outlet />
}
