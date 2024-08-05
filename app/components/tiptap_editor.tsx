import ListItem from '@tiptap/extension-list-item'
import TextStyle from '@tiptap/extension-text-style'
import Underline from '@tiptap/extension-underline'
import {type Editor, EditorContent, useEditor} from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import {useEffect, useState} from 'react'
import {useHydrated} from '~/hooks/use_hydrated'
import {useNonce} from '~/providers/nonce_provider'
import {cn} from '~/utils/misc'
import {BulletListIcon} from './icons/bullet_list_icon'
import {CodeBlockIcon} from './icons/code_block_icon'
import {NumberedListIcon} from './icons/numbered_list_icon'
import {QuoteDownIcon} from './icons/quote_down_icon'
import {RedoIcon} from './icons/redo_icon'
import {SourceCodeIcon} from './icons/source_code_icon'
import {TextBoldIcon} from './icons/text_bold_icon'
import {TextClearIcon} from './icons/text_clear_icon'
import {TextItalicIcon} from './icons/text_italic_icon'
import {TextStrikethroughIcon} from './icons/text_strikethrough_icon'
import {UndoIcon} from './icons/undo_icon'
import {Label} from './label'
import {Button} from './ui/button'

function TipTapMenuBar({editor}: {editor: Editor}) {
	if (!editor) {
		return null
	}

	return (
		<div className="flex flex-wrap items-center gap-1">
			<Button
				size="xs"
				variant="secondary"
				onClick={() => editor.chain().focus().toggleBold().run()}
				disabled={!editor.can().chain().focus().toggleBold().run()}
				className={cn({
					'bg-primary text-white': editor.isActive('bold'),
				})}
			>
				<TextBoldIcon className="size-4" />
			</Button>
			<Button
				size="xs"
				variant="secondary"
				onClick={e => {
					e.preventDefault()
					editor.chain().focus().toggleItalic().run()
				}}
				disabled={!editor.can().chain().focus().toggleItalic().run()}
				className={cn({
					'bg-primary text-white': editor.isActive('italic'),
				})}
			>
				<TextItalicIcon className="size-4" />
			</Button>
			<Button
				size="xs"
				variant="secondary"
				onClick={() => editor.chain().focus().toggleStrike().run()}
				disabled={!editor.can().chain().focus().toggleStrike().run()}
				className={cn({
					'bg-primary text-white': editor.isActive('strike'),
				})}
			>
				<TextStrikethroughIcon className="size-4" />
			</Button>
			<Button
				size="xs"
				variant="secondary"
				onClick={() => editor.chain().focus().toggleCode().run()}
				disabled={!editor.can().chain().focus().toggleCode().run()}
				className={cn({
					'bg-primary text-white': editor.isActive('code'),
				})}
			>
				<SourceCodeIcon className="size-4" />
			</Button>
			<Button
				size="xs"
				variant="secondary"
				onClick={() => editor.chain().focus().unsetAllMarks().run()}
			>
				<TextClearIcon className="size-4" />
			</Button>
			<Button
				size="xs"
				variant="secondary"
				onClick={() => editor.chain().focus().setParagraph().run()}
				className={cn({
					'bg-primary text-white': editor.isActive('paragraph'),
				})}
			>
				P
			</Button>
			<Button
				size="xs"
				variant="secondary"
				onClick={() => editor.chain().focus().toggleHeading({level: 1}).run()}
				className={cn({
					'bg-primary text-white': editor.isActive('heading', {level: 1}),
				})}
			>
				H1
			</Button>
			<Button
				size="xs"
				variant="secondary"
				onClick={() => editor.chain().focus().toggleHeading({level: 2}).run()}
				className={cn({
					'bg-primary text-white': editor.isActive('heading', {level: 2}),
				})}
			>
				H2
			</Button>
			<Button
				size="xs"
				variant="secondary"
				onClick={() => editor.chain().focus().toggleHeading({level: 3}).run()}
				className={cn({
					'bg-primary text-white': editor.isActive('heading', {level: 3}),
				})}
			>
				H3
			</Button>
			<Button
				size="xs"
				variant="secondary"
				onClick={() => editor.chain().focus().toggleHeading({level: 4}).run()}
				className={cn({
					'bg-primary text-white': editor.isActive('heading', {level: 4}),
				})}
			>
				H4
			</Button>
			<Button
				size="xs"
				variant="secondary"
				onClick={() => editor.chain().focus().toggleHeading({level: 5}).run()}
				className={cn({
					'bg-primary text-white': editor.isActive('heading', {level: 5}),
				})}
			>
				H5
			</Button>
			<Button
				size="xs"
				variant="secondary"
				onClick={() => editor.chain().focus().toggleHeading({level: 6}).run()}
				className={cn({
					'bg-primary text-white': editor.isActive('heading', {level: 6}),
				})}
			>
				H6
			</Button>
			<Button
				size="xs"
				variant="secondary"
				onClick={() => editor.chain().focus().toggleBulletList().run()}
				className={cn({
					'bg-primary text-white': editor.isActive('bulletList'),
				})}
			>
				<BulletListIcon className="size-4" />
			</Button>
			<Button
				size="xs"
				variant="secondary"
				onClick={() => editor.chain().focus().toggleOrderedList().run()}
				className={cn({
					'bg-primary text-white': editor.isActive('orderedList'),
				})}
			>
				<NumberedListIcon className="size-4" />
			</Button>
			<Button
				size="xs"
				variant="secondary"
				onClick={() => editor.chain().focus().toggleCodeBlock().run()}
				className={cn({
					'bg-primary text-white': editor.isActive('codeBlock'),
				})}
			>
				<CodeBlockIcon className="size-4" />
			</Button>
			<Button
				size="xs"
				variant="secondary"
				onClick={() => editor.chain().focus().toggleBlockquote().run()}
				className={cn({
					'bg-primary text-white': editor.isActive('blockquote'),
				})}
			>
				<QuoteDownIcon className="size-4" />
			</Button>
			<Button
				size="xs"
				variant="secondary"
				onClick={() => editor.chain().focus().undo().run()}
				disabled={!editor.can().chain().focus().undo().run()}
			>
				<UndoIcon className="size-4" />
			</Button>
			<Button
				size="xs"
				variant="secondary"
				onClick={() => editor.chain().focus().redo().run()}
				disabled={!editor.can().chain().focus().redo().run()}
			>
				<RedoIcon className="size-4" />
			</Button>
		</div>
	)
}

const extensions = [
	TextStyle.configure({
		HTMLAttributes: {
			types: [ListItem.name],
		},
	}),
	Underline,
	StarterKit.configure({
		bulletList: {
			keepMarks: true,
			keepAttributes: false,
		},
		orderedList: {
			keepMarks: true,
			keepAttributes: false,
		},
		bold: {
			HTMLAttributes: {
				class: 'font-bold',
			},
		},
	}),
]

export function TipTapEditor() {
	const [content, setContent] = useState<string>('')
	const hydrated = useHydrated()
	const nonce = useNonce()
	const editor = useEditor({
		extensions,
		content,
		injectCSS: false,
		injectNonce: nonce,
		parseOptions: {
			preserveWhitespace: 'full',
		},
		onUpdate(props) {
			setContent(props.editor.getHTML())
		},
	})

	useEffect(() => {
		if (!editor) return
		let {from, to} = editor.state.selection
		editor.commands.setContent(content, false, {
			preserveWhitespace: 'full',
		})
		editor.commands.setTextSelection({from, to})
	}, [editor, content])

	if (!hydrated || !editor) {
		return null
	}

	return (
		<div className="flex flex-col gap-4">
			<Label>Description</Label>
			<TipTapMenuBar editor={editor} />
			<EditorContent
				contentEditable
				editor={editor}
				className={cn(
					'flex min-h-[60px] w-full rounded-md border border-input bg-white/50 text-sm shadow-sm placeholder:text-slate-400 focus:!border-input focus:!outline-none focus:!ring-1 focus:!ring-ring focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 px-3 py-2',
				)}
			/>
		</div>
	)
}
