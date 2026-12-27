import type { InputHTMLAttributes, TextareaHTMLAttributes } from 'react';
import { cx } from '../cx';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {}

export function Input({ className, ...rest }: InputProps) {
  return <input className={cx('sh-input', className)} {...rest} />;
}

export interface TextAreaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {}

export function TextArea({ className, ...rest }: TextAreaProps) {
  return <textarea className={cx('sh-textarea', className)} {...rest} />;
}
