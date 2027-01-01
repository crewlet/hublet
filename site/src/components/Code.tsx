import { CodeBlock } from '@crewlethq/ui/CodeBlock';
import { Copyable } from '@crewlethq/ui/Copyable';
import './frames.css';

interface Props {
  code: string;
  /** `sh`, `yaml`, `json`: shown in the head, and yaml and json are coloured. */
  language?: string;
  filename?: string;
  /** `$` for a command: drawn before each line and never copied. */
  prompt?: string;
  /** Show every line, however many: for a file that is the point of its page. */
  whole?: boolean;
}

/**
 * The frame for code, everywhere: the kit's block, its lines never wrapped, scrolling sideways inside its own frame and never the page.
 * More than 24 lines scroll inside 480px, so a long script does not push the page away.
 */
export function Code({ code, language, filename, prompt, whole }: Props) {
  const long = !whole && code.split('\n').length > 24;
  // Every block may scroll sideways, so every block is reachable by the keyboard and carries a name.
  return (
    <div className="cf" data-scrolls>
      <CodeBlock code={code} language={language} filename={filename} prompt={prompt} wrap={false} maxHeight={long ? 480 : undefined} focusWhenScrollable label={filename ?? (language ? `Code, ${language}` : 'Code')} />
    </div>
  );
}

/** One command on one line, with its copy control always drawn. Several lines, or a file, take `Code`. */
export function Command({ line }: { line: string }) {
  return <div className="cf cf-line" data-scrolls><Copyable variant="block" value={line} ariaLabel="Copy the command" /></div>;
}
