import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import {
  ComprobanteInscripcion,
  UnidadCurricular,
  UsuarioAutorizado,
  UsuarioCreadoConClave,
} from '@unet/shared';

import { ToastType } from './Toast';

interface AdminDashboardProps {
  token: string;
  usuarioActual: UsuarioAutorizado;
  catalogo: UnidadCurricular[];
  onUnauthorized: () => void;
  onNotify: (type: ToastType, message: string) => void;
}

export default function AdminDashboard({
  token,
  usuarioActual,
  catalogo,
  onUnauthorized,
  onNotify,
}: AdminDashboardProps) {
  const [inscripciones, setInscripciones] = useState<ComprobanteInscripcion[]>([]);
  const [usuarios, setUsuarios] = useState<UsuarioAutorizado[]>([]);
  const [cargando, setCargando] = useState(true);
  const [busqueda, setBusqueda] = useState('');
  const [materiaFiltro, setMateriaFiltro] = useState('todas');

  const [nuevoNombre, setNuevoNombre] = useState('');
  const [nuevoCorreo, setNuevoCorreo] = useState('');
  const [creandoUsuario, setCreandoUsuario] = useState(false);
  const [errorUsuario, setErrorUsuario] = useState<string | null>(null);
  const [usuarioCreado, setUsuarioCreado] = useState<UsuarioCreadoConClave | null>(null);
  const [copiado, setCopiado] = useState(false);

  const esAdmin = usuarioActual.rol === 'admin';

  const cargarDatos = useCallback(async () => {
    setCargando(true);
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const resInsc = await fetch('/api/inscripciones', { headers });

      if (resInsc.status === 401) {
        onUnauthorized();
        return;
      }

      if (resInsc.ok) {
        const data = (await resInsc.json()) as { data?: ComprobanteInscripcion[] };
        setInscripciones(data.data ?? []);
      }

      if (esAdmin) {
        const resUsers = await fetch('/api/usuarios', { headers });
        if (resUsers.status === 401) {
          onUnauthorized();
          return;
        }
        if (resUsers.ok) {
          const data = (await resUsers.json()) as { data?: UsuarioAutorizado[] };
          setUsuarios(data.data ?? []);
        }
      }
    } finally {
      setCargando(false);
    }
  }, [token, esAdmin, onUnauthorized]);

  useEffect(() => {
    void cargarDatos();
  }, [cargarDatos]);

  const inscripcionesFiltradas = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return inscripciones.filter((insc) => {
      const coincideTexto =
        !q ||
        insc.estudiante.nombreCompleto.toLowerCase().includes(q) ||
        insc.estudiante.cedula.toLowerCase().includes(q) ||
        insc.estudiante.correo.toLowerCase().includes(q) ||
        insc.numeroConfirmacion.toLowerCase().includes(q);

      if (!coincideTexto) return false;
      if (materiaFiltro !== 'todas') {
        return insc.materias.some((m) => m.id === materiaFiltro);
      }
      return true;
    });
  }, [inscripciones, busqueda, materiaFiltro]);

  const totalUCIngresadas = useMemo(
    () => inscripciones.reduce((acc, i) => acc + i.totalUC, 0),
    [inscripciones],
  );

  async function handleCrearUsuario(e: FormEvent) {
    e.preventDefault();
    setErrorUsuario(null);
    setUsuarioCreado(null);
    setCopiado(false);
    setCreandoUsuario(true);

    try {
      const res = await fetch('/api/usuarios', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          nombre: nuevoNombre.trim(),
          correo: nuevoCorreo.trim(),
        }),
      });

      if (res.status === 401) {
        onUnauthorized();
        return;
      }

      const payload = (await res.json()) as {
        data?: UsuarioCreadoConClave;
        error?: string;
      };

      if (!res.ok || !payload.data) {
        setErrorUsuario(payload.error ?? 'No se pudo crear el usuario.');
        return;
      }

      setUsuarioCreado(payload.data);
      setUsuarios((prev) => [payload.data!.usuario, ...prev]);
      setNuevoNombre('');
      setNuevoCorreo('');
      onNotify('success', `Usuario creado: ${payload.data.usuario.correo}`);
    } catch {
      setErrorUsuario('Error de conexión con la API al crear el usuario.');
    } finally {
      setCreandoUsuario(false);
    }
  }

  async function copiarCredenciales() {
    if (!usuarioCreado) return;
    const texto = `Acceso Cursos Intensivos UNET\nCorreo: ${usuarioCreado.usuario.correo}\nContraseña: ${usuarioCreado.passwordGenerada}`;
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(true);
      onNotify('info', 'Credenciales copiadas al portapapeles.');
    } catch {
      setCopiado(false);
      onNotify('error', 'No se pudo copiar al portapapeles.');
    }
  }

  return (
    <main className="admin-container">
      <section className="kpi-grid">
        <div className="kpi-card">
          <small>Estudiantes Matriculados</small>
          <strong>{inscripciones.length}</strong>
        </div>
        <div className="kpi-card">
          <small>Total UC Inscritas</small>
          <strong>{totalUCIngresadas} UC</strong>
        </div>
        <div className="kpi-card">
          <small>Usuarios con Acceso</small>
          <strong>{usuarios.length}</strong>
        </div>
      </section>

      <div className="admin-grid">
        <section className="card">
          <div className="card-header">
            <h2>Personas Matriculadas</h2>
            <button
              type="button"
              className="btn filter-btn"
              onClick={() => void cargarDatos()}
              disabled={cargando}
            >
              {cargando ? 'Cargando...' : 'Actualizar'}
            </button>
          </div>

          <div className="card-body">
            <div className="toolbar">
              <input
                type="search"
                className="search-input"
                placeholder="Buscar por cédula, nombre o confirmación..."
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
              />
              <select
                className="search-input"
                style={{ flex: '0 1 240px' }}
                value={materiaFiltro}
                onChange={(e) => setMateriaFiltro(e.target.value)}
                aria-label="Filtrar por materia"
              >
                <option value="todas">Todas las materias</option>
                {catalogo.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.codigo} — {m.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Confirmación</th>
                    <th>Estudiante</th>
                    <th>Materias Inscritas</th>
                    <th>UC</th>
                  </tr>
                </thead>
                <tbody>
                  {inscripcionesFiltradas.length === 0 ? (
                    <tr>
                      <td colSpan={4} style={{ textAlign: 'center', padding: '1.5rem' }}>
                        No hay estudiantes matriculados registrados aún.
                      </td>
                    </tr>
                  ) : (
                    inscripcionesFiltradas.map((insc) => (
                      <tr key={insc.numeroConfirmacion}>
                        <td>
                          <span className="code-badge">{insc.numeroConfirmacion}</span>
                          <div style={{ fontSize: '0.75rem', color: 'var(--ui-muted)', marginTop: 4 }}>
                            {new Date(insc.fechaIso).toLocaleString('es-VE')}
                          </div>
                        </td>
                        <td>
                          <strong>{insc.estudiante.nombreCompleto}</strong>
                          <div style={{ fontSize: '0.8rem', color: 'var(--ui-muted)' }}>
                            C.I. {insc.estudiante.cedula} · {insc.estudiante.correo}
                          </div>
                        </td>
                        <td>
                          {insc.materias.map((m) => (
                            <div key={m.id} style={{ fontSize: '0.84rem', marginBottom: 2 }}>
                              <span className="code-badge">{m.codigo}</span> {m.nombre}
                            </div>
                          ))}
                        </td>
                        <td>
                          <span className="uc-badge">{insc.totalUC} UC</span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <aside className="card">
          <div className="card-header">
            <h2>Agregar Usuario con Acceso</h2>
            <span style={{ fontSize: '0.8rem' }}>{usuarioActual.correo}</span>
          </div>

          <div className="card-body">
            {!esAdmin ? (
              <div className="empty-state" style={{ marginBottom: 0 }}>
                Tu rol actual es <strong>{usuarioActual.rol}</strong>. Solo el administrador
                principal puede crear o listar usuarios con acceso.
              </div>
            ) : (
              <>
                {usuarioCreado && (
              <div className="credentials-box">
                <strong>Usuario creado correctamente</strong>
                <div style={{ fontSize: '0.82rem', marginTop: 4 }}>
                  Copia esta contraseña generada automáticamente. No volverá a mostrarse:
                </div>
                <div>
                  Correo: <strong>{usuarioCreado.usuario.correo}</strong>
                </div>
                <div>
                  Contraseña: <code>{usuarioCreado.passwordGenerada}</code>
                </div>
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ marginTop: 6 }}
                  onClick={() => void copiarCredenciales()}
                >
                  {copiado ? '✓ Credenciales copiadas' : 'Copiar credenciales'}
                </button>
              </div>
            )}

            <form onSubmit={handleCrearUsuario} noValidate>
              <div className="form-group">
                <label htmlFor="nuevo-nombre">Nombre completo</label>
                <input
                  id="nuevo-nombre"
                  type="text"
                  placeholder="Ej. Ana Gómez"
                  value={nuevoNombre}
                  onChange={(e) => setNuevoNombre(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="nuevo-correo">Correo institucional</label>
                <input
                  id="nuevo-correo"
                  type="email"
                  placeholder="usuario@unet.edu.ve"
                  value={nuevoCorreo}
                  onChange={(e) => setNuevoCorreo(e.target.value)}
                  required
                />
              </div>

              {errorUsuario && <div className="alert-error">{errorUsuario}</div>}

              <button
                type="submit"
                className="btn btn-primary btn-full"
                disabled={creandoUsuario}
              >
                {creandoUsuario ? 'Generando acceso...' : 'Generar contraseña y crear usuario'}
              </button>
            </form>

            <ul className="user-list">
              {usuarios.map((u) => (
                <li key={u.id} className="user-list-item">
                  <div>
                    <strong>{u.nombre}</strong>
                    <div style={{ color: 'var(--ui-muted)', fontSize: '0.78rem' }}>{u.correo}</div>
                  </div>
                  <span className="status-badge status-regular">{u.rol}</span>
                </li>
              ))}
            </ul>
              </>
            )}
          </div>
        </aside>
      </div>
    </main>
  );
}
