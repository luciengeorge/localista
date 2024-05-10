import {type Customer} from '@prisma/client'
import {prisma} from '../db.server'

export const customerExtensions = {
	result: {
		customer: {
			shippingAddress: {
				needs: {id: true},
				compute(customer: Customer) {
					return prisma.address.findUnique({
						where: {
							id: customer.id,
							type: 'shipping',
						},
					})
				},
			},
			billingAddress: {
				needs: {id: true},
				compute(customer: Customer) {
					return prisma.address.findUnique({
						where: {
							id: customer.id,
							type: 'billing',
						},
					})
				},
			},
		},
	},
}
