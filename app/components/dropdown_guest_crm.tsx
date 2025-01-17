import { useCallback, useEffect, useMemo, useState } from 'react'
import { UserAdd01Icon } from '@hugeicons/react'
import { Loader2 } from 'lucide-react'
import { useFetcher, useLoaderData } from '@remix-run/react'
import { type CrmContact, type CrmLead, type MarketingMember } from '@unified-api/typescript-sdk/sdk/models/shared'
import { VisibilityState, type ColumnDef, type RowSelectionState } from "@tanstack/react-table"
import { loader as loaderGuestRoute } from '~/routes/events+/$id+/guests'
import { loader } from '~/routes/api+/oauth+/campaigns'
import {
	MenubarContent,
	MenubarItem,
	MenubarMenu,
	MenubarTrigger,
	MenubarSub,
	MenubarSubTrigger,
	MenubarSubContent,
} from './ui/menubar'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from './ui/dialog'
import { Button } from './ui/button'
import {Badge} from './ui/badge'
import { DataTable, CellHeaderSortable, CellRowWithTooltip} from './data_table'
import { Checkbox } from './checkbox'
import { SALESFORCE_PROVIDER_NAME } from './provider_connection_form'

const columns: ColumnDef<MarketingMember | CrmLead | CrmContact>[] = [
		{
			id: 'select',
			header: ({ table }) => (
				<Checkbox
					checked={
						table.getIsAllPageRowsSelected() ||
							(table.getIsSomePageRowsSelected() && "indeterminate")
					}
					onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
					aria-label="Select all"
				/>
			),
			cell: ({ row }) => (
				<Checkbox
					checked={row.getIsSelected()}
					onCheckedChange={(value) => row.toggleSelected(!!value)}
					aria-label="Select row"
				/>
			),
			enableHiding: false,
			enableSorting: false,
		},
		{
			id: 'status',
			enableSorting: true,
			accessorFn: (row) => Math.round(Math.random()) ? true : false,
			sortingFn: 'basic',
			enableHiding: false,
			enablePinning: false,
			header: ({ column }) => <CellHeaderSortable column={column} title='Imported'/>, 
			cell: ({ getValue }) => <Badge variant={getValue() ? 'success' : 'secondary'}>{ getValue() ? 'Added' : 'Not added'}</Badge>,
		},
		{
			accessorKey: 'name',
			enableSorting: true,
			sortingFn: 'text',
			header: ({ column }) => <CellHeaderSortable column={column} title={column.id}/>,
			cell: ({ getValue }) =>  getValue(),
		},
		{
			id: 'emails',
			accessorFn: (row) => row.emails,
			header: ({ column }) => <div className="capitalize">{column.id}</div>,
			cell: ({ getValue }) => <CellRowWithTooltip values={getValue().map(mailList => mailList.email)}/>
		},
		{
			id: 'telephones',
			enableHiding: true,
			accessorFn: (row) => row.telephones || [],
			header: ({ column }) => <div className="capitalize">{column.id}</div>,
			cell: ({ getValue }) => <CellRowWithTooltip values={getValue().map(phoneList => phoneList.telephone)}/>
		},
	]

export function DropdownGuestCrm({ }) {
	const { connections, guests } = useLoaderData<typeof loaderGuestRoute>();
	const fetcherCampaigns = useFetcher<typeof loader>();
	const fetcherDataTable = useFetcher<typeof loader>();

	const [isDialogOpen, setIsDialogOpen] = useState(false);
	const [rowSelected, setRowSelected] = useState<RowSelectionState>({});
	const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});

	const isLoading = useMemo(() => fetcherCampaigns.state !== 'idle', [fetcherCampaigns]);
	const isBtnImportDisabled = useMemo(() => !Object.keys(rowSelected).length, [rowSelected])

	const dropdownContent = useMemo(() => ([
		{
			value: 'Campaigns',
			childs: Array.isArray(fetcherCampaigns.data) ? fetcherCampaigns.data : [],
			unifiedModule: 'member',
		},
		{
			value: 'Contacts',
			unifiedModule: 'contact'
		},
		{
			value: 'Candidate',
			unifiedModule: 'candidate',
			disabled: connections?.providerName === SALESFORCE_PROVIDER_NAME,
		},
		{
			value: 'Leads',
			unifiedModule: 'lead',
		},
	]), [fetcherCampaigns, connections]);

	const onSelect = useCallback((index: number, childIndex?: number, queryParams?: Record<string, unknown>) => {
		setColumnVisibility({ telephones: dropdownContent[index].unifiedModule === 'member' ? false : true});
		setIsDialogOpen(true);
		const queryParamsStringify = queryParams ? new URLSearchParams(queryParams).toString() : '';

		if (childIndex != undefined) {
			fetcherDataTable.load(`/api/oauth/list/${dropdownContent[index].unifiedModule}?${queryParamsStringify}`);
			return;
		}

		fetcherDataTable.load(`/api/oauth/list/${dropdownContent[index].unifiedModule}?${queryParamsStringify}`);
	}, [dropdownContent]);

	useEffect(() => {
		fetcherCampaigns.load('/api/oauth/list')
	}, [])

	return (
		<>
			<Dialog open={isDialogOpen} onOpenChange={value => setIsDialogOpen(value)}>
				<DialogContent className="data-[state=open]:max-w-6xl">
					<DialogHeader>
						<DialogTitle>Import Contact</DialogTitle>
					</DialogHeader>
					<DataTable isFetching={fetcherDataTable.state !== 'idle'} columns={columns} data={fetcherDataTable.data || []} rowSelected={rowSelected} onRowSelectionChange={setRowSelected} columnVisibility={columnVisibility}/>
					<DialogFooter className="flex justify-end items-center">
						<Button disabled={isBtnImportDisabled}>Import</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
			<MenubarMenu>
				<MenubarTrigger className={{ "cursor-pointer": !isLoading }} disabled={isLoading}>
					<UserAdd01Icon className="size-4 mr-2" /> <span>Add from CRM campaigns</span> {isLoading && <Loader2 className="animate-spin size-4 ml-4" />}
				</MenubarTrigger>
				<MenubarContent>
					{
						dropdownContent.map((item, i) => {
							if (item.disabled) {
								return null;
							} else if (item.childs) {
								return (
									<MenubarSub key={i}>
										<MenubarSubTrigger>{item.value}</MenubarSubTrigger>
										<MenubarSubContent>
											{
												item.childs.map((data, _) => <MenubarItem key={_} onSelect={() => onSelect(i, _, { listId: data.id })}>{data.name}</MenubarItem>)
											}
										</MenubarSubContent>
									</MenubarSub>
								);
							} else {
								return <MenubarItem key={i} onSelect={() => onSelect(i, undefined, { limit: 12 })}>{item.value}</MenubarItem>
							}
						})
					}
				</MenubarContent>
			</MenubarMenu>
		</>
	);
};
