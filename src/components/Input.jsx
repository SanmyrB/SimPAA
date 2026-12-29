export default function Input({
  type = "text",
  placeholder = "",
  className = "",
  value,
  onChange,
  onBlur,
  name,
  id,
  label,
  disabled = false,
  step,
  min,
  max,
  required = false,
  readOnly = false,
  autoFocus = false,
  ...rest
}) {
  return (
    <div className="flex flex-col">
      {label && (
        <label
          htmlFor={id || name}
          className="mb-2 text-sm"
        >
          {label}
        </label>
      )}
      <input
        type={type}
        id={id || name}
        name={name}
        placeholder={placeholder}
        className={`w-full rounded-md border border-borda px-4 py-2 transition-colors ${className}`}
        value={value}
        onChange={onChange}
        onBlur={onBlur}
        disabled={disabled}
        step={step}
        min={min}
        max={max}
        required={required}
        readOnly={readOnly}
        autoFocus={autoFocus}
        {...rest} // permite props adicionais (ex: pattern, title, etc.)
      />
    </div>
  );
}
