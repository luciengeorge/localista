import {
	getInputProps as getConformInputProps,
	getFormProps,
	useForm,
} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {CustomFieldType} from '@prisma/client'
import {
	unstable_createMemoryUploadHandler as createMemoryUploadHandler,
	json,
	unstable_parseMultipartFormData as parseMultipartFormData,
	type ActionFunctionArgs,
} from '@remix-run/node'
import {useFetcher} from '@remix-run/react'
import {camelCase, capitalCase} from 'change-case'
import clsx from 'clsx'
import Papa from 'papaparse'
import {useCallback, useRef, useState} from 'react'
import {useDropzone} from 'react-dropzone-esm'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {serverOnly$} from 'vite-env-only'
import {z} from 'zod'
import {Button} from '~/components/button'
import {ErrorList} from '~/components/forms'
import {CancelIcon} from '~/components/icons/cancel_icon'
import {CloudUploadIcon} from '~/components/icons/cloud_upload_icon'
import {ContactAddIcon} from '~/components/icons/contact_add_icon'
import {FileIcon} from '~/components/icons/file_icon'
import {ImportContactTable} from '~/components/import_contact_table'
import {Spinner} from '~/components/spinner'
import {useCsvImporter} from '~/providers/csv_importer_provider'
import {requireUser} from '~/utils/auth.server'
import {requireClient} from '~/utils/client.server'
import {validateCSRF} from '~/utils/csrf.server'
import {prisma} from '~/utils/db.server'
import {checkHoneypot} from '~/utils/honeypot.server'
import {redirectWithToast} from '~/utils/toast.server'
import {MAX_FILE_SIZE} from '../events+/__event_form'

const MatchesSchema = z.record(z.string(), z.string().optional())
const RowsSchema = z.array(z.record(z.string(), z.any().optional()))
const ImportContactSchema = z.object({
	rows: z.string(),
	matches: z.string(),
})

export const ContactSchema = z
	.object({
		firstName: z.string(),
		lastName: z.string(),
		email: z.string().email(),
		phone: z.string().optional(),
		birthdate: z.string().optional(),
		photoUrl: z.string().optional(),
		instagramHandle: z.string().optional(),
		description: z.string().optional(),
	})
	.passthrough()

export const ContactsSchema = z.array(ContactSchema)
const UPLOAD_FILE_INTENT = 'UPLOAD_FILE'
const UploadFileSchema = z.object({
	intent: z.literal(UPLOAD_FILE_INTENT),
	file: z.instanceof(File).refine(file => {
		return !file || file.size <= MAX_FILE_SIZE
	}, 'File size must be less than 5MB'),
})

const convertRowKeys = serverOnly$(
	(
		rows: z.infer<typeof RowsSchema>,
		matches: z.infer<typeof MatchesSchema>,
	) => {
		return rows.map(row => {
			const newRow: {[key: string]: any} = {}
			for (const [header, value] of Object.entries(row)) {
				const field = matches[header]
				if (field) {
					newRow[field] = value
				} else {
					newRow[camelCase(header)] = value
				}
			}
			return newRow
		})
	},
)

export async function loader() {
	return json({})
}

export async function action({request}: ActionFunctionArgs) {
	const client = await requireClient(request)
	await requireUser(request)
	const uploadHandler = createMemoryUploadHandler({maxPartSize: MAX_FILE_SIZE})
	const formData = await parseMultipartFormData(request, uploadHandler)
	await validateCSRF(formData, request.headers)
	checkHoneypot(formData)
	const intent = formData.get('intent')
	console.log({file: formData.get('file')})
	switch (intent) {
		case UPLOAD_FILE_INTENT:
			let parsedData:
				| Papa.ParseResult<z.infer<typeof ContactSchema>>
				| undefined
			const submission = await parseWithZod(formData, {
				schema: UploadFileSchema.transform(async (data, ctx) => {
					const fileContent = await data.file.text()
					Papa.parse<z.infer<typeof ContactSchema>>(fileContent, {
						header: true,
						skipEmptyLines: true,
						dynamicTyping: true,
						encoding: 'utf-8',
						chunk(
							results: Papa.ParseResult<z.infer<typeof ContactSchema>>,
							_parser: Papa.Parser,
						) {
							if (results.errors.length > 0) {
								ctx.addIssue({
									code: z.ZodIssueCode.custom,
									message: results.errors
										.map(error => error.message)
										.join(', '),
									path: ['file'],
								})
								return z.NEVER
							}
							parsedData = results
						},
						complete() {},
						error(error: Error, _file: Papa.LocalFile) {
							ctx.addIssue({
								code: z.ZodIssueCode.custom,
								message: error.message,
								path: ['file'],
							})
						},
					})
				}),
				async: true,
			})

			return json(
				{
					result: submission.reply(),
					data: parsedData,
				},
				{
					status: submission.status === 'error' ? 400 : 200,
				},
			)
		default:
			const sub = parseWithZod(formData, {
				schema: ImportContactSchema.transform((data, ctx) => {
					const matches = JSON.parse(data.matches || '{}')
					const rows = JSON.parse(data.rows || '[]')
					const parsedMatches = MatchesSchema.safeParse(matches)
					const parsedRows = RowsSchema.safeParse(rows)
					if (!parsedMatches.success) {
						ctx.addIssue({
							code: z.ZodIssueCode.custom,
							message: parsedMatches.error.message,
							path: ['matches'],
						})
						return z.NEVER
					}
					if (!parsedRows.success) {
						ctx.addIssue({
							code: z.ZodIssueCode.custom,
							message: parsedRows.error.message,
							path: ['rows'],
						})
						return z.NEVER
					}
					const contacts = convertRowKeys!(rows, matches)
					const parsedContacts = ContactsSchema.safeParse(contacts)
					if (!parsedContacts.success) {
						ctx.addIssue({
							code: z.ZodIssueCode.custom,
							message: parsedContacts.error.message,
							path: ['rows'],
						})
						return z.NEVER
					}
					return {contacts: parsedContacts.data}
				}),
			})

			if (sub.status !== 'success') {
				return json(
					{
						result: sub.reply(),
					},
					{
						status: sub.status === 'error' ? 400 : 200,
					},
				)
			}

			const {contacts} = sub.value

			prisma.$transaction(async _tx => {
				await Promise.all(
					contacts.map(async contact => {
						const {
							firstName,
							lastName,
							email,
							phone,
							mobilePhone,
							description,
							instagramHandle,
							birthdate,
							photoUrl,
							...customFields
						} = contact
						const data = {
							firstName,
							lastName,
							email,
							phone,
							mobilePhone,
							description,
							instagramHandle,
							birthdate,
							photoUrl,
							clientId: client.id,
						}

						const dbContact = await prisma.contact.upsert({
							where: {
								clientId_email: {
									clientId: client.id,
									email,
								},
							},
							create: data,
							update: data,
							select: {id: true},
						})

						await Promise.all(
							Object.entries(customFields).map(async ([key, value]) => {
								const customField = await prisma.customField.upsert({
									where: {
										clientId_type_name: {
											clientId: client.id,
											name: key,
											type: CustomFieldType.CONTACT,
										},
									},
									create: {
										clientId: client.id,
										name: key,
										type: CustomFieldType.CONTACT,
										datatype: typeof value,
										label: capitalCase(key),
									},
									update: {
										clientId: client.id,
										name: key,
										type: CustomFieldType.CONTACT,
										datatype: typeof value,
										label: capitalCase(key),
									},
									select: {id: true},
								})
								if (customField) {
									await prisma.contactCustomField.upsert({
										where: {
											customFieldId_contactId: {
												contactId: dbContact.id,
												customFieldId: customField.id,
											},
										},
										create: {
											contactId: dbContact.id,
											customFieldId: customField.id,
											value: (value as any).toString(),
										},
										update: {value: (value as any).toString()},
									})
								}
							}),
						)
					}),
				)
			})

			return await redirectWithToast('/contacts', {
				status: 'success',
				title: 'Contacts imported successfully',
				description: 'Your contacts have been imported successfully',
			})
	}
}

export default function ContactImport() {
	const [files, setFiles] = useState<Array<File>>([])
	const {state, dispatch} = useCsvImporter()
	const fetcher = useFetcher<typeof action>()
	const ref = useRef<HTMLFormElement>(null)
	const [form, fields] = useForm({
		id: 'upload-csv-file',
		lastResult: fetcher.data?.result,
		constraint: getZodConstraint(UploadFileSchema),
		onValidate({formData}) {
			return parseWithZod(formData, {schema: UploadFileSchema})
		},
		defaultValue: {
			intent: UPLOAD_FILE_INTENT,
		},
	})
	const fileInputRef = useRef<HTMLInputElement>(null)

	function handleDrop(acceptedFiles: Array<File>) {
		setFiles(acceptedFiles)

		const contactFile = acceptedFiles[0]
		if (contactFile && ref.current && fileInputRef.current) {
			const dataTransfer = new DataTransfer()
			dataTransfer.items.add(contactFile)
			fileInputRef.current.files = dataTransfer.files
			fetcher.submit(ref.current, {
				method: 'POST',
				encType: 'multipart/form-data',
			})
		}
	}
	const resetState = useCallback(() => {
		setFiles([])
		dispatch({type: 'RESET'})
	}, [dispatch])
	const {
		getRootProps,
		getInputProps,
		isDragActive,
		isFocused,
		isDragAccept,
		isDragReject,
	} = useDropzone({
		accept: {
			'text/csv': ['.csv'],
			'application/vnd.ms-excel': ['.xls'],
			'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': [
				'.xlsx',
			],
		},
		maxFiles: 1,
		multiple: false,
		onDrop: (acceptedFiles: Array<File>) => {
			resetState()
			handleDrop(acceptedFiles)
		},
	})

	const clearFileUpload = useCallback(
		(e: React.MouseEvent<HTMLButtonElement, MouseEvent>) => {
			e.stopPropagation()
			resetState()
		},
		[resetState],
	)

	const showRows =
		state.rows.length > 0 &&
		state.complete &&
		state.errors.length === 0 &&
		!state.error
	console.log(fetcher.data)

	return (
		<div className="mt-3 sm:mt-0 text-left w-full gap-10">
			<div className="flex w-full items-center justify-center">
				<h3 className="text-center font-semibold leading-6 text-gray-900 flex items-center gap-3 mb-5 shrink-0">
					Import Your Contacts{' '}
					<ContactAddIcon className="size-10 !text-secondary-900" />
				</h3>
			</div>
			<div className="flex flex-col gap-1">
				<fetcher.Form
					method="post"
					encType="multipart/form-data"
					ref={ref}
					{...getFormProps(form)}
				>
					<AuthenticityTokenInput />
					<HoneypotInputs />
					<input {...getConformInputProps(fields.intent, {type: 'hidden'})} />
					<div
						{...getRootProps()}
						className={clsx(
							'border-2 border-dashed border-secondary rounded-lg p-5 outline-none cursor-pointer w-3/4 mx-auto flex flex-col relative items-center justify-center h-52 has-[input[aria-invalid="true"]]:!border-destructive group',
							{
								'!border-primary': isFocused || isDragAccept,
								'!border-destructive': isDragReject,
							},
						)}
					>
						<input
							{...getInputProps()}
							{...getConformInputProps(fields.file, {type: 'file'})}
							ref={fileInputRef}
						/>
						{files.length > 0 ? (
							<>
								<Button
									variant="link"
									type="reset"
									className='absolute top-3 right-3 hover:text-primary-700 hover:no-underline items-center group-has-[input[aria-invalid="true"]]:!text-destructive'
									onClick={clearFileUpload}
								>
									Clear <CancelIcon className="size-4" />
								</Button>
								{files.map(file => (
									<div
										className="flex flex-col justify-center items-center gap-3 text-secondary-900"
										key={file.name}
									>
										<FileIcon className='size-16 group-has-[input[aria-invalid="true"]]:!text-destructive' />
										<p className='group-has-[input[aria-invalid="true"]]:!text-destructive'>
											{file.name}
										</p>
									</div>
								))}
							</>
						) : isDragActive ? (
							<>
								<CloudUploadIcon className="size-20" />
								<p className="text-3xl">Drop File Here</p>
								<p>Drop file here or click to browse thorough your machine</p>
							</>
						) : (
							<>
								<CloudUploadIcon className="size-20" />
								<p className="text-3xl">Drag & Drop or Select File</p>
								<p>Drop file here or click to browse thorough your machine</p>
							</>
						)}
					</div>
					<div className="w-3/4 mx-auto">
						<ErrorList errors={fields.file.errors} />
					</div>
				</fetcher.Form>
				{state.errors.length > 0 ? (
					<ul
						className={clsx(
							'flex flex-col gap-1',
							state.rows.length > 0 ? 'w-3/4 mx-auto' : 'w-full',
						)}
					>
						{state.errors.map(error => (
							<li
								key={`${error.code}-${error.type}`}
								className="text-xs text-foreground-destructive"
							>
								{error.message}
							</li>
						))}
					</ul>
				) : null}
				{state.error ? (
					<p className="text-xs text-foreground-destructive">
						{state.error.message}
					</p>
				) : null}
			</div>

			{files.length > 0 && !state.complete ? (
				<div className="flex items-center justify-center w-full">
					<Spinner active />
				</div>
			) : showRows ? (
				<>
					<div>
						<div className="italic mt-8 mb-4 rounded-lg">
							<p>
								You can now match your columns by clicking on each dropdown.
								Leave blank if it's an additional column you'd like to add
							</p>
						</div>
						<ImportContactTable />
						{fetcher.data?.result.status === 'error' ? (
							<p className="text-xs text-foreground-destructive">
								Something went wrong. Please try again.
							</p>
						) : null}
					</div>
					<div className="flex justify-end mt-4">
						<fetcher.Form method="POST">
							<AuthenticityTokenInput />
							<HoneypotInputs />
							<input
								type="hidden"
								name="rows"
								value={JSON.stringify(state.rows)}
							/>
							<input
								type="hidden"
								name="matches"
								value={JSON.stringify(state.matches)}
							/>
							<Button type="submit" className="flex items-center gap-3">
								Import{' '}
								<Spinner
									active={
										fetcher.state === 'submitting' ||
										fetcher.state === 'loading'
									}
								/>
							</Button>
						</fetcher.Form>
					</div>
				</>
			) : null}
		</div>
	)
}
