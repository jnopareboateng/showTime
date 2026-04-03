import { useEffect, useRef } from 'react'
import { Button } from './button'
import { cn } from '../../lib/utils'

interface RichTextEditorProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  className?: string
}

const TOOLBAR_ACTIONS: Array<{ label: string; command: string; value?: string }> = [
  { label: 'B', command: 'bold' },
  { label: 'I', command: 'italic' },
  { label: 'U', command: 'underline' },
  { label: 'H', command: 'formatBlock', value: 'h3' },
  { label: '•', command: 'insertUnorderedList' },
]

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

function plainTextToHtml(value: string): string {
  return value
    .split('\n')
    .map(line => (line.trim() ? `<div>${escapeHtml(line)}</div>` : '<div><br></div>'))
    .join('')
}

export function RichTextEditor({
  value,
  onChange,
  placeholder = 'Start writing...',
  className,
}: RichTextEditorProps): JSX.Element {
  const editorRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const editor = editorRef.current
    if (!editor) return
    if (editor.innerText.replace(/\n{3,}/g, '\n\n').trimEnd() === value.trimEnd()) return
    editor.innerHTML = plainTextToHtml(value)
  }, [value])

  const syncValue = (): void => {
    const editor = editorRef.current
    if (!editor) return
    onChange(editor.innerText.replace(/\n{3,}/g, '\n\n').trimEnd())
  }

  const runCommand = (command: string, commandValue?: string): void => {
    document.execCommand(command, false, commandValue)
    syncValue()
    editorRef.current?.focus()
  }

  return (
    <div className={cn('rounded-2xl border border-[#1f2937] bg-[#04060b]', className)}>
      <div className="flex items-center gap-2 border-b border-[#1f2937] px-3 py-2">
        {TOOLBAR_ACTIONS.map(action => (
          <Button
            key={action.label}
            type="button"
            variant="secondary"
            size="sm"
            className="min-w-8 rounded-lg px-2.5"
            onMouseDown={event => event.preventDefault()}
            onClick={() => runCommand(action.command, action.value)}
          >
            {action.label}
          </Button>
        ))}
      </div>

      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        className="min-h-[220px] px-4 py-4 text-[14px] leading-7 text-slate-100 outline-none empty:before:pointer-events-none empty:before:text-slate-500 empty:before:content-[attr(data-placeholder)]"
        data-placeholder={placeholder}
        onInput={syncValue}
        onBlur={syncValue}
      />
    </div>
  )
}
