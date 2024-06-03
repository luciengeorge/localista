import {
	AddressType,
	CustomFieldType,
	type AccountCustomField,
	type Connection,
	type ContactCustomField,
	type Url,
} from '@prisma/client'
// import soapRequest from 'easy-soap-request'
import {CLIENT_NOT_FOUND} from '../client.server.ts'
import {prisma} from '../db.server.ts'
import {type ProviderUser} from '../providers/provider.ts'
import {SalesforceApi} from './api.server.ts'

export type SalesforcePartialConnection = Pick<
	Connection,
	'id' | 'refreshToken' | 'accessToken' | 'instanceUrl'
>

export async function handleSalesforceCallback({
	connection,
	profile,
	clientId,
}: {
	connection: SalesforcePartialConnection
	profile: ProviderUser
	clientId: string
}) {
	const client = await prisma.client.findUnique({
		where: {id: clientId},
	})
	if (!client) {
		throw new Error(CLIENT_NOT_FOUND)
	}

	const salesforceApi = new SalesforceApi({connection})

	// await whitelistWebhookUrl(client.id, accessToken)
	// await createApexWebhookClass(client.id, accessToken)
	// await createApexTrigger(client.id, accessToken)
	await createUrls(client.id, profile.urls)
	await createCustomFields(client.id, salesforceApi)
	await createAccounts(client.id, salesforceApi)
	await createContacts(client.id, salesforceApi)
}

async function createUrls(clientId: string, urls: Record<string, string>) {
	const data = Object.entries(urls)
		.map(([name, value]) => {
			if (!name || !value) {
				return null
			}
			return {
				name,
				value,
				clientId,
			}
		})
		.filter(Boolean) as Array<Pick<Url, 'name' | 'value' | 'clientId'>>

	await prisma.url.createMany({
		data,
	})
}

async function createCustomFields(
	clientId: string,
	salesforceApi: SalesforceApi,
) {
	const accountDescription = await salesforceApi.describeObject('Account')
	const contactDescription = await salesforceApi.describeObject('Contact')
	const accountCustomFields = [...accountDescription.fields]
		.filter(field => field.custom)
		.map(field => ({
			name: field.name,
			clientId,
			type: CustomFieldType.ACCOUNT,
			label: field.label,
			datatype: field.type,
		}))
	const contactCustomFields = [...contactDescription.fields]
		.filter(field => field.custom)
		.map(field => ({
			name: field.name,
			clientId,
			type: CustomFieldType.CONTACT,
			label: field.label,
			datatype: field.type,
		}))

	const customField = [...accountCustomFields, ...contactCustomFields]

	await prisma.customField.createMany({
		data: customField,
	})
}

async function createAccounts(clientId: string, salesforceApi: SalesforceApi) {
	const accounts = await salesforceApi.getAccounts()
	const clientCustomFields = await prisma.customField.findMany({
		where: {clientId, type: CustomFieldType.ACCOUNT},
	})
	await Promise.all(
		accounts.map(async salesforceAccount => {
			const customFields = extractCustomFields(salesforceAccount)
			const data = {
				name: salesforceAccount.Name,
				salesforceId: salesforceAccount.Id,
				phone: salesforceAccount.Phone,
				type: salesforceAccount.Type,
				clientId: clientId,
				addresses: {
					createMany: {
						data: [
							{
								street: salesforceAccount.BillingStreet,
								city: salesforceAccount.BillingCity,
								state: salesforceAccount.BillingState,
								postalCode: salesforceAccount.BillingPostalCode,
								country: salesforceAccount.BillingCountry,
								type: AddressType.BILLING,
							},
							{
								street: salesforceAccount.ShippingStreet,
								city: salesforceAccount.ShippingCity,
								state: salesforceAccount.ShippingState,
								postalCode: salesforceAccount.ShippingPostalCode,
								country: salesforceAccount.ShippingCountry,
								type: AddressType.SHIPPING,
							},
						],
						skipDuplicates: true,
					},
				},
				accountCustomFields: {
					createMany: {
						data: customFields
							.map(customField => {
								const clientCustomField = clientCustomFields.find(
									cf => cf.name === customField.key,
								)
								if (!clientCustomField) {
									return null
								}

								return {
									value: customField.value?.toString(),
									customFieldId: clientCustomField.id,
								}
							})
							.filter(Boolean) as Array<
							Pick<AccountCustomField, 'value' | 'customFieldId'>
						>,
						skipDuplicates: true,
					},
				},
			}
			return prisma.account.upsert({
				create: data,
				update: data,
				where: {salesforceId: salesforceAccount.Id},
			})
		}),
	)
}

async function createContacts(clientId: string, salesforceApi: SalesforceApi) {
	const contacts = await salesforceApi.getContacts()
	const clientCustomFields = await prisma.customField.findMany({
		where: {clientId, type: CustomFieldType.CONTACT},
	})
	const accounts = await prisma.account.findMany({
		where: {clientId},
		select: {salesforceId: true, id: true},
	})
	await Promise.all(
		contacts.map(async salesforceContact => {
			const customFields = extractCustomFields(salesforceContact)
			const account = accounts.find(
				a => a.salesforceId === salesforceContact.AccountId,
			)
			const data = {
				name: salesforceContact.Name,
				firstName: salesforceContact.FirstName,
				lastName: salesforceContact.LastName,
				salutation: salesforceContact.Salutation,
				email: salesforceContact.Email,
				phone: salesforceContact.Phone,
				photoUrl: salesforceContact.PhotoUrl,
				title: salesforceContact.Title,
				description: salesforceContact.Description,
				salesforceId: salesforceContact.Id,
				mobilePhone: salesforceContact.MobilePhone,
				birthdate: salesforceContact.Birthdate,
				...(account && {account: {connect: {id: account.id}}}),
				client: {connect: {id: clientId}},
				contactCustomFields: {
					createMany: {
						data: customFields
							.map(customField => {
								const clientCustomField = clientCustomFields.find(
									cf => cf.name === customField.key,
								)
								if (!clientCustomField) {
									return null
								}
								return {
									value: customField.value?.toString(),
									customFieldId: clientCustomField.id,
								}
							})
							.filter(Boolean) as Array<
							Pick<ContactCustomField, 'value' | 'customFieldId'>
						>,
					},
				},
			}
			const contact = await prisma.contact.upsert({
				create: data,
				update: data,
				where: {salesforceId: salesforceContact.Id},
			})

			return prisma.address.upsert({
				where: {
					addressableId: contact.id,
					addressableType: 'Contact',
				},
				create: {
					street: salesforceContact.MailingStreet,
					city: salesforceContact.MailingCity,
					state: salesforceContact.MailingState,
					postalCode: salesforceContact.MailingPostalCode,
					country: salesforceContact.MailingCountry,
					latitude: salesforceContact.MailingLatitude,
					longitude: salesforceContact.MailingLongitude,
					addressableId: contact.id,
					addressableType: 'Contact',
					type: AddressType.MAILING,
				},
				update: {
					street: salesforceContact.MailingStreet,
					city: salesforceContact.MailingCity,
					state: salesforceContact.MailingState,
					postalCode: salesforceContact.MailingPostalCode,
					country: salesforceContact.MailingCountry,
				},
			})
		}),
	)
}

function extractCustomFields(
	account: Record<string, any>,
): Array<{key: string; value: any}> {
	const customFields: Array<{key: string; value: any}> = []
	for (const key in account) {
		if (key.endsWith('__c')) {
			customFields.push({key, value: account[key]})
		}
	}
	return customFields
}

// async function createApexWebhookClass(clientId: string, accessToken: string) {
// 	const url = await prisma.url.findUnique({
// 		where: {
// 			clientId_name: {
// 				clientId: clientId,
// 				name: 'tooling_rest',
// 			},
// 		},
// 		select: {value: true},
// 	})

// 	if (!url) return

// 	const toolingUrl =
// 		url.value.replace('{version}', API_VERSION) + 'sobjects/ApexClass'
// 	const response = await fetch(toolingUrl, {
// 		method: 'POST',
// 		headers: {
// 			'Content-Type': 'application/json',
// 			Authorization: `Bearer ${accessToken}`,
// 		},
// 		body: JSON.stringify({
// 			Name: 'Webhook',
// 			Body: `public class Webhook implements HttpCalloutMock { public static HttpRequest request;  public static HttpResponse response; public HTTPResponse respond(HTTPRequest req) {      request = req;     response = new HttpResponse();     response.setStatusCode(200);      return response;  }  public static String jsonContent(List<Object> triggerNew, List<Object> triggerOld) {     String newObjects = '[]';      if (triggerNew != null) {         newObjects = JSON.serialize(triggerNew);      }      String oldObjects = '[]';      if (triggerOld != null) {          oldObjects = JSON.serialize(triggerOld);     }     String userId = JSON.serialize(UserInfo.getUserId());      String content = '{"new": ' + newObjects + ', "old": ' + oldObjects + ', "userId": ' + userId + '}';      return content;  } @future(callout=true)  public static void callout(String url, String content) {     if (Test.isRunningTest()) {       Test.setMock(HttpCalloutMock.class, new Webhook());     }      Http h = new Http();      HttpRequest req = new HttpRequest();      req.setEndpoint(url);      req.setMethod('POST');     req.setHeader('Content-Type', 'application/json');      req.setBody(content);     h.send(req);  }}`,
// 		}),
// 	})

// 	const data = await response.json()
// 	console.log('Apex Class created successfully:', data)
// }

// async function createApexTrigger(clientId: string, accessToken: string) {
// 	const payload = {
// 		ApiVersion: 60,
// 		Name: 'dynamicallyCreatedWebhook',
// 		Body: `trigger accountTrigger on Account (after insert, after update, after delete) {
//       System.debug('trigger hit');
//       String url = 'https://localista-03e731063fe5.herokuapp.com/salesforce/webhook';
//       String content = Webhook.jsonContent(Trigger.new, Trigger.old);
//       System.debug('about to call webhook');
//       Webhook.callout(url, content);
//       System.debug('after webhook call');
//     }`,
// 		TableEnumOrId: 'Account',
// 	}
// 	const url = await prisma.url.findUnique({
// 		where: {
// 			clientId_name: {
// 				clientId: clientId,
// 				name: 'tooling_rest',
// 			},
// 		},
// 		select: {value: true},
// 	})

// 	if (!url) return

// 	const toolingApiUrl =
// 		url.value.replace('{version}', API_VERSION) + 'sobjects/ApexTrigger'

// 	try {
// 		const response = await fetch(toolingApiUrl, {
// 			method: 'POST',
// 			headers: {
// 				'Content-Type': 'application/json',
// 				Authorization: `Bearer ${accessToken}`,
// 			},
// 			body: JSON.stringify(payload),
// 		})

// 		if (!response.ok) {
// 			throw new Error('Network response was not ok')
// 		}

// 		const data = await response.json()
// 		console.log('Apex Trigger created successfully:', data)
// 	} catch (error) {
// 		console.error('There was a problem with the fetch operation:', error)
// 	}
// }

// async function whitelistWebhookUrl(clientId: string, accessToken: string) {
// 	const url = await prisma.url.findUnique({
// 		where: {
// 			clientId_name: {
// 				clientId: clientId,
// 				name: 'metadata',
// 			},
// 		},
// 		select: {value: true},
// 	})

// 	if (!url) return

// 	const xml = `
//     <env:Envelope xmlns:env="http://schemas.xmlsoap.org/soap/envelope/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
//       <env:Header>
//         <urn:SessionHeader xmlns:urn="http://soap.sforce.com/2006/04/metadata">
//           <urn:sessionId>${accessToken}</urn:sessionId>
//         </urn:SessionHeader>
//       </env:Header>
//       <env:Body>
//         <createMetadata xmlns="http://soap.sforce.com/2006/04/metadata">
//           <metadata xsi:type="RemoteSiteSetting">
//             <fullName>localista</fullName>
//             <isActive>true</isActive>
//             <url>https://localista-03e731063fe5.herokuapp.com/salesforce/webhook</url>
//           </metadata>
//         </createMetadata>
//       </env:Body>
//     </env:Envelope>
//   `
// 	const {response} = await soapRequest({
// 		url: url.value.replace('{version}', API_VERSION),
// 		headers: {
// 			'Content-Type': 'text/xml',
// 			soapAction: 'RemoteSiteSetting',
// 		},
// 		xml,
// 	})

// 	console.log(response)
// }
