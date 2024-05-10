import {type Url} from '@prisma/client'
import {requireUser} from '../auth.server'
import {requireClient} from '../client.server'
import {prisma} from '../db.server'
import {type ProviderUser} from '../providers/provider'
import {SalesforceApi} from './api.server'

export async function handleSalesforceCallback(
	request: Request,
	profile: ProviderUser,
) {
	const user = await requireUser(request)
	const client = await requireClient(request)
	const data = Object.entries(profile.urls)
		.map(([name, value]) => {
			if (!name || !value) {
				return null
			}
			return {
				name,
				value,
				clientId: user.client.id,
			}
		})
		.filter(Boolean) as Pick<Url, 'name' | 'value' | 'clientId'>[]

	await prisma.url.createMany({
		data,
	})

	const salesforces = new SalesforceApi(client.id)
	const accounts = await salesforces.accounts()
	accounts.forEach(async account => {
		await prisma.customer.create({
			data: {
				name: account.Name,
				salesforceId: account.Id,
				phone: account.Phone,
				type: account.Type,
				clientId: client.id,
				addresses: {
					createMany: {
						data: [
							{
								street: account.BillingStreet,
								city: account.BillingCity,
								state: account.BillingState,
								postalCode: account.BillingPostalCode,
								country: account.BillingCountry,
								type: 'billing',
							},
							{
								street: account.ShippingStreet,
								city: account.ShippingCity,
								state: account.ShippingState,
								postalCode: account.ShippingPostalCode,
								country: account.ShippingCountry,
								type: 'shipping',
							},
						],
					},
				},
			},
		})
	})
}
