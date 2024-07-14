import {
	getFormProps,
	getInputProps,
	getTextareaProps,
	useForm,
	useInputControl,
} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {
	Dialog,
	DialogPanel,
	DialogTitle,
	Transition,
	TransitionChild,
} from '@headlessui/react'
import {XMarkIcon} from '@heroicons/react/24/outline'
import {
	CustomFieldDataType,
	type Contact,
	type ContactCustomField,
	type ContactImage,
	type ContactImageVariant,
	type CustomField,
} from '@prisma/client'
import {json, type ActionFunctionArgs} from '@remix-run/node'
import {Form, Link, useActionData, useNavigate} from '@remix-run/react'
import {ParseError, parsePhoneNumber} from 'libphonenumber-js/min'
import {useCallback, useEffect, useState} from 'react'
import {isValidPhoneNumber} from 'react-phone-number-input'
import 'react-phone-number-input/style.css'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {useSpinDelay} from 'spin-delay'
import {serverOnly$} from 'vite-env-only'
import {z} from 'zod'
import {ContactCustomFieldFieldset} from '~/components/contact_custom_field_fieldset'
import {CustomFieldDataSchema} from '~/components/custom_field'
import {ErrorList, Field, TextareaField} from '~/components/forms'
import {ContactAddIcon} from '~/components/icons/contact_add_icon'
import {Label} from '~/components/label'
import {PhoneInput} from '~/components/phone_input'
import {Spinner} from '~/components/spinner'
import {Button} from '~/components/ui/button'
import {requireUser} from '~/utils/auth.server'
import {validateCSRF} from '~/utils/csrf.server'
import {prisma} from '~/utils/db.server'
import {checkHoneypot} from '~/utils/honeypot.server'
import {useIsPending} from '~/utils/misc'
import {redirectWithToast} from '~/utils/toast.server'

export const CustomFieldSchema = z.object({
	id: z.string(),
	data: z.string().or(z.number()).optional(),
	contactCustomFieldId: z.string().optional(),
	currency: z.string().optional(),
	datatype: z.nativeEnum(CustomFieldDataType),
	label: z.string(),
})

export const ContactFormSchema = z.object({
	id: z.string().optional(),
	email: z.string().email(),
	firstName: z.string(),
	lastName: z.string(),
	birthdate: z.string().optional(),
	phone: z.string().optional(),
	mobilePhone: z.string().optional(),
	instagramHandle: z.string().optional(),
	description: z.string().optional(),
	page: z.string(),
	customFields: z.array(CustomFieldSchema),
})

export type EditableContact = Omit<
	Contact,
	'createdAt' | 'updatedAt' | 'accountId'
> & {
	contactCustomFields?: Array<
		Pick<ContactCustomField, 'id' | 'customFieldId' | 'data'>
	>
} & {
	image:
		| (Pick<ContactImage, 'id'> & {
				variants: Array<Pick<ContactImageVariant, 'url'>>
		  })
		| null
} & {
	client: {
		customFields: Array<
			Pick<CustomField, 'id' | 'defaultData' | 'datatype' | 'label'>
		>
	}
}

function getParsedPhoneNumber(phone?: string | null) {
	if (!phone) return null

	try {
		return parsePhoneNumber(phone)
	} catch (error) {
		if (error instanceof ParseError) {
			return null
		}
		throw error
	}
}

export const action = serverOnly$(async ({request}: ActionFunctionArgs) => {
	const {client} = await requireUser(request)
	const formData = await request.formData()
	await validateCSRF(formData, request.headers)
	checkHoneypot(formData)

	const submission = parseWithZod(formData, {
		schema: ContactFormSchema.transform((data, ctx) => {
			console.log(data)
			if (data.phone && !isValidPhoneNumber(data.phone)) {
				ctx.addIssue({
					path: ['phone'],
					message: 'Invalid phone number',
					code: z.ZodIssueCode.custom,
				})
			}
			if (data.mobilePhone && !isValidPhoneNumber(data.mobilePhone)) {
				ctx.addIssue({
					path: ['mobilePhone'],
					message: 'Invalid mobile phone number',
					code: z.ZodIssueCode.custom,
				})
			}
			return {
				...data,
				description: data.description || '',
				instagramHandle: data.instagramHandle?.startsWith('@')
					? data.instagramHandle
					: `@${data.instagramHandle}`,
				id: data.id || '__new_contact__',
				customFields: data.customFields.map(customField => ({
					id: customField.id,
					contactCustomFieldId: customField.contactCustomFieldId,
					data: {
						value: customField.data,
						...(customField.currency &&
						customField.datatype === CustomFieldDataType.MONEY
							? {currency: customField.currency}
							: {}),
					},
				})),
			}
		}),
	})

	if (submission.status !== 'success') {
		return json(
			{
				result: submission.reply(),
			},
			{
				status: submission.status === 'error' ? 400 : 200,
			},
		)
	}

	const {id, page, customFields, ...data} = submission.value
	console.log(customFields)

	await prisma.$transaction(async () => {
		await prisma.contact.upsert({
			where: {id},
			create: {
				...data,
				client: {connect: {id: client.id}},
			},
			update: data,
		})

		await Promise.all(
			customFields.map(customField => {
				return prisma.contactCustomField.upsert({
					where: {
						id:
							customField.contactCustomFieldId ||
							'__new_contact_custom_field__',
					},
					create: {
						customFieldId: customField.id,
						data: customField.data,
						contactId: id,
					},
					update: {
						customFieldId: customField.id,
						data: customField.data,
					},
				})
			}),
		)
	})

	return await redirectWithToast(`/contacts?page=${page}`, {
		description: `Contact ${id === '__new_contact__' ? 'created' : 'updated'}  successfully`,
		status: 'success',
	})
})

export function ContactForm({
	contact,
	page = '1',
}: {
	contact?: EditableContact
	page?: string
}) {
	const actionData = useActionData<typeof action>()
	const phone = getParsedPhoneNumber(contact?.phone)
	const [form, fields] = useForm({
		constraint: getZodConstraint(ContactFormSchema),
		onValidate({formData}) {
			return parseWithZod(formData, {schema: ContactFormSchema})
		},
		lastResult: actionData?.result,
		defaultValue: {
			id: contact?.id,
			email: contact?.email,
			firstName: contact?.firstName,
			lastName: contact?.lastName,
			birthdate: contact?.birthdate,
			description: contact?.description,
			instagramHandle: contact?.instagramHandle?.startsWith('@')
				? contact.instagramHandle.substring(1)
				: contact?.instagramHandle,
			customFields:
				contact?.client?.customFields?.map(customField => {
					const parsedData = customField.defaultData
						? CustomFieldDataSchema.parse(customField.defaultData)
						: {value: null}
					const contactCustomField = contact?.contactCustomFields?.find(
						contactCustomField =>
							contactCustomField.customFieldId === customField.id,
					)
					const contactCustomFieldData = contactCustomField?.data
						? CustomFieldDataSchema.parse(contactCustomField.data)
						: {value: null}
					return {
						id: customField.id,
						data: contactCustomFieldData.value || parsedData.value,
						...(contactCustomFieldData.currency || parsedData.currency
							? {
									currency: (contactCustomFieldData.currency ||
										parsedData.currency) as string,
								}
							: {}),
						contactCustomFieldId: contactCustomField?.id,
						datatype: customField.datatype,
						label: customField.label,
					}
				}) || [],
		},
	})

	const isPending = useIsPending()
	const isLoading = useSpinDelay(isPending)
	const [open, setOpen] = useState(false)
	const navigate = useNavigate()
	const closeDialog = useCallback(() => {
		setOpen(false)
		setTimeout(() => navigate(`/contacts?page=${page}`), 200)
	}, [navigate, page])
	const phoneField = useInputControl(fields.phone)
	const customFields = fields.customFields.getFieldList()

	useEffect(() => {
		setOpen(true)
	}, [contact])

	return (
		<Transition show={open}>
			<Dialog className="relative z-50" onClose={closeDialog}>
				<TransitionChild
					enter="ease-out duration-300"
					enterFrom="opacity-0"
					enterTo="opacity-100"
					leave="ease-in duration-200"
					leaveFrom="opacity-100"
					leaveTo="opacity-0"
				>
					<div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" />
				</TransitionChild>

				<div className="fixed inset-0 z-10 w-screen overflow-y-auto">
					<div className="flex min-h-full items-end justify-center p-4 text-center sm:items-center sm:p-0">
						<TransitionChild
							enter="ease-out duration-300"
							enterFrom="opacity-0 translate-y-4 sm:translate-y-0 sm:scale-95"
							enterTo="opacity-100 translate-y-0 sm:scale-100"
							leave="ease-in duration-200"
							leaveFrom="opacity-100 translate-y-0 sm:scale-100"
							leaveTo="opacity-0 translate-y-4 sm:translate-y-0 sm:scale-95"
						>
							<DialogPanel className="relative transform overflow-hidden rounded-lg bg-white px-4 pb-4 pt-5 text-left shadow-xl transition-all sm:my-8 w-full sm:max-w-3xl sm:p-6">
								<div className="absolute right-0 top-0 pr-4 pt-4 sm:block">
									<Link
										to={`/contacts?page=${page}`}
										className="rounded-md inline-block bg-white text-gray-400 hover:text-gray-500 focus:outline-none focus:ring-2 focus:ring-gray-400 focus:ring-offset-2"
									>
										<span className="sr-only">Close</span>
										<XMarkIcon className="h-6 w-6" aria-hidden="true" />
									</Link>
								</div>
								<div className="flex items-start w-full">
									<div className="mt-3 sm:mt-0 text-left w-full">
										<DialogTitle
											as="h3"
											className="text-base font-semibold leading-6 text-gray-900 flex items-center gap-3"
										>
											<div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-primary-100 sm:mx-0 sm:h-10 sm:w-10">
												<ContactAddIcon
													className="h-6 w-6 text-primary-600"
													aria-hidden="true"
												/>
											</div>
											{contact ? 'Edit your contact info' : 'Add a contact'}
										</DialogTitle>
										<div className="mt-2">
											<Form
												method="POST"
												{...getFormProps(form)}
												action={
													contact?.id
														? `/contacts/${contact.id}/edit`
														: '/contacts/new'
												}
											>
												<input type="hidden" name="page" value={page} />
												<AuthenticityTokenInput />
												<HoneypotInputs />
												{contact?.id ? (
													<input
														{...getInputProps(fields.id, {type: 'hidden'})}
													/>
												) : null}
												<div className="grid grid-cols-2 gap-10">
													<Field
														inputProps={{
															...getInputProps(fields.email, {type: 'text'}),
															placeholder: 'John@gmail.com',
														}}
														labelProps={{
															htmlFor: fields.email.id,
															children: 'Email',
														}}
														errors={fields.email.errors}
													/>
													<Field
														inputProps={{
															...getInputProps(fields.instagramHandle, {
																type: 'text',
															}),
														}}
														labelProps={{
															htmlFor: fields.instagramHandle.id,
															children: 'Instagram Handle',
														}}
														errors={fields.instagramHandle.errors}
														prefix="@"
													/>
												</div>
												<div className="grid grid-cols-2 gap-10">
													<Field
														inputProps={{
															...getInputProps(fields.firstName, {
																type: 'text',
															}),
															placeholder: 'John',
														}}
														labelProps={{
															htmlFor: fields.firstName.id,
															children: 'First name',
														}}
														errors={fields.firstName.errors}
													/>
													<Field
														inputProps={{
															...getInputProps(fields.lastName, {type: 'text'}),
															placeholder: 'Smith',
														}}
														labelProps={{
															htmlFor: fields.lastName.id,
															children: 'Last name',
														}}
														errors={fields.lastName.errors}
													/>
												</div>
												<div className="grid grid-cols-2 gap-10">
													<Field
														inputProps={{
															...getInputProps(fields.birthdate, {
																type: 'date',
															}),
															placeholder: '1999-01-01',
														}}
														labelProps={{
															htmlFor: fields.birthdate.id,
															children: 'Birthdate',
														}}
														errors={fields.birthdate.errors}
													/>
													<div>
														<Label htmlFor={fields.phone.id}>Phone</Label>
														<PhoneInput
															{...getInputProps(fields.phone, {type: 'text'})}
															onChange={phoneField.change}
															value={phone?.number}
															placeholder="+1 (702) 123-4567"
															className="mt-2"
														/>
														<div className="min-h-[32px]">
															<ErrorList errors={fields.phone.errors} />
														</div>
													</div>
												</div>
												<TextareaField
													textareaProps={{
														...getTextareaProps(fields.description),
														className: 'resize-none',
														placeholder: 'Jot something down here...',
													}}
													labelProps={{
														htmlFor: fields.description.id,
														children: 'Bio',
													}}
													errors={fields.description.errors}
												/>
												{customFields.map(customField => (
													<ContactCustomFieldFieldset
														key={customField.key}
														config={customField}
													/>
												))}
												<div className="flex justify-end gap-3">
													<Link
														className="mt-3 inline-flex justify-center items-center rounded-md bg-white px-3 py-2 text-sm font-semibold !text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 hover:bg-gray-50 sm:col-start-1 sm:mt-0"
														to={`/contacts?page=${page}`}
													>
														Cancel
													</Link>
													<Button
														disabled={isPending}
														className="flex items-center gap-3"
														variant={
															Boolean(form.errors?.length) ||
															Boolean(fields.firstName.errors?.length) ||
															Boolean(fields.lastName.errors?.length) ||
															Boolean(fields.birthdate.errors?.length)
																? 'destructive'
																: 'primary'
														}
													>
														{contact ? 'Save' : 'Add'}{' '}
														<Spinner active={isLoading} />
													</Button>
												</div>
											</Form>
										</div>
									</div>
								</div>
							</DialogPanel>
						</TransitionChild>
					</div>
				</div>
			</Dialog>
		</Transition>
	)
}
