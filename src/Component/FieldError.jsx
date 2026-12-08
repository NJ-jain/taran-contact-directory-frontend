import React from 'react';
import { AlertCircle, Check, Circle } from 'lucide-react';
import { t } from '../i18n';
import { passwordRules } from '../utils/validators';

// "validation.emailInvalid" -> translated text; any other string (a server message) is shown as is.
export const errorText = (error, params) =>
    typeof error === 'string' && /^validation\.\w+$/.test(error) ? t(error, params) : error;

/** Red message under an input. Renders nothing when there is no error. */
const FieldError = ({ error, id, params, className = '' }) => {
    if (!error) return null;
    return (
        <p id={id} role="alert" className={`mt-1.5 flex items-start gap-1 text-xs text-red-600 ${className}`}>
            <AlertCircle className="mt-px h-3.5 w-3.5 flex-shrink-0" />
            <span>{errorText(error, params)}</span>
        </p>
    );
};

/** Live checklist of password rules, ticked as the user types. */
export const PasswordChecklist = ({ value, min }) => (
    <ul className="mt-2 grid grid-cols-1 gap-1 sm:grid-cols-3">
        {passwordRules(value, min).map((rule) => (
            <li
                key={rule.key}
                className={`flex items-center gap-1.5 text-xs ${rule.ok ? 'text-brand-700' : 'text-gray-500'}`}
            >
                {rule.ok ? <Check className="h-3.5 w-3.5" /> : <Circle className="h-3 w-3" />}
                {t(rule.key, rule.params)}
            </li>
        ))}
    </ul>
);

/** Border classes for an input, red when it has an error. */
export const inputTone = (error) =>
    error
        ? 'border-red-400 focus:border-red-500 focus:ring-red-100'
        : 'border-gray-300 focus:border-brand-400 focus:ring-brand-100';

export default FieldError;
