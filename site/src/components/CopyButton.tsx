import { Button, type ButtonSize, type ButtonVariant } from '@crewlethq/ui/Button';
import { useClipboard } from '@crewlethq/ui/utils';

/** A copy button with words: it says "Copied" in place, with one pulse, once the text is on the clipboard, and keeps its width meanwhile. For an icon-sized one use the kit's Copyable. */
export function CopyButton({ text, variant = 'secondary', size = 'medium', children = 'Copy' }: { text: string; variant?: ButtonVariant; size?: ButtonSize; children?: string }) {
  const { state, copy } = useClipboard();
  const done = state === 'copied';
  return (
    <Button className="cpy" variant={variant} size={size} onClick={() => void copy(text)} aria-label={done ? 'Copied' : children}>
      <span className={'cpy-words' + (done ? ' u-confirm' : '')} data-done={done || undefined} aria-hidden="true"><span>{children}</span><span>Copied</span></span>
      <span role="status" className="sr-only">{done ? 'Copied' : ''}</span>
    </Button>
  );
}
