import {PlusSignIcon} from '@hugeicons/react'
import {useFetcher, useLoaderData, useNavigation} from '@remix-run/react'
import {Trash2} from 'lucide-react'
import {
	Dispatch,
	SetStateAction,
	useEffect,
	useMemo,
	useRef,
	useState,
} from 'react'
import {InfiniteScrollList} from '~/components/infinite_scroll_list.tsx'
import {Button} from '~/components/ui/button'
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from '~/components/ui/dialog'
import {Label} from '~/components/ui/label'
import {ScrollArea} from '~/components/ui/scroll-area'
import {loader as LoaderLocalistaFields} from '~/routes/api+/customFields+/index.tsx'
import {loader as LoaderConnection} from '~/routes/api+/oauth+/connection.tsx'
import {loader as LoaderMetadata} from '~/routes/api+/oauth+/metadata.tsx'
import {type LoaderReturnType} from '~/routes/settings+/integrations'
import {Form} from './forms'
import {
	HUBSPOT_PROVIDER_NAME,
	SALESFORCE_PROVIDER_NAME,
} from './provider_connection_form'
import {Spinner} from './spinner.tsx'
import {Input} from './ui/input.tsx'

export function DialogMappingCrmFields({
	providerName,
	open,
	setOpen,
}: {
	providerName: typeof SALESFORCE_PROVIDER_NAME | typeof HUBSPOT_PROVIDER_NAME
	open: boolean
	setOpen: Dispatch<SetStateAction<boolean>>
}) {
	const {crmFieldsMapped} = useLoaderData<LoaderReturnType>()
	const fetcherFields = useFetcher<typeof LoaderMetadata>()
	const fetcherConnection = useFetcher<typeof LoaderConnection>()
	const fetcherLocalistaFields = useFetcher<typeof LoaderLocalistaFields>()

	const navigation = useNavigation()

	const [map, setMap] = useState<
		Array<(typeof crmFieldsMapped)[0] & {isDirty: boolean; isValid: boolean}>
	>([])
	const [garbage, setGarbage] = useState<
		Array<(typeof crmFieldsMapped)[0] & {isDirty: boolean; isValid: boolean}>
	>([])
	const [fromFields, setFromFields] = useState<
		Array<Array<{value: string; label: string}>>
	>([[]])
	const [toFields, setToFields] = useState<
		Array<Array<{value: string; label: string; cursorId: string}>>
	>([[]])
	const [hasFromMoreItems, setHasFromMoreItems] = useState<boolean>(true)
	const [hasToMoreItems, setHasToMoreItems] = useState<boolean>(true)

	const fetchLimitItemsParams = useRef<number>(25)
	const keysMapped = useRef<Map<'from' | 'to', Set<string>>>(
		new Map([
			['from', new Set()],
			['to', new Set()],
		]),
	)
	const fromFieldsPageFetched = useRef<number>(0)
	const toFieldsPageFetched = useRef<number>(0)

	const isMappingAvailable = useMemo(() => {
		if (!fetcherConnection.data) return false
		if (fetcherConnection.data.status === 'error') return false
		return true
	}, [fetcherConnection])

	const isBtnDisabled = useMemo(() => {
		if (navigation.state !== 'idle') return true
		if (map.length === 0) return crmFieldsMapped.length ? false : true

		const hasNewMap = map.findIndex(field => field.id === undefined)

		if (hasNewMap !== -1)
			return !map.every(field =>
				field.id ? true : field.isDirty && field.isValid,
			)
		if (garbage.length) return false

		return !map.some(field => field.isDirty)
	}, [map, garbage, navigation])

	const onAddMapping = () => {
		if (!fetcherConnection.data || fetcherConnection.data.status === 'error')
			return

		const newMap = [...map]

		newMap.push({
			from: '',
			type: 'link',
			to: '',
			provider: providerName.toUpperCase(),
			clientId: fetcherConnection.data.connection?.clientId,
			isDirty: false,
			isValid: false,
		})
		setMap(newMap)
	}
	const onDeleteMapp = (index: number) => {
		const newMap = [...map]

		keysMapped.current.get('from')?.delete(newMap[index].from)
		keysMapped.current.get('to')?.delete(newMap[index].to)

		const rest = newMap.splice(index, 1)

		if (rest[0].id) {
			setGarbage(garbage.concat(rest))
		}

		setMap(newMap)
	}

	const onFromToFields = async () => {
		if (fetcherFields.data?.status === 'error') return
		if (fetcherFields.data?.hasMore === false) return

		if (fromFields[fromFieldsPageFetched.current].length) {
			fromFieldsPageFetched.current += 1
		}

		fetcherFields.load(
			`/api/oauth/metadata?limit=${fetchLimitItemsParams.current}&offset=${fetchLimitItemsParams.current * fromFieldsPageFetched.current}&type=crm_contact`,
		)
	}

	const onGetToFields = async () => {
		if (fetcherLocalistaFields.data?.status === 'error') return

		if (toFields[toFieldsPageFetched.current].length) {
			toFieldsPageFetched.current += 1
		}

		fetcherLocalistaFields.load(
			`/api/customFields?limit=${fetchLimitItemsParams.current}&cursor=${toFields[toFields.length - 1][toFields[toFields.length - 1].length - 1].cursorId}`,
		)
	}

	const onSelectChange = (
		typeField: 'from' | 'to',
		childIndex: number,
		value: string,
		oldValue: string | null,
	) => {
		if (keysMapped.current.get(typeField)?.has(value)) return

		const newMap = [...map]
		const setter = keysMapped.current.get(typeField)

		if (setter) {
			if (oldValue && setter?.has(oldValue)) {
				setter.delete(oldValue)
				setter.add(value)
			} else {
				setter.add(value)
			}

			keysMapped.current.set(typeField, setter)
		}

		newMap[childIndex][typeField] = value
		newMap[childIndex].isDirty = newMap[childIndex].id
			? value === crmFieldsMapped[childIndex][typeField]
				? false
				: true
			: true
		newMap[childIndex].isValid =
			newMap[childIndex].from && newMap[childIndex].to ? true : false

		setMap(newMap)
	}

	useEffect(() => {
		if (crmFieldsMapped.length === 0) return

		const newMap = [...crmFieldsMapped].map(field => {
			keysMapped.current.get('from')?.add(field.from)
			keysMapped.current.get('to')?.add(field.to)

			return {...field, isDirty: false, isValid: true}
		})

		setMap(newMap)
		setGarbage([])
	}, [crmFieldsMapped])

	useEffect(() => {
		if (!fetcherFields.data) return
		if (fetcherFields.data.status === 'error') return
		if (fetcherFields.state !== 'idle') return

		const newFromFields = [...fromFields]
		newFromFields[fromFieldsPageFetched.current] =
			fetcherFields.data.fields.map(item => ({
				value: item.name,
				label: item.name,
			}))

		setFromFields(newFromFields)
		setHasFromMoreItems(fetcherFields.data?.hasMore)
	}, [fetcherFields])

	useEffect(() => {
		if (!fetcherLocalistaFields.data) return
		if (fetcherLocalistaFields.data.status === 'error') return
		if (fetcherLocalistaFields.state !== 'idle') return

		const newFields = [...toFields]

		if (fetcherLocalistaFields.data?.fields.length) {
			newFields[toFieldsPageFetched.current] =
				fetcherLocalistaFields.data?.fields.map(item => ({
					value: item.name,
					label: item.label,
					cursorId: item.id,
				}))
			setToFields(newFields)
		}

		setHasToMoreItems(Boolean(fetcherLocalistaFields.data?.fields.length))
	}, [fetcherLocalistaFields])

	useEffect(() => {
		if (fetcherConnection.data?.status === 'success') {
			fetcherFields.load(
				`/api/oauth/metadata?limit=${fetchLimitItemsParams.current}&type=crm_contact`,
			)
			fetcherLocalistaFields.load(
				`/api/customFields?limit=${fetchLimitItemsParams.current}`,
			)
		}
	}, [fetcherConnection])

	useEffect(() => {
		fetcherConnection.load('/api/oauth/connection')
	}, [])

	return (
		<Dialog open={open} onOpenChange={setOpen}>
			<DialogContent className="w-11/12 sm:max-w-2xl">
				{!isMappingAvailable ? (
					<div className="text-lg text-muted-foreground flex justify-center items-center h-full max-h-[500px]">
						Connect to CRM provider
					</div>
				) : (
					<>
						<DialogHeader>
							<DialogTitle className="text-center">
								Configure mapping fields for{' '}
								{fetcherConnection.data?.connection?.providerName}
							</DialogTitle>
							<DialogDescription className="text-center">
								In order to update datas to your CRM you must linked some
								Localista form fields
							</DialogDescription>
						</DialogHeader>
						<Form method="post" action={`/api/mappings`}>
							<ScrollArea className="max-h-[500px]">
								{garbage.map((deleteItem, index) => (
									<Input
										key={deleteItem.id}
										type="hidden"
										name={`garbage[${index}].delete`}
										value={deleteItem.id}
									/>
								))}
								{map.length === 0 ? (
									<div className="text-lg text-muted-foreground flex justify-center items-center h-full">
										{garbage.length
											? `Delete ${garbage.length} items`
											: 'No mapping, start to add mapping.'}
									</div>
								) : (
									map.map((item, index) => {
										return (
											<fieldset
												key={`${item.id}-${index}`}
												className="p-2 sm:p-3 md:p-4 lg:p-6 rounded-xl border bg-card text-card-foreground mb-4 flex items-center space-x-2"
											>
												<Input
													type="hidden"
													name={`item[${index}].isDirty`}
													value={String(item.isDirty)}
												/>
												<Input
													type="hidden"
													name={`item[${index}].id`}
													value={item.id}
												/>
												<Input
													type="hidden"
													name={`item[${index}].type`}
													value={item.type}
												/>
												<Input
													type="hidden"
													name={`item[${index}].provider`}
													value={item.provider}
												/>
												<Input
													type="hidden"
													name={`item[${index}].clientId`}
													value={item.clientId}
												/>
												<div className="space-y-2 flex-grow flex flex-col">
													<Label htmlFor={`source-field-crm-${index}`}>
														Crm fields
													</Label>
													<InfiniteScrollList
														list={fromFields.flat()}
														itemsDisabled={keysMapped.current.get('from')}
														hasMoreItems={hasFromMoreItems}
														btnPlaceholder="Select CRM field"
														onLoadMore={onFromToFields}
														onValueChange={(newValue, oldValue) =>
															onSelectChange('from', index, newValue, oldValue)
														}
													/>
												</div>
												<span>→</span>
												<div className="space-y-2 flex-grow flex flex-col">
													<Label htmlFor={`source-field-localista-${index}`}>
														Localista fields
													</Label>
													<InfiniteScrollList
														list={toFields.flat()}
														itemsDisabled={keysMapped.current.get('to')}
														hasMoreItems={hasToMoreItems}
														btnPlaceholder="Select Localista Field"
														onLoadMore={onGetToFields}
														onValueChange={(newValue, oldValue) =>
															onSelectChange('to', index, newValue, oldValue)
														}
													/>
												</div>
												<Button variant="ghost" size="icon" type="button">
													<Trash2
														className="w-4 h-4"
														onClick={() => onDeleteMapp(index)}
													/>
												</Button>
											</fieldset>
										)
									})
								)}
							</ScrollArea>
							<div className="flex items-center justify-between">
								<Button variant="default" type="button" onClick={onAddMapping}>
									<PlusSignIcon size="14" /> Add mapping
								</Button>
								<Button
									disabled={isBtnDisabled}
									type="submit"
									name="intent"
									value="post"
								>
									<Spinner
										active={navigation.state !== 'idle'}
										className="text-black"
									/>{' '}
									Save changes
								</Button>
							</div>
						</Form>
					</>
				)}
			</DialogContent>
		</Dialog>
	)
}
