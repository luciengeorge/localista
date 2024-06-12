import {
	Dialog,
	DialogPanel,
	DialogTitle,
	Transition,
	TransitionChild,
} from '@headlessui/react'
import {XMarkIcon} from '@heroicons/react/24/outline'
import clsx from 'clsx'
import Papa from 'papaparse'
import {useCallback, useMemo, useState, type CSSProperties} from 'react'
import {useDropzone} from 'react-dropzone-esm'
import {z} from 'zod'
import {Button} from './button'
import {CancelIcon} from './icons/cancel_icon'
import {FileAddIcon} from './icons/file_add_icon'
import {FileIcon} from './icons/file_icon'
import {MinusSignIcon} from './icons/minus_icon'

const ContactSchema = z
	.object({
		firstName: z.string(),
		lastName: z.string(),
		email: z.string().email(),
		phone: z.string().optional(),
		mobilePhone: z.string().optional(),
		birthdate: z.string().optional(),
		photoUrl: z.string().optional(),
		instagramHandle: z.string().optional(),
		description: z.string().optional(),
	})
	.passthrough()

const RowSchema = z.array(ContactSchema)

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

export function Dropzone() {
	const [files, setFiles] = useState<Array<File>>([])
	const [open, setOpen] = useState(true)
	const [rows, setRows] = useState<z.infer<typeof RowSchema>>([])
	const [errors, setErrors] = useState<Array<Papa.ParseError>>([])
	const [error, setError] = useState<Error | null>(null)
	const [meta, setMeta] = useState<Papa.ParseMeta | null>(null)
	const [complete, setComplete] = useState(false)
	function handleDrop(acceptedFiles: Array<File>) {
		setFiles(acceptedFiles)

		const contactFile = acceptedFiles[0]
		if (contactFile) {
			Papa.parse<z.infer<typeof ContactSchema>>(contactFile, {
				header: true,
				skipEmptyLines: true,
				dynamicTyping: true,
				step(results, _parser) {
					if (results.errors.length > 0) {
						setErrors(results.errors)
						return
					}

					const {data, meta} = results
					setRows(prev => {
						if (prev.some(row => row.email === data.email)) {
							return prev
						}
						prev.push(data)
						return prev
					})
					setMeta(meta)
				},
				complete({errors}, _file) {
					if (errors.length > 0) {
						setErrors(errors)
						return
					}
					console.log(rows.length)
					setComplete(true)
				},
				error(error, _file) {
					setError(error)
				},
			})
		}
	}

	const resetState = useCallback(() => {
		setFiles([])
		setRows([])
		setErrors([])
		setError(null)
		setMeta(null)
		setComplete(false)
	}, [])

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

	return (
		<>
			<Button onClick={() => setOpen(true)} variant="outline">
				Import Contacts
			</Button>
			<Transition show={open}>
				<Dialog className="relative z-10" onClose={closeDialog}>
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
										rows.length > 0 ? 'sm:max-w-7xl' : 'sm:max-w-3xl',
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
																className="flex items-center gap-3"
																key={file.name}
															>
																<FileIcon className="size-6" />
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
											{errors.length > 0 ? (
												<ul
													className={clsx(
														'flex flex-col gap-1',
														rows.length > 0 ? 'w-3/4 mx-auto' : 'w-full',
													)}
												>
													{errors.map(error => (
														<li
															key={`${error.code}-${error.type}`}
															className="text-xs text-foreground-destructive"
														>
															{error.message}
														</li>
													))}
												</ul>
											) : null}
											{error ? (
												<p className="text-xs text-foreground-destructive">
													{error.message}
												</p>
											) : null}
										</div>

										{rows.length > 0 &&
										complete &&
										errors.length === 0 &&
										!error ? (
											<div className="mt-8 flow-root relative max-h-[500px] overflow-scroll">
												<div className="inline-block min-w-full align-middle">
													<table className="min-w-full border-separate border-spacing-0 overflow-x-auto w-full">
														<thead>
															<tr>
																{meta?.fields?.map((field, index) => (
																	<th
																		scope="col"
																		className={clsx(
																			'sticky top-0 z-10 border-b border-gray-300 bg-white bg-opacity-75 py-3.5 text-left text-sm font-semibold text-gray-900 backdrop-blur backdrop-filter whitespace-nowrap',
																			index === 0
																				? 'pl-4 pr-3 sm:pl-6 lg:pl-8'
																				: 'px-3',
																		)}
																		key={field}
																	>
																		{field}
																	</th>
																))}
															</tr>
														</thead>
														<tbody>
															{rows.map((row, rowIndex) => (
																<tr key={row.email}>
																	{meta?.fields?.map((field, fieldIndex) => (
																		<td
																			className={clsx(
																				rowIndex !== rows.length - 1
																					? 'border-b border-gray-200'
																					: '',
																				'whitespace-nowrap px-3 py-4 text-sm text-gray-500',
																			)}
																			key={field}
																		>
																			{/* @ts-ignore */}
																			{row[field] ?? <MinusSignIcon />}
																		</td>
																	))}
																</tr>
															))}
														</tbody>
													</table>
												</div>
											</div>
										) : null}
										<div className="flex justify-end">
											<Button onClick={closeDialog} variant="default">
												Cancel
											</Button>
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
