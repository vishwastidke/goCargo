import { useState } from 'react';
import { IconSend } from '@tabler/icons-react';
import Button from '../ui/Button';
import { CHAT_MAX_LENGTH } from '../../config/chat.js';

export default function MessageInput({ onSend }) {
  const [value, setValue] = useState('');

  const submit = async () => {
    const text = value.trim();
    if (!text) return;
    setValue('');
    try {
      await onSend(text);
    } catch {
      setValue((current) => current || text);
    }
  };

  const onKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  };

  return (
    <div className="flex items-center gap-2 border-t border-line p-3">
      <div className="flex-1">
        <textarea
          rows={2}
          value={value}
          maxLength={CHAT_MAX_LENGTH}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Write a message"
          aria-label="Message"
          className="w-full resize-none rounded-control border border-line-strong bg-surface px-3 py-2 text-small text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-accent-line"
        />
        {value.length > CHAT_MAX_LENGTH * 0.8 && (
          <span className="text-caption text-ink-muted">
            {value.length}/{CHAT_MAX_LENGTH}
          </span>
        )}
      </div>
      <Button type="button" size="sm" onClick={submit} disabled={!value.trim()}>
        <IconSend size={16} aria-hidden="true" />
        Send
      </Button>
    </div>
  );
}
