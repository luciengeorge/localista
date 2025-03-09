import {data, type LoaderFunctionArgs} from '@remix-run/node'
import {PrismaClientKnownRequestError} from '@prisma/client/runtime/library'
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'

export async function loader({request}: LoaderFunctionArgs) {
	try {
		const {client} = await requireUser(request)
		const url = new URL(request.url)
		const prismaRequestParams = new Map(); 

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

			prismaRequestParams.set(key, value)
		}

		console.log(
			await prisma.$transaction([
				prisma.customField.count({where: {clientId: client.id}}),
				await prisma.customField.findMany({
					...(prismaRequestParams.size && Object.fromEntries(prismaRequestParams.entries())),
					where: {
						clientId: client.id,
					},
				})
			])
		);
		const customFields = await prisma.customField.findMany({
			...(prismaRequestParams.size && Object.fromEntries(prismaRequestParams.entries())),
			where: {
				clientId: client.id,
			},
		});

		return {fields: customFields, status: 'success'} as const 
	} catch(error: PrismaClientKnownRequestError | unknown) {
		return data(
			{
				status: 'error',
				message: process.env.NODE_ENV === 'development' ? error instanceof PrismaClientKnownRequestError ? error.message : 'Internal Error' : 'Internal Error',
			} as const,
			{status: 500}
		);
	}
}

