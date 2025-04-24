import {invariantResponse} from '@epic-web/invariant'
import {type MappedCrmField} from '@prisma/client'
import {PrismaClientKnownRequestError} from '@prisma/client/runtime/library'
import {data} from 'react-router'
import {sendAppsignalError} from '~/utils/analytics/appsignal.server'
import {requireUser} from '~/utils/auth/auth.server'
import {prisma} from '~/utils/data/db.server.ts'
import {validatePostRequest} from '~/utils/forms/forms.server'
import type {Route} from './+types/index'

type MakeOptional<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>
type MapField = MappedCrmField & {isDirty: boolean; isValid: boolean}
type DataParsedItems = Array<
	MakeOptional<MapField, 'id' | 'isValid' | 'isDirty'>
>

export async function loader({request}: Route.LoaderArgs) {
	try {
		const {client} = await requireUser(request)
		const url = new URL(request.url)

		invariantResponse(
			url.searchParams.has('provider'),
			'Must include provider query params',
		)

		const result = await prisma.$transaction([
			prisma.mappedCrmField.count({
				where: {
					clientId: client.id,
					provider: url.searchParams.get('provider') as
						| 'SALESFORCE'
						| 'HUBSPOT',
				},
			}),
			prisma.mappedCrmField.findMany({
				where: {
					clientId: client.id,
					provider: url.searchParams.get('provider') as
						| 'SALESFORCE'
						| 'HUBSPOT',
				},
				orderBy: {
					createdAt: 'asc',
				},
			}),
		])
		return data(
			{status: 'success', fields: result[1], total: result[0]} as const,
			{status: 200},
		)
	} catch (error: Error | PrismaClientKnownRequestError | unknown) {
		return data(
			{
				status: 'error',
				message:
					error instanceof Error ||
					error instanceof PrismaClientKnownRequestError
						? error.message
						: 'Internal Error',
			} as const,
			{status: 500},
		)
	}
}

export async function action({request}: Route.ActionArgs) {
	try {
		const formData = await validatePostRequest(request)
		const formDataAsObject = Object.fromEntries([...formData.entries()])
		const dataParsed = Object.keys(formDataAsObject).reduce<{
			deleted: Array<string>
			items: DataParsedItems
		}>(
			(acc, item) => {
				const [indexPart, keyPart] = item.split('.')

				if (keyPart && keyPart === 'delete') {
					acc.deleted.push(formDataAsObject[item] as string)
					return acc
				}

				const arr = indexPart?.match(/\d+/)

				if (!arr) return acc

				const index = arr[0] ? parseInt(arr[0]) : -1

				if (!acc.items[index]) {
					acc.items[index] = {
						[keyPart as keyof Omit<MapField, 'id' | 'isValid' | 'isDirty'>]:
							formDataAsObject[item] as any,
					} as Omit<MapField, 'id' | 'isValid' | 'isDirty'>

					return acc
				}

				acc.items[index][keyPart as keyof MapField] = formDataAsObject[
					item
				] as never
				return acc
			},
			{deleted: [], items: []},
		)

		await prisma.$transaction(async tx => {
			if (dataParsed.deleted.length) {
				await tx.mappedCrmField.deleteMany({
					where: {
						id: {
							in: dataParsed.deleted,
						},
					},
				})
			}
			if (dataParsed.items.length) {
				await Promise.all(
					dataParsed.items.map(item => {
						if (item.id?.length && !item.isDirty) return Promise.resolve(true)

						delete item.isDirty

						if (!item.id?.length) {
							delete item.id
						}

						return tx.mappedCrmField.upsert({
							where: {id: item.id || ''},
							update: {
								...item,
								provider: item.provider,
							},
							create: {
								...item,
								provider: item.provider,
							},
						})
					}),
				)
			}
		})

		return {status: 'success'} as const
	} catch (error: Error | Response | unknown) {
		let message = 'Oups.. Something wrong happened try again or contact us'

		if (error instanceof Response) {
			if (error.status >= 500) sendAppsignalError(error)

			message = process.env.NODE_ENV === 'development' ? '' : message
		}

		if (error instanceof Error) {
			sendAppsignalError(error)
			message = process.env.NODE_ENV === 'development' ? error.message : message
		}

		return {status: 'error', message} as const
	}
}
