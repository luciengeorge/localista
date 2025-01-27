import {PrismaClientKnownRequestError} from '@prisma/client/runtime/library'
import {data, type LoaderFunctionArgs} from '@remix-run/node'
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'
import {unified} from '~/utils/unified.server'

export async function loader({request}: LoaderFunctionArgs) {
	try {
		const {user} = await requireUser(request)
		const connection = await prisma.connection.findFirstOrThrow({
			where: {
				userId: user.id,
				providerName: {in: ['salesforce', 'hubspot']},
			},
			select: {providerId: true, providerName: true},
		})
		const campaigns = await unified.list.listMartechLists({
			connectionId: connection.providerId,
		})

		return campaigns
	} catch (error: Error | PrismaClientKnownRequestError | unknown) {
		const serverError = 'Oups.. Something wrong, please try again or contact us'
		const message =
			error instanceof Error || error instanceof PrismaClientKnownRequestError
				? process.env.NODE_ENV === 'development'
					? error.message
					: serverError
				: serverError

		return data(
			{
				message:
					process.env.NODE_ENV === 'development'
						? error instanceof Error
							? error.message
							: message
						: message,
			},
			{
				status: 500,
			},
		)
	}
}
