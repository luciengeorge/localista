import {ConnectIcon, PlusSignIcon} from '@hugeicons/react'
import type {MappedCrmField} from '@prisma/client'
import {Trash2} from 'lucide-react'
import pluralize from 'pluralize'
import {
	useEffect,
	useMemo,
	useRef,
	useState,
	type Dispatch,
	type SetStateAction,
} from 'react'
import {useFetcher} from 'react-router'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {toast} from 'sonner'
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
import {type loader as LoaderLocalistaFields} from '~/routes/api+/customFields+/index.tsx'
import {
	type action as ActionFieldsMapped,
	type loader as LoaderFieldsMapped,
} from '~/routes/api+/mappings+/index.tsx'
import {type loader as LoaderConnection} from '~/routes/api+/oauth+/connection.tsx'
import {type loader as LoaderMetadata} from '~/routes/api+/oauth+/metadata.tsx'
import {EmptyState} from './empty-state.tsx'
import {
	type HUBSPOT_PROVIDER_NAME,
	type SALESFORCE_PROVIDER_NAME,
} from './provider_connection_form'
import {Spinner} from './spinner.tsx'
import {Input} from './ui/input.tsx'

type MakeOptional<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>
type MapField = MappedCrmField & {isDirty: boolean; isValid: boolean}

export function DialogMappingCrmFields({
	providerName,
	open,
	setOpen,
}: {
	providerName: typeof SALESFORCE_PROVIDER_NAME | typeof HUBSPOT_PROVIDER_NAME
	open: boolean
	setOpen: Dispatch<SetStateAction<boolean>>
}) {
	const fetcherCreateMapping = useFetcher<typeof ActionFieldsMapped>()
	const fetcherCrmFieldsFiltered = useFetcher<typeof LoaderMetadata>()
	const fetcherFields = useFetcher<typeof LoaderMetadata>()
	const fetcherConnection = useFetcher<typeof LoaderConnection>()
	const fetcherLocalistaFields = useFetcher<typeof LoaderLocalistaFields>()
	const fetcherLocalistaFieldsFilteres =
		useFetcher<typeof LoaderLocalistaFields>()
	const fetcherFieldsMapped = useFetcher<typeof LoaderFieldsMapped>()

	const [map, setMap] = useState<
		Array<MakeOptional<MapField, 'id' | 'createdAt' | 'updatedAt'>>
	>([])
	const [garbage, setGarbage] = useState<
		Array<MakeOptional<MapField, 'id' | 'createdAt' | 'updatedAt'>>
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
		if (fetcherCreateMapping.state !== 'idle') return true
		if (!fetcherFieldsMapped.data) return true
		if (fetcherFieldsMapped.data.status === 'error') return true

		const hasNewMap = map.findIndex(field => field.id === undefined)

		if (hasNewMap !== -1)
			return !map.every(field =>
				field.id ? true : field.isDirty && field.isValid,
			)
		if (garbage.length) return false

		return !map.some(field => field.isDirty)
	}, [map, garbage, fetcherCreateMapping, fetcherFieldsMapped])

	const listFilteredCrm = useMemo(() => {
		if (
			!fetcherCrmFieldsFiltered.data ||
			fetcherCrmFieldsFiltered.data.status === 'error'
		)
			return []
		return fetcherCrmFieldsFiltered.data.fields.map(item => ({
			value: item.name,
			label: item.label,
		}))
	}, [fetcherCrmFieldsFiltered])

	const listFileredLocalista = useMemo(() => {
		if (
			!fetcherLocalistaFieldsFilteres.data ||
			fetcherLocalistaFieldsFilteres.data.status === 'error'
		)
			return []
		return fetcherLocalistaFieldsFilteres.data.fields.map(item => ({
			value: item.name,
			label: item.label,
			cursorId: item.id,
		}))
	}, [fetcherLocalistaFieldsFilteres])

	const onAddMapping = () => {
		if (!fetcherConnection.data || fetcherConnection.data.status === 'error')
			return

		const newMap = [...map]

		newMap.push({
			from: '',
			fromValue: '',
			type: 'link',
			to: '',
			toValue: '',
			unifiedObjectType: 'crm_contact',
			provider: providerName.toUpperCase() as 'SALESFORCE' | 'HUBSPOT',
			clientId: fetcherConnection.data.connection?.clientId || '',
			isDirty: false,
			isValid: false,
		})
		setMap(newMap)
	}
	const onDeleteMapp = (index: number) => {
		const newMap = [...map]

		if (newMap[index]?.fromValue) {
			keysMapped.current.get('from')?.delete(newMap[index]?.fromValue)
		}
		if (newMap[index]?.toValue) {
			keysMapped.current.get('to')?.delete(newMap[index]?.toValue)
		}

		const rest = newMap.splice(index, 1)

		if (rest[0]?.id) {
			setGarbage(garbage.concat(rest))
		}

		setMap(newMap)
	}

	const onInputChange = async (type: 'from' | 'to', value: string) => {
		if (type === 'from') {
			fetcherCrmFieldsFiltered.load(
				`/api/oauth/metadata?label=${value.trim().toLowerCase()}`,
			)
			return
		}

		fetcherLocalistaFieldsFilteres.load(`/api/customFields?label=${value}`)
	}

	const onFromToFields = async () => {
		if (fetcherFields.data?.status === 'error') return
		if (fetcherFields.data?.hasMore === false) return

		if (fromFields[fromFieldsPageFetched.current]?.length) {
			fromFieldsPageFetched.current += 1
		}

		fetcherFields.load(
			`/api/oauth/metadata?limit=${fetchLimitItemsParams.current}&offset=${fetchLimitItemsParams.current * fromFieldsPageFetched.current}&type=crm_contact`,
		)
	}

	const onGetToFields = async () => {
		if (fetcherLocalistaFields.data?.status === 'error') return

		if (toFields[toFieldsPageFetched.current]?.length) {
			toFieldsPageFetched.current += 1
		}

		const lastPage = toFields[toFields.length - 1] || []
		const lastItem = lastPage[lastPage.length - 1]
		const cursorId = lastItem?.cursorId || ''

		fetcherLocalistaFields.load(
			`/api/customFields?limit=${fetchLimitItemsParams.current}&cursor=${cursorId}`,
		)
	}

	const onSelectChange = (
		typeField: 'from' | 'to',
		childIndex: number,
		newItem: {value: string; label: string},
		oldItem: {value: string; label: string} | null,
	) => {
		if (fetcherFieldsMapped.data?.status === 'error') return
		const newMap = [...map]
		const mapItem = newMap[childIndex]

		if (!mapItem) return

		const setter = keysMapped.current.get(typeField)

		if (setter) {
			if (oldItem && setter?.has(oldItem.value)) {
				setter.delete(oldItem.value)
				setter.add(newItem.value)
			} else {
				setter.add(newItem.value)
			}

			keysMapped.current.set(typeField, setter)
		}

		mapItem[typeField] = newItem.label
		mapItem[`${typeField}Value`] = newItem.value
		mapItem.isDirty = mapItem.id
			? newItem.value ===
				fetcherFieldsMapped.data?.fields[childIndex]?.[`${typeField}Value`]
				? false
				: true
			: true
		mapItem.isValid = mapItem.from && mapItem.to ? true : false

		setMap(newMap)
	}

	useEffect(() => {
		if (fetcherFieldsMapped.state !== 'idle') return
		if (!fetcherFieldsMapped.data) return
		if (fetcherFieldsMapped.data?.status === 'error') return
		if (fetcherFieldsMapped.data?.fields.length === 0) return

		const newMap = fetcherFieldsMapped.data?.fields.map(field => {
			keysMapped.current.get('from')?.add(field.fromValue)
			keysMapped.current.get('to')?.add(field.toValue)

			return {...field, isDirty: false, isValid: true}
		})

		setMap(newMap)
		setGarbage([])
	}, [fetcherFieldsMapped])

	useEffect(() => {
		if (!fetcherFields.data) return
		if (fetcherFields.data.status === 'error') return
		if (fetcherFields.state !== 'idle') return

		const newFromFields = [...fromFields]
		newFromFields[fromFieldsPageFetched.current] =
			fetcherFields.data.fields.map(item => ({
				value: item.name,
				label: item.label,
			}))

		setFromFields(newFromFields)
		setHasFromMoreItems(fetcherFields.data?.hasMore)
		// eslint-disable-next-line react-hooks/exhaustive-deps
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
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [fetcherLocalistaFields])

	useEffect(() => {
		if (fetcherConnection.data?.status === 'success') {
			fetcherFields.load(
				`/api/oauth/metadata?limit=${fetchLimitItemsParams.current}&type=crm_contact`,
			)
			fetcherLocalistaFields.load(
				`/api/customFields?limit=${fetchLimitItemsParams.current}`,
			)
			fetcherFieldsMapped.load(
				`/api/mappings?provider=${fetcherConnection.data.connection?.providerName.toUpperCase()}`,
			)
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [fetcherConnection])

	useEffect(() => {
		if (fetcherCreateMapping.state === 'loading' && fetcherCreateMapping.data) {
			if (fetcherCreateMapping.data.status === 'success') {
				toast.success('Field mapping saved successfully')

				if (garbage) {
					setGarbage([])
				}
				return
			}

			toast.error(fetcherCreateMapping.data.message)
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [fetcherCreateMapping])

	useEffect(() => {
		fetcherConnection.load('/api/oauth/connection')
		// eslint-disable-next-line react-hooks/exhaustive-deps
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
								Start by configuring your{' '}
								{fetcherConnection.data?.connection?.providerName} fields
							</DialogTitle>
							<DialogDescription className="text-center">
								In order to update the data in your CRM you must first configure
								the mapping between Localista fields and your CRM fields.
							</DialogDescription>
						</DialogHeader>
						<fetcherCreateMapping.Form method="post" action={`/api/mappings`}>
							<HoneypotInputs />
							<AuthenticityTokenInput />
							<ScrollArea
								className={
									'[&>[data-radix-scroll-area-viewport]]:max-h-[500px]'
								}
							>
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
										<EmptyState
											title="Start by adding a mapping"
											description={
												garbage.length > 0
													? `You're about to delete ${pluralize(
															'item',
															garbage.length,
															true,
														)}`
													: 'Add a mapping between Localista fields and your CRM fields.'
											}
											icons={[ConnectIcon]}
											className="mb-3"
										/>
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
													value={item.provider.toUpperCase()}
												/>
												<Input
													type="hidden"
													name={`item[${index}].clientId`}
													value={item.clientId}
												/>
												<Input
													type="hidden"
													name={`item[${index}].unifiedObjectType`}
													value={item.unifiedObjectType}
												/>
												<Input
													type="hidden"
													name={`item[${index}].from`}
													value={item.from}
												/>
												<Input
													type="hidden"
													name={`item[${index}].fromValue`}
													value={item.fromValue}
												/>
												<Input
													type="hidden"
													name={`item[${index}].to`}
													value={item.to}
												/>
												<Input
													type="hidden"
													name={`item[${index}].toValue`}
													value={item.toValue}
												/>
												<div className="space-y-2 flex basis-1/2 flex-col">
													<Label htmlFor={`source-field-crm-${index}`}>
														Crm fields
													</Label>
													<div className="flex items-center w-full">
														<div className="max-w-64 w-full">
															<InfiniteScrollList
																list={fromFields.flat()}
																listFiltered={listFilteredCrm}
																itemsDisabled={keysMapped.current.get('from')}
																hasMoreItems={hasFromMoreItems}
																btnPlaceholder="Select CRM field"
																defaultItemSelected={item.from}
																isLoading={
																	fetcherFields.state !== 'idle' ||
																	fetcherCrmFieldsFiltered.state !== 'idle'
																}
																onInputChange={(value: string) =>
																	onInputChange('from', value)
																}
																onLoadMore={onFromToFields}
																onValueChange={(newValue, oldValue) =>
																	onSelectChange(
																		'from',
																		index,
																		newValue,
																		oldValue,
																	)
																}
															/>
														</div>
														<span className="ml-3">→</span>
													</div>
												</div>
												<div className="space-y-2 flex basis-1/2 flex-col">
													<Label htmlFor={`source-field-localista-${index}`}>
														Localista fields
													</Label>
													<div className="flex items-center w-full">
														<div className="max-w-64 w-full">
															<InfiniteScrollList
																list={toFields.flat()}
																listFiltered={listFileredLocalista}
																itemsDisabled={keysMapped.current.get('to')}
																hasMoreItems={hasToMoreItems}
																btnPlaceholder="Select Localista Field"
																defaultItemSelected={item.to}
																isLoading={
																	fetcherLocalistaFields.state !== 'idle' ||
																	fetcherLocalistaFieldsFilteres.state !==
																		'idle'
																}
																onLoadMore={onGetToFields}
																onInputChange={(value: string) =>
																	onInputChange('to', value)
																}
																onValueChange={(newValue, oldValue) =>
																	onSelectChange(
																		'to',
																		index,
																		newValue,
																		oldValue,
																	)
																}
															/>
														</div>
														<Button
															variant="ghost"
															size="icon"
															type="button"
															className="ml-2"
														>
															<Trash2
																className="w-4 h-4"
																onClick={() => onDeleteMapp(index)}
															/>
														</Button>
													</div>
												</div>
											</fieldset>
										)
									})
								)}
							</ScrollArea>
							<div className="flex items-center justify-between">
								<Button variant="default" type="button" onClick={onAddMapping}>
									<PlusSignIcon size="14" /> Add mapping
								</Button>
								<div className="flex items-center">
									<Button
										disabled={isBtnDisabled}
										type="submit"
										name="intent"
										value="post"
									>
										Save changes
										<Spinner active={fetcherCreateMapping.state !== 'idle'} />
									</Button>
								</div>
							</div>
						</fetcherCreateMapping.Form>
					</>
				)}
			</DialogContent>
		</Dialog>
	)
}
