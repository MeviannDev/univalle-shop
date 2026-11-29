export function AccessNotice() {
  return (
    <aside className="access-notice page-width" id="acceso">
      <span className="notice-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none">
          <path d="M4 6.5h16v11H4z" />
          <path d="m5 7.5 7 5.5 7-5.5" />
        </svg>
      </span>
      <div className="notice-copy">
        <strong>Un espacio exclusivo para la comunidad Univalle.</strong>
        <span>
          El registro será con correo institucional <b>@correounivalle.edu.co</b>.
        </span>
      </div>
    </aside>
  )
}
