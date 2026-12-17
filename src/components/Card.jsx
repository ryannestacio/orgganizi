// Componente de cartão com cantos arredondados e sombra suave
export default function Card({
  children,
  title,
  subtitle,
  action,
  variant = 'default',
  className = '',
  ...props
}) {
  const classes = ['card', `card-${variant}`, className].filter(Boolean).join(' ');

  return (
    <section className={classes} {...props}>
      {(title || action) && (
        <header className="card-header">
          <div>
            {title && <h2 className="card-title">{title}</h2>}
            {subtitle && <p className="card-subtitle">{subtitle}</p>}
          </div>
          {action && <div className="card-action">{action}</div>}
        </header>
      )}
      <div className="card-body">{children}</div>
    </section>
  );
}
