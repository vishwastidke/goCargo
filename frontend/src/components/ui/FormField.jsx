import { cloneElement, useId } from 'react';
import Label from './Label';

export default function FormField({
  label,
  required = false,
  hint,
  error,
  className = '',
  children, // one control: <Input />, <Select />, <Textarea />
}) {
  const autoId = useId();
  const id = children.props.id || autoId;
  const messageId = error ? `${id}-error` : hint ? `${id}-hint` : undefined;

  const control = cloneElement(children, {
    id,
    required,
    invalid: Boolean(error),
    'aria-describedby': messageId,
  });

  return (
    <div className={`w-full ${className}`}>
      {label && (
        <Label htmlFor={id} required={required}>
          {label}
        </Label>
      )}

      {control}

      {error ? (
        <p id={messageId} className="mt-1 text-caption text-danger-ink">
          {error}
        </p>
      ) : hint ? (
        <p id={messageId} className="mt-1 text-caption text-ink-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
