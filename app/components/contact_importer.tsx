import {
	Dialog,
	DialogPanel,
	DialogTitle,
	Transition,
	TransitionChild,
} from '@headlessui/react'
import {XMarkIcon} from '@heroicons/react/24/outline'
import {useFetcher} from '@remix-run/react'
import clsx from 'clsx'
import Papa from 'papaparse'
import {useCallback, useMemo, useState, type CSSProperties} from 'react'
import {useDropzone} from 'react-dropzone-esm'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {z} from 'zod'
import {useCsvImporter} from '~/providers/csv_importer_provider'
import {type action} from '~/routes/contacts_+/import'
import {Button} from './button'
import {CancelIcon} from './icons/cancel_icon'
import {FileAddIcon} from './icons/file_add_icon'
import {FileIcon} from './icons/file_icon'
import {ImportContactTable} from './import_contact_table'
import {Spinner} from './spinner'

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

const baseStyle = {
	position: 'relative',
	display: 'flex',
	margin: 'auto',
	height: '200px',
	width: '75%',
	flexDirection: 'column',
	alignItems: 'center',
	justifyContent: 'center',
	padding: '20px',
	borderWidth: 2,
	borderRadius: 2,
	borderColor: '#eeeeee',
	borderStyle: 'dashed',
	backgroundColor: '#fafafa',
	color: '#bdbdbd',
	outline: 'none',
	transition: 'border .24s ease-in-out',
	cursor: 'pointer',
} as CSSProperties

const focusedStyle = {
	borderColor: 'hsl(var(--primary-500))',
}

const acceptStyle = {
	borderColor: 'hsl(var(--primary-500))',
}

const rejectStyle = {
	borderColor: 'hsl(var(--destructive))',
}

export function ContactImporter() {
	const [files, setFiles] = useState<Array<File>>([])
	const [open, setOpen] = useState(false)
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

	const style = useMemo(
		() => ({
			...baseStyle,
			...(isFocused ? focusedStyle : {}),
			...(isDragAccept ? acceptStyle : {}),
			...(isDragReject ? rejectStyle : {}),
		}),
		[isFocused, isDragAccept, isDragReject],
	)

	const closeDialog = useCallback(() => {
		setOpen(false)
	}, [])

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
		<>
			<Button onClick={() => setOpen(true)} variant="outline">
				Import Contacts
			</Button>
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
								<DialogPanel
									className={clsx(
										'relative transform overflow-hidden rounded-lg bg-white px-4 pb-4 pt-5 text-left shadow-xl transition-all sm:my-8 w-full  sm:p-6',
										state.rows.length > 0 ? 'sm:max-w-7xl' : 'sm:max-w-3xl',
									)}
								>
									<div className="absolute right-0 top-0 pr-4 pt-4 sm:block">
										<Button
											onClick={closeDialog}
											variant="link"
											className="rounded-md inline-block bg-white text-gray-400 hover:text-gray-500 focus:outline-none focus:ring-2 focus:ring-gray-400 focus:ring-offset-2"
										>
											<span className="sr-only">Close</span>
											<XMarkIcon className="h-6 w-6" aria-hidden="true" />
										</Button>
									</div>

									<div className="mt-3 sm:mt-0 text-left w-full flex flex-col gap-10">
										<DialogTitle
											as="h3"
											className="text-base font-semibold leading-6 text-gray-900 flex items-center gap-3"
										>
											<div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-primary-100 sm:mx-0 sm:h-10 sm:w-10">
												<FileAddIcon
													className="h-6 w-6 text-primary-600"
													aria-hidden="true"
												/>
											</div>
											<span>Import Your Contacts</span>
										</DialogTitle>
										<div className="flex flex-col gap-1">
											<div {...getRootProps({style})}>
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
														<p>Drop the files here...</p>
														<p>Accepted formats: .csv, .xls, .xlsx</p>
													</>
												) : (
													<>
														<p>
															Drag 'n' drop some files here, or click to select
															files
														</p>
														<p>Accepted formats: .csv, .xls, .xlsx</p>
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
											<div>
												<div className="bg-primary-100 text-primary p-4 rounded-lg">
													<p>
														You can now match your columns by clicking on each
														dropdown. Leave blank if it's an additional column
														you'd like to add
													</p>
												</div>
												<ImportContactTable />
												{fetcher.data?.result.status === 'error' ? (
													<p className="text-xs text-foreground-destructive">
														Something went wrong. Please try again.
													</p>
												) : null}
											</div>
										) : null}
										<div className="flex justify-end gap-3">
											<Button onClick={closeDialog} variant="default">
												Cancel
											</Button>
											<fetcher.Form method="POST" action="/contacts/import">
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
												<Button
													type="submit"
													className="flex items-center gap-3"
												>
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
									</div>
								</DialogPanel>
							</TransitionChild>
						</div>
					</div>
				</Dialog>
			</Transition>
		</>
	)
}
