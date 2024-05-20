import {AddressType, type Customer} from '@prisma/client'
import {prisma} from '../db.server.ts'

export const customerExtensions = {
	result: {
		customer: {
			shippingAddress: {
				needs: {id: true},
				compute(customer: Customer) {
					return prisma.address.findUnique({
						where: {
							id: customer.id,
							type: AddressType.SHIPPING,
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
							type: AddressType.BILLING,
						},
					})
				},
			},
		},
	},
}
