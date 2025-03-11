import {type LoaderFunctionArgs} from '@remix-run/node'
import {Outlet, redirect} from '@remix-run/react'
import {z} from 'zod'

export const WorkshopTypeSchema = z.enum(['workshops', 'visits'])

export type LoaderReturnType = Awaited<ReturnType<typeof loader>>

export const handle = {
	breadcrumb: (data: LoaderReturnType) => data.workshopType,
}

export async function loader({params}: LoaderFunctionArgs) {
	const {id: eventId, workshopType} = params
	if (!WorkshopTypeSchema.safeParse(workshopType).success) {
		throw redirect(`/events/${eventId}/workshops`)
	}

	return {workshopType}
}

export default function WorkshopsBase() {
	return <Outlet />
}
