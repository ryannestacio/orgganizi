// Componente de campo de formulário (suporta input normal ou select)
export default function Input({
  label,
  id,
  type = 'text',
  value,
  onChange,
  placeholder,
  required = false,
  error = '',
  helperText = '',
  children, // Usado quando type="select"
  ...props
}) {
  const inputId = id || `field-${label?.toLowerCase().replace(/\s+/g, '-')}`;

  return (
    <div className="form-group">
      {label && (
        <label htmlFor={inputId} className="form-label">
          {label}
          {required && <span className="form-required"> *</span>}
        </label>
      )}

      {type === 'select' ? (
        <select
          id={inputId}
          className={`form-control ${error ? 'form-control-error' : ''}`}
          value={value}
          onChange={onChange}
          required={required}
          {...props}
        >
          {children}
        </select>
      ) : (
        <input
          id={inputId}
          type={type}
          className={`form-control ${error ? 'form-control-error' : ''}`}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          required={required}
          {...props}
        />
      )}

      {helperText && !error && <span className="form-helper">{helperText}</span>}
      {error && <span className="form-error">{error}</span>}
    </div>
  );
}
