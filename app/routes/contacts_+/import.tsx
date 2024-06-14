import {parseWithZod} from '@conform-to/zod'
import {CustomFieldType} from '@prisma/client'
import {json, type ActionFunctionArgs} from '@remix-run/node'
import {useFetcher} from '@remix-run/react'
import {camelCase, capitalCase} from 'change-case'
import clsx from 'clsx'
import Papa from 'papaparse'
import {useCallback, useState} from 'react'
import {useDropzone} from 'react-dropzone-esm'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {serverOnly$} from 'vite-env-only'
import {z} from 'zod'
import {Button} from '~/components/button'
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
	const formData = await request.formData()
	await validateCSRF(formData, request.headers)
	checkHoneypot(formData)

	const submission = parseWithZod(formData, {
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

	const {contacts} = submission.value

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

export default function ContactImport() {
	const [files, setFiles] = useState<Array<File>>([])
	const {state, dispatch} = useCsvImporter()

	function handleDrop(acceptedFiles: Array<File>) {
		setFiles(acceptedFiles)

		const contactFile = acceptedFiles[0]
		if (contactFile) {
			Papa.parse<z.infer<typeof ContactSchema>>(contactFile, {
				header: true,
				skipEmptyLines: true,
				dynamicTyping: true,
				chunk(results, _parser) {
					if (results.errors.length > 0) {
						dispatch({type: 'SET_ERRORS', payload: results.errors})
						return
					}

					const {data, meta} = results
					dispatch({type: 'SET_ROWS', payload: data})
					dispatch({type: 'SET_META', payload: meta})
				},
				complete() {
					dispatch({type: 'SET_COMPLETE', payload: true})
				},
				error(error, _file) {
					dispatch({type: 'SET_ERROR', payload: error})
				},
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
	const fetcher = useFetcher<typeof action>()

	return (
		<div className="mt-3 sm:mt-0 text-left w-full gap-10">
			<div className="flex w-full items-center justify-center">
				<h3 className="text-center font-semibold leading-6 text-gray-900 flex items-center gap-3 mb-5 shrink-0">
					Import Your Contacts{' '}
					<ContactAddIcon className="size-10 !text-secondary-900" />
				</h3>
			</div>
			<div className="flex flex-col gap-1">
				<div
					{...getRootProps()}
					className={clsx(
						'border-2 border-dashed border-secondary rounded-lg p-5 outline-none cursor-pointer w-3/4 mx-auto flex flex-col relative items-center justify-center h-52',
						{
							'!border-primary': isFocused || isDragAccept,
							'!border-destructive': isDragReject,
						},
					)}
				>
					<input {...getInputProps()} />
					{files.length > 0 ? (
						<>
							<Button
								variant="link"
								className="absolute top-3 right-3 hover:text-primary-700 hover:no-underline items-center"
								onClick={clearFileUpload}
							>
								Clear <CancelIcon className="size-4" />
							</Button>
							{files.map(file => (
								<div
									className="flex flex-col justify-center items-center gap-3 text-secondary-900"
									key={file.name}
								>
									<FileIcon className="size-16" />
									<p>{file.name}</p>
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
