import { useState, useMemo, useRef, useEffect } from 'react'
import { useLoaderData, useNavigation } from '@remix-run/react'
import { Settings02Icon, PlusSignIcon } from '@hugeicons/react'
import { Trash2 } from 'lucide-react'
import { Form } from './forms'
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from '~/components/ui/dialog'
import {Input} from './ui/input.tsx'
import {Spinner} from './spinner.tsx'
import { Button } from '~/components/ui/button'
import { ScrollArea } from '~/components/ui/scroll-area'
import { Label } from '~/components/ui/label'
import {InfiniteScrollList} from '~/components/infinite_scroll_list.tsx'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "~/components/ui/select"
import { type LoaderReturnType } from '~/routes/settings+/integrations'
import {
	HUBSPOT_PROVIDER_NAME,
	SALESFORCE_PROVIDER_NAME,
} from './provider_connection_form'

export function DialogMappingCrmFields({ providerName }: { providerName: typeof SALESFORCE_PROVIDER_NAME | typeof HUBSPOT_PROVIDER_NAME }) {
	const { customFields, baseFieldNames, connections, crmFieldsMapped } = useLoaderData<LoaderReturnType>();
	const navigation = useNavigation();

	const [map, setMap] = useState<Array<typeof crmFieldsMapped[0] & {isDirty: boolean, isValid: boolean}>>([]);
	const [garbage, setGarbage] = useState<Array<typeof crmFieldsMapped[0] & {isDirty: boolean, isValid: boolean}>>([]);

	const keysMapped = useRef<Map<'from' | 'to', Set<string>>>(new Map([['from', new Set()], ['to', new Set()]]));

	const isBtnDisabled = useMemo(() => {
		if (navigation.state !== 'idle') return true;
		if (map.length === 0) return crmFieldsMapped.length ? false : true
		
		const hasNewMap = map.findIndex(field => field.id === undefined);

		if (hasNewMap !== -1) return !map.every(field => field.id ? true : field.isDirty && field.isValid)
		if (garbage.length) return false;

		return !map.some(field => field.isDirty);
	}, [map, garbage, navigation])
	const connection = useMemo(() => {
		return connections.find(connection => connection.providerName === providerName);
	}, [])
	const fromFields = useMemo(() => {
		return [{value: 'name', label: 'Name'}];
	}, []);
	const toFields = useMemo(() => {
		const cf = customFields.find(item => item?.providerName === providerName);
		const keepFields = ['firstName', 'lastName', 'instagramHandle', 'birthdate', 'phone', 'email'];
		const commonFields = baseFieldNames.filter(field => keepFields.includes(field)).map(field => field.replace(/([A-Z])/g, ' $1').toLowerCase())

		return cf ? commonFields.concat(cf.fields.map(field => field.label)) : commonFields
	}, [])

	const onAddMapping = () => {
		const newMap = [...map];

		newMap.push({from: '', type: 'link', to: '', provider: providerName.toUpperCase(), clientId: connection?.clientId, isDirty: false, isValid: false})
		setMap(newMap);
	};
	const onDeleteMapp = (index: number) => {
		const newMap = [...map];
		
		keysMapped.current.get('from')?.delete(newMap[index].from);
		keysMapped.current.get('to')?.delete(newMap[index].to);

		const rest = newMap.splice(index, 1);

		if (rest[0].id) {
			setGarbage(garbage.concat(rest));
		}

		setMap(newMap);
	}
	const onSelectChange = (typeField: 'from' | 'to', childIndex: number, value: string, oldValue: string) => {
		if (keysMapped.current.get(typeField)?.has(value)) return	

		const newMap = [...map];
		const setter = keysMapped.current.get(typeField);

		if (setter?.has(oldValue)) {
			setter.delete(oldValue);
			setter.add(value);
		} else {
			setter.add(value);
		}

		keysMapped.current.set(typeField, setter);

		newMap[childIndex][typeField] = value;
		newMap[childIndex].isDirty = newMap[childIndex].id ? value === crmFieldsMapped[childIndex][typeField] ? false : true : true;
		newMap[childIndex].isValid = newMap[childIndex].from && newMap[childIndex].to ? true : false;

		setMap(newMap);
	}

	useEffect(() => {
		if (crmFieldsMapped.length === 0) return;
		
		const newMap = [...crmFieldsMapped].map(field => {
			keysMapped.current.get('from')?.add(field.from);
			keysMapped.current.get('to')?.add(field.to);

			return { ...field, isDirty: false, isValid: true}
		});

		setMap(newMap);
		setGarbage([]);
	}, [crmFieldsMapped])

	return (
		<Dialog>
			<DialogTrigger asChild>
				<Button variant="default">
					<Settings02Icon size="14" />
					Configure
				</Button>
			</DialogTrigger>
			<DialogContent className="w-11/12 sm:max-w-2xl">
				<DialogHeader>
					<DialogTitle className="text-center">Configure mapping fields for {connection?.providerName}</DialogTitle>
					<DialogDescription className="text-center">In order to update datas to your CRM you must linked some Localista form fields</DialogDescription>
				</DialogHeader>
				<Form method="post" action={`/api/mappings/${connection?.clientId}`}>
					<ScrollArea className="max-h-[500px]">
						{
							garbage.map((deleteItem, index) => <Input key={deleteItem.id} type="hidden" name={`garbage[${index}].delete`} value={deleteItem.id}/>)
						}
						{
							map.length === 0 ?
								<div className="text-lg text-muted-foreground flex justify-center items-center h-full">{garbage.length ? `Delete ${garbage.length} items` : 'No mapping, start to add mapping.'}</div>
								: (
									map.map((item, index) => {
										return (
											<fieldset key={`${item.id}-${index}`} className="p-2 sm:p-3 md:p-4 lg:p-6 rounded-xl border bg-card text-card-foreground mb-4 flex items-center space-x-2">
												<Input type="hidden" name={`item[${index}].isDirty`} value={String(item.isDirty)}/>
												<Input type="hidden" name={`item[${index}].id`} value={item.id}/>
											  <Input type="hidden" name={`item[${index}].type`} value={item.type}/>
											  <Input type="hidden" name={`item[${index}].provider`} value={item.provider}/>
											  <Input type="hidden" name={`item[${index}].clientId`} value={item.clientId}/>
												<div className="space-y-2 flex-grow">
													<Label htmlFor={`source-field-crm-${index}`}>Crm fields</Label>
													<InfiniteScrollList list={fromFields} btnPlaceholder="Select CRM field" inputPlaceholder="Search" onLoadMore={() => Promise.resolve(true)}/>
													<Select name={`item[${index}].from`} value={item.from} onValueChange={(value) => onSelectChange('from', index, value, item.from)}>
														<SelectTrigger id={`source-field-crm-${index}`}>
															<SelectValue placeholder="Select CRM field" />
														</SelectTrigger>
														<SelectContent>
															{
																fromFields.map(field => <SelectItem key={field} value={field} className={{'opacity-50': keysMapped.current.get('from')?.has(field), 'hover:pointer-events-none': keysMapped.current.get('from')?.has(field)}}>{field}</SelectItem>)
															}
														</SelectContent>
													</Select>
												</div>
												<span>→</span>
												<div className="space-y-2 flex-grow">
													<Label htmlFor={`source-field-localista-${index}`}>Localista fields</Label>
													<Select name={`item[${index}].to`} value={item.to} onValueChange={(value) => onSelectChange('to', index, value, item.to)}>
														<SelectTrigger id={`source-field-localista-${index}`}>
															<SelectValue placeholder="Select Localista field" />
														</SelectTrigger>
														<SelectContent>
															{
																toFields.map(field => <SelectItem key={field} value={field} className={{'opacity-50': keysMapped.current.get('to')?.has(field), 'hover:pointer-events-none': keysMapped.current.get('to')?.has(field)}}>{field}</SelectItem>)
															}
														</SelectContent>
													</Select>
												</div>
												<Button variant="ghost" size="icon" type="button">
													<Trash2 className="w-4 h-4" onClick={() => onDeleteMapp(index)} />
												</Button>
											</fieldset>
										);
									})
								)
						}
					</ScrollArea>
					<div className="flex items-center justify-between">
						<Button variant="default" type="button" onClick={onAddMapping}><PlusSignIcon size="14" /> Add mapping</Button>
						<Button disabled={isBtnDisabled} type="submit" name="intent" value="post"><Spinner active={navigation.state !== 'idle'} clasName="text-black"/> Save changes</Button>
					</div>
				</Form>
			</DialogContent>
		</Dialog>
	);
}

