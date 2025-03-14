import {type LoaderFunctionArgs} from '@remix-run/node'
import {requireUser} from '~/utils/auth/auth.server'
import {prisma} from '~/utils/data/db.server'

export const GROUP_PATH_REGEX = /\/groups\/(?<groupId>\w+)/

export const handle = {
	breadcrumb: 'Groups',
}

export async function loader({request}: LoaderFunctionArgs) {
	const {client} = await requireUser(request)
	const groupId = new URL(request.url).searchParams.get('groupId')

	if (groupId) {
		const [selectedGroup, otherGroups] = await Promise.all([
			prisma.group.findUnique({
				where: {id: groupId, clientId: client.id},
				select: {id: true, name: true},
			}),
			prisma.group.findMany({
				where: {clientId: client.id, id: {not: groupId}},
				select: {id: true, name: true},
				orderBy: {name: 'asc'},
			}),
		])
		return {
			groups: selectedGroup ? [selectedGroup, ...otherGroups] : otherGroups,
		}
	}

	const groups = await prisma.group.findMany({
		where: {clientId: client.id},
		select: {
			id: true,
			name: true,
		},
		orderBy: {name: 'asc'},
	})
	return {groups}
}
