import { useState, useMemo, useRef, useEffect } from 'react'
import {useLoaderData} from '@remix-run/react'
import { Settings02Icon, PlusSignIcon } from '@hugeicons/react'
import { Trash2 } from 'lucide-react'
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from '~/components/ui/dialog'
import { Button } from '~/components/ui/button'
import { ScrollArea } from '~/components/ui/scroll-area'
import {Label} from '~/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "~/components/ui/select"
import { type LoaderReturnType } from '~/routes/settings+/integrations'
import {
	HUBSPOT_PROVIDER_NAME,
	SALESFORCE_PROVIDER_NAME,
} from './provider_connection_form'

export function DialogMappingCrmFields({providerName}: {providerName: SALESFORCE_PROVIDER_NAME | HUBSPOT_PROVIDER_NAME}) {
	const {customFields, connections, crmFieldsMapped} = useLoaderData<LoaderReturnType>();

	const [map, setMap] = useState<Array<{ from: string, type: 'link' | 'add' | 'substract', to: string }>>([]);

	const keysMapped = useRef<Map<'from' | 'to', Set<string>>>(new Map([['from', new Set()], ['to', new Set()]]));

	const isBtnDisabled = useMemo(() => {
		if (!map.length) return true;
		if (map.every(obj => obj.from && obj.to) === false) return true;
		return false;
	}, [map])
	const connection = useMemo(() => {
		return connections.find(connection => connection.providerName === providerName);
	}, [connections])
	const fromFields = useMemo(() => {
		return ['name', 'test'];
	}, []);
	const toFields = useMemo(() => {
		const cf = customFields.find(item => item.providerName === providerName);
		return cf ? cf.fields.map(field => field.label).concat('firstName', 'lastName') : ['firstName', 'lastName']
	}, [customFields]) 

	const onAddMapping = () => {
		const newMap = [...map];

		newMap.push({from: '', type: 'link', to: ''});
		setMap(newMap);
	}
	const onDeleteMapp = (index: number) => {
		const newMap = [...map];
		
		keysMapped.current.get('from')?.delete(newMap[index].from);
		keysMapped.current.get('to')?.delete(newMap[index].to);

		newMap.splice(index, 1);

		setMap(newMap);
	}
	const onSelectChange = (typeField: 'from' | 'to', childIndex: number, value: string, oldValue: string) => {
		const newMap = [...map];
		const setter = keysMapped.current.get(typeField);

		if (setter?.has(oldValue)) {
			setter.delete(oldValue);
			setter.add(value);
		} else {
			setter.add(value);
		}

		keysMapped.current.set(typeField, setter);
		map[childIndex][typeField] = value;

		setMap(newMap);
	}

	return (
		<Dialog>
			<DialogTrigger asChild>
				<Button variant="default" size="icon">
					<Settings02Icon size="14" />
				</Button>
			</DialogTrigger>
			<DialogContent className="w-11/12 sm:max-w-2xl">
				<DialogHeader>
					<DialogTitle className="text-center">Configure mapping fields for {connection.providerName}</DialogTitle>
					<DialogDescription className="text-center">In order to update datas to your CRM you must linked some Localista form fields</DialogDescription>
				</DialogHeader>
				<ScrollArea className="max-h-[500px]">
					{
						map.length === 0 ?
							<div className="text-lg text-muted-foreground flex justify-center items-center h-full">No mapping, start to add mapping.</div>
							: (
								map.map((item, index) => <div className="p-2 sm:p-3 md:p-4 lg:p-6 rounded-xl border bg-card text-card-foreground mb-4" key={index}>
<div className="flex items-center space-x-2">
											<div className="space-y-2 flex-grow">
												<Label htmlFor={`source-field-crm-${index}`}>Crm fields</Label>
												<Select value={item.from} onValueChange={(value) => onSelectChange('from', index, value, item.from)}>
													<SelectTrigger id={`source-field-crm-${index}`}>
														<SelectValue placeholder="Select CRM field"/>
													</SelectTrigger>
													<SelectContent>
														{
															fromFields.map(field => <SelectItem key={field} value={field} disabled={keysMapped.current.get('from')?.has(field)}>{field}</SelectItem>)
														}
													</SelectContent>
												</Select>
											</div>
											<span>→</span>
											<div className="space-y-2 flex-grow">
												<Label htmlFor={`source-field-localista-${index}`}>Localista fields</Label>
												<Select value={item.to} onValueChange={(value) => onSelectChange('to', index, value, item.to)}>
													<SelectTrigger id={`source-field-localista-${index}`}>
														<SelectValue placeholder="Select Localista field"/>
													</SelectTrigger>
													<SelectContent>
														{
															toFields.map(field => <SelectItem key={field} value={field} disabled={keysMapped.current.get('to')?.has(field)}>{field}</SelectItem>)
														}
													</SelectContent>
												</Select>
											</div>
										<Button variant="ghost" size="icon">
											<Trash2 className="w-4 h-4" onClick={() => onDeleteMapp(index)}/>
										</Button>
										</div>
								</div>)
							)
					}
				</ScrollArea>

				<div className="flex items-center justify-between">
					<Button variant="outline" onClick={onAddMapping}><PlusSignIcon size="14" /> Add mapping</Button>
					<Button disabled={isBtnDisabled}>Save changes</Button>
				</div>
			</DialogContent>
		</Dialog>
	);
}

