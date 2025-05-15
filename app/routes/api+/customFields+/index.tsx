import {requireUser} from '@/utils/auth/auth.server'
import {prisma} from '@/utils/data/db.server'
import {data} from 'react-router'
import {PrismaClientKnownRequestError} from '~/prisma/client/runtime/library'
import type {Route} from './+types/index'

export async function loader({request}: Route.LoaderArgs) {
	try {
		const {client} = await requireUser(request)
		const url = new URL(request.url)
		const prismaRequestParams = new Map()
		prismaRequestParams.set('where', {clientId: client.id})

		for (const [key, value] of url.searchParams.entries()) {
			if (value.match(/^\d+$/)) {
				if (key === 'limit') {
					prismaRequestParams.set('take', parseInt(value))
					continue
				}

				prismaRequestParams.set(key, parseInt(value))
				continue
			}

			if (key === 'cursor') {
				prismaRequestParams.set(key, {id: value})
				prismaRequestParams.set('skip', 1)
				continue
			}

			if (key === 'label') {
				prismaRequestParams.set('where', {
					clientId: client.id,
					label: {contains: value, mode: 'insensitive'},
				})
				continue
			}

			prismaRequestParams.set(key, value)
		}

		const result = await prisma.$transaction([
			prisma.customField.count({where: {clientId: client.id}}),
			prisma.customField.findMany({
				...Object.fromEntries(prismaRequestParams.entries()),
			}),
		])

		return data(
			{fields: result[1], total: result[0], status: 'success'} as const,
			{status: 200},
		)
	} catch (error: PrismaClientKnownRequestError | unknown) {
		return data(
			{
				status: 'error',
				message:
					process.env.NODE_ENV === 'development'
						? error instanceof PrismaClientKnownRequestError
							? error.message
							: 'Internal Error'
						: 'Internal Error',
			} as const,
			{status: 500},
		)
	}
}
