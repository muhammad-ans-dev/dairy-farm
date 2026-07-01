/**
 * FormField — Reusable form input wrapper with label and error display
 * Works with react-hook-form register
 */
const FormField = ({
    label,
    name,
    type = 'text',
    register,
    errors,
    required = false,
    placeholder,
    options, // For select fields
    rows, // For textarea
    className = '',
    ...rest
}) => {
    const error = errors?.[name];
    const baseClasses = `w-full px-4 py-2.5 rounded-xl border bg-white text-surface-800 placeholder-surface-400 transition-all outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 ${error ? 'border-red-400 focus:ring-red-500/20 focus:border-red-500' : 'border-surface-300'
        }`;

    const renderInput = () => {
        if (type === 'select') {
            return (
                <select className={baseClasses} {...register(name, { required: required && `${label} is required` })} {...rest}>
                    <option value="">{placeholder || `Select ${label}`}</option>
                    {options?.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                            {opt.label}
                        </option>
                    ))}
                </select>
            );
        }

        if (type === 'textarea') {
            return (
                <textarea
                    className={baseClasses}
                    rows={rows || 3}
                    placeholder={placeholder}
                    {...register(name, { required: required && `${label} is required` })}
                    {...rest}
                />
            );
        }

        return (
            <input
                type={type}
                className={baseClasses}
                placeholder={placeholder}
                {...register(name, {
                    required: required && `${label} is required`,
                    ...(type === 'email' && {
                        pattern: { value: /^\S+@\S+$/i, message: 'Invalid email address' },
                    }),
                    ...(type === 'number' && {
                        valueAsNumber: true,
                    }),
                })}
                {...rest}
            />
        );
    };

    return (
        <div className={`${className}`}>
            {label && (
                <label className="block text-sm font-medium text-surface-700 mb-1.5">
                    {label}
                    {required && <span className="text-red-500 ml-1">*</span>}
                </label>
            )}
            {renderInput()}
            {error && <p className="text-red-500 text-xs mt-1">{error.message}</p>}
        </div>
    );
};

export default FormField;
