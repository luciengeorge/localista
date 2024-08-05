import Link from '@tiptap/extension-link'
import Placeholder from '@tiptap/extension-placeholder'
import TextStyle from '@tiptap/extension-text-style'
import Underline from '@tiptap/extension-underline'
import {type Editor, EditorContent, useEditor} from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import React, {useCallback} from 'react'
import {useHydrated} from '~/hooks/use_hydrated'
import {useNonce} from '~/providers/nonce_provider'
import {cn} from '~/utils/misc'
import {BulletListIcon} from './icons/bullet_list_icon'
import {CodeBlockIcon} from './icons/code_block_icon'
import {LinkIcon} from './icons/link_icon'
import {NumberedListIcon} from './icons/numbered_list_icon'
import {QuoteDownIcon} from './icons/quote_down_icon'
import {RedoIcon} from './icons/redo_icon'
import {SourceCodeIcon} from './icons/source_code_icon'
import {TextBoldIcon} from './icons/text_bold_icon'
import {TextClearIcon} from './icons/text_clear_icon'
import {TextItalicIcon} from './icons/text_italic_icon'
import {TextStrikethroughIcon} from './icons/text_strikethrough_icon'
import {UndoIcon} from './icons/undo_icon'
import {Button, buttonVariants} from './ui/button'

export interface EditorProps extends React.ComponentProps<'div'> {
	textareaProps: React.TextareaHTMLAttributes<HTMLTextAreaElement>
	field: {
		value: string | undefined
		change: React.Dispatch<React.SetStateAction<string | undefined>>
		focus: () => void
		blur: () => void
	}
}

const extensions = [
	TextStyle,
	Underline,
	StarterKit,
	Placeholder.configure({
		placeholder: 'Write something...',
		emptyEditorClass: 'text-slate-400',
	}),
	Link.configure({
		protocols: ['mailto', 'http', 'https', 'tel'],
		autolink: true,
		openOnClick: false,
		linkOnPaste: true,
		defaultProtocol: 'http',
		HTMLAttributes: {
			class: cn(buttonVariants({variant: 'link'}), 'p-0 !h-auto'),
			target: '_blank',
		},
	}),
]

function TipTapMenuBar({editor}: {editor: Editor}) {
	const handleLink = useCallback(() => {
		const content = editor.state.selection.content().content
		const selection = editor.state.selection
		if (!editor.isActive('link') && !selection.empty) {
			const selectedText = content.textBetween(
				0,
				Math.min(content.size, selection.to),
			)
			const href = selectedText.includes('http')
				? selectedText
				: `http://${selectedText}`
			editor.chain().focus().setLink({href}).run()
		} else {
			editor.chain().focus().unsetLink().run()
		}
	}, [editor])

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
				onClick={handleLink}
				className={cn({
					'bg-primary text-white': editor.isActive('link'),
				})}
			>
				<LinkIcon className="size-4" />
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

export const TipTapEditor = React.forwardRef<HTMLDivElement, EditorProps>(
	({className, textareaProps, field, ...props}, ref) => {
		const hydrated = useHydrated()
		const nonce = useNonce()
		const editor = useEditor({
			extensions,
			immediatelyRender: false,
			content: field?.value ?? '',
			injectCSS: false,
			injectNonce: nonce,
			parseOptions: {
				preserveWhitespace: 'full',
			},
			onUpdate({editor}) {
				field?.change(editor.getHTML())
			},
			onBlur() {
				field?.blur()
			},
			onFocus() {
				field?.focus()
			},
		})

		if (!hydrated || !editor) {
			return null
		}

		return (
			<>
				<div className={cn('flex flex-col gap-4', className)} {...props}>
					<TipTapMenuBar editor={editor} />
					<EditorContent
						label="description"
						editor={editor}
						required={textareaProps.required}
						defaultValue={textareaProps.defaultValue}
						form={textareaProps.form}
						id={textareaProps.id}
						name={textareaProps.name}
						ref={ref}
						className={cn(
							'flex min-h-[60px] w-full rounded-md border border-input bg-white/50 text-sm shadow-sm placeholder:text-slate-400 has-[.ProseMirror-focused]:!border-input has-[.ProseMirror-focused]:!outline-none has-[.ProseMirror-focused]:!ring-1 has-[.ProseMirror-focused]:!ring-ring disabled:cursor-not-allowed disabled:opacity-50 px-3 py-2',
						)}
					/>
				</div>
			</>
		)
	},
)
TipTapEditor.displayName = 'TipTapEditor'
