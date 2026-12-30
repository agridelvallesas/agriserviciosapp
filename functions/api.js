// =====================================================================
//  AGRISERVICIOS · API (Cloudflare Pages Function)   ·   ruta: /api
//  Reemplaza progresivamente a Google Apps Script contra Supabase.
//
//  Acciones no portadas todavía → se REENVÍAN a Apps Script (LEGACY_URL),
//  así la app nunca se rompe. Se portan una por una.
//
//  Envs (Cloudflare Pages → Settings → Environment variables):
//    SUPABASE_URL, SUPABASE_SERVICE_KEY (secreta), LEGACY_URL
//  Ubicación: functions/api.js
// =====================================================================

const PORTADAS = new Set([
  'login', 'getDatos',
  // Módulo Coordinadores:
  'guardar', 'getRegistros', 'verificarDuplicado', 'editarReg', 'eliminarReg',
  'eliminarRegistros',
  // Módulo Administrativo:
  'coberturaSemanas', 'nuevoEmpleado', 'getUsuarios', 'getTrabajadores',
  // Módulo Facturación:
  'getFacturas', 'guardarFactura', 'actualizarFactura', 'eliminarFactura', 'actualizarEstadoFac',
  'getDetallado', 'guardarDetallado', 'editarDetallado', 'eliminarDetallado',
  'getCobrosHist', 'guardarCobrosHist', 'editarCobroHist',
  'cruzarSaldos',
  // Ajustes de saldo (fiesta de navidad, devoluciones, préstamos, cruces):
  'getAjustes', 'guardarAjuste', 'editarAjuste', 'eliminarAjuste',
  'getConceptosAjuste', 'guardarConceptoAjuste',
  'ajusteSoporteUrl', 'ajusteSoporteRegistrar', 'ajusteSoporteVer', 'ajusteSoporteEliminar',
  // Módulo Nómina:
  'getAcumulados', 'getQuincenasAcum', 'importarAcumulados', 'eliminarAcumuladoQna', 'vaciarAcumulados',
  // Permisos de subida:
  'getPermisosSubida', 'guardarPermisoSubida', 'revocarPermisoSubida',
  // Módulo RH:
  'guardarTrabajador', 'editarTrabajador', 'eliminarTrabajador', 'importarTrabajadores',
  'getVacaciones', 'eliminarVacacion', 'importarVacaciones', 'guardarVacacion', 'editarVacacion',
  'getPlantillas', 'guardarPlantilla', 'eliminarPlantilla',
  // Gestión de accesos (Administrativo):
  'getUsuariosAdmin', 'guardarUsuario', 'editarUsuario', 'eliminarUsuario',
  'getCoordinadoresAdmin', 'guardarCoordinador', 'editarCoordinador', 'eliminarCoordinador',
  // Conceptos del importador de acumulados:
  'getConceptosAcum', 'guardarConceptoAcum', 'eliminarConceptoAcum',
  // Cruce de saldos entre coordinadores:
  'getCruces', 'guardarCruce', 'eliminarCruce',
  // Módulo SST — Inventario de almacén:
  'getInventario', 'invGuardarProducto', 'invEliminarProducto',
  'invAjustarStock', 'invActivarProducto',
  'invGetMovimientos', 'invRegistrarEntrada', 'invRegistrarSalida',
  'invGetActas', 'invEliminarActa', 'invEditarActa',
  'invEntregasResumen', 'invItemsActas', 'invRegistrarCambio', 'invInformeEntregas',
  'getInvConfig', 'guardarInvConfig', 'eliminarInvConfig',
  'invGetFirma',
  'getConfigEmpresa', 'guardarConfigEmpresa',
  'getNomConfig', 'guardarNomConfig',
  'getVigHorasSemana',
  'getConsolidadoCoord',
  'getIndiceDup', 'verificarDuplicadosLote',
  'guardarTarifa',
  'getRhCatalogos', 'guardarRhCatalogo', 'eliminarRhCatalogo',
  'getFotoTrabajador', 'guardarFotoTrabajador',
  'getRhConfig', 'guardarRhConfig',
  'getVinculaciones', 'registrarReingreso', 'cerrarVinculacion', 'eliminarVinculacion',
  'getIngresosRetiros', 'guardarMotivoRetiro', 'informeAusentismo', 'guardarRetiro', 'detalleAusentismo', 'clasificarDia',
  'getFacResponsables', 'guardarFacResponsable', 'eliminarFacResponsable',
  'getContratos', 'guardarContrato', 'eliminarContrato', 'guardarOtrosi', 'eliminarOtrosi',
  'getConsolidadoTodos',
  'getReferencias', 'guardarReferencia', 'eliminarReferencia',
  'guardarHistoricoContrato',
  'getIncapacidades', 'guardarIncapacidad', 'eliminarIncapacidad', 'buscarCie10', 'informeIncapacidades',
  'revisarIncapacidad',
  'facArchivoSubirUrl', 'facArchivoRegistrar', 'facArchivos', 'facArchivoEliminar',
  // Módulo SST — Encuesta sociodemográfica:
  'getEncuestas', 'getEncuesta', 'getEncuestaHistorial', 'getEncuestasResumen',
  'encuestasVencimientos',
  // Descuentos a terceros:
  'descTerceros', 'descSaldos', 'descCotejar', 'descCargar', 'descPago', 'descForma', 'descDetalle', 'descPorLiquidar', 'descPlanQuincena', 'descDesdeAcumulados',
  'descConfig', 'descGuardarConfig', 'descGuardarTercero', 'descInactivarTercero', 'descBorrarTercero', 'descGuardarConcepto', 'descQuitarConcepto',
  'guardarEncuesta', 'editarEncuesta', 'eliminarEncuesta',
  'encuestaComparar', 'encuestaAplicar',
  // Consolidado de nómina (lo último que salía hacia Apps Script):
  'getNominaQna', 'guardarNominaQna',
  'getConceptosNom', 'guardarConceptoNom', 'eliminarConceptoNom',
  // Jornadas de reinducción (encPub* las llama el celular del trabajador):
  'encPubAbrir', 'encPubGuardar', 'encPubEnviar', 'encPubCatalogo', 'jornadaCrear', 'jornadaListar',
  'jornadaDetalle', 'jornadaCerrar', 'jornadaAsistentes', 'encuestasPendientes', 'encuestaRevisar',
  'jornadaEditar', 'jornadaQueTiene', 'jornadaEliminar',
  'encuestaQueTiene',
  // Diagnóstico: qué api.js está vivo
  'version',
]);

export async function onRequestPost({ request, env }) {
  let body = {};
  try { body = JSON.parse(await request.text()); }
  catch (_) { return json({ ok: false, error: 'Cuerpo inválido' }); }

  const accion = body.accion;
  try {
    if (!PORTADAS.has(accion)) return await reenviarLegacy(body, env);

    // ── sesión ──────────────────────────────────────────────────
    // El rol sale del token firmado, nunca de lo que diga el navegador.
    if (!SIN_SESION.has(accion)) {
      const ses = await leerSesion(body.tk, env);
      if (ses) {
        body._ses = ses;
      } else if (authModo(env) === 'exigir') {
        return json({
          ok: false, cod: 'SESION_INVALIDA',
          error: 'Su sesión venció o no ha iniciado sesión. Vuelva a entrar.',
        });
      }
      // en modo 'aviso' sigue sin token, para poder desplegar sin tumbar la app
    }

    let r;
    if      (accion === 'version')            r = accionVersion(env);
    if      (accion === 'login')              r = await accionLogin(body, env);
    else if (accion === 'getDatos')           r = await accionGetDatos(body, env);
    else if (accion === 'guardar')            r = await accionGuardar(body, env);
    else if (accion === 'getRegistros')       r = await accionGetRegistros(body, env);
    else if (accion === 'verificarDuplicado') r = await accionVerificarDuplicado(body, env);
    else if (accion === 'editarReg')          r = await accionEditarReg(body, env);
    else if (accion === 'eliminarReg')        r = await accionEliminarReg(body, env);
    else if (accion === 'eliminarRegistros')  r = await accionEliminarRegistros(body, env);
    else if (accion === 'coberturaSemanas')   r = await accionCoberturaSemanas(body, env);
    else if (accion === 'nuevoEmpleado')      r = await accionNuevoEmpleado(body, env);
    else if (accion === 'getUsuarios')        r = await accionGetUsuarios(body, env);
    else if (accion === 'getTrabajadores')    r = await accionGetTrabajadores(body, env);
    else if (accion === 'getFacturas')         r = await accionGetFacturas(body, env);
    else if (accion === 'guardarFactura')      r = await accionGuardarFactura(body, env);
    else if (accion === 'actualizarFactura')   r = await accionActualizarFactura(body, env);
    else if (accion === 'eliminarFactura')     r = await accionEliminarFactura(body, env);
    else if (accion === 'actualizarEstadoFac') r = await accionActualizarEstadoFac(body, env);
    else if (accion === 'getDetallado')        r = await accionGetDetallado(body, env);
    else if (accion === 'guardarDetallado')    r = await accionGuardarDetallado(body, env);
    else if (accion === 'editarDetallado')     r = await accionEditarDetallado(body, env);
    else if (accion === 'eliminarDetallado')   r = await accionEliminarDetallado(body, env);
    else if (accion === 'getCobrosHist')       r = await accionGetCobrosHist(body, env);
    else if (accion === 'guardarCobrosHist')   r = await accionGuardarCobrosHist(body, env);
    else if (accion === 'editarCobroHist')     r = await accionEditarCobroHist(body, env);
    else if (accion === 'cruzarSaldos')       r = await accionCruzarSaldos(body, env);
    // Ajustes de saldo
    else if (accion === 'getAjustes')             r = await accionGetAjustes(body, env);
    else if (accion === 'guardarAjuste')          r = await accionGuardarAjuste(body, env);
    else if (accion === 'editarAjuste')           r = await accionEditarAjuste(body, env);
    else if (accion === 'eliminarAjuste')         r = await accionEliminarAjuste(body, env);
    else if (accion === 'getConceptosAjuste')     r = await accionGetConceptosAjuste(body, env);
    else if (accion === 'guardarConceptoAjuste')  r = await accionGuardarConceptoAjuste(body, env);
    else if (accion === 'ajusteSoporteUrl')       r = await accionAjusteSoporteUrl(body, env);
    else if (accion === 'ajusteSoporteRegistrar') r = await accionAjusteSoporteRegistrar(body, env);
    else if (accion === 'ajusteSoporteVer')       r = await accionAjusteSoporteVer(body, env);
    else if (accion === 'ajusteSoporteEliminar')  r = await accionAjusteSoporteEliminar(body, env);
    else if (accion === 'getAcumulados')        r = await accionGetAcumulados(body, env);
    else if (accion === 'getQuincenasAcum')     r = await accionGetQuincenasAcum(body, env);
    else if (accion === 'importarAcumulados')   r = await accionImportarAcumulados(body, env);
    else if (accion === 'eliminarAcumuladoQna') r = await accionEliminarAcumuladoQna(body, env);
    else if (accion === 'vaciarAcumulados')     r = await accionVaciarAcumulados(body, env);
    else if (accion === 'getPermisosSubida')    r = await accionGetPermisosSubida(body, env);
    else if (accion === 'guardarPermisoSubida') r = await accionGuardarPermisoSubida(body, env);
    else if (accion === 'revocarPermisoSubida') r = await accionRevocarPermisoSubida(body, env);
    else if (accion === 'guardarTrabajador')    r = await accionGuardarTrabajador(body, env);
    else if (accion === 'editarTrabajador')     r = await accionEditarTrabajador(body, env);
    else if (accion === 'eliminarTrabajador')   r = await accionEliminarTrabajador(body, env);
    else if (accion === 'importarTrabajadores') r = await accionImportarTrabajadores(body, env);
    else if (accion === 'getVacaciones')        r = await accionGetVacaciones(body, env);
    else if (accion === 'eliminarVacacion')     r = await accionEliminarVacacion(body, env);
    else if (accion === 'importarVacaciones')   r = await accionImportarVacaciones(body, env);
    else if (accion === 'guardarVacacion')      r = await accionGuardarVacacion(body, env);
    else if (accion === 'editarVacacion')       r = await accionEditarVacacion(body, env);
    else if (accion === 'getPlantillas')        r = await accionGetPlantillas(body, env);
    else if (accion === 'guardarPlantilla')     r = await accionGuardarPlantilla(body, env);
    else if (accion === 'eliminarPlantilla')    r = await accionEliminarPlantilla(body, env);
    else if (accion === 'getUsuariosAdmin')      r = await accionGetUsuariosAdmin(body, env);
    else if (accion === 'guardarUsuario')        r = await accionGuardarUsuario(body, env);
    else if (accion === 'editarUsuario')         r = await accionEditarUsuario(body, env);
    else if (accion === 'eliminarUsuario')       r = await accionEliminarUsuario(body, env);
    else if (accion === 'getCoordinadoresAdmin') r = await accionGetCoordinadoresAdmin(body, env);
    else if (accion === 'guardarCoordinador')    r = await accionGuardarCoordinador(body, env);
    else if (accion === 'editarCoordinador')     r = await accionEditarCoordinador(body, env);
    else if (accion === 'eliminarCoordinador')   r = await accionEliminarCoordinador(body, env);
    else if (accion === 'getConceptosAcum')      r = await accionGetConceptosAcum(body, env);
    else if (accion === 'guardarConceptoAcum')   r = await accionGuardarConceptoAcum(body, env);
    else if (accion === 'eliminarConceptoAcum')  r = await accionEliminarConceptoAcum(body, env);
    else if (accion === 'getCruces')            r = await accionGetCruces(body, env);
    else if (accion === 'guardarCruce')         r = await accionGuardarCruce(body, env);
    else if (accion === 'eliminarCruce')        r = await accionEliminarCruce(body, env);
    else if (accion === 'getInventario')        r = await accionGetInventario(body, env);
    else if (accion === 'invGuardarProducto')   r = await accionInvGuardarProducto(body, env);
    else if (accion === 'invEliminarProducto')  r = await accionInvEliminarProducto(body, env);
    else if (accion === 'invAjustarStock')      r = await accionInvAjustarStock(body, env);
    else if (accion === 'invActivarProducto')   r = await accionInvActivarProducto(body, env);
    else if (accion === 'invGetMovimientos')    r = await accionInvGetMovimientos(body, env);
    else if (accion === 'invRegistrarEntrada')  r = await accionInvRegistrarEntrada(body, env);
    else if (accion === 'invRegistrarSalida')   r = await accionInvRegistrarSalida(body, env);
    else if (accion === 'invGetActas')          r = await accionInvGetActas(body, env);
    else if (accion === 'invEliminarActa')      r = await accionInvEliminarActa(body, env);
    else if (accion === 'invEditarActa')        r = await accionInvEditarActa(body, env);
    else if (accion === 'invEntregasResumen')   r = await accionInvEntregasResumen(body, env);
    else if (accion === 'invItemsActas')        r = await accionInvItemsActas(body, env);
    else if (accion === 'invRegistrarCambio')   r = await accionInvRegistrarCambio(body, env);
    else if (accion === 'invInformeEntregas')   r = await accionInvInformeEntregas(body, env);
    else if (accion === 'getInvConfig')         r = await accionGetInvConfig(body, env);
    else if (accion === 'guardarInvConfig')     r = await accionGuardarInvConfig(body, env);
    else if (accion === 'eliminarInvConfig')    r = await accionEliminarInvConfig(body, env);
    else if (accion === 'invGetFirma')          r = await accionInvGetFirma(body, env);
    else if (accion === 'getConfigEmpresa')     r = await accionGetConfigEmpresa(body, env);
    else if (accion === 'guardarConfigEmpresa') r = await accionGuardarConfigEmpresa(body, env);
    else if (accion === 'getNomConfig')         r = await accionGetNomConfig(body, env);
    else if (accion === 'guardarNomConfig')     r = await accionGuardarNomConfig(body, env);
    else if (accion === 'getVigHorasSemana')    r = await accionGetVigHorasSemana(body, env);
    else if (accion === 'getConsolidadoCoord')  r = await accionGetConsolidadoCoord(body, env);
    else if (accion === 'getEncuestas')         r = await accionGetEncuestas(body, env);
    else if (accion === 'getEncuesta')          r = await accionGetEncuesta(body, env);
    else if (accion === 'getEncuestaHistorial') r = await accionGetEncuestaHistorial(body, env);
    else if (accion === 'guardarEncuesta')      r = await accionGuardarEncuesta(body, env);
    else if (accion === 'editarEncuesta')       r = await accionEditarEncuesta(body, env);
    else if (accion === 'eliminarEncuesta')     r = await accionEliminarEncuesta(body, env);
    else if (accion === 'encuestaQueTiene')     r = await accionEncuestaQueTiene(body, env);
    else if (accion === 'encuestaComparar')     r = await accionEncuestaComparar(body, env);
    else if (accion === 'encuestaAplicar')      r = await accionEncuestaAplicar(body, env);
    else if (accion === 'getEncuestasResumen')  r = await accionGetEncuestasResumen(body, env);
    else if (accion === 'encuestasVencimientos') r = await accionEncuestasVencimientos(body, env);
    else if (accion === 'descTerceros') r = await accionDescTerceros(body, env);
    else if (accion === 'descSaldos') r = await accionDescSaldos(body, env);
    else if (accion === 'descCotejar') r = await accionDescCotejar(body, env);
    else if (accion === 'descCargar') r = await accionDescCargar(body, env);
    else if (accion === 'descPago') r = await accionDescPago(body, env);
    else if (accion === 'descForma') r = await accionDescForma(body, env);
    else if (accion === 'descDetalle') r = await accionDescDetalle(body, env);
    else if (accion === 'descPorLiquidar') r = await accionDescPorLiquidar(body, env);
    else if (accion === 'descPlanQuincena') r = await accionDescPlanQuincena(body, env);
    else if (accion === 'descDesdeAcumulados') r = await accionDescDesdeAcumulados(body, env);
    else if (accion === 'descConfig') r = await accionDescConfig(body, env);
    else if (accion === 'descGuardarConfig') r = await accionDescGuardarConfig(body, env);
    else if (accion === 'descGuardarTercero') r = await accionDescGuardarTercero(body, env);
    else if (accion === 'descInactivarTercero') r = await accionDescInactivarTercero(body, env);
    else if (accion === 'descBorrarTercero') r = await accionDescBorrarTercero(body, env);
    else if (accion === 'descGuardarConcepto') r = await accionDescGuardarConcepto(body, env);
    else if (accion === 'descQuitarConcepto') r = await accionDescQuitarConcepto(body, env);
    else if (accion === 'getNominaQna')         r = await accionGetNominaQna(body, env);
    else if (accion === 'guardarNominaQna')     r = await accionGuardarNominaQna(body, env);
    else if (accion === 'getConceptosNom')      r = await accionGetConceptosNom(body, env);
    else if (accion === 'guardarConceptoNom')   r = await accionGuardarConceptoNom(body, env);
    else if (accion === 'eliminarConceptoNom')  r = await accionEliminarConceptoNom(body, env);
    else if (accion === 'encPubAbrir')            r = await accionEncPubAbrir(body, env);
    else if (accion === 'encPubGuardar')          r = await accionEncPubGuardar(body, env);
    else if (accion === 'encPubEnviar')           r = await accionEncPubEnviar(body, env);
    else if (accion === 'encPubCatalogo')      r = await accionEncPubCatalogo(body, env);
    else if (accion === 'jornadaCrear')           r = await accionJornadaCrear(body, env);
    else if (accion === 'jornadaListar')          r = await accionJornadaListar(body, env);
    else if (accion === 'jornadaDetalle')         r = await accionJornadaDetalle(body, env);
    else if (accion === 'jornadaCerrar')          r = await accionJornadaCerrar(body, env);
    else if (accion === 'jornadaAsistentes')      r = await accionJornadaAsistentes(body, env);
    else if (accion === 'encuestasPendientes')    r = await accionEncuestasPendientes(body, env);
    else if (accion === 'encuestaRevisar')        r = await accionEncuestaRevisar(body, env);
    else if (accion === 'jornadaEditar')          r = await accionJornadaEditar(body, env);
    else if (accion === 'jornadaQueTiene')        r = await accionJornadaQueTiene(body, env);
    else if (accion === 'jornadaEliminar')        r = await accionJornadaEliminar(body, env);
    else if (accion === 'getIndiceDup')         r = await accionGetIndiceDup(body, env);
    else if (accion === 'verificarDuplicadosLote') r = await accionVerificarDuplicadosLote(body, env);
    else if (accion === 'guardarTarifa')        r = await accionGuardarTarifa(body, env);
    else if (accion === 'getRhCatalogos')       r = await accionGetRhCatalogos(body, env);
    else if (accion === 'guardarRhCatalogo')    r = await accionGuardarRhCatalogo(body, env);
    else if (accion === 'eliminarRhCatalogo')   r = await accionEliminarRhCatalogo(body, env);
    else if (accion === 'getFotoTrabajador')    r = await accionGetFotoTrabajador(body, env);
    else if (accion === 'guardarFotoTrabajador') r = await accionGuardarFotoTrabajador(body, env);
    else if (accion === 'getRhConfig')          r = await accionGetRhConfig(body, env);
    else if (accion === 'guardarRhConfig')      r = await accionGuardarRhConfig(body, env);
    else if (accion === 'getVinculaciones')     r = await accionGetVinculaciones(body, env);
    else if (accion === 'registrarReingreso')   r = await accionRegistrarReingreso(body, env);
    else if (accion === 'cerrarVinculacion')    r = await accionCerrarVinculacion(body, env);
    else if (accion === 'eliminarVinculacion')  r = await accionEliminarVinculacion(body, env);
    else if (accion === 'getIngresosRetiros')   r = await accionGetIngresosRetiros(body, env);
    else if (accion === 'guardarMotivoRetiro')  r = await accionGuardarMotivoRetiro(body, env);
    else if (accion === 'informeAusentismo')    r = await accionInformeAusentismo(body, env);
    else if (accion === 'guardarRetiro')        r = await accionGuardarRetiro(body, env);
    else if (accion === 'detalleAusentismo')    r = await accionDetalleAusentismo(body, env);
    else if (accion === 'clasificarDia')        r = await accionClasificarDia(body, env);
    else if (accion === 'getFacResponsables')   r = await accionGetFacResponsables(body, env);
    else if (accion === 'guardarFacResponsable') r = await accionGuardarFacResponsable(body, env);
    else if (accion === 'eliminarFacResponsable') r = await accionEliminarFacResponsable(body, env);
    else if (accion === 'getReferencias')       r = await accionGetReferencias(body, env);
    else if (accion === 'guardarReferencia')    r = await accionGuardarReferencia(body, env);
    else if (accion === 'eliminarReferencia')   r = await accionEliminarReferencia(body, env);
    else if (accion === 'getConsolidadoTodos')  r = await accionGetConsolidadoTodos(body, env);
    else if (accion === 'getContratos')         r = await accionGetContratos(body, env);
    else if (accion === 'guardarContrato')      r = await accionGuardarContrato(body, env);
    else if (accion === 'eliminarContrato')     r = await accionEliminarContrato(body, env);
    else if (accion === 'guardarOtrosi')        r = await accionGuardarOtrosi(body, env);
    else if (accion === 'eliminarOtrosi')       r = await accionEliminarOtrosi(body, env);
    else if (accion === 'guardarHistoricoContrato') r = await accionGuardarHistoricoContrato(body, env);
    else if (accion === 'getIncapacidades')     r = await accionGetIncapacidades(body, env);
    else if (accion === 'guardarIncapacidad')   r = await accionGuardarIncapacidad(body, env);
    else if (accion === 'eliminarIncapacidad')  r = await accionEliminarIncapacidad(body, env);
    else if (accion === 'buscarCie10')          r = await accionBuscarCie10(body, env);
    else if (accion === 'informeIncapacidades') r = await accionInformeIncapacidades(body, env);
    else if (accion === 'revisarIncapacidad')   r = await accionRevisarIncapacidad(body, env);
    else if (accion === 'facArchivoSubirUrl')   r = await accionFacArchivoSubirUrl(body, env);
    else if (accion === 'facArchivoRegistrar')  r = await accionFacArchivoRegistrar(body, env);
    else if (accion === 'facArchivos')          r = await accionFacArchivos(body, env);
    else if (accion === 'facArchivoEliminar')   r = await accionFacArchivoEliminar(body, env);
    else r = { ok: false, error: 'Acción desconocida: ' + accion };

    return json(r);
  } catch (err) {
    return json({ ok: false, error: String((err && err.message) || err) });
  }
}

export async function onRequestGet() {
  return json({ ok: true, msg: 'Agriservicios API (Supabase) activa' });
}

// ---------------------------------------------------------------------
//  Helpers Supabase (PostgREST con la service_role key)
// ---------------------------------------------------------------------
function headers(env) {
  return {
    apikey: env.SUPABASE_SERVICE_KEY,
    Authorization: `Bearer ${env.SUPABASE_SERVICE_KEY}`,
  };
}
// Normaliza la URL de Supabase: quita barras finales y un /rest/v1 pegado
// (evita rutas dobles como /rest/v1/rest/v1 que dan PGRST125)
function baseUrl(env) {
  return String(env.SUPABASE_URL || '').replace(/\/+$/, '').replace(/\/rest\/v1$/, '');
}
async function sb(env, path) {
  const url = `${baseUrl(env)}/rest/v1/${path}`;
  const res = await fetch(url, { headers: headers(env) });
  if (!res.ok) throw new Error('Supabase ' + res.status + ' [' + url + ']: ' + (await res.text()));
  return res.json();
}
// GET paginado: devuelve {rows, total} usando Range + count exacto
async function sbPage(env, path, offset, limit) {
  const url = `${baseUrl(env)}/rest/v1/${path}`;
  const res = await fetch(url, {
    headers: { ...headers(env), 'Range-Unit': 'items', Range: `${offset}-${offset + limit - 1}`, Prefer: 'count=exact' },
  });
  if (!res.ok) throw new Error('Supabase ' + res.status + ' [' + url + ']: ' + (await res.text()));
  const cr = res.headers.get('content-range') || '';
  const total = parseInt((cr.split('/')[1] || '0'), 10) || 0;
  return { rows: await res.json(), total };
}
// Mutaciones (POST / PATCH / DELETE)
async function sbWrite(env, method, path, bodyObj) {
  const url = `${baseUrl(env)}/rest/v1/${path}`;
  const res = await fetch(url, {
    method,
    headers: { ...headers(env), 'Content-Type': 'application/json', Prefer: 'return=minimal' },
    body: bodyObj !== undefined ? JSON.stringify(bodyObj) : undefined,
  });
  if (!res.ok) throw new Error('Supabase ' + res.status + ' [' + url + ']: ' + (await res.text()));
  return true;
}
function json(data) {
  return new Response(JSON.stringify(data), { headers: { 'content-type': 'application/json' } });
}
async function reenviarLegacy(body, env) {
  const res = await fetch(env.LEGACY_URL, {
    method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(body),
  });
  return new Response(await res.text(), { headers: { 'content-type': 'application/json' } });
}

// ---------------------------------------------------------------------
//  Mapas de apoyo (coordinador nombre→id, descripción de tarifas)
// ---------------------------------------------------------------------
async function mapaCoordPorNombre(env) {
  const filas = await sb(env, 'coordinadores?select=id,nombre');
  const m = new Map();
  for (const f of filas) m.set(String(f.nombre || '').trim().toUpperCase(), f.id);
  return m;
}
async function mapaTarifaDesc(env) {
  const filas = await sb(env, 'tarifas?select=codigo,descripcion');
  const m = new Map();
  for (const f of filas) if (!m.has(f.codigo)) m.set(f.codigo, String(f.descripcion || '').trim());
  return m;
}

// ---------------------------------------------------------------------
//  Fechas y festivos (misma lógica que Apps Script)
//  Semana 1 = lunes 29 dic 2025. Se trabaja en UTC para no desfasar días.
// ---------------------------------------------------------------------
const DIAS_OFFSET = { L: 0, M: 1, MI: 2, J: 3, V: 4, S: 5, D: 6 };
// Festivos por año, con fecha completa. Antes estaban como 'día/mes' sin año,
// lo que servía en 2026 pero habría dado festivos corridos en 2027, porque los
// trasladables (Ley Emiliani) caen en fecha distinta cada año.
const FESTIVOS = new Set([
  '2026-01-01','2026-01-12','2026-03-23','2026-04-02','2026-04-03','2026-05-01',
  '2026-05-18','2026-06-08','2026-06-15','2026-06-29','2026-07-13','2026-07-20',
  '2026-08-07','2026-08-17','2026-10-12','2026-11-02','2026-11-16','2026-12-08',
  '2026-12-25',
  '2027-01-01','2027-01-11','2027-03-22','2027-03-25','2027-03-26','2027-05-01',
  '2027-05-10','2027-05-31','2027-06-07','2027-07-05','2027-07-12','2027-07-20',
  '2027-08-07','2027-08-16','2027-10-18','2027-11-01','2027-11-15','2027-12-08',
  '2027-12-25'
]);
function esFestivoISO(iso) { return FESTIVOS.has(String(iso).slice(0, 10)); }
// ── Calendario de semanas, por año ──────────────────────────────────────
// El arranque de cada año vive en la tabla calendario_anios. Estos valores
// son el respaldo: si la tabla no se puede leer, el sistema sigue andando.
const CAL_DEFECTO = {
  // 2026 tiene 53 SEMANAS: la 53 va del lunes 28 de diciembre de 2026 al
  // domingo 3 de enero de 2027, confirmado por Riopaila y de acuerdo con la
  // norma ISO 8601. Por eso 2027 arranca el lunes 4 de enero.
  2026: { ancla: Date.UTC(2025, 11, 29), semanas: 53 },
  2027: { ancla: Date.UTC(2027,  0,  4), semanas: 52 },   // semanas sin confirmar
};
let CAL_ANIOS = Object.assign({}, CAL_DEFECTO);
let CAL_LEIDO = 0;   // cuándo se leyó la tabla por última vez

// Lee la tabla y mezcla lo que encuentre sobre los valores de respaldo.
// Se guarda un minuto en memoria para no consultar en cada operación.
async function cargarCalendario(env) {
  if (Date.now() - CAL_LEIDO < 60000) return CAL_ANIOS;
  try {
    const filas = await sb(env, 'calendario_anios?select=anio,lunes_sem1,num_semanas');
    const nuevo = Object.assign({}, CAL_DEFECTO);
    for (const f of filas) {
      const a = parseInt(f.anio);
      if (!a || !f.lunes_sem1) continue;
      const p = String(f.lunes_sem1).slice(0, 10).split('-').map(Number);
      nuevo[a] = { ancla: Date.UTC(p[0], p[1] - 1, p[2]), semanas: parseInt(f.num_semanas) || 52 };
    }
    CAL_ANIOS = nuevo;
    CAL_LEIDO = Date.now();
  } catch (e) { /* se sigue con los valores de respaldo */ }
  return CAL_ANIOS;
}

function anclaDeAnio(anio) {
  const c = CAL_ANIOS[parseInt(anio)];
  return c ? c.ancla : CAL_ANIOS[2026].ancla;
}
// Año al que pertenece una fecha según el calendario de semanas.
// No es el año del calendario común: la semana 53 de 2026 se mete hasta el 3
// de enero de 2027, así que ese día todavía cuenta como 2026.
function anioDeFecha(fecha) {
  const d = (fecha instanceof Date) ? fecha : new Date(String(fecha).slice(0, 10) + 'T12:00:00Z');
  const ts = d.getTime();
  const anios = Object.keys(CAL_ANIOS).map(Number).sort((x, y) => y - x);
  for (const a of anios) if (ts >= CAL_ANIOS[a].ancla) return a;
  return anios[anios.length - 1];
}
function fechaDeSemanaDia(sem, dia, anio) {
  const s = parseInt(sem, 10) || 1;
  const off = DIAS_OFFSET[dia] !== undefined ? DIAS_OFFSET[dia] : 0;
  return new Date(anclaDeAnio(anio || anioDeFecha(new Date())) + ((s - 1) * 7 + off) * 86400000);
}
// Inverso: de una fecha a su año y su semana. Única definición en el servidor.
function anioSemanaDeFecha(fecha) {
  const d = (fecha instanceof Date) ? fecha : new Date(String(fecha).slice(0, 10) + 'T12:00:00Z');
  const anio = anioDeFecha(d);
  return { anio, semana: Math.floor((d.getTime() - anclaDeAnio(anio)) / (7 * 86400000)) + 1 };
}
function semanaDeFecha(fecha) { return anioSemanaDeFecha(fecha).semana; }
// Código del día de la semana que usa el sistema
function diaDeFecha(fecha) {
  const d = (fecha instanceof Date) ? fecha : new Date(String(fecha).slice(0, 10) + 'T12:00:00Z');
  return ['D', 'L', 'M', 'MI', 'J', 'V', 'S'][d.getUTCDay()];
}
function isoDate(d) {
  return d.toISOString().slice(0, 10); // YYYY-MM-DD para columnas date
}
function ddmmyyyy(iso) {
  if (!iso) return '';
  const p = String(iso).slice(0, 10).split('-');
  return p.length === 3 ? `${p[2]}/${p[1]}/${p[0]}` : String(iso);
}
function esDomFest(sem, dia, anio) {
  const d = fechaDeSemanaDia(sem, dia, anio);
  if (d.getUTCDay() === 0) return true; // domingo
  return esFestivoISO(d.toISOString().slice(0, 10));
}

// ---------------------------------------------------------------------
//  LOGIN
// ---------------------------------------------------------------------
async function accionLogin(body, env) {
  const usuario = String(body.usuario || '').trim().toUpperCase();
  const pass = String(body.pass || '').trim();
  const usuarios = await sb(env, 'usuarios?select=usuario,contrasena,rol,activo,sede');
  const u = usuarios.find(
    (r) => String(r.usuario || '').trim().toUpperCase() === usuario &&
           String(r.contrasena || '').trim() === pass && r.activo === true
  );
  if (!u) return { ok: false, error: 'Usuario o contraseña incorrectos' };
  const rol = String(u.rol || '').trim().toLowerCase();
  let adminCampo = '';
  if (rol === 'coord') {
    const filas = await sb(env, 'coordinadores?select=nombre,administrador');
    const c = filas.find((r) => String(r.nombre || '').trim().toUpperCase() === usuario);
    adminCampo = c ? String(c.administrador || '').trim() : '';
  }
  const salida = {
    ok: true, usuario: u.usuario, rol, adminCampo,
    sede: String(u.sede || 'TODAS').trim().toUpperCase(),
  };
  salida.tk = await firmarSesion(salida, env);
  if (!salida.tk) {
    // sin AUTH_SECRET no se puede firmar: se avisa en vez de fallar en silencio
    salida.aviso_sesion = 'Falta configurar AUTH_SECRET en Cloudflare: la sesión no queda protegida.';
  }
  return salida;
}

// ---------------------------------------------------------------------
//  GET DATOS
// ---------------------------------------------------------------------
async function accionGetDatos(body, env) {
  const sede = body && body.sede ? String(body.sede).trim().toUpperCase() : '';
  await cargarCalendario(env);   // el navegador lo necesita para calcular fechas
  const [empleados, tarifas, coordinadores, quincenas] = await Promise.all([
    getEmpleados(sede, env), getTarifas(sede, env), getCoordinadores(env), getQuincenas(env),
  ]);
  // Calendario de semanas por año, para que el navegador use el mismo ancla
  const calendario = Object.keys(CAL_ANIOS).map((k) => ({
    anio: parseInt(k),
    ancla: new Date(CAL_ANIOS[k].ancla).toISOString().slice(0, 10),
    semanas: CAL_ANIOS[k].semanas,
  }));
  return { ok: true, empleados, tarifas, coordinadores, quincenas, calendario };
}
async function getEmpleados(sede, env) {
  const filas = await sb(env, 'trabajadores?select=cedula,nombres,sede');
  const lista = [];
  for (const f of filas) {
    if (!f.cedula) continue;
    const empSede = String(f.sede || '').trim().toUpperCase();
    if (sede && sede !== 'TODAS' && empSede && empSede !== sede) continue;
    lista.push({ c: String(f.cedula).trim(), n: String(f.nombres || '').trim(), sede: empSede });
  }
  return lista;
}
async function getTarifas(sede, env) {
  const filas = await sb(env, 'tarifas?select=codigo,descripcion,unidad,tarifa_cobro,tarifa_colab,sede');
  const lista = [];
  for (const f of filas) {
    if (!f.codigo) continue;
    const tarSede = String(f.sede || '').trim().toUpperCase();
    if (sede && sede !== 'TODAS' && tarSede && tarSede !== sede) continue;
    lista.push({
      id: String(f.codigo).trim(), d: String(f.descripcion || '').trim(), u: String(f.unidad || '').trim(),
      c: parseFloat(f.tarifa_cobro) || 0, p: parseFloat(f.tarifa_colab) || 0,
      sede: tarSede, eficiencia: '', esVigilancia: String(f.codigo).trim() === 'LV1061183',
    });
  }
  return lista;
}
async function getCoordinadores(env) {
  const filas = await sb(env, 'coordinadores?select=nombre,administrador,sede&order=nombre');
  return filas.filter((f) => f.nombre).map((f) => ({
    coord: String(f.nombre).trim(), admin: String(f.administrador || '').trim(),
    sede: String(f.sede || '').trim().toUpperCase(),
  }));
}
async function getQuincenas(env) {
  // 'anio' es el año del CALENDARIO DE SEMANAS al que pertenece cada semana.
  // No es el año del rotulo. Un año puede tener 52 o 53 semanas y la ultima se
  // mete dentro de enero del siguiente, asi que una quincena puede mezclar
  // semanas de dos años. Si la columna todavia no existe o viene vacia, el
  // navegador lo deduce del rotulo y del salto de numero de semana.
  let filas;
  try {
    filas = await sb(env, 'quincenas?select=sem,periodo_semana,dias,quincena,periodo_quincena,fecha_pago,anio&order=id');
  } catch (e) {
    // La columna todavia no esta (falta correr 57_quincenas_anio.sql)
    filas = await sb(env, 'quincenas?select=sem,periodo_semana,dias,quincena,periodo_quincena,fecha_pago&order=id');
  }
  const q = {}; let qnaActual = '';
  for (const f of filas) {
    const sem = String(f.sem || '').trim(), dias = parseInt(f.dias) || 0;
    const qna = String(f.quincena || '').trim(), perQna = String(f.periodo_quincena || '').trim();
    const pago = String(f.fecha_pago || '').trim();
    const anio = parseInt(f.anio) || 0;
    if (qna) qnaActual = qna;
    if (sem && dias > 0 && qnaActual) {
      if (!q[qnaActual]) q[qnaActual] = { id: qnaActual, n: qnaActual + (pago ? ' (pago: ' + pago + ')' : ''), periodoQna: perQna, fechaPago: pago, sems: [] };
      const numSem = sem.replace('SEM ', '').replace('SEM', '').trim().padStart(2, '0');
      const fila = { s: numSem, d: dias };
      if (anio) fila.anio = anio;
      q[qnaActual].sems.push(fila);
    }
  }
  return Object.values(q);
}

// ---------------------------------------------------------------------
//  MÓDULO COORDINADORES
// ---------------------------------------------------------------------

// GUARDAR — inserta el lote en detalle_dia (recalcula fecha y dom_fest)
async function accionGuardar(body, env) {
  const registros = body.registros || [];
  if (!registros.length) return { ok: false, error: 'No hay registros que guardar' };

  await cargarCalendario(env);
  const coordMap = await mapaCoordPorNombre(env);
  const ahora = new Date().toISOString();
  const anioPorDefecto = anioDeFecha(new Date());
  const filas = registros.map((r) => ({
    id: crypto.randomUUID().slice(0, 18),
    coordinador_id: coordMap.get(String(r.coord || '').trim().toUpperCase()) || null,
    anio: parseInt(r.anio) || anioPorDefecto,
    semana: parseInt(r.sem) || null,
    cedula: parseInt(String(r.ced || '').replace(/,/g, '')) || null,
    dia: r.dia || '',
    fecha: isoDate(fechaDeSemanaDia(r.sem, r.dia, parseInt(r.anio) || anioPorDefecto)),
    tipo: r.tipo || 'labor',
    id_labor: r.labId || '',
    unidad: r.u || '',
    cantidad: r.cant || 0,
    pago_trabajador: r.pago || 0,
    cobro_riopaila: r.cobro || 0,
    auxilio_alim: r.alim || 0,
    novedad: r.nov || '',
    observacion: r.obs || '',
    es_vigilancia: !!r.esVig,
    vig_hd: r.vigHd || 0,
    vig_hn: r.vigHn || 0,
    dom_fest: esDomFest(r.sem, r.dia, parseInt(r.anio) || anioPorDefecto),   // recalculado por fecha real
    cobro_vigilancia: r.cobroVig || 0,
    obs_tarea: r.obsTarea || '',
    fecha_registro: ahora,
  }));

  await sbWrite(env, 'POST', 'detalle_dia', filas);
  return { ok: true, guardados: filas.length };
}

// GET REGISTROS — lee detalle_dia con filtros y paginación; reconstruye nombres por join
async function accionGetRegistros(body, env) {
  const filtroSem = String(body.sem || '').trim();
  const semDesde = parseInt(body.semDesde) || 0;      // rango de semanas (opcional)
  const semHasta = parseInt(body.semHasta) || 0;
  const filtroCoord = String(body.coord || '').trim();
  const filtroCed = String(body.ced || '').trim();
  const filtroTipo = String(body.tipo || '').trim();
  const desde = parseInt(body.desde) || 2;
  const lote = (filtroSem || semDesde) ? 5000 : 3000;
  const offset = Math.max(0, desde - 2);

  const cols = 'id,coordinador_id,anio,semana,cedula,dia,fecha,tipo,id_labor,unidad,cantidad,pago_trabajador,cobro_riopaila,auxilio_alim,novedad,observacion,es_vigilancia,vig_hd,vig_hn,dom_fest,cobro_vigilancia,obs_tarea,fecha_registro,coordinadores(nombre,administrador),trabajadores(nombres)';
  let path = `detalle_dia?select=${cols}&order=fecha_registro`;
  // Sin el año, la semana 01 de 2026 y la de 2027 saldrían revueltas
  const filtroAnio = parseInt(body.anio) || 0;
  if (filtroAnio) path += `&anio=eq.${filtroAnio}`;
  if (semDesde && semHasta) {
    path += `&semana=gte.${semDesde}&semana=lte.${semHasta}`;
  } else if (semDesde) {
    path += `&semana=eq.${semDesde}`;
  } else if (filtroSem) {
    path += `&semana=eq.${parseInt(filtroSem)}`;
  }
  if (filtroCed) path += `&cedula=eq.${parseInt(filtroCed.replace(/,/g, ''))}`;
  if (filtroTipo) path += `&tipo=eq.${encodeURIComponent(filtroTipo)}`;
  if (filtroCoord) {
    const coordMap = await mapaCoordPorNombre(env);
    const cid = coordMap.get(filtroCoord.toUpperCase());
    if (!cid) return { ok: true, registros: [], total: 0, hayMas: false };
    path += `&coordinador_id=eq.${cid}`;
  }

  const [{ rows, total }, tarDesc] = await Promise.all([sbPage(env, path, offset, lote), mapaTarifaDesc(env)]);
  const registros = rows.map((f, i) => ({
    id: String(f.id || '').trim(),
    coord: f.coordinadores ? String(f.coordinadores.nombre || '').trim() : '',
    adm: f.coordinadores ? String(f.coordinadores.administrador || '').trim() : '',
    anio: parseInt(f.anio) || null,
    sem: String(f.semana == null ? '' : f.semana).trim(),
    ced: String(f.cedula == null ? '' : f.cedula).trim(),
    emp: f.trabajadores ? String(f.trabajadores.nombres || '').trim() : '',
    dia: String(f.dia || '').trim(),
    fecha: ddmmyyyy(f.fecha),
    tipo: String(f.tipo || '').trim(),
    labId: String(f.id_labor || '').trim(),
    lab: tarDesc.get(f.id_labor) || '',
    u: String(f.unidad || '').trim(),
    cant: parseFloat(f.cantidad) || 0,
    pago: parseFloat(f.pago_trabajador) || 0,
    cobro: parseFloat(f.cobro_riopaila) || 0,
    alim: parseFloat(f.auxilio_alim) || 0,
    nov: String(f.novedad || '').trim(),
    obs: String(f.observacion || '').trim(),
    esVig: f.es_vigilancia === true,
    vigHd: parseFloat(f.vig_hd) || 0,
    vigHn: parseFloat(f.vig_hn) || 0,
    domFest: f.dom_fest === true,
    fReg: f.fecha_registro ? String(f.fecha_registro) : '',
    cobroVig: parseFloat(f.cobro_vigilancia) || 0,
    obsTarea: String(f.obs_tarea || '').trim(),
    fila: offset + i + 2,
  }));
  const hayMas = rows.length > 0 && (offset + rows.length < total);
  return { ok: true, registros, total, hayMas, siguienteFila: desde + rows.length };
}

// VERIFICAR DUPLICADO — por cedula + semana + dia + id_labor (solo tipo 'labor')
async function accionVerificarDuplicado(body, env) {
  const ced = String(body.ced || '').trim();
  const sem = String(body.sem || '').trim();
  const dia = String(body.dia || '').trim();
  const labId = String(body.labId || '').trim();
  if (!ced || !sem || !dia || !labId) return { ok: true, existe: false };

  const cols = 'id,semana,cedula,dia,fecha,tipo,id_labor,unidad,cantidad,pago_trabajador,cobro_riopaila,auxilio_alim,novedad,observacion,obs_tarea,coordinadores(nombre,administrador),trabajadores(nombres)';
  const anioDup = parseInt(body.anio) || anioDeFecha(new Date());
  const path = `detalle_dia?select=${cols}&tipo=eq.labor&anio=eq.${anioDup}&semana=eq.${parseInt(sem)}&cedula=eq.${parseInt(ced.replace(/,/g, ''))}&dia=eq.${encodeURIComponent(dia)}&id_labor=eq.${encodeURIComponent(labId)}&limit=1`;
  const rows = await sb(env, path);
  if (!rows.length) return { ok: true, existe: false };

  const f = rows[0];
  const tarDesc = await mapaTarifaDesc(env);
  return {
    ok: true, existe: true, registro: {
      id: String(f.id || '').trim(),
      coord: f.coordinadores ? String(f.coordinadores.nombre || '').trim() : '',
      adm: f.coordinadores ? String(f.coordinadores.administrador || '').trim() : '',
      sem: String(f.semana == null ? '' : f.semana).trim(), ced: String(f.cedula == null ? '' : f.cedula).trim(),
      emp: f.trabajadores ? String(f.trabajadores.nombres || '').trim() : '',
      dia: String(f.dia || '').trim(), fecha: ddmmyyyy(f.fecha), tipo: String(f.tipo || '').trim(),
      labId: String(f.id_labor || '').trim(), lab: tarDesc.get(f.id_labor) || '', u: String(f.unidad || '').trim(),
      cant: parseFloat(f.cantidad) || 0, pago: parseFloat(f.pago_trabajador) || 0,
      cobro: parseFloat(f.cobro_riopaila) || 0, alim: parseFloat(f.auxilio_alim) || 0,
      nov: String(f.novedad || '').trim(), obs: String(f.observacion || '').trim(),
      obsTarea: String(f.obs_tarea || '').trim(),
    },
  };
}

// EDITAR REGISTRO — actualiza por id
async function accionEditarReg(body, env) {
  await cargarCalendario(env);
  const id = String(body.id || '').trim();
  if (!id) return { ok: false, error: 'Registro no encontrado' };
  const coordMap = await mapaCoordPorNombre(env);
  const cambios = {
    coordinador_id: coordMap.get(String(body.coord || '').trim().toUpperCase()) || null,
    semana: parseInt(body.sem) || null,
    cedula: parseInt(String(body.ced || '').replace(/,/g, '')) || null,
    dia: body.dia || '',
    anio: parseInt(body.anio) || anioDeFecha(new Date()),
    fecha: isoDate(fechaDeSemanaDia(body.sem, body.dia, parseInt(body.anio) || anioDeFecha(new Date()))),
    tipo: body.tipo || 'labor',
    id_labor: body.labId || '',
    unidad: body.u || '',
    cantidad: body.cant || 0,
    pago_trabajador: body.pago || 0,
    cobro_riopaila: body.cobro || 0,
    auxilio_alim: body.alim || 0,
    novedad: body.nov || '',
    observacion: body.obs || '',
    es_vigilancia: !!body.esVig,
    vig_hd: body.vigHd || 0,
    vig_hn: body.vigHn || 0,
    dom_fest: !!body.domFest,
    cobro_vigilancia: body.cobroVig || 0,
    obs_tarea: body.obsTarea || '',
    fecha_registro: new Date().toISOString(),
  };
  await sbWrite(env, 'PATCH', `detalle_dia?id=eq.${encodeURIComponent(id)}`, cambios);
  // Releer lo que quedó realmente guardado (para confirmar en pantalla y detectar si no se aplicó)
  let guardado = null;
  try {
    const ver = await sb(env, `detalle_dia?select=id,cantidad,pago_trabajador,cobro_riopaila,cobro_vigilancia,id_labor,semana,dia&id=eq.${encodeURIComponent(id)}&limit=1`);
    if (ver.length) {
      const g = ver[0];
      guardado = {
        cant: parseFloat(g.cantidad) || 0,
        pago: parseFloat(g.pago_trabajador) || 0,
        cobro: parseFloat(g.cobro_riopaila) || 0,
        cobroVig: parseFloat(g.cobro_vigilancia) || 0,
        labId: String(g.id_labor || ''), sem: String(g.semana == null ? '' : g.semana), dia: String(g.dia || ''),
      };
    }
  } catch (e) { /* si falla la relectura, el PATCH igual se hizo */ }
  if (!guardado) return { ok: false, error: 'El registro no se encontró después de guardar (id ' + id + ')' };
  return { ok: true, guardado };
}

// ELIMINAR REGISTRO — borra por id
async function accionEliminarReg(body, env) {
  const id = String(body.id || '').trim();
  if (!id) return { ok: false, error: 'No se pudo identificar el registro' };
  await sbWrite(env, 'DELETE', `detalle_dia?id=eq.${encodeURIComponent(id)}`, undefined);
  return { ok: true, metodo: 'id' };
}

// ---------------------------------------------------------------------
//  MÓDULO ADMINISTRATIVO
// ---------------------------------------------------------------------

// Trae TODAS las filas de una consulta, paginando (robusto ante el tope de filas)
// Llama una función de Postgres: el cálculo pesado ocurre en la base y aquí
// se recibe el resultado. Las funciones de este sistema devuelven el total en
// una sola respuesta, así que basta UNA petición: pedir páginas contra una
// función agota el límite de peticiones del servidor.
async function sbRpc(env, fn, args) {
  const url = `${baseUrl(env)}/rest/v1/rpc/${fn}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { ...headers(env), 'Content-Type': 'application/json' },
    body: JSON.stringify(args || {}),
  });
  const txt = await res.text();
  if (!res.ok) throw new Error('RPC ' + fn + ' ' + res.status + ': ' + txt);
  try { return JSON.parse(txt); } catch (e) { return []; }
}

async function sbAll(env, path, pageSize = 1000) {
  let offset = 0, all = [], total = Infinity;
  while (offset < total) {
    const { rows, total: t } = await sbPage(env, path, offset, pageSize);
    total = t;
    if (!rows.length) break;
    all = all.concat(rows);
    offset += rows.length;
    if (rows.length < pageSize) break;
  }
  return all;
}

// COBERTURA DE SEMANAS — qué días subió cada coordinador vs los esperados
// Usa la misma lista de festivos que el resto del servidor, para que no se
// desfasen entre sí. Antes había dos listas separadas y ambas incompletas.
async function accionCoberturaSemanas(body, env) {
  const desde = parseInt(body && body.semDesde) || 17;
  let semActual = semanaDeFecha(new Date());
  if (semActual < desde) semActual = desde;

  // 1) Todos los coordinadores del maestro
  const coords = await sb(env, 'coordinadores?select=id,nombre,administrador');
  const idInfo = new Map();
  const base = {};
  for (const c of coords) {
    const nombre = String(c.nombre || '').trim();
    if (!nombre) continue;
    const adm = String(c.administrador || '').trim();
    idInfo.set(c.id, { nombre, adm });
    base[nombre.toUpperCase()] = { coord: nombre, adm, sems: {} };
  }

  // 2) Días subidos (combinaciones únicas coord+semana+día vía vista cobertura_dias,
  //    para no traer decenas de miles de filas y pasar el límite de subrequests)
  const anioCob = parseInt(body.anio) || anioDeFecha(new Date());
  const filasDD = await sbAll(env, `cobertura_dias?select=coordinador_id,semana,dia&anio=eq.${anioCob}&semana=gte.${desde}`);
  for (const r of filasDD) {
    const info = idInfo.get(r.coordinador_id);
    if (!info) continue;
    const sem = parseInt(r.semana) || 0;
    if (sem < desde) continue;
    const dia = String(r.dia || '').trim().toUpperCase();
    if (!dia) continue;
    const key = info.nombre.toUpperCase();
    if (!base[key]) base[key] = { coord: info.nombre, adm: info.adm, sems: {} };
    if (!base[key].sems[sem]) base[key].sems[sem] = {};
    base[key].sems[sem][dia] = true;
  }

  // 3) Días esperados por semana (L–S, quitando festivos)
  const codigos = ['L', 'M', 'MI', 'J', 'V', 'S'];
  const offset = { L: 0, M: 1, MI: 2, J: 3, V: 4, S: 5 };
  const semanas = [];
  for (let sn = desde; sn <= semActual; sn++) {
    const lunes = anclaDeAnio(anioDeFecha(new Date())) + (sn - 1) * 7 * 86400000;
    const exp = [], fest = [];
    for (const cod of codigos) {
      const f = new Date(lunes + offset[cod] * 86400000);
      if (esFestivoISO(f.toISOString().slice(0, 10))) fest.push(cod); else exp.push(cod);
    }
    semanas.push({ n: sn, exp, fest });
  }

  // 4) Filas ordenadas por administrador y luego coordinador
  const filas = Object.keys(base).map((k) => {
    const m = base[k]; const sems = {};
    Object.keys(m.sems).forEach((sn) => { sems[sn] = Object.keys(m.sems[sn]); });
    return { coord: m.coord, adm: m.adm, sems };
  });
  filas.sort((a, b) => {
    const x = (a.adm || '').localeCompare(b.adm || '');
    return x !== 0 ? x : (a.coord || '').localeCompare(b.coord || '');
  });

  return { ok: true, desde, semActual, semanas, filas };
}

// NUEVO EMPLEADO — alta rápida (cédula, nombre, sede) en trabajadores
async function accionNuevoEmpleado(body, env) {
  const ced = String(body.ced || '').trim();
  const nom = String(body.nom || '').trim().toUpperCase();
  const sede = String(body.sede || 'NORTE').trim().toUpperCase();
  if (!ced || !nom) return { ok: false, error: 'Cédula y nombre son requeridos' };
  const cedNum = parseInt(ced.replace(/,/g, ''));
  const existe = await sb(env, `trabajadores?select=cedula&cedula=eq.${cedNum}&limit=1`);
  if (existe.length) return { ok: false, error: 'Ya existe un empleado con esa cédula' };
  await sbWrite(env, 'POST', 'trabajadores', { cedula: cedNum, nombres: nom, sede });
  return { ok: true, ced, nom, sede };
}

// GET USUARIOS — lista por rol para el selector del login
async function accionGetUsuarios(body, env) {
  const rol = body && body.rol ? String(body.rol).trim().toLowerCase() : '';
  const filas = await sb(env, 'usuarios?select=usuario,rol,activo,sede');
  const lista = [];
  for (const f of filas) {
    if (!f.usuario) continue;
    // Tolerante: activo puede venir como booleano true o como texto 'SI'
    const activo = f.activo === true || ['SI', 'SÍ', 'TRUE', '1'].includes(String(f.activo).trim().toUpperCase());
    if (!activo) continue;
    const fRol = String(f.rol || '').trim().toLowerCase();
    if (rol && fRol !== rol) {
      // El ADMIN (super usuario) aparece también en Recursos Humanos y SST
      if (!((rol === 'rrhh' || rol === 'sst') && String(f.usuario).trim().toUpperCase() === 'ADMIN')) continue;
    }
    lista.push({ usuario: String(f.usuario).trim(), rol: fRol, sede: String(f.sede || 'TODAS').trim().toUpperCase() });
  }
  return {
    ok: true,
    usuarios: lista,
    _debug: {
      totalFilas: filas.length,
      rolPedido: rol,
      rolesEnBase: [...new Set(filas.map((f) => String(f.rol || '').trim().toLowerCase()))],
      activoMuestra: filas.slice(0, 3).map((f) => ({ rol: f.rol, activo: f.activo, tipo: typeof f.activo })),
    },
  };
}

// GET TRABAJADORES — lista completa (Ver empleados). Mapea columnas de la base
// a las llaves que espera el frontend (CEDULA, NOMBRES, ...).
const TRAB_MAP = [
  ['CEDULA','cedula'],['P_NOMBRE','p_nombre'],['S_NOMBRE','s_nombre'],['P_APELLIDO','p_apellido'],['S_APELLIDO','s_apellido'],['NOMBRES','nombres'],
  ['FECHA_EXP','fecha_exp'],['LUGAR_EXP','lugar_exp'],['FECHA_NAC','fecha_nac'],
  ['TELEFONO','telefono'],['DIRECCION','direccion'],['CIUDAD','ciudad'],['DEPARTAMENTO','departamento'],['EMAIL','email'],['CONTACTO_EMERG','contacto_emer'],
  ['SEDE','sede'],['ESTADO','estado'],['FECHA_INGRESO','fecha_ingreso'],['FECHA_RETIRO','fecha_ret'],['CARGO','cargo'],['SALARIO_MENSUAL','salario'],
  ['MOTIVO_RETIRO','motivo_retiro'],['TIPO_RETIRO','tipo_retiro'],['OBS_RETIRO','obs_retiro'],
  ['BANCO','banco'],['CUENTA','num_cuenta'],
  ['EPS','eps'],['PENSION','pension'],['CAJA','caja'],['ARL','arl'],['CESANTIAS','cesantias'],
  ['TALLA_CAMISA','talla_camisa'],['TALLA_PANTALON','talla_pant'],['TALLA_GUAYO','talla_guayo'],['TALLA_BOTA','talla_bota'],['TALLA_ZAPATO','talla_zap'],['TALLA_IMPERMEABLE','talla_impermeable'],
  ['BARRIO','barrio'],['TIPO_SANGRE','tipo_sangre'],['GENERO','genero'],['DIRECCION_PARTES','direccion_partes'],['NUM_HIJOS','num_hijos'],['TEL_EMERG','tel_emerg'],['GRADO_ESCOLAR','grado_escolar'],
  ['PAIS_NAC','pais_nac'],['DEPTO_NAC','depto_nac'],['CIUDAD_NAC','ciudad_nac'],['DEPTO_EXP','depto_exp'],
  ['NIVEL_EDUCATIVO','nivel_educativo'],['TITULO','titulo'],['INSTITUCION','institucion'],
  ['ESTUDIA_ACTUAL','estudia_actual'],['EST_QUE','est_que'],['EST_DONDE','est_donde'],['EST_SEMESTRE','est_semestre'],
  ['ESTADO_CIVIL','estado_civil'],['CONYUGE_NOMBRE','conyuge_nombre'],['CONYUGE_CEDULA','conyuge_cedula'],['CONYUGE_TEL','conyuge_tel'],
  ['OBSERVACIONES','observacion'],['FECHA_CREACION','fecha_registro'],['ACTUALIZADO_POR','actualizado_por'],
];
async function accionGetTrabajadores(body, env) {
  const cols = TRAB_MAP.map((p) => p[1]).join(',');
  const rows = await sbAll(env, `trabajadores?select=${cols}&order=nombres`);
  const data = rows.map((f) => {
    const o = {};
    for (const [key, col] of TRAB_MAP) {
      let v = f[col];
      if (col === 'estudia_actual') v = (v === true || v === 'true') ? 'SI' : '';
      else if (v === null || v === undefined) v = '';
      else if (col.indexOf('fecha') === 0) v = String(v).slice(0, 10);
      else v = String(v);
      o[key] = v;
    }
    return o;
  });
  return { ok: true, data };
}

// ---------------------------------------------------------------------
//  MÓDULO FACTURACIÓN
// ---------------------------------------------------------------------
function fechaONull(v) {
  v = String(v || '').trim();
  if (!v) return null;
  if (/^\d{4}-\d{2}-\d{2}/.test(v)) return v.slice(0, 10);              // ya ISO (yyyy-mm-dd)
  var m = v.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);            // dd/mm/yyyy o d/m/yyyy
  if (m) return m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2);
  return null;                                                          // formato desconocido → null (no rompe la BD)
}

// FACTURAS
async function accionGuardarFactura(body, env) {
  const f = body.factura;
  if (!f || !f.nfac) return { ok: false, error: 'Datos de factura incompletos' };
  const id = f.id || crypto.randomUUID().slice(0, 18);
  const fila = {
    fecha_fac: fechaONull(f.ffac),
    fecha_ven: fechaONull(f.fven),
    num_factura: f.nfac || '',
    num_acta: f.nacta || '',
    pedido: f.pedido || '',
    valor_factura: f.val || 0,
    retencion: f.ret || 0,
    valor_pagar: f.vpag || 0,
    semanas: f.sems || '',
    // El año de esas semanas: "45,46,47" no dice de que año son.
    anio: parseInt(f.anio) || anioDeFecha(new Date()),
    contrato: f.contrato || '',
    responsable: f.resp || '',
    nota: f.nota || '',
    estado: f.estado || 'PENDIENTE',
  };
  // ¿Ya existe esa factura? → actualizar (no pisa no_detallable / fecha_registro / fecha_pago).
  // Si no existe → insertar como nueva.
  const ex = f.id ? await sb(env, `facturas?select=id&id=eq.${encodeURIComponent(id)}&limit=1`) : [];
  if (ex.length) {
    await sbWrite(env, 'PATCH', `facturas?id=eq.${encodeURIComponent(id)}`, fila);
  } else {
    fila.id = id;
    fila.no_detallable = false;
    fila.fecha_registro = isoDate(new Date());
    fila.fecha_pago = null;
    // upsert por id: si el id ya existía (edición o condición de carrera) actualiza en vez de fallar
    await sbUpsert(env, 'facturas', fila, 'id');
  }
  return { ok: true, id };
}

async function accionGetFacturas(body, env) {
  const rows = await sbAll(env, 'facturas?select=id,fecha_fac,fecha_ven,num_factura,num_acta,pedido,valor_factura,retencion,valor_pagar,semanas,anio,contrato,responsable,nota,estado,no_detallable,fecha_pago');
  const facturas = rows.map((f, i) => ({
    id: String(f.id || '').trim(),
    ffac: f.fecha_fac ? String(f.fecha_fac).slice(0, 10) : '',
    fven: f.fecha_ven ? String(f.fecha_ven).slice(0, 10) : '',
    nfac: String(f.num_factura || '').trim(),
    nacta: String(f.num_acta || '').trim(),
    pedido: String(f.pedido || '').trim(),
    val: parseFloat(f.valor_factura) || 0,
    ret: parseFloat(f.retencion) || 0,
    vpag: parseFloat(f.valor_pagar) || 0,
    sems: String(f.semanas || '').trim(),
    anio: parseInt(f.anio) || 0,
    contrato: String(f.contrato || '').trim(),
    resp: String(f.responsable || '').trim(),
    nota: String(f.nota || '').trim(),
    estado: String(f.estado || '').trim(),
    fpago: f.fecha_pago ? String(f.fecha_pago).slice(0, 10) : '',
    noDetallable: f.no_detallable === true,
    fila: i + 2,
  }));
  return { ok: true, facturas };
}

async function accionActualizarFactura(body, env) {
  const id = body.id, campo = body.campo, valor = body.valor;
  if (!id || !campo) return { ok: false, error: 'ID y campo requeridos' };
  if (campo === 'noDetallable') {
    const b = valor === true || valor === 1 || ['SI', '1', 'X', 'TRUE', 'YES'].includes(String(valor).trim().toUpperCase());
    await sbWrite(env, 'PATCH', `facturas?id=eq.${encodeURIComponent(id)}`, { no_detallable: b });
    return { ok: true };
  }
  return { ok: false, error: 'Campo no soportado: ' + campo };
}

async function accionEliminarFactura(body, env) {
  const id = body.id;
  if (!id) return { ok: false, error: 'ID requerido' };
  await sbWrite(env, 'DELETE', `facturas?id=eq.${encodeURIComponent(id)}`);
  return { ok: true };
}

async function accionActualizarEstadoFac(body, env) {
  const id = body.id, estado = body.estado, fpago = body.fpago || '';
  if (!id || !estado) return { ok: false, error: 'Faltan datos' };
  const cambios = { estado };
  if (fpago) { const iso = fechaONull(fpago); if (iso) cambios.fecha_pago = iso; }
  await sbWrite(env, 'PATCH', `facturas?id=eq.${encodeURIComponent(id)}`, cambios);
  return { ok: true };
}

// DETALLADO DE FACTURA
async function accionGuardarDetallado(body, env) {
  const detalles = body.detalles || [];
  if (!detalles.length) return { ok: false, error: 'Sin detalles' };
  const coordMap = await mapaCoordPorNombre(env);
  const ahora = isoDate(new Date());
  const anioDefecto = parseInt(body.anio) || anioDeFecha(new Date());
  const filas = detalles.map((d) => ({
    id: crypto.randomUUID().slice(0, 18),
    id_factura: d.idFac || '',
    num_acta: d.nacta || '',
    coordinador_id: coordMap.get(String(d.coord || '').trim().toUpperCase()) || null,
    semana: parseInt(d.sem) || null,
    // El año de la semana. Sin el, al cuadrar contra detalle_dia (que si lo
    // tiene) la semana 01 de 2027 se confundiria con la de 2026.
    anio: parseInt(d.anio) || anioDefecto,
    valor_cobro: d.val || 0,
    fecha_registro: ahora,
    resp: d.resp || '',
  }));
  await sbWrite(env, 'POST', 'detallado_factura', filas);
  // Devolver los ids generados para que la pantalla pueda editar sin recargar
  return { ok: true, guardados: filas.length, ids: filas.map((f) => f.id) };
}

async function accionGetDetallado(body, env) {
  const idFac = String(body.idFac || '').trim();
  let path = 'detallado_factura?select=id,id_factura,num_acta,coordinador_id,semana,anio,valor_cobro,fecha_registro,resp,coordinadores(nombre,administrador)';
  if (idFac) path += `&id_factura=eq.${encodeURIComponent(idFac)}`;
  const rows = await sbAll(env, path);
  const detalles = rows.map((d) => ({
    id: String(d.id || '').trim(),
    idFac: String(d.id_factura || '').trim(),
    nacta: String(d.num_acta || '').trim(),
    coord: d.coordinadores ? String(d.coordinadores.nombre || '').trim() : '',
    admin: d.coordinadores ? String(d.coordinadores.administrador || '').trim() : '',
    sem: String(d.semana == null ? '' : d.semana).trim(),
    anio: parseInt(d.anio) || 0,
    val: parseFloat(d.valor_cobro) || 0,
    fReg: d.fecha_registro ? String(d.fecha_registro).slice(0, 10) : '',
    resp: String(d.resp || '').trim(),
  }));
  return { ok: true, detalles };
}

async function accionEditarDetallado(body, env) {
  const id = String(body.id || '').trim();
  const val = parseFloat(body.val) || 0;
  if (!id) return { ok: false, error: 'ID requerido' };
  await sbWrite(env, 'PATCH', `detallado_factura?id=eq.${encodeURIComponent(id)}`, { valor_cobro: val });
  return { ok: true };
}

async function accionEliminarDetallado(body, env) {
  const id = body.id;
  if (!id) return { ok: false, error: 'ID requerido' };
  await sbWrite(env, 'DELETE', `detallado_factura?id=eq.${encodeURIComponent(id)}`);
  return { ok: true };
}

// COBROS HISTÓRICOS
async function accionGetCobrosHist(body, env) {
  const [rows, coords] = await Promise.all([
    sbAll(env, 'cobros_historicos?select=id,coordinador,administrador,semana,anio,valor_cobro,fecha_registro,nota,tipo,concepto'),
    sb(env, 'coordinadores?select=nombre,administrador'),
  ]);
  const adminMap = new Map();
  for (const c of coords) adminMap.set(String(c.nombre || '').trim().toUpperCase(), String(c.administrador || '').trim());
  const cobros = rows.map((r) => ({
    id: String(r.id == null ? '' : r.id).trim(),
    coord: String(r.coordinador || '').trim(),
    admin: String(r.administrador || '').trim() || adminMap.get(String(r.coordinador || '').trim().toUpperCase()) || '',
    sem: String(r.semana == null ? '' : r.semana).trim(),
    val: parseFloat(r.valor_cobro) || 0,
    nota: String(r.nota || '').trim(),
    // Una fila sin tipo es de antes de la migración 65: cuenta como cobro,
    // que es como se venía comportando.
    tipo: String(r.tipo || 'COBRO').trim(),
    concepto: String(r.concepto || '').trim(),
    anio: parseInt(r.anio) || 0,
    fReg: r.fecha_registro ? String(r.fecha_registro).slice(0, 10) : '',
  }));
  return { ok: true, cobros };
}

async function accionGuardarCobrosHist(body, env) {
  const filas = body.filas || [];
  if (!filas.length) return { ok: false, error: 'Sin datos' };
  const ahora = isoDate(new Date());
  const anioDefecto = parseInt(body.anio) || anioDeFecha(new Date());
  const rows = filas.map((f) => {
    const sem = parseInt(f.sem) || null;
    return {
      coordinador: f.coord || '',
      administrador: f.admin || '',
      semana: sem,
      // La semana 0 no es una semana: es el saldo con que el coordinador ABRE
      // ese año (igual a su cierre del anterior). Lleva el año que abre, para
      // que entre sola en el cuadre de ese año.
      anio: parseInt(f.anio) || anioDefecto,
      valor_cobro: f.val || 0,
      fecha_registro: ahora,
      nota: String(f.nota || '').trim(),
      // La semana 0 es la apertura del año; lo demás es el cobro semanal.
      // Los ajustes NO entran por aquí: tienen su propia acción.
      tipo: sem ? 'COBRO' : 'APERTURA',
      concepto: sem ? 'COBRO SEMANAL' : 'SALDO INICIAL',
    };
  });
  await sbWrite(env, 'POST', 'cobros_historicos', rows);
  return { ok: true, guardados: rows.length };
}

// ---------------------------------------------------------------------
//  MÓDULO NÓMINA (acumulados)
// ---------------------------------------------------------------------

// GET ACUMULADOS — el ledger, paginado, con filtros; reconstruye NOMBRES por join
async function accionGetAcumulados(body, env) {
  const filtroCed = String(body.ced || '').trim();
  const filtroQna = String(body.qna || '').trim();
  const filtroTipo = String(body.tipo || '').trim();
  const desde = parseInt(body.desde) || 2;
  const pageSize = parseInt(body.pageSize) || 5000;
  const offset = Math.max(0, desde - 2);

  let path = 'acumulados?select=id_origen,cedula,fecha_quincena,qna_label,mes,tipo,categoria,concepto,valor,obs,fecha_carga,cargado_por,trabajadores(nombres)&order=id';
  if (filtroCed) path += `&cedula=eq.${parseInt(filtroCed.replace(/,/g, ''))}`;
  if (filtroQna) path += `&qna_label=eq.${encodeURIComponent(filtroQna)}`;
  if (filtroTipo) path += `&tipo=eq.${encodeURIComponent(filtroTipo)}`;

  const { rows, total } = await sbPage(env, path, offset, pageSize);
  const acumulados = rows.map((f) => ({
    ID: String(f.id_origen || '').trim(),
    CEDULA: String(f.cedula == null ? '' : f.cedula).trim(),
    NOMBRES: f.trabajadores ? String(f.trabajadores.nombres || '').trim() : '',
    FECHA_QUINCENA: f.fecha_quincena ? String(f.fecha_quincena).slice(0, 10) : '',
    QNA_LABEL: String(f.qna_label || '').trim(),
    MES: String(f.mes || '').trim(),
    TIPO: String(f.tipo || '').trim(),
    CATEGORIA: String(f.categoria || '').trim(),
    CONCEPTO: String(f.concepto || '').trim(),
    VALOR: parseFloat(f.valor) || 0,
    OBS: String(f.obs || '').trim(),
    FECHA_CARGA: f.fecha_carga ? String(f.fecha_carga).slice(0, 16).replace('T', ' ') : '',
    CARGADO_POR: String(f.cargado_por || '').trim(),
  }));
  const hayMas = rows.length > 0 && (offset + rows.length < total);
  return { ok: true, acumulados, total, hayMas, siguienteFila: desde + rows.length };
}

// GET QUINCENAS ACUM — quincenas distintas cargadas (usa la vista quincenas_acum)
async function accionGetQuincenasAcum(body, env) {
  const rows = await sbAll(env, 'quincenas_acum?select=qna_label,fecha_quincena,mes');
  const seen = new Set();
  const lista = [];
  for (const r of rows) {
    const label = String(r.qna_label || '').trim();
    if (!label || seen.has(label)) continue;
    seen.add(label);
    lista.push({
      QNA_LABEL: label,
      FECHA: r.fecha_quincena ? String(r.fecha_quincena).slice(0, 10) : '',
      MES: String(r.mes || '').trim(),
    });
  }
  lista.sort((a, b) => (a.FECHA || '').localeCompare(b.FECHA || ''));
  return { ok: true, quincenas: lista };
}

// Cuenta filas de acumulados que matchean un filtro (para reportar cuántas se borran)
async function contarAcum(env, filtro) {
  const { total } = await sbPage(env, `acumulados?select=id${filtro ? '&' + filtro : ''}`, 0, 1);
  return total;
}

// IMPORTAR ACUMULADOS — inserta en lote; opción de reemplazar una quincena
async function accionImportarAcumulados(body, env) {
  const lista = body.acumulados || [];
  if (!Array.isArray(lista) || !lista.length) return { ok: false, error: 'Lista vacía' };
  const usuario = String(body.usuario || 'imp');
  const reemplazar = !!body.reemplazar;
  const qna = String(body.qna || '').trim();

  let reemplazados = 0;
  if (reemplazar && qna) {
    reemplazados = await contarAcum(env, `qna_label=eq.${encodeURIComponent(qna)}`);
    await sbWrite(env, 'DELETE', `acumulados?qna_label=eq.${encodeURIComponent(qna)}`);
  }

  const ahora = new Date().toISOString();
  const filas = lista.map((a) => ({
    id_origen: a.ID || ('AC' + Date.now() + Math.floor(Math.random() * 100000)),
    cedula: parseInt(String(a.CEDULA || '').replace(/,/g, '')) || null,
    fecha_quincena: fechaONull(a.FECHA_QUINCENA),
    qna_label: a.QNA_LABEL || '',
    mes: a.MES || '',
    tipo: a.TIPO || '',
    categoria: a.CATEGORIA || '',
    concepto: a.CONCEPTO || '',
    valor: a.VALOR || 0,
    obs: a.OBS || '',
    fecha_carga: ahora,
    cargado_por: usuario,
  }));
  await sbWrite(env, 'POST', 'acumulados', filas);
  return { ok: true, nuevos: filas.length, reemplazados };
}

// ELIMINAR ACUMULADOS DE UNA QUINCENA
async function accionEliminarAcumuladoQna(body, env) {
  const qna = String(body.qna || '').trim();
  if (!qna) return { ok: false, error: 'Falta etiqueta de quincena' };
  const eliminados = await contarAcum(env, `qna_label=eq.${encodeURIComponent(qna)}`);
  await sbWrite(env, 'DELETE', `acumulados?qna_label=eq.${encodeURIComponent(qna)}`);
  return { ok: true, eliminados };
}

// VACIAR TODOS LOS ACUMULADOS (peligroso; requiere confirmación)
async function accionVaciarAcumulados(body, env) {
  if (body.confirmar !== 'SI_BORRAR_TODO') return { ok: false, error: 'Confirmación requerida' };
  const eliminados = await contarAcum(env, '');
  await sbWrite(env, 'DELETE', 'acumulados?id=gt.0');
  return { ok: true, eliminados };
}

// ---------------------------------------------------------------------
//  PERMISOS DE SUBIDA TARDÍA
//  Permite habilitar a un coordinador, a varios, o a TODOS, para subir
//  una semana ya vencida. 'TODOS' se expande a un permiso por coordinador.
// ---------------------------------------------------------------------
async function accionGetPermisosSubida(body, env) {
  const rows = await sbAll(env, 'permisos_subida?select=id,coordinador,semana,anio,vence,obs&order=id.desc');
  const permisos = rows.map((p) => ({
    ID: String(p.id),
    COORDINADOR: String(p.coordinador || '').trim(),
    SEMANA: String(p.semana == null ? '' : p.semana),
    ANIO: parseInt(p.anio) || 0,
    VENCE: String(p.vence || '').trim(),
    OBS: String(p.obs || '').trim(),
  }));
  return { ok: true, permisos };
}

async function accionGuardarPermisoSubida(body, env) {
  const semana = parseInt(body.semana);
  if (!semana) return { ok: false, error: 'Falta la semana' };
  const vence = body.vence ? String(body.vence).trim() : null;
  const obs = body.obs || '';
  const usuario = body.usuario || '';

  let coords = [];
  if (Array.isArray(body.coordinadores) && body.coordinadores.length) {
    coords = body.coordinadores.map((c) => String(c).trim()).filter(Boolean);
  } else if (body.coordinador) {
    coords = [String(body.coordinador).trim()];
  }
  // 'TODOS' → expandir a un permiso por cada coordinador del maestro
  if (coords.some((c) => c.toUpperCase() === 'TODOS' || c === '__TODOS__')) {
    const todos = await sb(env, 'coordinadores?select=nombre&order=nombre');
    coords = todos.map((c) => String(c.nombre || '').trim()).filter(Boolean);
  }
  coords = [...new Set(coords.map((c) => c.toUpperCase()))];
  if (!coords.length) return { ok: false, error: 'Selecciona al menos un coordinador' };

  // El año de la semana autorizada. Sin el, un permiso para la semana 52 de
  // un año abriria tambien la 52 del siguiente.
  const anioPerm = parseInt(body.anio) || anioDeFecha(new Date());
  const filas = coords.map((c) => ({ coordinador: c, semana, anio: anioPerm, vence, obs, otorgado_por: usuario }));
  await sbWrite(env, 'POST', 'permisos_subida', filas);
  return { ok: true, otorgados: filas.length };
}

async function accionRevocarPermisoSubida(body, env) {
  const id = body.id;
  if (id === undefined || id === null || id === '') return { ok: false, error: 'Falta id' };
  await sbWrite(env, 'DELETE', `permisos_subida?id=eq.${encodeURIComponent(id)}`);
  return { ok: true };
}

// ---------------------------------------------------------------------
//  MÓDULO RH (trabajadores, vacaciones, plantillas)
// ---------------------------------------------------------------------

// Upsert PostgREST (inserta o actualiza según columna de conflicto)
async function sbUpsert(env, tabla, filas, onConflict) {
  const url = `${baseUrl(env)}/rest/v1/${tabla}?on_conflict=${onConflict}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { ...headers(env), 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify(filas),
  });
  if (!res.ok) throw new Error('Supabase ' + res.status + ' [' + url + ']: ' + (await res.text()));
  return true;
}

// TRABAJADORES ---------------------------------------------------------
function nombresConcat(t) {
  return [t.P_NOMBRE, t.S_NOMBRE, t.P_APELLIDO, t.S_APELLIDO]
    .map((x) => String(x || '').trim()).filter(Boolean).join(' ').toUpperCase();
}
function trabAObjDB(t) {
  const row = {};
  for (const [key, col] of TRAB_MAP) {
    let v = t[key];
    if (v === undefined || v === '') v = null;
    row[col] = v;
  }
  row.cedula = parseInt(String(t.CEDULA || '').replace(/,/g, '')) || null;
  row.nombres = nombresConcat(t);
  // Campo booleano: el formulario envía 'SI' / '' — la columna es boolean
  const ea = String(t.ESTUDIA_ACTUAL == null ? '' : t.ESTUDIA_ACTUAL).trim().toUpperCase();
  row.estudia_actual = (ea === 'SI' || ea === 'SÍ' || ea === 'TRUE' || ea === '1');
  return row;
}

async function accionGuardarTrabajador(body, env) {
  const t = body.trabajador || {};
  const cedNum = parseInt(String(t.CEDULA || '').replace(/,/g, ''));
  if (!cedNum) return { ok: false, error: 'Falta cédula' };
  const dup = await sb(env, `trabajadores?select=cedula&cedula=eq.${cedNum}&limit=1`);
  if (dup.length) return { ok: false, error: 'Ya existe un trabajador con esa cédula' };
  const row = trabAObjDB(t);
  row.fecha_registro = new Date().toISOString();
  row.actualizado_por = String(body.usuario || '');
  await sbWrite(env, 'POST', 'trabajadores', row);
  return { ok: true };
}

async function accionEditarTrabajador(body, env) {
  const t = body.trabajador || {};
  const cedNum = parseInt(String(t.CEDULA || '').replace(/,/g, ''));
  if (!cedNum) return { ok: false, error: 'Falta cédula' };
  const ex = await sb(env, `trabajadores?select=cedula&cedula=eq.${cedNum}&limit=1`);
  if (!ex.length) return { ok: false, error: 'Trabajador no encontrado' };
  const row = trabAObjDB(t);
  delete row.cedula;          // no cambiar la PK
  delete row.fecha_registro;  // conservar la fecha de creación original
  row.actualizado_por = String(body.usuario || '') + ' · ' + new Date().toISOString().slice(0, 16).replace('T', ' ');
  await sbWrite(env, 'PATCH', `trabajadores?cedula=eq.${cedNum}`, row);
  return { ok: true };
}

async function accionEliminarTrabajador(body, env) {
  const cedNum = parseInt(String(body.cedula || '').replace(/,/g, ''));
  if (!cedNum) return { ok: false, error: 'Falta cédula' };
  await sbWrite(env, 'DELETE', `trabajadores?cedula=eq.${cedNum}`);
  return { ok: true };
}

async function accionImportarTrabajadores(body, env) {
  const lista = body.trabajadores || [];
  if (!Array.isArray(lista) || !lista.length) return { ok: false, error: 'Sin trabajadores para importar' };
  const ahora = new Date().toISOString();
  const usuario = String(body.usuario || '');
  const filas = [];
  for (const t of lista) {
    const cedNum = parseInt(String(t.CEDULA || '').replace(/,/g, ''));
    if (!cedNum) continue;
    const row = trabAObjDB(t);
    row.fecha_registro = ahora;
    row.actualizado_por = usuario;
    filas.push(row);
  }
  if (!filas.length) return { ok: false, error: 'Sin cédulas válidas' };
  await sbUpsert(env, 'trabajadores', filas, 'cedula');
  return { ok: true, nuevos: filas.length };
}

// VACACIONES -----------------------------------------------------------
async function accionGetVacaciones(body, env) {
  const rows = await sbAll(env, 'vacaciones?select=id,cedula,periodo_causado,fecha_inicio,fecha_fin,dias,pago_quincenas,valor,observaciones,fecha_creacion,actualizado_por,trabajadores(nombres)');
  const vacaciones = rows.map((v) => ({
    ID: String(v.id || ''),
    CEDULA: String(v.cedula == null ? '' : v.cedula),
    NOMBRES: v.trabajadores ? String(v.trabajadores.nombres || '') : '',
    PERIODO_CAUSADO: String(v.periodo_causado || ''),
    FECHA_INICIO: v.fecha_inicio ? String(v.fecha_inicio).slice(0, 10) : '',
    FECHA_FIN: v.fecha_fin ? String(v.fecha_fin).slice(0, 10) : '',
    DIAS: parseFloat(v.dias) || 0,
    PAGO_QUINCENAS: String(v.pago_quincenas || ''),
    VALOR: parseFloat(v.valor) || 0,
    OBSERVACIONES: String(v.observaciones || ''),
    FECHA_CREACION: v.fecha_creacion ? String(v.fecha_creacion).slice(0, 16).replace('T', ' ') : '',
    ACTUALIZADO_POR: String(v.actualizado_por || ''),
  }));
  return { ok: true, vacaciones };
}

async function accionEliminarVacacion(body, env) {
  const id = String(body.id || '').trim();
  if (!id) return { ok: false, error: 'Falta ID' };
  await sbWrite(env, 'DELETE', `vacaciones?id=eq.${encodeURIComponent(id)}`);
  return { ok: true };
}

async function accionImportarVacaciones(body, env) {
  const lista = body.vacaciones || [];
  if (!Array.isArray(lista) || !lista.length) return { ok: false, error: 'Lista vacía' };
  const ahora = new Date().toISOString();
  const usuario = String(body.usuario || 'imp');
  const filas = lista.map((v) => ({
    id: v.ID || ('V' + Date.now() + Math.floor(Math.random() * 100000)),
    cedula: parseInt(String(v.CEDULA || '').replace(/,/g, '')) || null,
    periodo_causado: v.PERIODO_CAUSADO || '',
    fecha_inicio: fechaONull(v.FECHA_INICIO),
    fecha_fin: fechaONull(v.FECHA_FIN),
    dias: v.DIAS || 0,
    pago_quincenas: v.PAGO_QUINCENAS || '',
    valor: v.VALOR || 0,
    observaciones: v.OBSERVACIONES || '',
    fecha_creacion: ahora,
    actualizado_por: usuario + ' · imp',
  }));
  await sbWrite(env, 'POST', 'vacaciones', filas);
  return { ok: true, nuevos: filas.length };
}

// PLANTILLAS -----------------------------------------------------------
async function accionGetPlantillas(body, env) {
  const rows = await sbAll(env, 'plantillas?select=clave,nombre,tipo,contenido_html,variables_disponibles,fecha_mod,modificado_por');
  const plantillas = rows.map((p) => ({
    CLAVE: String(p.clave || ''),
    NOMBRE: String(p.nombre || ''),
    TIPO: String(p.tipo || ''),
    CONTENIDO_HTML: String(p.contenido_html || ''),
    VARIABLES_DISPONIBLES: String(p.variables_disponibles || ''),
    FECHA_MOD: p.fecha_mod ? String(p.fecha_mod).slice(0, 16).replace('T', ' ') : '',
    MODIFICADO_POR: String(p.modificado_por || ''),
  }));
  return { ok: true, plantillas };
}

async function accionGuardarPlantilla(body, env) {
  const p = body.plantilla || {};
  const clave = String(p.CLAVE || '').trim();
  if (!clave) return { ok: false, error: 'Falta clave' };
  if (!p.CONTENIDO_HTML) return { ok: false, error: 'Falta contenido' };
  const row = {
    clave,
    nombre: p.NOMBRE || '',
    tipo: p.TIPO || '',
    contenido_html: p.CONTENIDO_HTML || '',
    variables_disponibles: p.VARIABLES_DISPONIBLES || '',
    fecha_mod: new Date().toISOString(),
    modificado_por: String(body.usuario || ''),
  };
  await sbUpsert(env, 'plantillas', [row], 'clave');
  return { ok: true };
}

async function accionEliminarPlantilla(body, env) {
  const clave = String(body.clave || '').trim();
  if (!clave) return { ok: false, error: 'Falta clave' };
  await sbWrite(env, 'DELETE', `plantillas?clave=eq.${encodeURIComponent(clave)}`);
  return { ok: true };
}

// EDITAR un cobro histórico (para cruzar saldos 2025/2026)
async function accionEditarCobroHist(body, env) {
  const id = body.id;
  if (id === undefined || id === null || id === '') return { ok: false, error: 'Falta id' };
  const cambios = {};
  if (body.coordinador !== undefined) cambios.coordinador = String(body.coordinador || '').trim().toUpperCase();
  if (body.semana !== undefined) cambios.semana = parseInt(body.semana) || 0;
  if (body.anio !== undefined) cambios.anio = parseInt(body.anio) || null;
  if (body.valor !== undefined) cambios.valor_cobro = parseFloat(body.valor) || 0;
  if (body.administrador !== undefined) cambios.administrador = String(body.administrador || '').trim().toUpperCase();
  if (body.nota !== undefined) cambios.nota = String(body.nota || '').trim();
  if (body.concepto !== undefined) cambios.concepto = String(body.concepto || '').trim().toUpperCase();
  if (!Object.keys(cambios).length) return { ok: false, error: 'Nada que actualizar' };
  await sbWrite(env, 'PATCH', `cobros_historicos?id=eq.${encodeURIComponent(id)}`, cambios);
  return { ok: true };
}

// ===== GESTIÓN DE USUARIOS Y COORDINADORES (Administrativo) =====
async function accionGetUsuariosAdmin(body, env) {
  const filas = await sbAll(env, 'usuarios?select=id,usuario,rol,activo,sede&order=usuario');
  return { ok: true, usuarios: filas.map((u) => ({
    id: String(u.id), usuario: String(u.usuario || ''), rol: String(u.rol || ''),
    activo: u.activo === true, sede: String(u.sede || 'TODAS'),
  })) };
}
async function accionGuardarUsuario(body, env) {
  const usuario = String(body.usuario || '').trim().toUpperCase();
  const contrasena = String(body.contrasena || '').trim();
  if (!usuario || !contrasena) return { ok: false, error: 'Usuario y contraseña son requeridos' };
  const dup = await sb(env, `usuarios?select=id&usuario=ilike.${encodeURIComponent(usuario)}&limit=1`);
  if (dup.length) return { ok: false, error: 'Ya existe un usuario con ese nombre' };
  await sbWrite(env, 'POST', 'usuarios', {
    usuario, contrasena, rol: String(body.rol || 'coord').trim().toLowerCase(),
    activo: body.activo !== false, sede: String(body.sede || 'TODAS').trim().toUpperCase(),
  });
  return { ok: true };
}
async function accionEditarUsuario(body, env) {
  const id = body.id;
  if (!id) return { ok: false, error: 'Falta id' };
  const cambios = {};
  if (body.usuario !== undefined) cambios.usuario = String(body.usuario || '').trim().toUpperCase();
  if (body.rol !== undefined) cambios.rol = String(body.rol || '').trim().toLowerCase();
  if (body.activo !== undefined) cambios.activo = body.activo === true || body.activo === 'true' || body.activo === 'SI';
  if (body.sede !== undefined) cambios.sede = String(body.sede || 'TODAS').trim().toUpperCase();
  if (body.contrasena) cambios.contrasena = String(body.contrasena).trim();
  await sbWrite(env, 'PATCH', `usuarios?id=eq.${encodeURIComponent(id)}`, cambios);
  return { ok: true };
}
async function accionEliminarUsuario(body, env) {
  const id = body.id;
  if (!id) return { ok: false, error: 'Falta id' };
  await sbWrite(env, 'DELETE', `usuarios?id=eq.${encodeURIComponent(id)}`);
  return { ok: true };
}
async function accionGetCoordinadoresAdmin(body, env) {
  const filas = await sbAll(env, 'coordinadores?select=id,nombre,administrador,sede&order=nombre');
  return { ok: true, coordinadores: filas.map((c) => ({
    id: String(c.id), nombre: String(c.nombre || ''), administrador: String(c.administrador || ''), sede: String(c.sede || ''),
  })) };
}
async function accionGuardarCoordinador(body, env) {
  const nombre = String(body.nombre || '').trim().toUpperCase();
  if (!nombre) return { ok: false, error: 'El nombre es requerido' };
  const dup = await sb(env, `coordinadores?select=id&nombre=ilike.${encodeURIComponent(nombre)}&limit=1`);
  if (dup.length) return { ok: false, error: 'Ya existe un coordinador con ese nombre' };
  await sbWrite(env, 'POST', 'coordinadores', {
    nombre, administrador: String(body.administrador || '').trim().toUpperCase(), sede: String(body.sede || '').trim().toUpperCase(),
  });
  return { ok: true };
}
async function accionEditarCoordinador(body, env) {
  const id = body.id;
  if (!id) return { ok: false, error: 'Falta id' };
  const cambios = {};
  if (body.nombre !== undefined) cambios.nombre = String(body.nombre || '').trim().toUpperCase();
  if (body.administrador !== undefined) cambios.administrador = String(body.administrador || '').trim().toUpperCase();
  if (body.sede !== undefined) cambios.sede = String(body.sede || '').trim().toUpperCase();
  await sbWrite(env, 'PATCH', `coordinadores?id=eq.${encodeURIComponent(id)}`, cambios);
  return { ok: true };
}
async function accionEliminarCoordinador(body, env) {
  const id = body.id;
  if (!id) return { ok: false, error: 'Falta id' };
  try {
    await sbWrite(env, 'DELETE', `coordinadores?id=eq.${encodeURIComponent(id)}`);
  } catch (e) {
    const m = String((e && e.message) || e).toLowerCase();
    if (m.includes('23503') || m.includes('foreign')) return { ok: false, error: 'No se puede eliminar: el coordinador tiene registros asociados' };
    throw e;
  }
  return { ok: true };
}

// ===== CONCEPTOS DEL IMPORTADOR DE ACUMULADOS (concepto -> tipo/categoria) =====
async function accionGetConceptosAcum(body, env) {
  const rows = await sbAll(env, 'conceptos_acumulados?select=concepto,tipo,categoria&order=concepto');
  return { ok: true, data: rows.map((r) => ({ concepto: String(r.concepto || ''), tipo: String(r.tipo || ''), categoria: String(r.categoria || '') })) };
}
async function accionGuardarConceptoAcum(body, env) {
  const concepto = String(body.concepto || '').trim().toUpperCase();
  if (!concepto) return { ok: false, error: 'Falta el concepto' };
  const tipo = String(body.tipo || 'OTRO').trim().toUpperCase();
  const categoria = String(body.categoria || 'Otro').trim();
  const ex = await sb(env, `conceptos_acumulados?select=concepto&concepto=eq.${encodeURIComponent(concepto)}&limit=1`);
  if (ex.length) await sbWrite(env, 'PATCH', `conceptos_acumulados?concepto=eq.${encodeURIComponent(concepto)}`, { tipo, categoria });
  else await sbWrite(env, 'POST', 'conceptos_acumulados', { concepto, tipo, categoria });
  return { ok: true };
}
async function accionEliminarConceptoAcum(body, env) {
  const concepto = String(body.concepto || '').trim().toUpperCase();
  if (!concepto) return { ok: false, error: 'Falta el concepto' };
  await sbWrite(env, 'DELETE', `conceptos_acumulados?concepto=eq.${encodeURIComponent(concepto)}`);
  return { ok: true };
}

// Borrado MASIVO de registros (varios ids a la vez, por lotes)
async function accionEliminarRegistros(body, env) {
  const ids = (body.ids || []).map((x) => String(x).trim()).filter(Boolean);
  if (!ids.length) return { ok: false, error: 'Sin registros seleccionados' };
  let borrados = 0;
  for (let i = 0; i < ids.length; i += 100) {
    const lote = ids.slice(i, i + 100).map((x) => encodeURIComponent(x)).join(',');
    await sbWrite(env, 'DELETE', `detalle_dia?id=in.(${lote})`, undefined);
    borrados += Math.min(100, ids.length - i);
  }
  return { ok: true, borrados };
}

// ===== CRUCE DE SALDOS ENTRE COORDINADORES =====
async function accionGetCruces(body, env) {
  const rows = await sbAll(env, 'cruces_saldos?select=id,coord_origen,coord_destino,monto,fecha,motivo,usuario&order=fecha.desc');
  return { ok: true, cruces: rows.map((r) => ({
    id: String(r.id), origen: String(r.coord_origen || ''), destino: String(r.coord_destino || ''),
    monto: parseFloat(r.monto) || 0, fecha: String(r.fecha || '').slice(0, 10),
    motivo: String(r.motivo || ''), usuario: String(r.usuario || ''),
  })) };
}
async function accionGuardarCruce(body, env) {
  const origen = String(body.origen || '').trim();
  const destino = String(body.destino || '').trim();
  const monto = parseFloat(body.monto) || 0;
  if (!origen || !destino) return { ok: false, error: 'Faltan los coordinadores' };
  if (origen === destino) return { ok: false, error: 'El origen y el destino no pueden ser el mismo coordinador' };
  if (monto <= 0) return { ok: false, error: 'El monto debe ser mayor a cero' };
  await sbWrite(env, 'POST', 'cruces_saldos', {
    coord_origen: origen, coord_destino: destino, monto,
    motivo: String(body.motivo || '').trim(), usuario: String(body.usuario || '').trim(),
  });
  return { ok: true };
}
async function accionEliminarCruce(body, env) {
  const id = body.id;
  if (!id) return { ok: false, error: 'Falta id' };
  await sbWrite(env, 'DELETE', `cruces_saldos?id=eq.${encodeURIComponent(id)}`);
  return { ok: true };
}

// CRUZAR SALDOS entre dos coordinadores (traslada saldo; registra 2 movimientos sem 0 en cobros_historicos)
async function accionCruzarSaldos(body, env) {
  const origen = String(body.origen || '').trim();
  const destino = String(body.destino || '').trim();
  const admOrigen = String(body.admOrigen || '').trim().toUpperCase();
  const admDestino = String(body.admDestino || '').trim().toUpperCase();
  const valor = Math.abs(parseFloat(body.valor) || 0);
  if (!origen || !destino) return { ok: false, error: 'Falta origen o destino' };
  if (origen.toUpperCase() === destino.toUpperCase() && admOrigen === admDestino) return { ok: false, error: 'Origen y destino no pueden ser el mismo' };
  if (!valor) return { ok: false, error: 'El monto debe ser mayor a 0' };
  const semana = parseInt(body.semana) || 0;
  const vOrigen = semana === 0 ? -valor : valor;   // sem0: saldo += val; semana normal (rep): saldo -= val
  const vDestino = semana === 0 ? valor : -valor;
  const hoy = isoDate(new Date());
  await sbWrite(env, 'POST', 'cobros_historicos', [
    { coordinador: origen, administrador: admOrigen, semana, valor_cobro: vOrigen, fecha_registro: hoy, nota: 'CRUCE \u2192 ' + destino,
      tipo: 'AJUSTE', concepto: 'CRUCE DE SALDOS', registrado_por: String(body.usuario || '').trim(), fecha_mov: hoy, anio: parseInt(body.anio) || anioDeFecha(new Date()) },
    { coordinador: destino, administrador: admDestino, semana, valor_cobro: vDestino, fecha_registro: hoy, nota: 'CRUCE \u2190 ' + origen,
      tipo: 'AJUSTE', concepto: 'CRUCE DE SALDOS', registrado_por: String(body.usuario || '').trim(), fecha_mov: hoy, anio: parseInt(body.anio) || anioDeFecha(new Date()) }
  ]);
  return { ok: true };
}

// ═══════════════════════════════════════════════════════════════════════════
//  AJUSTES DE SALDO
//  ---------------------------------------------------------------------
//  Movimientos que mueven el saldo de un coordinador SIN pasar por la
//  facturación de Riopaila: la fiesta de navidad del grupo, una devolución
//  de saldo, un préstamo, un cruce entre coordinadores.
//
//  POR QUÉ VIVEN EN cobros_historicos Y NO EN UNA TABLA PROPIA
//  Porque el cuadre ya lee esa tabla y ya le aplica el signo correcto, y
//  porque "Cruzar saldos" lleva haciendo exactamente este movimiento desde
//  antes. Lo que faltaba no era la tabla: era el concepto, la nota, el
//  soporte, y que no se disfrazaran de "reporte" en la pantalla.
//
//  EL DETALLADO NO SE TOCA. El detallado es la transcripción del documento
//  de Riopaila. Si un coordinador facturó 16 millones y usó 3 en la fiesta,
//  el detallado sigue diciendo 16: Riopaila pagó 16 por 16 de trabajo. Los 3
//  son un movimiento posterior, y es lo que se registra aquí. Bajarle los 3
//  al detallado dejaría esa factura marcada como "parcial" para siempre.
//
//  EL SIGNO. El cuadre calcula
//        saldo = apertura + facturado − reportado − ajustes
//  así que un valor POSITIVO le BAJA el saldo al coordinador. Como al digitar
//  eso se siente al revés, la pantalla pregunta por el EFECTO ('BAJA' o
//  'SUBE') y el signo se arma aquí, no allá.
// ═══════════════════════════════════════════════════════════════════════════

// El POST normal usa Prefer: return=minimal y no devuelve el id. Aquí el id
// hace falta para poder colgarle el soporte a la fila recién creada.
async function sbInsertarDevolviendo(env, tabla, fila) {
  const url = `${baseUrl(env)}/rest/v1/${tabla}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { ...headers(env), 'Content-Type': 'application/json', Prefer: 'return=representation' },
    body: JSON.stringify(fila),
  });
  if (!res.ok) throw new Error('Supabase ' + res.status + ' [' + url + ']: ' + (await res.text()));
  const filas = await res.json();
  return Array.isArray(filas) ? filas[0] : filas;
}

const AJU_EFECTOS = ['BAJA', 'SUBE'];

// 'BAJA' le quita saldo al coordinador (se le devuelve plata);
// 'SUBE' se lo aumenta (él devuelve plata a la empresa).
function ajuValorConSigno(monto, efecto) {
  const v = Math.abs(parseFloat(monto) || 0);
  return String(efecto || 'BAJA').toUpperCase() === 'SUBE' ? -v : v;
}

// ── Catálogo de conceptos ──
async function accionGetConceptosAjuste(body, env) {
  const rows = await sbAll(env, 'conceptos_ajuste?select=id,nombre,descripcion,efecto,activo,orden&order=orden,nombre');
  return { ok: true, conceptos: rows.map((c) => ({
    id: String(c.id),
    nombre: String(c.nombre || ''),
    descripcion: String(c.descripcion || ''),
    efecto: String(c.efecto || 'AMBOS'),
    activo: c.activo !== false,
    orden: parseInt(c.orden) || 100,
  })) };
}

async function accionGuardarConceptoAjuste(body, env) {
  const nombre = String(body.nombre || '').trim().toUpperCase();
  if (!nombre) return { ok: false, error: 'Falta el nombre del concepto' };
  const ef = String(body.efecto || '').trim().toUpperCase();
  const cambios = {
    nombre,
    efecto: (ef === 'BAJA' || ef === 'SUBE' || ef === 'AMBOS') ? ef : 'AMBOS',
    descripcion: String(body.descripcion || '').trim(),
    activo: body.activo !== false,
    orden: parseInt(body.orden) || 100,
  };
  if (body.id) {
    await sbWrite(env, 'PATCH', `conceptos_ajuste?id=eq.${encodeURIComponent(body.id)}`, cambios);
    return { ok: true, id: String(body.id) };
  }
  const ex = await sb(env, `conceptos_ajuste?select=id&nombre=eq.${encodeURIComponent(nombre)}&limit=1`);
  if (ex.length) {
    await sbWrite(env, 'PATCH', `conceptos_ajuste?id=eq.${encodeURIComponent(ex[0].id)}`, cambios);
    return { ok: true, id: String(ex[0].id) };
  }
  const nueva = await sbInsertarDevolviendo(env, 'conceptos_ajuste', cambios);
  return { ok: true, id: String((nueva && nueva.id) || '') };
}

// ── Registrar un ajuste ──
async function accionGuardarAjuste(body, env) {
  const coord = String(body.coord || '').trim().toUpperCase();
  const concepto = String(body.concepto || '').trim().toUpperCase();
  const monto = Math.abs(parseFloat(body.monto) || 0);
  const semana = parseInt(body.semana) || 0;
  const anio = parseInt(body.anio) || anioDeFecha(new Date());
  const nota = String(body.nota || '').trim();
  const efecto = String(body.efecto || 'BAJA').trim().toUpperCase();
  if (!coord) return { ok: false, error: 'Falta el coordinador' };
  if (!concepto) return { ok: false, error: 'Falta el concepto' };
  if (!monto) return { ok: false, error: 'El valor tiene que ser mayor a 0' };
  if (AJU_EFECTOS.indexOf(efecto) < 0) return { ok: false, error: 'El efecto debe ser BAJA o SUBE' };
  // La semana 0 es el saldo de apertura, no un movimiento. Un ajuste siempre
  // va a una semana real, para que en el cuadre se vea DÓNDE pasó.
  if (semana < 1 || semana > 53) return { ok: false, error: 'El ajuste necesita una semana entre 1 y 53' };
  if (concepto === 'OTRO' && !nota) return { ok: false, error: 'Con el concepto OTRO la nota es obligatoria' };
  // Si el nombre va mal escrito la fila queda huérfana: no aparece en ningún
  // cuadre y nadie se entera. Mejor rechazarla aquí.
  const co = await sb(env, `coordinadores?select=nombre,administrador&nombre=eq.${encodeURIComponent(coord)}&limit=1`);
  if (!co.length) return { ok: false, error: 'No existe el coordinador ' + coord };
  const fila = {
    coordinador: coord,
    administrador: String(body.admin || co[0].administrador || '').trim().toUpperCase(),
    semana,
    anio,
    valor_cobro: ajuValorConSigno(monto, efecto),
    tipo: 'AJUSTE',
    concepto,
    nota,
    registrado_por: String(body.usuario || '').trim(),
    fecha_registro: isoDate(new Date()),
    fecha_mov: fechaONull(body.fecha) || isoDate(new Date()),
  };
  const nueva = await sbInsertarDevolviendo(env, 'cobros_historicos', fila);
  return { ok: true, id: String((nueva && nueva.id) || ''), valor: fila.valor_cobro };
}

// ── Listado de ajustes ──
// No firma los enlaces del soporte aquí: cada firma es una llamada al storage
// y la lista podría tener decenas. Devuelve si HAY soporte, y la pantalla pide
// el enlace de a uno con ajusteSoporteVer cuando el usuario lo va a abrir.
async function accionGetAjustes(body, env) {
  const anio = parseInt(body.anio) || 0;
  const coord = String(body.coord || '').trim().toUpperCase();
  const concepto = String(body.concepto || '').trim().toUpperCase();
  let path = 'cobros_historicos?select=id,coordinador,administrador,semana,anio,valor_cobro,'
           + 'concepto,nota,soporte,soporte_nombre,registrado_por,fecha_registro,fecha_mov'
           + '&tipo=eq.AJUSTE&order=fecha_mov.desc,id.desc';
  if (anio) path += `&anio=eq.${anio}`;
  if (coord) path += `&coordinador=eq.${encodeURIComponent(coord)}`;
  if (concepto) path += `&concepto=eq.${encodeURIComponent(concepto)}`;
  const rows = await sbAll(env, path);
  const ajustes = rows.map((r) => {
    const v = Number(r.valor_cobro || 0);
    return {
      id: String(r.id == null ? '' : r.id),
      coord: String(r.coordinador || '').trim(),
      admin: String(r.administrador || '').trim(),
      sem: parseInt(r.semana) || 0,
      anio: parseInt(r.anio) || 0,
      // Al digitar se habla de monto + efecto, no de un valor con signo.
      monto: Math.abs(v),
      efecto: v < 0 ? 'SUBE' : 'BAJA',
      valor: v,
      concepto: String(r.concepto || '').trim(),
      nota: String(r.nota || '').trim(),
      tieneSoporte: !!String(r.soporte || '').trim(),
      soporteNombre: String(r.soporte_nombre || '').trim(),
      por: String(r.registrado_por || '').trim(),
      fecha: r.fecha_mov ? String(r.fecha_mov).slice(0, 10) : '',
      fReg: r.fecha_registro ? String(r.fecha_registro).slice(0, 10) : '',
    };
  });
  return { ok: true, ajustes };
}

async function accionEditarAjuste(body, env) {
  const id = body.id;
  if (id === undefined || id === null || id === '') return { ok: false, error: 'Falta id' };
  // Solo se tocan ajustes: así un error de id no puede alterar un cobro.
  const ex = await sb(env, `cobros_historicos?select=id,tipo&id=eq.${encodeURIComponent(id)}&limit=1`);
  if (!ex.length) return { ok: false, error: 'No existe ese movimiento' };
  if (String(ex[0].tipo || '') !== 'AJUSTE') return { ok: false, error: 'Ese movimiento no es un ajuste' };
  const cambios = {};
  if (body.concepto !== undefined) cambios.concepto = String(body.concepto || '').trim().toUpperCase();
  if (body.nota !== undefined) cambios.nota = String(body.nota || '').trim();
  if (body.semana !== undefined) {
    const s = parseInt(body.semana) || 0;
    if (s < 1 || s > 53) return { ok: false, error: 'La semana debe estar entre 1 y 53' };
    cambios.semana = s;
  }
  if (body.anio !== undefined) cambios.anio = parseInt(body.anio) || null;
  if (body.monto !== undefined) {
    const efecto = String(body.efecto || 'BAJA').trim().toUpperCase();
    if (AJU_EFECTOS.indexOf(efecto) < 0) return { ok: false, error: 'El efecto debe ser BAJA o SUBE' };
    const m = Math.abs(parseFloat(body.monto) || 0);
    if (!m) return { ok: false, error: 'El valor tiene que ser mayor a 0' };
    cambios.valor_cobro = ajuValorConSigno(m, efecto);
  }
  if (body.fecha !== undefined) cambios.fecha_mov = fechaONull(body.fecha);
  if (!Object.keys(cambios).length) return { ok: false, error: 'Nada que actualizar' };
  await sbWrite(env, 'PATCH', `cobros_historicos?id=eq.${encodeURIComponent(id)}`, cambios);
  return { ok: true };
}

async function accionEliminarAjuste(body, env) {
  const id = body.id;
  if (id === undefined || id === null || id === '') return { ok: false, error: 'Falta id' };
  const ex = await sb(env, `cobros_historicos?select=id,tipo,soporte&id=eq.${encodeURIComponent(id)}&limit=1`);
  if (!ex.length) return { ok: false, error: 'No existe ese movimiento' };
  if (String(ex[0].tipo || '') !== 'AJUSTE') return { ok: false, error: 'Ese movimiento no es un ajuste' };
  if (ex[0].soporte) {
    try { await storageFetch(env, 'DELETE', `object/${FAC_BUCKET}/${ex[0].soporte}`); } catch (e) { /* ya no estaba */ }
  }
  await sbWrite(env, 'DELETE', `cobros_historicos?id=eq.${encodeURIComponent(id)}`);
  return { ok: true };
}

// ── Soporte del ajuste (la factura o el recibo) ──
// Mismo bucket de facturación, carpeta aparte. El archivo no pasa por aquí:
// el navegador lo sube directo con un enlace firmado.
async function accio
