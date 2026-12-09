import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import {
  ComprobanteInscripcion,
  DatosEstudiante,
  MAX_UC_INTENSIVO,
  SesionAuth,
  UNIDADES_CURRICULARES,
  UnidadCurricular,
  UsuarioAutorizado,
  calcularTotalUC,
  validarAgregadoMateria,
  validarDatosEstudiante,
} from '@unet/shared';
import AdminDashboard from './AdminDashboard';
import { ToastContainer, ToastItem, ToastType } from './Toast';

type FiltroCatalogo = 'todas' | 'seleccionadas';
type VistaActiva = 'estudiantes' | 'admin';

const STORAGE_TOKEN_KEY = 'unet_auth_token';

export default function App() {
  const [catalogo, setCatalogo] = useState<UnidadCurricular[]>(UNIDADES_CURRICULARES);
  const [busqueda, setBusqueda] = useState('');
  const [filtro, setFiltro] = useState<FiltroCatalogo>('todas');
  const [seleccionadasIds, setSeleccionadasIds] = useState<string[]>([]);
  const [estudiante, setEstudiante] = useState<DatosEstudiante>({
    cedula: '',
    nombreCompleto: '',
    correo: '',
  });
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [comprobante, setComprobante] = useState<ComprobanteInscripcion | null>(null);

  // Estado de autenticación superior
  const [token, setToken] = useState<string | null>(() => sessionStorage.getItem(STORAGE_TOKEN_KEY));
  const [usuarioAuth, setUsuarioAuth] = useState<UsuarioAutorizado | null>(null);
  const [vistaActiva, setVistaActiva] = useState<VistaActiva>('estudiantes');
  const [mostrarLoginBar, setMostrarLoginBar] = useState(false);
  const [loginCorreo, setLoginCorreo] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [iniciandoSesion, setIniciandoSesion] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (type: ToastType, message: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
      window.setTimeout(() => dismissToast(id), 4500);
    },
    [dismissToast],
  );

  const cerrarSesion = useCallback(() => {
    sessionStorage.removeItem(STORAGE_TOKEN_KEY);
    setToken(null);
    setUsuarioAuth(null);
    setVistaActiva('estudiantes');
    notify('info', 'Sesión cerrada correctamente.');
  }, [notify]);

  useEffect(() => {
    let activo = true;
    fetch('/api/unidades-curriculares')
      .then((res) => (res.ok ? res.json() : null))
      .then((payload: { data?: UnidadCurricular[] } | null) => {
        if (activo && payload?.data && payload.data.length > 0) {
          setCatalogo(payload.data);
        }
      })
      .catch(() => {
        // Respaldo local de @unet/shared si la API no está levantada
      });
    return () => {
      activo = false;
    };
  }, []);

  useEffect(() => {
    if (!token) return;
    let activo = true;
    fetch('/api/auth/me', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((payload: { data?: UsuarioAutorizado } | null) => {
        if (!activo) return;
        if (payload?.data) {
          setUsuarioAuth(payload.data);
          setVistaActiva('admin');
        } else {
          cerrarSesion();
        }
      })
      .catch(() => {
        // Si la API no responde en este momento, se mantiene sesión hasta reintentar
      });
    return () => {
      activo = false;
    };
  }, [token, cerrarSesion]);

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setLoginError(null);
    setIniciandoSesion(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          correo: loginCorreo.trim(),
          password: loginPassword,
        }),
      });

      const payload = (await res.json()) as { data?: SesionAuth; error?: string };
      if (!res.ok || !payload.data) {
        setLoginError(payload.error ?? 'Credenciales inválidas.');
        return;
      }

      sessionStorage.setItem(STORAGE_TOKEN_KEY, payload.data.token);
      setToken(payload.data.token);
      setUsuarioAuth(payload.data.usuario);
      setMostrarLoginBar(false);
      setLoginPassword('');
      setVistaActiva('admin');
      notify('success', `Bienvenido, ${payload.data.usuario.nombre}.`);
    } catch {
      setLoginError('No se pudo conectar con la API de autenticación.');
    } finally {
      setIniciandoSesion(false);
    }
  }

  const materiasSeleccionadas = useMemo(
    () => catalogo.filter((m) => seleccionadasIds.includes(m.id)),
    [catalogo, seleccionadasIds],
  );

  const totalUCSeleccionadas = useMemo(
    () => calcularTotalUC(materiasSeleccionadas),
    [materiasSeleccionadas],
  );

  const materiasFiltradas = useMemo(() => {
    const termino = busqueda.trim().toLowerCase();
    return catalogo.filter((materia) => {
      const coincideTexto =
        !termino ||
        materia.nombre.toLowerCase().includes(termino) ||
        materia.codigo.toLowerCase().includes(termino);

      if (!coincideTexto) return false;
      if (filtro === 'seleccionadas') return seleccionadasIds.includes(materia.id);
      return true;
    });
  }, [catalogo, busqueda, filtro, seleccionadasIds]);

  function toggleMateria(materia: UnidadCurricular) {
    setError(null);
    if (seleccionadasIds.includes(materia.id)) {
      setSeleccionadasIds((prev) => prev.filter((id) => id !== materia.id));
      notify('info', `Materia quitada: ${materia.nombre}`);
      return;
    }

    const errorAgregado = validarAgregadoMateria(materiasSeleccionadas, materia);
    if (errorAgregado) {
      setError(errorAgregado);
      notify('warning', errorAgregado);
      return;
    }

    setSeleccionadasIds((prev) => [...prev, materia.id]);
    notify('success', `Agregada: ${materia.nombre} (${materia.unidadesCredito} UC)`);
  }

  async function handleConfirmar(e: FormEvent) {
    e.preventDefault();
    if (materiasSeleccionadas.length === 0) {
      setError('Selecciona al menos una unidad curricular para inscribir.');
      return;
    }

    const errorValidacion = validarDatosEstudiante(estudiante);
    if (errorValidacion) {
      setError(errorValidacion);
      return;
    }

    setEnviando(true);
    setError(null);

    try {
      const res = await fetch('/api/inscripciones', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          estudiante: {
            cedula: estudiante.cedula.trim(),
            nombreCompleto: estudiante.nombreCompleto.trim(),
            correo: estudiante.correo.trim(),
          },
          materiaIds: seleccionadasIds,
        }),
      });

      const payload = (await res.json()) as { data?: ComprobanteInscripcion; error?: string };
      if (!res.ok) {
        setError(payload.error ?? 'No se pudo procesar la inscripción.');
        return;
      }

      if (payload.data) {
        setComprobante({
          ...payload.data,
          fechaIso: new Date(payload.data.fechaIso).toLocaleString('es-VE'),
        });
        notify(
          'success',
          `Inscripción confirmada (${payload.data.numeroConfirmacion}) · ${payload.data.totalUC} UC`,
        );
      }
    } catch {
      const numeroConfirmacion = `UNET-INT-${Math.floor(100000 + Math.random() * 900000)}`;
      setComprobante({
        numeroConfirmacion,
        fechaIso: new Date().toLocaleString('es-VE'),
        estudiante: {
          cedula: estudiante.cedula.trim(),
          nombreCompleto: estudiante.nombreCompleto.trim(),
          correo: estudiante.correo.trim(),
        },
        materias: materiasSeleccionadas,
        totalUC: totalUCSeleccionadas,
      });
    } finally {
      setEnviando(false);
    }
  }

  function handleNuevaInscripcion() {
    setComprobante(null);
    setSeleccionadasIds([]);
    setError(null);
  }

  const porcentajeUC = Math.min(100, (totalUCSeleccionadas / MAX_UC_INTENSIVO) * 100);

  return (
    <div>
      <header className="unet-header no-print">
        <div className="unet-header-inner">
          <div className="unet-brand">
            <span className="unet-logo-badge">UNET</span>
            <div>
              <h1>Cursos Intensivos — Inscripción de Materias</h1>
              <p>Universidad Nacional Experimental del Táchira</p>
            </div>
          </div>

          <div className="unet-header-actions">
            <span className="unet-pill">Máximo {MAX_UC_INTENSIVO} UC permitidas</span>
            {usuarioAuth ? (
              <>
                <button
                  type="button"
                  className="btn-header-login"
                  onClick={() =>
                    setVistaActiva((v) => (v === 'admin' ? 'estudiantes' : 'admin'))
                  }
                >
                  {vistaActiva === 'admin' ? 'Portal Estudiantes' : 'Dashboard Admin'}
                </button>
                <button type="button" className="unet-pill" onClick={cerrarSesion}>
                  Salir ({usuarioAuth.nombre})
                </button>
              </>
            ) : (
              <button
                type="button"
                className="btn-header-login"
                onClick={() => setMostrarLoginBar((v) => !v)}
              >
                {mostrarLoginBar ? 'Cerrar Login' : 'Iniciar Sesión'}
              </button>
            )}
          </div>
        </div>
      </header>

      {!usuarioAuth && mostrarLoginBar && (
        <section className="top-login-bar no-print" aria-label="Panel de inicio de sesión">
          <form className="top-login-inner" onSubmit={handleLogin} noValidate>
            <div className="top-login-fields">
              <div className="top-login-field">
                <label htmlFor="login-correo">Correo institucional autorizado</label>
                <input
                  id="login-correo"
                  type="email"
                  placeholder="usuario@unet.edu.ve"
                  value={loginCorreo}
                  onChange={(e) => setLoginCorreo(e.target.value)}
                  required
                />
              </div>
              <div className="top-login-field">
                <label htmlFor="login-password">Contraseña</label>
                <input
                  id="login-password"
                  type="password"
                  placeholder="••••••••"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  required
                />
              </div>
              <button type="submit" className="btn btn-primary" disabled={iniciandoSesion}>
                {iniciandoSesion ? 'Validando...' : 'Entrar al Dashboard'}
              </button>
            </div>
            {loginError && (
              <div className="alert-error" style={{ marginBottom: 0, width: '100%' }}>
                {loginError}
              </div>
            )}
          </form>
        </section>
      )}

      {usuarioAuth && token && vistaActiva === 'admin' ? (
        <AdminDashboard
          token={token}
          usuarioActual={usuarioAuth}
          catalogo={catalogo}
          onUnauthorized={cerrarSesion}
          onNotify={notify}
        />
      ) : comprobante ? (
        <main className="card receipt-card">
          <div className="card-header">
            <h2>Comprobante de Preinscripción</h2>
            <span className="status-badge status-ofertada">Registrada</span>
          </div>
          <div className="card-body">
            <div className="receipt-meta">
              <div>
                <small>N° de Confirmación</small>
                <strong>{comprobante.numeroConfirmacion}</strong>
              </div>
              <div>
                <small>Fecha y Hora</small>
                <strong>{comprobante.fechaIso}</strong>
              </div>
              <div>
                <small>Cédula</small>
                <strong>{comprobante.estudiante.cedula}</strong>
              </div>
              <div>
                <small>Estudiante</small>
                <strong>{comprobante.estudiante.nombreCompleto}</strong>
              </div>
              <div>
                <small>Carga Académica</small>
                <strong>
                  {comprobante.materias.length} materias · {comprobante.totalUC} UC
                </strong>
              </div>
            </div>

            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Código</th>
                    <th>Unidad Curricular</th>
                    <th>UC</th>
                  </tr>
                </thead>
                <tbody>
                  {comprobante.materias.map((m) => (
                    <tr key={m.id}>
                      <td>
                        <span className="code-badge">{m.codigo}</span>
                      </td>
                      <td>
                        <strong>{m.nombre}</strong>
                      </td>
                      <td>
                        <span className="uc-badge">{m.unidadesCredito} UC</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="receipt-actions no-print">
              <button type="button" className="btn btn-primary" onClick={() => window.print()}>
                Imprimir / Guardar PDF
              </button>
              <button type="button" className="btn filter-btn" onClick={handleNuevaInscripcion}>
                Realizar otra inscripción
              </button>
            </div>
          </div>
        </main>
      ) : (
        <main className="container">
          <section className="card">
            <div className="card-header">
              <h2>Catálogo de Unidades Curriculares</h2>
              <span>{materiasFiltradas.length} materias</span>
            </div>

            <div className="card-body">
              <div className="toolbar">
                <input
                  type="search"
                  className="search-input"
                  placeholder="Buscar por nombre o código (ej. 0415102T)..."
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  aria-label="Buscar unidad curricular"
                />

                <div className="filter-group" role="group" aria-label="Filtrar materias">
                  <button
                    type="button"
                    className={`filter-btn ${filtro === 'todas' ? 'active' : ''}`}
                    onClick={() => setFiltro('todas')}
                  >
                    Todas
                  </button>
                  <button
                    type="button"
                    className={`filter-btn ${filtro === 'seleccionadas' ? 'active' : ''}`}
                    onClick={() => setFiltro('seleccionadas')}
                  >
                    Seleccionadas ({seleccionadasIds.length})
                  </button>
                </div>
              </div>

              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>Nombre de la Unidad Curricular</th>
                      <th>Código</th>
                      <th>UC</th>
                      <th>Estado</th>
                      <th>Acción</th>
                    </tr>
                  </thead>
                  <tbody>
                    {materiasFiltradas.length === 0 ? (
                      <tr>
                        <td colSpan={5} style={{ textAlign: 'center', padding: '1.5rem' }}>
                          No se encontraron unidades curriculares con ese criterio.
                        </td>
                      </tr>
                    ) : (
                      materiasFiltradas.map((materia) => {
                        const estaSeleccionada = seleccionadasIds.includes(materia.id);
                        const motivoBloqueo = !estaSeleccionada
                          ? validarAgregadoMateria(materiasSeleccionadas, materia)
                          : null;
                        const rowClass = estaSeleccionada ? 'row-selected' : '';

                        return (
                          <tr key={materia.id} className={rowClass}>
                            <td>
                              <strong>{materia.nombre}</strong>
                              <div style={{ fontSize: '0.78rem', color: 'var(--ui-muted)' }}>
                                {materia.carrera}
                              </div>
                            </td>
                            <td>
                              <span className="code-badge">{materia.codigo}</span>
                            </td>
                            <td>
                              <span className="uc-badge">{materia.unidadesCredito} UC</span>
                            </td>
                            <td>
                              <span className="status-badge status-ofertada">Ofertada</span>
                            </td>
                            <td>
                              {estaSeleccionada ? (
                                <button
                                  type="button"
                                  className="btn btn-outline-remove"
                                  onClick={() => toggleMateria(materia)}
                                >
                                  Quitar
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  className="btn btn-primary"
                                  onClick={() => toggleMateria(materia)}
                                  disabled={Boolean(motivoBloqueo)}
                                  title={motivoBloqueo ?? `Inscribir (${materia.unidadesCredito} UC)`}
                                >
                                  + Inscribir
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          <aside className="card sticky-panel">
            <div className="card-header">
              <h2>Tu Inscripción</h2>
              <span>
                {totalUCSeleccionadas}/{MAX_UC_INTENSIVO} UC
              </span>
            </div>

            <div className="card-body">
              <div className="limits-summary">
                <div className="limit-box">
                  <div className="limit-box-header">
                    <span>Créditos</span>
                    <strong>
                      {totalUCSeleccionadas}/{MAX_UC_INTENSIVO} UC
                    </strong>
                  </div>
                  <div className="progress-track">
                    <div className="progress-fill" style={{ width: `${porcentajeUC}%` }} />
                  </div>
                </div>
                <div className="limit-box">
                  <div className="limit-box-header">
                    <span>Materias</span>
                    <strong>{materiasSeleccionadas.length}</strong>
                  </div>
                  <div className="progress-track">
                    <div
                      className="progress-fill"
                      style={{ width: materiasSeleccionadas.length > 0 ? '100%' : '0%' }}
                    />
                  </div>
                </div>
              </div>

              {materiasSeleccionadas.length === 0 ? (
                <div className="empty-state">
                  Selecciona unidades curriculares de la lista (hasta {MAX_UC_INTENSIVO} UC) para
                  iniciar tu inscripción.
                </div>
              ) : (
                <ul className="selected-list">
                  {materiasSeleccionadas.map((m) => (
                    <li key={m.id} className="selected-item">
                      <div className="selected-item-info">
                        <strong>{m.nombre}</strong>
                        <span>
                          Código: {m.codigo} · {m.unidadesCredito} UC
                        </span>
                      </div>
                      <button
                        type="button"
                        className="btn btn-outline-remove"
                        onClick={() => toggleMateria(m)}
                        aria-label={`Quitar ${m.nombre}`}
                      >
                        ✕
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              <form onSubmit={handleConfirmar} noValidate>
                <div className="form-group">
                  <label htmlFor="cedula">Cédula de Identidad</label>
                  <input
                    id="cedula"
                    type="text"
                    inputMode="numeric"
                    placeholder="Ej. 28123456"
                    value={estudiante.cedula}
                    onChange={(e) => setEstudiante({ ...estudiante, cedula: e.target.value })}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="nombre">Nombre y Apellido</label>
                  <input
                    id="nombre"
                    type="text"
                    placeholder="Ej. María Pérez"
                    value={estudiante.nombreCompleto}
                    onChange={(e) => setEstudiante({ ...estudiante, nombreCompleto: e.target.value })}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="correo">Correo Institucional / Personal</label>
                  <input
                    id="correo"
                    type="email"
                    placeholder="ejemplo@unet.edu.ve"
                    value={estudiante.correo}
                    onChange={(e) => setEstudiante({ ...estudiante, correo: e.target.value })}
                    required
                  />
                </div>

                {error && <div className="alert-error">{error}</div>}

                <button
                  type="submit"
                  className="btn btn-primary btn-full"
                  disabled={materiasSeleccionadas.length === 0 || enviando}
                >
                  {enviando
                    ? 'Procesando inscripción...'
                    : `Confirmar Inscripción (${totalUCSeleccionadas} UC)`}
                </button>
              </form>
            </div>
          </aside>
        </main>
      )}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
