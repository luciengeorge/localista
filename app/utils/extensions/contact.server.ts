import {AddressType, type Contact} from '@prisma/client'
import {prisma} from '../db.server.ts'

export const contactExtensions = {
	result: {
		contact: {
			shippingAddress: {
				needs: {id: true},
				compute(contact: Contact) {
					return prisma.address.findUnique({
						where: {
							id: contact.id,
							type: AddressType.SHIPPING,
						},
					})
				},
			},
			billingAddress: {
				needs: {id: true},
				compute(contact: Contact) {
					return prisma.address.findUnique({
						where: {
							id: contact.id,
							type: AddressType.BILLING,
						},
					})
				},
			},
		},
	},
}
