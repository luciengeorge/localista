import {Contact, Client} from '@prisma/client'
import {unified} from '~/utils/unified.server'
import type {
	GetCrmContactRequest,
	GetCrmLeadRequest,
	GetMartechMemberRequest,
	UpdateCrmContactRequest,
	UpdateCrmLeadRequest,
	UpdateMartechMemberRequest,
} from '@unified-api/typescript-sdk/sdk/models/operations'
import type {
	CrmContact,
	CrmLead,
	MarketingMember,
} from '@unified-api/typescript-sdk/sdk/models/shared'

export async function pushNewDataToCrm(contact: Pick<Contact, 'crmProvider' | 'crmId' | 'crmModule'>, submission: any, crmProvider: string | undefined, crmConnection: string | undefined, client: Pick<Client, 'preferences'>) {
		if (contact.crmId) {
			if (
				contact.crmProvider?.toLowerCase() === crmProvider &&
				client.preferences?.[
					'syncCrm' as keyof typeof client.preferences
				] &&
				crmConnection &&
				contact.crmModule &&
				contact.crmId
			) {
				const connectionId = crmConnection 
				const unifiedCaller: {
					[key: string]: {
						get: (
							params:
								| GetCrmLeadRequest
								| GetMartechMemberRequest
								| GetCrmContactRequest,
					) => Promise<CrmLead | MarketingMember | CrmContact>
					update: (
						params:
							| UpdateCrmLeadRequest
							| UpdateMartechMemberRequest
							| UpdateCrmContactRequest,
					) => Promise<CrmLead | MarketingMember | CrmContact>
				}
			} = {
				lead: {
					get: params => unified.crm.getCrmLead(params),
					update: params => unified.crm.updateCrmLead(params),
				},
				member: {
					get: params => unified.martech.getMartechMember(params),
					update: params => unified.martech.updateMartechMember(params),
				},
				contact: {
					get: params => unified.crm.getCrmContact(params),
					update: params => unified.crm.updateCrmContact(params),
				},
			}
			const result = await unifiedCaller[contact.crmModule].get({
				connectionId,
				id: contact.crmId,
				fields: ['name', 'emails'],
			})

			if (result) {
				const newName = `${submission.firstName.trim()} ${submission.lastName.trim()}`
				const emailIndex = result.emails?.findIndex(
					item => item.email?.toLowerCase() === submission.email,
				)
				const payload = {
					...(result.name === undefined ||
					newName.trim() !== result.name.trim()
						? {name: newName}
						: {}),
					...(result.emails === undefined
						? {emails: [{email: submission.email, type: 'OTHER'}]}
						: emailIndex === -1
							? {
									emails: result.emails.concat({
										email: submission.email,
										type: 'OTHER',
									}),
								}
							: {}),
				}

				if (Object.keys(payload).length) {
					await unifiedCaller[contact.crmModule].update({
						connectionId,
						id: contact.crmId,
						[contact.crmModule === 'lead' ||
						contact.crmModule === 'contact'
							? `crm${contact.crmModule[0].toUpperCase() + contact.crmModule.slice(1)}`
							: 'martechMember']: {...payload},
					})
				}
			}
		}
	}
}
