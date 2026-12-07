<template>
  <div>
    <JcLoader :load="load" />
    <AdminTemplate :page="page" :modulo="modulo">
      <div slot="body" class="service-report-page">
        <div class="service-report-shell">
          <section class="service-hero-card">
            <BasePageHeading title="Servicios contrato y ECA" icon="file" eyebrow="Reportes y control" description="Consulta facturas de contratos y ECA agrupadas por cliente, NIT y razón social." />

            <form class="service-toolbar" @submit.prevent="aplicarFiltrosFacturas">
              <label class="service-field service-field-search">
                <span>Buscar cliente</span>
                <input v-model.trim="searchTerm" type="text" placeholder="NIT, razón social, servicio o unidad del cliente..." />
              </label>

              <label class="service-field">
                <span>N.º de factura</span>
                <input v-model.trim="filters.numeroFactura" type="text" maxlength="40" placeholder="7066" />
              </label>
              <label class="service-field">
                <span>Importe de factura (Bs)</span>
                <input v-model.trim="filters.importeFactura" type="text" inputmode="decimal" maxlength="24" placeholder="4.621,00" title="Acepta formatos como 4621,00, 4.621,00 o 4,621.00" />
              </label>
              <label class="service-field">
                <span>M&aacute;ximo filas</span>
                <select v-model.number="filters.limite">
                  <option :value="50">50</option>
                  <option :value="100">100</option>
                  <option :value="200">200</option>
                  <option :value="500">500</option>
                </select>
              </label>

              <div class="service-toolbar-actions">
                <button
                  type="button"
                  class="service-btn service-btn-secondary"
                  :disabled="pdfLoading || load || !filteredClients.length"
                  @click="downloadContractReportPdf"
                >
                  <i class="fas fa-file-pdf"></i>
                  <span>{{ pdfLoading ? 'Generando...' : 'Exportar PDF' }}</span>
                </button>
                <button type="submit" class="service-btn service-btn-primary" :disabled="load">
                  <i class="fas fa-search"></i>
                  <span>Buscar</span>
                </button>
                <button type="button" class="service-btn service-btn-secondary" :disabled="load" @click="clearSearch">
                  <i class="fas fa-eraser"></i>
                  <span>Limpiar</span>
                </button>
              </div>
            </form>
            <p v-if="filtroFacturaError" class="service-save-block-reason" role="alert">{{ filtroFacturaError }}</p>

            <section class="treasury-report-card">
              <div class="treasury-report-heading">
                <div>
                  <p class="service-kicker">Tesorería y auditoría</p>
                  <h3>Cuentas por cobrar</h3>
                  <p>Emite un corte de facturas de contrato y ECA con retenciones, multas, pagos, vencimientos y QR de verificación.</p>
                </div>
                <span class="treasury-report-badge"><i class="fas fa-qrcode"></i> Corte verificable</span>
              </div>
              <form class="treasury-report-toolbar" @submit.prevent="generarReporteTesoreria">
                <label class="service-field">
                  <span>Desde · opcional</span>
                  <input v-model="tesoreriaFilters.fechaInicio" type="date" />
                </label>
                <label class="service-field">
                  <span>Hasta · opcional</span>
                  <input v-model="tesoreriaFilters.fechaFin" type="date" />
                </label>
                <label class="service-field">
                  <span>Estado de cobro</span>
                  <select v-model="tesoreriaFilters.estadoCobro">
                    <option value="TODOS">Todos los estados</option>
                    <option value="PENDIENTE">Pendientes</option>
                    <option value="PAGO_PARCIAL">Pagos parciales</option>
                    <option value="VENCIDO">Solo vencidos</option>
                    <option value="SIN_NOTA">Facturas sin nota</option>
                    <option value="SIN_RESPALDO">Notas sin respaldo documental</option>
                    <option value="NOTA_SIN_IMPORTE">Nota sin importe declarado</option>
                    <option value="NOTA_DIFIERE">Nota no coincide con factura</option>
                    <option value="CALCULO_DIFIERE">Neto guardado no coincide con cálculo</option>
                    <option value="INCONSISTENTE">Cobro inconsistente</option>
                    <option value="COBRADO">Cobrados</option>
                  </select>
                </label>
                <label class="service-field">
                  <span>Servicio</span>
                  <select v-model="tesoreriaFilters.tipoServicio">
                    <option value="TODOS">Contrato y ECA</option>
                    <option value="CONTRATO">Solo contrato</option>
                    <option value="ECA">Solo ECA</option>
                  </select>
                </label>
                <button type="submit" class="service-btn service-btn-primary treasury-report-button" :disabled="tesoreriaLoading">
                  <i :class="tesoreriaLoading ? 'fas fa-spinner fa-spin' : 'fas fa-file-invoice-dollar'"></i>
                  <span>{{ tesoreriaLoading ? 'Preparando corte...' : 'Generar PDF + QR' }}</span>
                </button>
              </form>
              <p class="treasury-report-help">Por defecto incluye todos los clientes, todo el historial y servicios contrato + ECA. Las fechas son opcionales. El corte resume saldos, vencimientos, multas, retenciones y alertas por cliente/NIT/unidad; suma las notas de cada factura para conciliarlas contra el total. También se aplican los filtros de búsqueda superiores.</p>
              <div v-if="tesoreriaError" class="treasury-report-error" role="alert">{{ tesoreriaError }}</div>
              <div v-if="tesoreriaLastReport" class="treasury-report-result">
                <div>
                  <strong>Corte {{ tesoreriaLastReport.codigo }}</strong>
                  <span>{{ tesoreriaLastReport.reporte.resumen.clientes }} clientes · {{ tesoreriaLastReport.reporte.resumen.facturas }} facturas · Pendiente {{ formatCurrency(tesoreriaLastReport.reporte.resumen.saldoPendiente) }} · Vencido {{ formatCurrency(tesoreriaLastReport.reporte.resumen.saldoVencido) }} · Para revisar {{ tesoreriaLastReport.reporte.resumen.facturasParaRevisar }}</span>
                </div>
                <a :href="tesoreriaLastReport.verificationUrl" target="_blank" rel="noopener">Abrir verificación en SAFE</a>
              </div>
            </section>

            <section v-if="error" class="service-error-card">
              <h3>No se pudo cargar el reporte</h3>
              <p>{{ error }}</p>
            </section>

            <template v-else>
              <div class="service-summary-grid">
                <article class="service-summary-card">
                  <span>Empresas</span>
                  <strong>{{ summary.cantidadClientes }}</strong>
                </article>
                <article class="service-summary-card">
                  <span>Facturas</span>
                  <strong>{{ summary.cantidadVentas }}</strong>
                </article>
                <article class="service-summary-card">
                  <span>Detalles</span>
                  <strong>{{ summary.cantidadDetalles }}</strong>
                </article>
                <article class="service-summary-card">
                  <span>Cantidad</span>
                  <strong>{{ formatNumber(summary.totalCantidad) }}</strong>
                </article>
                <article class="service-summary-card service-summary-card-money">
                  <span>Total</span>
                  <strong>{{ formatCurrency(summary.totalMonto) }}</strong>
                </article>
              </div>

              <section class="service-table-card">
                <div class="service-table-head">
                  <div>
                    <h3>Clientes agrupados</h3>
                    <p>{{ filteredClients.length }} resultado(s) visibles</p>
                  </div>
                </div>

                <div v-if="!filteredClients.length" class="service-empty-state">
                  <h3>Sin resultados</h3>
                  <p>No encontramos facturas de contratos o ECA para los criterios buscados.</p>
                </div>

                <div v-else class="service-table-wrap">
                  <table class="service-table">
                    <thead>
                      <tr>
                        <th>Empresa / NIT</th>
                        <th>Servicios</th>
                        <th>Total</th>
                        <th>Cantidad</th>
                        <th>Facturas</th>
                        <th>Detalles</th>
                        <th>&Uacute;ltima venta</th>
                        <th>Acciones</th>
                      </tr>
                    </thead>
                    <tbody>
                      <template v-for="item in filteredClients">
                      <tr :key="`empresa-${companyKey(item)}`">
                        <td>
                          <button type="button" class="service-name-cell service-name-button" @click="toggleCompany(item)">
                            <strong><span class="company-toggle">{{ isCompanyExpanded(item) ? '−' : '+' }}</span>{{ item.razonSocial || 'Sin raz&oacute;n social' }}</strong>
                            <small>{{ (item.subgrupos || []).length }} subgrupo(s) &middot; {{ item.cantidadVentas }} factura(s)</small>
                            <small>{{ retentionLabel(item.retencionPorcentaje) }}</small>
                          </button>
                        </td>
                        <td>
                          <span class="contract-service-list">{{ item.servicioMuestra || '-' }}</span>
                        </td>
                        <td class="service-amount">{{ formatCurrency(item.totalMonto) }}</td>
                        <td>{{ formatNumber(item.totalCantidad) }}</td>
                        <td>{{ item.cantidadVentas }}</td>
                        <td>{{ item.cantidadDetalles }}</td>
                        <td>{{ formatDateTime(item.ultimaFecha) }}</td>
                        <td class="service-company-actions">
                          <button type="button" class="service-btn service-btn-secondary service-btn-inline" @click="openClientModal(item)">
                            <i class="fas fa-eye"></i><span>Facturas</span>
                          </button>
                          <button
                            type="button"
                            class="service-btn service-btn-secondary service-btn-inline"
                            :disabled="pdfLoading"
                            @click="downloadSingleCompanyPdf(item)"
                          >
                            <i class="fas fa-file-pdf"></i>
                            <span>{{ pdfLoading ? 'Generando...' : 'PDF empresa' }}</span>
                          </button>
                        </td>
                      </tr>
                      <tr v-if="isCompanyExpanded(item)" :key="`subgrupos-${companyKey(item)}`" class="service-subgroups-row">
                        <td colspan="8">
                          <div class="service-subgroups-wrap">
                            <div class="service-subgroups-title">Desglose por NIT{{ grupoClienteTieneFactor(item) ? ' y unidad del cliente' : '' }}</div>
                            <table class="service-subgroups-table">
                              <thead>
                                <tr>
                                  <th>NIT</th>
                                  <th v-if="grupoClienteTieneFactor(item)">Unidad / oficina</th>
                                  <th>Servicios</th>
                                  <th>Total</th>
                                  <th>Cantidad</th>
                                  <th>Facturas</th>
                                  <th>Detalles</th>
                                  <th>&Uacute;ltima factura</th>
                                  <th>Acci&oacute;n</th>
                                </tr>
                              </thead>
                              <tbody>
                                <tr v-for="subgrupo in item.subgrupos || []" :key="`${companyKey(item)}-${subgrupo.nit}-${subgrupo.empresaCodigoCliente || 'SIN-UNIDAD'}`">
                                  <td><strong>{{ subgrupo.nit }}</strong></td>
                                  <td v-if="grupoClienteTieneFactor(item)">
                                    <strong>{{ subgrupo.empresaCodigoCliente ? unidadClienteLabel(subgrupo.empresaCodigoCliente) : 'Sin unidad asignada' }}</strong>
                                    <small v-if="subgrupo.empresaCodigoCliente">{{ subgrupo.empresaCodigoCliente }}</small>
                                  </td>
                                  <td>{{ subgrupo.servicioMuestra || '-' }}</td>
                                  <td class="service-amount">{{ formatCurrency(subgrupo.totalMonto) }}</td>
                                  <td>{{ formatNumber(subgrupo.totalCantidad) }}</td>
                                  <td>{{ subgrupo.cantidadVentas }}</td>
                                  <td>{{ subgrupo.cantidadDetalles }}</td>
                                  <td>{{ formatDateTime(subgrupo.ultimaFecha) }}</td>
                                  <td>
                                    <button type="button" class="service-btn service-btn-secondary service-btn-inline" @click="openClientModal(item, subgrupo.nit, subgrupo.empresaCodigoCliente || '__SIN_UNIDAD__')">
                                      Ver facturas
                                    </button>
                                  </td>
                                </tr>
                              </tbody>
                            </table>
                          </div>
                        </td>
                      </tr>
                      </template>
                    </tbody>
                  </table>
                </div>
              </section>

              <div v-if="activeClient" ref="detalleFacturasBackdrop" class="service-modal-backdrop" @click.self="closeClientModal">
                <section class="service-modal-card service-invoice-modal" role="dialog" aria-modal="true" aria-labelledby="service-invoice-modal-title">
                  <header class="service-table-head service-invoice-modal-head">
                    <div>
                      <h3 id="service-invoice-modal-title">{{ activeClient.razonSocial || 'Sin razón social' }}<small v-if="activeClient.empresaCodigoCliente"> · {{ unidadClienteLabel(activeClient.empresaCodigoCliente) }}</small></h3>
                      <p>NIT: {{ formatClientNit(activeClient) }} &middot; {{ detailLoading ? activeClient.cantidadVentas : activeInvoices.length }} factura(s) de contratos y ECA.</p>
                    </div>
                    <button type="button" class="service-btn service-btn-secondary" @click="closeClientModal">
                      Cerrar
                    </button>
                  </header>

                  <div class="service-invoice-modal-body">
                    <p v-if="activeClientHasEcaInvoices" class="service-cobro-hint">
                      Las facturas ECA usan el mismo flujo de notas, retención, pagos parciales y documento con imputación que las facturas de contrato.
                    </p>
                    <p v-if="activeClientHasManagedInvoices && !puedeGestionarNotasYCobros" class="service-cobro-hint">
                      Se requiere permiso para gestionar retenciones, notas, pagos y documentos de cobro.
                    </p>
                    <section v-if="activeClientHasManagedInvoices" class="service-retention-panel">
                      <div>
                        <strong>Retención de garantía</strong>
                        <small>El porcentaje se aplica al total facturado y queda fijado al registrar el primer pago. Usa 0% si no corresponde.</small>
                      </div>
                      <label class="service-field service-retention-input">
                        <span>Porcentaje</span>
                        <input v-model.trim="retencionForm.porcentaje" type="number" min="0" max="100" step="0.01" placeholder="0" :disabled="!puedeGestionarNotasYCobros || detailLoading || retencionSaving" />
                      </label>
                      <button type="button" class="service-btn service-btn-secondary" :disabled="!puedeGestionarNotasYCobros || detailLoading || retencionSaving || retencionForm.porcentaje === ''" @click="guardarRetencionCliente">
                        {{ retencionSaving ? 'Guardando...' : 'Guardar retención' }}
                      </button>
                    </section>

                    <section v-if="activeClientHasManagedInvoices && !detailLoading && activeClient.garantiasAnuales" class="service-retention-panel">
                      <div>
                        <strong>Garantía acumulada</strong>
                        <small>Retenciones de facturas cobradas de todos los NIT y unidades de esta empresa.</small>
                      </div>
                      <label class="service-field service-retention-input">
                        <span>Gestión de la factura</span>
                        <select v-model.number="gestionGarantias">
                          <option v-for="gestion in gestionesGarantias" :key="gestion" :value="gestion">{{ gestion }}</option>
                        </select>
                      </label>
                      <div class="service-guarantee-amount">
                        <strong>{{ formatCurrency(garantiaAnualSeleccionada.importeRetenido) }}</strong>
                        <small>{{ garantiaAnualSeleccionada.cantidadFacturas }} {{ garantiaAnualSeleccionada.cantidadFacturas === 1 ? 'factura' : 'facturas' }} con garantía</small>
                      </div>
                    </section>

                    <div v-if="activeClientHasManagedInvoices" class="service-collection-summary">
                      <article><span>Total facturado</span><strong>{{ formatCurrency(activeClientCollectionSummary.totalFactura) }}</strong></article>
                      <article><span>Retención de las facturas</span><strong>{{ formatCurrency(activeClientCollectionSummary.importeRetencion) }}</strong></article>
                      <article><span>Multas</span><strong>{{ formatCurrency(activeClientCollectionSummary.importeMultas) }}</strong></article>
                      <article><span>A cobrar sin retención</span><strong>{{ formatCurrency(activeClientCollectionSummary.totalSinRetencion) }}</strong></article>
                      <article><span>A cobrar con retención</span><strong>{{ formatCurrency(activeClientCollectionSummary.totalConRetencion) }}</strong></article>
                      <article><span>Importe pagado</span><strong>{{ formatCurrency(activeClientCollectionSummary.importePagado) }}</strong></article>
                      <article class="service-collection-total"><span>Saldo pendiente</span><strong>{{ formatCurrency(activeClientCollectionSummary.saldoPendiente) }}</strong></article>
                    </div>

                    <p v-if="detailLoading" class="service-invoice-empty" role="status">Cargando facturas del cliente…</p>
                    <p v-else-if="!activeInvoiceCards.length" class="service-invoice-empty" role="status">No hay facturas de contratos o ECA para este cliente con los filtros actuales.</p>
                    <ul v-else class="service-invoice-list" aria-label="Facturas de contratos y ECA">
                      <li v-for="{ invoice, importes, pagos, pagado, saldo, cobrada, editarNotas, bloqueoCobro } in activeInvoiceCards" :key="invoice.key" class="service-invoice-card">
                        <header class="service-invoice-heading">
                          <div>
                            <h4>Factura {{ invoice.numeroFactura || 'sin número' }}</h4>
                            <div class="service-invoice-reference">
                              <span :class="['service-service-type', invoice.tipoServicio === 'MIXTO' ? 'is-mixed' : invoice.tieneEca ? 'is-eca' : 'is-contract']">{{ invoice.tipoServicio === 'MIXTO' ? 'Contrato + ECA' : invoice.tieneEca ? 'ECA' : 'Contrato' }}</span>
                              <span v-if="invoice.codigoOrden || invoice.codigoSeguimiento">{{ invoice.codigoOrden || invoice.codigoSeguimiento }}</span>
                              <span v-if="invoice.nit">{{ invoice.nit === 'SIN NIT' ? 'Sin NIT' : 'NIT ' + invoice.nit }}</span>
                              <span v-if="activeClientTieneFactor">{{ invoice.empresaCodigoCliente ? unidadClienteLabel(invoice.empresaCodigoCliente) : 'Sin unidad asignada' }}</span>
                            </div>
                          </div>
                          <div class="service-invoice-status">
                            <template v-if="invoice.tieneContrato || invoice.tieneEca">
                              <span :class="['service-note-status', claseEstadoCobro(invoice)]">{{ estadoCobroVisible(invoice) }}</span>
                              <small v-if="invoice.contratoCobro.cobradoAt">{{ formatDateTime(invoice.contratoCobro.cobradoAt) }}</small>
                            </template>
                            <span v-else class="service-note-status service-note-status-empty">Revisar tipo de servicio</span>
                          </div>
                          <p v-if="invoice.detalles.length || invoice.servicios.length" class="service-invoice-detail">{{ invoice.detalles.join(' · ') || invoice.servicios.join(' · ') }}</p>
                        </header>

                        <div v-if="invoice.tieneContrato || invoice.tieneEca" class="service-invoice-body">
                          <section class="service-invoice-panel">
                            <h5>Cálculo del cobro</h5>
                            <dl class="service-invoice-amounts service-invoice-calculation">
                              <div><dt>Total factura</dt><dd>{{ formatCurrency(importes.totalFactura) }}</dd></div>
                              <div class="service-invoice-deduction">
                                <dt>Multa <small>Se descuenta</small></dt>
                                <dd>{{ importes.importeMulta > 0 ? '− ' + formatCurrency(importes.importeMulta) : formatCurrency(0) }}</dd>
                              </div>
                              <div class="service-invoice-subtotal"><dt>Subtotal después de multa</dt><dd>{{ formatCurrency(importes.totalSinRetencion) }}</dd></div>
                              <div class="service-invoice-deduction">
                                <dt>Retención de garantía <small>{{ formatPercent(importes.retencionPorcentaje) }} del total facturado</small></dt>
                                <dd>{{ importes.importeRetencion > 0 ? '− ' + formatCurrency(importes.importeRetencion) : formatCurrency(0) }}</dd>
                              </div>
                              <div class="service-invoice-net"><dt>Importe neto a cobrar</dt><dd>{{ formatCurrency(importes.totalConRetencion) }}</dd></div>
                            </dl>
                          </section>

                          <section class="service-invoice-panel">
                            <div class="service-invoice-panel-head">
                              <h5>Notas de cobranza</h5>
                              <button
                                v-if="editarNotas"
                                type="button"
                                class="service-btn service-btn-secondary service-invoice-small-button"
                                :disabled="notaGuardandoVentaId !== null"
                                @click="openNotaFacturaModal(invoice)"
                              >
                                <i class="fas fa-plus" aria-hidden="true"></i> Nueva nota
                              </button>
                            </div>
                            <p v-if="!invoice.notasFactura.length" class="service-invoice-empty-note">Sin notas</p>
                            <div v-for="nota in invoice.notasFactura" :key="nota.id" class="service-invoice-note">
                              <div class="service-invoice-note-heading">
                                <strong>{{ nota.numero ? 'Nota ' + nota.numero : 'Nota sin número' }}</strong>
                                <strong v-if="nota.importe != null">{{ formatCurrency(nota.importe) }}</strong>
                              </div>
                              <small v-if="nota.fecha">{{ formatNoteDate(nota.fecha) }} · Vence {{ formatNoteDate(fechaLimitePagoNota(nota)) }}</small>
                              <small v-if="nota.multaImporte != null">Multa {{ formatCurrency(nota.multaImporte) }}</small>
                              <div class="service-invoice-note-actions">
                                <button v-if="nota.documentos.length" type="button" class="service-note-link service-note-viewer-button" @click="abrirDocumentosNota(invoice, nota)">
                                  <i class="fas fa-file-alt" aria-hidden="true"></i> Ver documentos ({{ nota.documentos.length }})
                                </button>
                                <template v-if="editarNotas">
                                  <button type="button" class="service-btn service-btn-secondary service-invoice-small-button" :disabled="notaGuardandoVentaId !== null" @click="openNotaFacturaModal(invoice, nota)">Editar</button>
                                  <button type="button" class="service-btn service-btn-secondary service-invoice-small-button service-note-delete" :disabled="notaGuardandoVentaId !== null" @click="eliminarNotaFactura(invoice, nota)">Eliminar</button>
                                </template>
                              </div>
                            </div>
                          </section>

                          <section class="service-invoice-panel service-invoice-settlement">
                            <h5>Pagos</h5>
                            <dl class="service-invoice-payment-values">
                              <div><dt>Total pagado</dt><dd>{{ pagado === null ? formatCurrency(0) : formatCurrency(pagado) }}</dd></div>
                              <div :class="{ 'is-settled': saldo === 0 }"><dt>Saldo por cobrar</dt><dd>{{ formatCurrency(saldo) }}</dd></div>
                            </dl>
                            <p v-if="cobrada && !invoice.contratoCobro.numeroDocumento" class="service-invoice-next-step">
                              <strong>Cobro completo.</strong> Falta registrar el documento con imputación.
                            </p>
                            <p v-else-if="!cobrada" class="service-invoice-payment-hint">
                              Puedes registrar pagos parciales; el saldo baja hasta completar el importe neto.
                            </p>
                            <dl v-if="cobrada && invoice.contratoCobro.numeroDocumento" class="service-cobro-documento">
                              <dt>Documento con imputación</dt>
                              <dd>
                                <strong>{{ invoice.contratoCobro.numeroDocumento }}</strong>
                                <small v-if="invoice.contratoCobro.fechaDocumento">{{ formatNoteDate(invoice.contratoCobro.fechaDocumento) }}</small>
                              </dd>
                            </dl>
                            <div class="service-invoice-actions">
                              <template v-if="cobrada">
                                <button
                                  v-if="puedeGestionarNotasYCobros && invoice.ventaId"
                                  type="button"
                                  class="service-btn service-btn-inline"
                                  :class="invoice.contratoCobro.numeroDocumento ? 'service-btn-secondary' : 'service-btn-primary'"
                                  @click="abrirDocumentoCobro(invoice)"
                                >
                                  <i :class="invoice.contratoCobro.numeroDocumento ? 'fas fa-pen' : 'fas fa-file-alt'" aria-hidden="true"></i>
                                  {{ invoice.contratoCobro.numeroDocumento ? 'Editar documento' : 'Registrar documento con imputación' }}
                                </button>
                              </template>
                              <button
                                v-else
                                type="button"
                                class="service-btn service-btn-primary service-btn-inline"
                                :disabled="!!bloqueoCobro || cobrandoConformeVentaId === invoice.ventaId"
                                :title="bloqueoCobro"
                                @click="openPagoFacturaModal(invoice)"
                              >
                                <i class="fas fa-check" aria-hidden="true"></i> Registrar pago
                              </button>
                              <button v-if="pagos.length || cobrada" type="button" class="service-btn service-btn-secondary service-btn-inline" @click="openPagoFacturaModal(invoice)">
                                Ver pagos{{ pagos.length ? ' (' + pagos.length + ')' : '' }}
                              </button>
                            </div>
                            <small v-if="editarNotas && invoice.notasFactura.length && bloqueoCobro" class="service-cobro-hint">{{ bloqueoCobro }}</small>
                          </section>
                        </div>
                      </li>
                    </ul>
                  </div>
                </section>
              </div>

              <div v-if="notaFacturaModal" class="service-modal-backdrop service-note-backdrop" @click.self="closeNotaFacturaModal">
                <form class="service-modal-card service-note-modal-card" @submit.prevent="uploadNotaFactura">
                  <div class="service-table-head">
                    <div>
                      <h3>{{ notaFacturaEditada ? 'Editar nota de cobranza' : 'Nueva nota de cobranza' }}</h3>
                      <p>Factura {{ notaFacturaModal.numeroFactura || 'sin n&uacute;mero' }} · Total facturado {{ formatCurrency(notaFacturaModal.totalFactura) }}</p>
                    </div>
                    <button type="button" class="service-btn service-btn-secondary service-btn-inline" :disabled="notaGuardandoVentaId !== null" @click="closeNotaFacturaModal">Cerrar</button>
                  </div>

                  <label v-if="unidadClienteOpcionesModal.length" class="service-note-field">
                    <span>Factor de agrupación / unidad del cliente</span>
                    <select v-model="notaFacturaForm.empresaCodigoCliente">
                      <option value="">Sin unidad asignada</option>
                      <optgroup v-for="grupo in unidadClienteOpcionesModal" :key="grupo.grupo" :label="grupo.grupo">
                        <option v-for="unidad in grupo.unidades" :key="unidad.codigo" :value="unidad.codigo">{{ unidad.nombre }} · {{ unidad.codigo }}</option>
                      </optgroup>
                    </select>
                    <small>Este código organiza el reporte; no modifica la razón social ni el NIT de la factura.</small>
                  </label>
                  <div class="service-note-fields-row">
                    <label class="service-note-field">
                      <span>Número de nota</span>
                      <input v-model.trim="notaFacturaForm.numeroNota" type="text" maxlength="80" required />
                    </label>
                    <label class="service-note-field">
                      <span>Fecha de la nota</span>
                      <input v-model="notaFacturaForm.fechaNota" type="date" required />
                      <small v-if="notaFechaLimitePago">Fecha límite de pago: {{ formatNoteDate(notaFechaLimitePago) }}</small>
                    </label>
                  </div>
                  <label class="service-note-field">
                    <span>Documentos de respaldo (PDF o Word; puedes elegir varios)</span>
                    <input type="file" accept="application/pdf,.pdf,application/msword,.doc,application/vnd.openxmlformats-officedocument.wordprocessingml.document,.docx" multiple :required="!notaFacturaEditada || !notaFacturaEditada.documentos.length" @change="handleNotaFacturaFiles($event)" />
                    <small v-if="notaFacturaForm.archivosNota.length">{{ notaFacturaForm.archivosNota.length }} documento(s) nuevo(s): {{ notaFacturaArchivosSeleccionados }}</small>
                    <small v-else-if="notaFacturaEditada && notaFacturaEditada.documentos.length">Puedes conservar los documentos actuales o agregar otros.</small>
                  </label>
                  <div v-if="notaFacturaEditada && notaFacturaEditada.documentos.length" class="service-note-current-documents">
                    <strong>Documentos ya cargados</strong>
                    <button v-for="(documento, documentoIndex) in notaFacturaEditada.documentos" :key="`${documento.path || documento.nombre}-${documentoIndex}`" type="button" class="service-note-link service-note-viewer-button" @click="abrirDocumentosNota(notaFacturaModal, notaFacturaEditada, documentoIndex)">
                      <i :class="notaFacturaIcon(documento)"></i> {{ documento.nombre || `Documento ${documentoIndex + 1}` }}
                    </button>
                    <small>Los documentos nuevos se agregarán a esta nota.</small>
                  </div>
                  <div class="service-note-fields-row">
                    <label class="service-note-field">
                      <span>Importe de la nota (Bs)</span>
                      <input v-model.trim="notaFacturaForm.importeNota" type="text" inputmode="decimal" required />
                    </label>
                    <label class="service-note-field">
                      <span>Multa (Bs) · opcional</span>
                      <input v-model.trim="notaFacturaForm.importeMulta" type="text" inputmode="decimal" placeholder="Dejar vacío si no hay multa" />
                    </label>
                  </div>
                  <div class="service-note-comparison" :class="{ 'is-mismatch': notaCalculoCobro.totalConRetencion < 0 }">
                    <strong>Sin retención {{ formatCurrency(notaCalculoCobro.totalSinRetencion) }} · Con retención {{ formatCurrency(notaCalculoCobro.totalConRetencion) }}</strong>
                    <span>Garantía del {{ formatPercent(notaCalculoCobro.retencionPorcentaje) }} sobre la factura de {{ formatCurrency(notaCalculoCobro.totalFactura) }} = {{ formatCurrency(notaCalculoCobro.importeRetencion) }}.</span>
                    <span v-if="notaCalculoCobro.totalConRetencion < 0">Las multas y la retención superan el total de la factura.</span>
                  </div>
                  <p v-if="notaFacturaError" class="service-save-block-reason" role="alert">{{ notaFacturaError }}</p>
                  <div class="service-note-modal-actions">
                    <button type="button" class="service-btn service-btn-secondary" :disabled="notaGuardandoVentaId !== null" @click="closeNotaFacturaModal">Cancelar</button>
                    <small v-if="notaGuardarBloqueo" class="service-save-block-reason">{{ notaGuardarBloqueo }}</small>
                    <button type="submit" class="service-btn service-btn-primary" :disabled="notaGuardandoVentaId !== null || !notaFacturaPuedeGuardarse">
                      <i class="fas fa-save"></i>{{ notaGuardandoVentaId !== null ? 'Guardando...' : 'Guardar nota' }}
                    </button>
                  </div>
                </form>
              </div>
              <div v-if="pagoFacturaModal" class="service-modal-backdrop service-note-backdrop" @click.self="closePagoFacturaModal">
                <form class="service-modal-card service-note-modal-card" @submit.prevent="cobrarConforme">
                  <div class="service-table-head">
                    <div>
                      <h3>Pagos de la factura {{ pagoFacturaModal.numeroFactura || 'sin número' }}</h3>
                      <p>{{ estadoCobroVisible(pagoFacturaModal) }}</p>
                      <p v-if="fechaLimitePagoFactura(pagoFacturaModal)">Primer vencimiento {{ formatNoteDate(fechaLimitePagoFactura(pagoFacturaModal)) }}</p>
                    </div>
                    <button type="button" class="service-btn service-btn-secondary service-btn-inline" :disabled="cobrandoConformeVentaId !== null" @click="closePagoFacturaModal">Cerrar</button>
                  </div>
                  <div class="service-payment-summary">
                    <div><span>Total a cobrar</span><strong>{{ formatCurrency(pagoTotalEsperado) }}</strong></div>
                    <div><span>Pagado</span><strong>{{ formatCurrency(importePagadoFactura(pagoFacturaModal) || 0) }}</strong></div>
                    <div><span>Saldo pendiente</span><strong>{{ formatCurrency(pagoSaldoPendiente) }}</strong></div>
                  </div>
                  <div v-if="notasDelPagoConDocumentos.length" class="service-payment-documents">
                    <strong>Documentos de cobranza</strong>
                    <button v-for="nota in notasDelPagoConDocumentos" :key="nota.id" type="button" class="service-note-link service-note-viewer-button" @click="abrirDocumentosNota(pagoFacturaModal, nota)">
                      <i class="fas fa-file-alt"></i> {{ nota.numero ? 'Nota ' + nota.numero : 'Nota sin número' }} ({{ nota.documentos.length }})
                    </button>
                  </div>
                  <div v-if="pagosFactura(pagoFacturaModal).length" class="service-table-wrap">
                    <table class="service-table service-payment-table">
                      <thead>
                        <tr><th>N.º de documento sin imputación</th><th>Fecha de pago</th><th>Importe</th></tr>
                      </thead>
                      <tbody>
                        <tr v-for="(pago, indice) in pagosFactura(pagoFacturaModal)" :key="pago.numeroPago || indice">
                          <td>{{ pago.numeroPago || '-' }}</td>
                          <td>{{ formatNoteDate(pago.fechaPago) }}</td>
                          <td class="service-amount">{{ formatCurrency(pago.importePagado) }}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                  <p v-else class="service-cobro-hint">Sin pagos individuales registrados.</p>
                  <template v-if="puedeCobrarConforme(pagoFacturaModal)">
                    <div class="service-note-fields-row">
                      <label class="service-note-field">
                        <span>Número de documento sin imputación</span>
                        <input v-model.trim="pagoFacturaForm.numeroPago" type="text" maxlength="80" required />
                      </label>
                      <label class="service-note-field">
                        <span>Fecha de pago</span>
                        <input v-model="pagoFacturaForm.fechaPago" type="date" required />
                      </label>
                    </div>
                    <label class="service-note-field">
                      <span>Importe de este pago (Bs)</span>
                      <input v-model.trim="pagoFacturaForm.importePagado" type="text" inputmode="decimal" required />
                    </label>
                    <div v-if="pagoAConfirmar.importe !== null" class="service-note-comparison" :class="{ 'is-match': pagoAConfirmar.coincide, 'is-mismatch': pagoAConfirmar.diferencia < 0 }">
                      <strong v-if="pagoAConfirmar.diferencia < 0">El importe supera el saldo pendiente.</strong>
                      <strong v-else-if="pagoAConfirmar.coincide">Este pago completa el total de la factura.</strong>
                      <strong v-else>Saldo después de este pago {{ formatCurrency(pagoAConfirmar.diferencia) }}</strong>
                    </div>
                  </template>
                  <p v-if="pagoFacturaError" class="service-save-block-reason" role="alert">{{ pagoFacturaError }}</p>
                  <div v-if="puedeCobrarConforme(pagoFacturaModal)" class="service-note-modal-actions">
                    <button type="button" class="service-btn service-btn-secondary" :disabled="cobrandoConformeVentaId !== null" @click="closePagoFacturaModal">Cancelar</button>
                    <small v-if="pagoConfirmacionBloqueo" class="service-save-block-reason">{{ pagoConfirmacionBloqueo }}</small>
                    <button type="submit" class="service-btn service-btn-primary" :disabled="cobrandoConformeVentaId !== null || !!pagoConfirmacionBloqueo">
                      {{ cobrandoConformeVentaId !== null ? 'Guardando...' : (pagoAConfirmar.coincide ? 'Cobrar conforme' : 'Guardar pago') }}
                    </button>
                  </div>
                </form>
              </div>
              <div v-if="documentoCobroModal" class="service-modal-backdrop service-note-backdrop" @click.self="cerrarDocumentoCobro">
                <form class="service-modal-card service-note-modal-card" role="dialog" aria-modal="true" aria-labelledby="service-collection-document-title" @submit.prevent="guardarDocumentoCobro">
                  <div class="service-table-head">
                    <div>
                      <h3 id="service-collection-document-title">Documento con imputación</h3>
                      <p>Factura {{ documentoCobroModal.numeroFactura || 'sin número' }}</p>
                    </div>
                    <button type="button" class="service-btn service-btn-secondary service-btn-inline" :disabled="documentoCobroGuardando" @click="cerrarDocumentoCobro">Cerrar</button>
                  </div>
                  <div class="service-note-fields-row">
                    <label class="service-note-field">
                      <span>Número de documento</span>
                      <input v-model.trim="documentoCobroForm.numeroDocumento" type="text" maxlength="80" :disabled="documentoCobroGuardando" required />
                    </label>
                    <label class="service-note-field">
                      <span>Fecha del documento (opcional)</span>
                      <input v-model="documentoCobroForm.fechaDocumento" type="date" :disabled="documentoCobroGuardando" />
                    </label>
                  </div>
                  <p v-if="documentoCobroError" class="service-save-block-reason" role="alert">{{ documentoCobroError }}</p>
                  <div class="service-note-modal-actions">
                    <button type="button" class="service-btn service-btn-secondary" :disabled="documentoCobroGuardando" @click="cerrarDocumentoCobro">Cancelar</button>
                    <button type="submit" class="service-btn service-btn-primary" :disabled="documentoCobroGuardando || !documentoCobroForm.numeroDocumento">
                      {{ documentoCobroGuardando ? 'Guardando...' : 'Guardar documento' }}
                    </button>
                  </div>
                </form>
              </div>
              <div v-if="documentosNotaModal" class="service-modal-backdrop service-document-backdrop" @click.self="closeDocumentosNota">
                <section class="service-modal-card service-document-modal" role="dialog" aria-modal="true" aria-labelledby="service-document-title">
                  <div class="service-table-head">
                    <div>
                      <h3 id="service-document-title">Documentos de la nota {{ documentosNotaModal.nota.numero || 'sin número' }}</h3>
                      <p>Factura {{ documentosNotaModal.numeroFactura || 'sin número' }}</p>
                    </div>
                    <button type="button" class="service-btn service-btn-secondary service-btn-inline" @click="closeDocumentosNota">Cerrar</button>
                  </div>
                  <nav class="service-document-list" aria-label="Documentos adjuntos">
                    <button
                      v-for="(documento, indice) in documentosNotaModal.nota.documentos"
                      :key="indice"
                      type="button"
                      :aria-pressed="documentoIndice === indice"
                      class="service-btn service-btn-secondary service-btn-inline"
                      @click="seleccionarDocumentoNota(indice)"
                    >
                      <i :class="notaFacturaIcon(documento)"></i> {{ documento.nombre || `Documento ${indice + 1}` }}
                    </button>
                  </nav>
                  <iframe v-if="documentoVistaUrl" :src="documentoVistaUrl" :title="documentoNotaActivo.nombre || 'Vista previa del documento'" class="service-document-frame"></iframe>
                  <p v-else-if="documentoCargando" role="status">Cargando documento...</p>
                  <p v-if="documentoError" class="service-save-block-reason" role="alert">{{ documentoError }}</p>
                  <button type="button" class="service-btn service-btn-secondary service-btn-inline" :disabled="documentoDescargando" @click="descargarDocumentoNota">
                    <i class="fas fa-download"></i> {{ documentoDescargando ? 'Descargando...' : 'Descargar original' }}
                  </button>
                </section>
              </div>
            </template>
          </section>
        </div>
      </div>
    </AdminTemplate>
  </div>
</template>

<script>
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { saveAs } from 'file-saver';
import { BarcodeFormat, EncodeHintType, QRCodeWriter } from '@zxing/library';
import { contratoUnidadesCliente } from '~/utils/contratoUnidadesCliente';

export default {
  data() {
    return {
      load: false,
      error: '',
      modulo: 'Kardex',
      page: 'Servicios contrato y ECA',
      searchTerm: '',
      expandedCompanies: {},
      filters: { limite: 200, numeroFactura: '', importeFactura: '' },
      filtrosReporteAplicados: { limite: 200, numeroFactura: '', importeFactura: null },
      filtroFacturaError: '',
      pdfLoading: false,
      tesoreriaLoading: false,
      tesoreriaError: '',
      tesoreriaLastReport: null,
      tesoreriaFilters: {
        fechaInicio: '',
        fechaFin: '',
        estadoCobro: 'TODOS',
        tipoServicio: 'TODOS'
      },
      pdfAssetCache: {},
      activeClient: null,
      detailLoading: false,
      gestionGarantias: null,
      notaFacturaModal: null,
      notaFacturaEditada: null,
      notaFacturaError: '',
      unidadClienteOpciones: contratoUnidadesCliente,
      notaFacturaForm: {
        archivosNota: [],
        numeroNota: '',
        importeNota: '',
        fechaNota: '',
        importeMulta: '',
        empresaCodigoCliente: ''
      },
      pagoFacturaModal: null,
      pagoFacturaError: '',
      pagoFacturaForm: { numeroPago: '', fechaPago: '', importePagado: '' },
      documentoCobroModal: null,
      documentoCobroForm: { numeroDocumento: '', fechaDocumento: '' },
      documentoCobroGuardando: false,
      documentoCobroError: '',
      documentosNotaModal: null,
      documentoIndice: 0,
      documentoSolicitud: 0,
      documentoCargando: false,
      documentoDescargando: false,
      documentoError: '',
      documentoVistaUrl: '',
      retencionForm: { porcentaje: '0' },
      retencionSaving: false,
      cobrandoConformeVentaId: null,
      notaGuardandoVentaId: null,
      report: {
        resumen: {
          cantidadClientes: 0,
          cantidadVentas: 0,
          cantidadDetalles: 0,
          totalCantidad: 0,
          totalMonto: 0
        },
        clientes: []
      }
    };
  },
  computed: {
    summary() {
      return this.report?.resumen || {};
    },
    filteredClients() {
      const term = this.normalizeText(this.searchTerm);
      const rows = Array.isArray(this.report?.clientes) ? this.report.clientes : [];

      if (!term) {
        return rows;
      }

      return rows.filter((item) => {
        return this.clienteCoincideBusqueda(item, term);
      });
    },
    pdfClients() {
      return this.filteredClients;
    },
    activeInvoices() {
      const sourceRows = Array.isArray(this.activeClient?.rows) ? this.activeClient.rows : [];
      const invoices = new Map();

      sourceRows.forEach((row, index) => {
        const ventaId = Number(row?.ventaId || 0);
        const invoiceNumber = String(row?.numeroFactura || '').trim();
        const fallbackKey = `${invoiceNumber || 'sin-factura'}|${row?.codigoOrden || row?.codigoSeguimiento || index}`;
        const key = ventaId > 0 ? `venta-${ventaId}` : `factura-${fallbackKey}`;

        if (!invoices.has(key)) {
          invoices.set(key, {
            key,
            ventaId,
            numeroFactura: invoiceNumber,
            nit: row?.nit || '',
            codigoOrden: row?.codigoOrden || '',
            codigoSeguimiento: row?.codigoSeguimiento || '',
            empresaCodigoCliente: row?.empresaCodigoCliente || '',
            totalFactura: row?.totalFactura !== undefined && row?.totalFactura !== null
              ? Number(row.totalFactura)
              : Number(row?.totalLinea || 0),
            fecha: row?.fecha || '',
            notasFactura: Array.isArray(row?.notasFactura)
              ? row.notasFactura
              : row?.notaFactura
                ? [{ id: 'anterior', multaImporte: row.multaFactura?.importe, documentos: [], ...row.notaFactura }]
                : [],
            multaFactura: row?.multaFactura || null,
            contratoCobro: row?.contratoCobro || { estado: 'PENDIENTE' },
            detalles: [],
            servicios: [],
            tiposServicio: []
          });
        }

        const invoice = invoices.get(key);
        const descripcion = String(row?.descripcion || '').trim();
        const servicio = String(row?.servicio || '').trim();
        const tipoServicio = String(row?.tipoServicio || '').trim().toUpperCase()
          || (this.esServicioEca(`${servicio} ${descripcion}`)
            ? 'ECA'
            : (/contrat/i.test(`${servicio} ${descripcion}`) ? 'CONTRATO' : ''));
        if (descripcion && !invoice.detalles.includes(descripcion)) invoice.detalles.push(descripcion);
        if (servicio && !invoice.servicios.includes(servicio)) invoice.servicios.push(servicio);
        if (tipoServicio && !invoice.tiposServicio.includes(tipoServicio)) invoice.tiposServicio.push(tipoServicio);
        if (!invoice.multaFactura && row?.multaFactura) invoice.multaFactura = row.multaFactura;
        if ((!invoice.contratoCobro || !invoice.contratoCobro.estado) && row?.contratoCobro) invoice.contratoCobro = row.contratoCobro;
        if (!invoice.empresaCodigoCliente && row?.empresaCodigoCliente) invoice.empresaCodigoCliente = row.empresaCodigoCliente;
      });

      const { numeroFactura, importeFactura } = this.filtrosReporteAplicados;
      const numeroBuscado = this.normalizarNumeroFactura(numeroFactura);
      return Array.from(invoices.values()).map((invoice) => {
        invoice.tieneContrato = invoice.tiposServicio.includes('CONTRATO') || invoice.tiposServicio.includes('MIXTO');
        invoice.tieneEca = invoice.tiposServicio.includes('ECA') || invoice.tiposServicio.includes('MIXTO');
        invoice.tipoServicio = invoice.tieneContrato && invoice.tieneEca
          ? 'MIXTO'
          : (invoice.tieneEca ? 'ECA' : 'CONTRATO');
        return invoice;
      }).filter((invoice) =>
        (!numeroBuscado || this.normalizarNumeroFactura(invoice.numeroFactura) === numeroBuscado)
        && (importeFactura === null || this.roundMoney(invoice.totalFactura) === importeFactura)
      );
    },
    activeClientHasManagedInvoices() {
      return this.activeInvoices.some((invoice) => invoice.tieneContrato || invoice.tieneEca);
    },
    activeClientHasEcaInvoices() {
      return this.activeInvoices.some((invoice) => invoice.tieneEca);
    },
    activeInvoiceCards() {
      return this.activeInvoices.map((invoice) => ({
        invoice,
        importes: this.desgloseCobroFactura(invoice),
        pagos: this.pagosFactura(invoice),
        pagado: this.importePagadoFactura(invoice),
        saldo: this.saldoPendienteFactura(invoice),
        cobrada: this.facturaCobrada(invoice),
        editarNotas: this.puedeModificarNotasFactura(invoice),
        bloqueoCobro: this.cobrarConformeBloqueo(invoice)
      }));
    },
    unidadClienteOpcionesModal() {
      return this.unidadClienteGrupos(
        this.notaFacturaModal?.razonSocial || this.activeClient?.razonSocial || '',
        this.notaFacturaModal?.empresaCodigoCliente || ''
      );
    },
    activeClientTieneFactor() {
      return this.clienteTieneFactor(this.activeClient?.razonSocial || '', this.activeClient?.empresaCodigoCliente || '');
    },
    notaFacturaArchivosSeleccionados() {
      return this.notaFacturaForm.archivosNota.map((file) => file.name).join(', ');
    },
    gestionesGarantias() {
      const garantias = this.activeClient?.garantiasAnuales || [];
      const gestiones = garantias.map((row) => row.gestion);
      return [...new Set([new Date().getFullYear(), ...gestiones])].sort((a, b) => b - a);
    },
    garantiaAnualSeleccionada() {
      return (this.activeClient?.garantiasAnuales || []).find((row) => row.gestion === this.gestionGarantias)
        || { cantidadFacturas: 0, importeRetenido: 0 };
    },
    activeClientCollectionSummary() {
      const summary = {
        totalFactura: 0,
        importeRetencion: 0,
        importeMultas: 0,
        totalSinRetencion: 0,
        totalConRetencion: 0,
        importePagado: 0,
        saldoPendiente: 0
      };

      this.activeInvoices.forEach((invoice) => {
        const amounts = this.desgloseCobroFactura(invoice);
        summary.totalFactura += amounts.totalFactura;
        summary.importeRetencion += amounts.importeRetencion;
        summary.importeMultas += amounts.importeMulta;
        summary.totalSinRetencion += amounts.totalSinRetencion;
        summary.totalConRetencion += amounts.totalConRetencion;
        summary.importePagado += this.importePagadoFactura(invoice) ?? 0;
        summary.saldoPendiente += this.saldoPendienteFactura(invoice);
      });

      Object.keys(summary).forEach((key) => {
        summary[key] = Math.round(summary[key] * 100) / 100;
      });
      return summary;
    },
    notaCalculoCobro() {
      const multasRegistradas = Number(this.notaFacturaModal?.multaFactura?.importe || 0);
      const multaDeLaNota = Number(this.notaFacturaEditada?.multaImporte || 0);
      const multaNueva = this.parseImporteContrato(this.notaFacturaForm.importeMulta) ?? 0;
      const totalMultas = this.roundMoney(multasRegistradas - multaDeLaNota + multaNueva);
      return this.desgloseCobroFactura(this.notaFacturaModal, totalMultas);
    },
    puedeGestionarNotasYCobros() {
      const permisos = this.$store.state.auth.permissions;
      return permisos.includes('ventas.write') || permisos.includes('ventas.contratos.cobros');
    },
    notaFechaLimitePago() {
      return this.calcularFechaLimitePago(this.notaFacturaForm.fechaNota);
    },
    pagoTotalEsperado() {
      return this.desgloseCobroFactura(this.pagoFacturaModal).totalConRetencion;
    },
    pagoSaldoPendiente() {
      return this.saldoPendienteFactura(this.pagoFacturaModal);
    },
    notasDelPagoConDocumentos() {
      return (this.pagoFacturaModal?.notasFactura || []).filter((nota) => nota.documentos.length);
    },
    pagoAConfirmar() {
      return this.compararPago(this.parseImporteContrato(this.pagoFacturaForm.importePagado), this.pagoSaldoPendiente);
    },
    pagoConfirmacionBloqueo() {
      const bloqueo = this.cobrarConformeBloqueo(this.pagoFacturaModal);
      if (bloqueo) return bloqueo;
      if (!this.pagoFacturaForm.numeroPago || !this.pagoFacturaForm.fechaPago || this.pagoAConfirmar.importe === null) {
        return 'Ingresa el número del documento sin imputación, la fecha y el importe del pago.';
      }
      if (this.pagoAConfirmar.diferencia < 0) return 'Ingresa un importe igual o menor al saldo pendiente.';
      if (this.pagoSaldoPendiente > 0 && this.pagoAConfirmar.importe === 0) return 'Ingresa un importe mayor a cero.';
      return '';
    },
    documentoNotaActivo() {
      return this.documentosNotaModal?.nota.documentos[this.documentoIndice] ?? null;
    },
    notaGuardarBloqueo() {
      const pendientes = [];
      if (!Number(this.notaFacturaModal?.ventaId || 0)) pendientes.push('la factura no tiene una venta vinculada');
      if (!this.notaFacturaForm.archivosNota.length && !this.notaFacturaEditada?.documentos.length) {
        pendientes.push('selecciona al menos un documento');
      }
      if (!String(this.notaFacturaForm.numeroNota || '').trim()) pendientes.push('ingresa el número de nota');
      if (!this.notaFacturaForm.fechaNota) pendientes.push('elige la fecha de la nota');
      if (this.parseImporteContrato(this.notaFacturaForm.importeNota) === null) pendientes.push('ingresa un importe válido para la nota');
      const multa = this.parseImporteContrato(this.notaFacturaForm.importeMulta);
      if (this.notaFacturaForm.importeMulta && multa === null) pendientes.push('ingresa una multa válida');
      if (this.notaCalculoCobro.importeMulta > this.notaCalculoCobro.totalFactura) pendientes.push('la suma de las multas no puede superar el total de la factura');
      const pagado = this.importePagadoFactura(this.notaFacturaModal);
      if (pagado !== null && this.notaCalculoCobro.totalConRetencion < pagado) pendientes.push('el total a cobrar debe cubrir los pagos registrados');
      return pendientes.length ? `Para guardar, ${pendientes.join(', ')}.` : '';
    },
    notaFacturaPuedeGuardarse() {
      return this.puedeModificarNotasFactura(this.notaFacturaModal) && !this.notaGuardarBloqueo;
    }
  },
  mounted() {
    this.loadReport();
  },
  beforeDestroy() {
    this.closeDocumentosNota();
  },
  methods: {
    normalizeText(value) {
      return String(value || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/\s+/g, ' ')
        .trim();
    },
    gruposUnidadClientePorBusqueda(term) {
      const normalizedTerm = this.normalizeText(term);
      if (normalizedTerm.length < 3) return [];

      return this.unidadClienteOpciones.filter((grupo) => {
        const valores = [
          grupo.grupo,
          ...(Array.isArray(grupo.aliases) ? grupo.aliases : []),
          ...(Array.isArray(grupo.unidades) ? grupo.unidades.flatMap((unidad) => [unidad.nombre, unidad.codigo]) : [])
        ];

        return valores.some((valor) => this.normalizeText(valor).includes(normalizedTerm));
      });
    },
    clienteCoincideBusqueda(item, term) {
      const haystack = [
        item?.nit,
        ...(Array.isArray(item?.nits) ? item.nits : []),
        item?.razonSocial,
        item?.servicioMuestra,
        ...(Array.isArray(item?.servicios) ? item.servicios : []),
        ...(Array.isArray(item?.subgrupos) ? item.subgrupos.flatMap((subgrupo) => [subgrupo?.empresaCodigoCliente, subgrupo?.nit]) : [])
      ]
        .map((value) => this.normalizeText(value))
        .join(' ');

      if (haystack.includes(term)) return true;

      const gruposBuscados = this.gruposUnidadClientePorBusqueda(term);
      if (!gruposBuscados.length) return false;

      const gruposDelCliente = this.unidadClienteGrupos(item?.razonSocial || '');
      return gruposDelCliente.some((grupoCliente) =>
        gruposBuscados.some((grupoBuscado) => grupoBuscado.grupo === grupoCliente.grupo)
      );
    },
    unidadClienteGrupos(razonSocial, codigo = '') {
      const codigoActual = String(codigo || '').trim().toUpperCase();
      const razonNormalizada = this.normalizeText(razonSocial);
      const coincidencias = razonNormalizada
        ? this.unidadClienteOpciones.filter((grupo) => {
          const aliases = Array.isArray(grupo.aliases) ? grupo.aliases : [grupo.grupo];
          return aliases.some((alias) => {
            const aliasNormalizado = this.normalizeText(alias);
            if (!aliasNormalizado) return false;
            if (aliasNormalizado.length <= 3) return razonNormalizada.split(' ').includes(aliasNormalizado);
            return razonNormalizada.includes(aliasNormalizado);
          });
        }).map((grupo) => ({ ...grupo, unidades: [...grupo.unidades] }))
        : [];

      if (!coincidencias.length) return [];

      if (codigoActual) {
        const codigoEnCliente = coincidencias.some((grupo) =>
          grupo.unidades.some((unidad) => unidad.codigo.toUpperCase() === codigoActual)
        );
        const codigoConfiguradoEnOtroGrupo = this.unidadClienteOpciones.some((grupo) =>
          !coincidencias.some((coincidencia) => coincidencia.grupo === grupo.grupo)
          && grupo.unidades.some((unidad) => unidad.codigo.toUpperCase() === codigoActual)
        );
        if (!codigoEnCliente && !codigoConfiguradoEnOtroGrupo) {
          coincidencias[0].unidades = [
            ...coincidencias[0].unidades,
            { codigo: String(codigo).trim(), nombre: 'Unidad actual' }
          ];
        }
      }

      return coincidencias;
    },
    clienteTieneFactor(razonSocial, codigo = '') {
      return this.unidadClienteGrupos(razonSocial, codigo).length > 0;
    },
    grupoClienteTieneFactor(item) {
      const codigo = (item?.subgrupos || []).find((subgrupo) => subgrupo?.empresaCodigoCliente)?.empresaCodigoCliente || '';
      return this.clienteTieneFactor(item?.razonSocial || '', codigo);
    },
    unidadClienteExiste(codigo) {
      const value = String(codigo || '').trim().toUpperCase();
      return this.unidadClienteOpciones.some((grupo) => grupo.unidades.some((unidad) => unidad.codigo.toUpperCase() === value));
    },
    unidadClienteLabel(codigo) {
      const value = String(codigo || '').trim().toUpperCase();
      if (!value) return 'Unidad no identificada';

      for (const grupo of this.unidadClienteOpciones) {
        const unidad = grupo.unidades.find((item) => item.codigo.toUpperCase() === value);
        if (unidad) return `${grupo.grupo} · ${unidad.nombre}`;
      }

      return codigo;
    },
    formatPercent(value) {
      const percentage = Number(value || 0);
      return `${new Intl.NumberFormat('es-BO', { maximumFractionDigits: 4 }).format(percentage)}%`;
    },
    retentionLabel(value) {
      const percentage = Number(value || 0);
      return percentage > 0 ? `Retención ${this.formatPercent(percentage)}` : 'Sin retención';
    },
    roundMoney(value) {
      const amount = Number(value);
      const cents = Math.abs(amount) * 100;
      return Math.sign(amount) * Math.round(cents + cents * Number.EPSILON) / 100;
    },
    normalizarNumeroFactura(value) {
      const numero = String(value ?? '').trim().toLowerCase();
      return /^\d+$/.test(numero) ? numero.replace(/^0+(?=\d)/, '') : numero;
    },
    parseImporteContrato(value) {
      const text = String(value ?? '')
        .trim()
        .replace(/^(?:Bs\.?|BOB)\s*/i, '')
        .replace(/[\s\u00a0]/g, '');
      if (!text) return null;

      let normalized = text;
      const hasComma = text.includes(',');
      const hasDot = text.includes('.');
      if (hasComma && hasDot) {
        if (text.lastIndexOf(',') > text.lastIndexOf('.')) {
          if (!/^\d{1,3}(?:\.\d{3})*,\d{1,2}$/.test(text) && !/^\d+,\d{1,2}$/.test(text)) return null;
          normalized = text.replace(/\./g, '').replace(',', '.');
        } else {
          if (!/^\d{1,3}(?:,\d{3})*\.\d{1,2}$/.test(text) && !/^\d+\.\d{1,2}$/.test(text)) return null;
          normalized = text.replace(/,/g, '');
        }
      } else if (hasComma) {
        if (/^\d{1,3}(?:,\d{3})+$/.test(text)) {
          normalized = text.replace(/,/g, '');
        } else if (/^\d+(?:,\d{1,2})?$/.test(text)) {
          normalized = text.replace(',', '.');
        } else {
          return null;
        }
      } else if (hasDot) {
        if (/^\d{1,3}(?:\.\d{3})+$/.test(text)) {
          normalized = text.replace(/\./g, '');
        } else if (!/^\d+(?:\.\d{1,2})?$/.test(text)) {
          return null;
        }
      } else if (!/^\d+$/.test(text)) {
        return null;
      }

      const amount = Number(normalized);
      return Number.isFinite(amount) && amount >= 0 && amount <= 9999999999.99
        ? Math.round((amount + Number.EPSILON) * 100) / 100
        : null;
    },
    esServicioEca(value) {
      return /\beca\b/i.test(this.normalizeText(value));
    },
    puedeModificarNotasFactura(invoice) {
      return this.puedeGestionarNotasYCobros && Boolean(invoice?.ventaId) && !this.facturaCobrada(invoice);
    },
    facturaCobrada(invoice) {
      return String(invoice?.contratoCobro?.estado || '').toUpperCase() === 'COBRADO';
    },
    estadoCobroVisible(invoice) {
      if (this.facturaCobrada(invoice)) return 'Cobrado';
      return invoice.contratoCobro?.estado === 'PAGO_PARCIAL' ? 'Pago parcial' : 'Pendiente';
    },
    claseEstadoCobro(invoice) {
      if (this.facturaCobrada(invoice)) return 'service-note-status-match';
      return invoice.contratoCobro?.estado === 'PAGO_PARCIAL' ? 'service-note-status-mismatch' : 'service-note-status-empty';
    },
    pagosFactura(invoice) {
      const cobro = invoice?.contratoCobro;
      if (Array.isArray(cobro?.pagos)) return cobro.pagos;
      if (!this.facturaCobrada(invoice) || cobro?.importePagado == null) return [];
      return [{ numeroPago: cobro.numeroPago, fechaPago: cobro.fechaPago, importePagado: cobro.importePagado }];
    },
    desgloseCobroFactura(invoice, multaOverride = undefined) {
      const totalFactura = this.roundMoney(invoice?.totalFactura || 0);
      const cobro = invoice?.contratoCobro || {};
      const yaCobrado = this.facturaCobrada(invoice);
      const tieneCobroRegistrado = yaCobrado || cobro.estado === 'PAGO_PARCIAL';
      const porcentajeGuardado = Number(cobro.retencionPorcentaje);
      const tienePorcentajeGuardado = cobro.retencionPorcentaje !== null && cobro.retencionPorcentaje !== undefined && cobro.retencionPorcentaje !== '';
      const retencionPorcentaje = tieneCobroRegistrado && tienePorcentajeGuardado && Number.isFinite(porcentajeGuardado)
        ? porcentajeGuardado
        : Number(this.activeClient?.retencionPorcentaje || 0);
      const multaGuardada = invoice?.multaFactura?.importe;
      const multaSnapshot = cobro.multaImporte;
      const importeMulta = multaOverride !== undefined
        ? this.roundMoney(multaOverride ?? 0)
        : yaCobrado && multaSnapshot !== null && multaSnapshot !== undefined
          ? this.roundMoney(multaSnapshot)
          : this.roundMoney(multaGuardada || 0);

      const totalSinRetencion = this.roundMoney(totalFactura - importeMulta);
      const importeRetencion = tieneCobroRegistrado && cobro.retencionImporte != null
        ? this.roundMoney(cobro.retencionImporte)
        : this.roundMoney(Math.max(0, totalFactura) * retencionPorcentaje / 100);

      return {
        totalFactura,
        retencionPorcentaje,
        importeRetencion,
        importeMulta,
        totalSinRetencion,
        totalConRetencion: multaOverride === undefined && tieneCobroRegistrado && cobro.total != null
          ? this.roundMoney(cobro.total)
          : this.roundMoney(totalSinRetencion - importeRetencion)
      };
    },
    importePagadoFactura(invoice) {
      const cobro = invoice?.contratoCobro || {};
      const pagos = this.pagosFactura(invoice);
      if (pagos.length) return this.roundMoney(pagos.reduce((total, pago) => total + Number(pago.importePagado || 0), 0));
      if (!this.facturaCobrada(invoice)) return null;
      const importe = cobro.importePagado ?? cobro.importeNota;
      return importe == null ? null : this.roundMoney(importe);
    },
    compararPago(importe, totalConRetencion) {
      const diferencia = this.roundMoney(totalConRetencion - (importe ?? 0));
      return { importe, diferencia, coincide: importe !== null && diferencia === 0 };
    },
    saldoPendienteFactura(invoice) {
      if (this.facturaCobrada(invoice)) return 0;
      const saldo = invoice?.contratoCobro?.saldoPendiente;
      if (saldo != null) return Math.max(0, this.roundMoney(saldo));
      const saldoCalculado = this.compararPago(this.importePagadoFactura(invoice), this.desgloseCobroFactura(invoice).totalConRetencion);
      return Math.max(0, saldoCalculado.diferencia);
    },
    puedeCobrarConforme(invoice) {
      return !this.cobrarConformeBloqueo(invoice);
    },
    cobrarConformeBloqueo(invoice) {
      if (!this.puedeGestionarNotasYCobros) return 'Se requiere permiso para registrar cobros de Servicios contrato y ECA.';
      if (this.facturaCobrada(invoice)) return 'Esta factura ya está cobrada.';
      if (!Number(invoice?.ventaId || 0)) return 'La factura no tiene una venta vinculada.';
      if (this.notaGuardandoVentaId === invoice.ventaId) return 'Espera a que termine el cambio en la nota.';
      if (!invoice.notasFactura.length) return 'Guarda primero una nota de cobranza.';
      if (!invoice.notasFactura.some((nota) => nota.documentos.length && String(nota.numero || '').trim() && nota.fecha && nota.importe != null)) {
        return 'Completa una nota con número, fecha, importe y documento.';
      }
      const desglose = this.desgloseCobroFactura(invoice);
      if (desglose.totalConRetencion < 0) return 'Las multas y la retención superan el total de la factura.';
      return '';
    },
    formatCurrency(value) {
      return new Intl.NumberFormat('es-BO', {
        style: 'currency',
        currency: 'BOB',
        minimumFractionDigits: 2
      }).format(Number(value || 0));
    },
    formatNumber(value) {
      return new Intl.NumberFormat('es-BO', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2
      }).format(Number(value || 0));
    },
    formatClientNit(item) {
      const nits = Array.isArray(item?.nits)
        ? [...new Set(item.nits.map((value) => String(value || '').trim()).filter(Boolean))]
        : [];

      if (nits.length > 1) {
        return `Varios (${nits.length})`;
      }

      return nits[0] || (item?.nit && item.nit !== 'VARIOS' ? item.nit : 'Sin NIT');
    },
    companyKey(item) {
      return this.normalizeText(item?.razonSocial) || `nit-${this.normalizeText(item?.nit)}`;
    },
    isCompanyExpanded(item) {
      return Boolean(this.expandedCompanies[this.companyKey(item)]);
    },
    toggleCompany(item) {
      const key = this.companyKey(item);
      this.$set(this.expandedCompanies, key, !this.expandedCompanies[key]);
    },
    formatDateTime(value) {
      if (!value) {
        return '-';
      }

      const safeValue = String(value).replace(' ', 'T');
      const date = new Date(safeValue);
      if (Number.isNaN(date.getTime())) {
        return value;
      }

      return new Intl.DateTimeFormat('es-BO', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
      }).format(date);
    },
    formatNoteDate(value) {
      const match = String(value || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
      if (!match) return '-';

      return new Intl.DateTimeFormat('es-BO', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      }).format(new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
    },
    calcularFechaLimitePago(fechaNota) {
      if (!fechaNota) return '';

      const vencimiento = new Date(String(fechaNota).slice(0, 10) + 'T00:00:00Z');
      if (Number.isNaN(vencimiento.getTime())) return '';

      vencimiento.setUTCDate(vencimiento.getUTCDate() + 30);
      return vencimiento.toISOString().slice(0, 10);
    },
    fechaLimitePagoNota(nota) {
      return nota?.fechaLimitePago || this.calcularFechaLimitePago(nota?.fecha);
    },
    fechaLimitePagoFactura(invoice) {
      const fechas = invoice.notasFactura.map((nota) => this.fechaLimitePagoNota(nota)).filter(Boolean);
      return fechas.sort()[0] || '';
    },
    notaFacturaEstado(nota) {
      if (nota?.coincide) return 'Coincide';
      const diferencia = Number(nota?.diferencia || 0);
      return `Diferencia ${this.formatCurrency(Math.abs(diferencia))}`;
    },
    notaFacturaExtension(nota) {
      const name = String(nota?.nombre || nota?.path || nota?.url || '').toLowerCase();
      const extension = name.split('.').pop();
      return ['pdf', 'doc', 'docx'].includes(extension) ? extension : 'pdf';
    },
    notaFacturaFormato(nota) {
      const extension = this.notaFacturaExtension(nota);
      return extension === 'pdf' ? 'PDF' : 'Word';
    },
    notaFacturaIcon(nota) {
      return this.notaFacturaFormato(nota) === 'Word' ? 'fas fa-file-word' : 'fas fa-file-pdf';
    },
    localDateInputValue() {
      const now = new Date();
      const year = now.getFullYear();
      const month = String(now.getMonth() + 1).padStart(2, '0');
      const day = String(now.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    },
    async loadImageDataUrl(src) {
      if (!src) {
        return null;
      }

      if (this.pdfAssetCache[src]) {
        return this.pdfAssetCache[src];
      }

      const response = await fetch(src);
      const blob = await response.blob();
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });

      this.pdfAssetCache = {
        ...this.pdfAssetCache,
        [src]: dataUrl
      };

      return dataUrl;
    },
    async drawPdfHeader(doc) {
      const pageWidth = doc.internal.pageSize.getWidth();

      try {
        const [ministerioDataUrl, correosDataUrl] = await Promise.all([
          this.loadImageDataUrl('/assets/imagenes/MOPSV.png'),
          this.loadImageDataUrl('/assets/imagenes/AGBClogo1.png')
        ]);
        const rightLogoWidth = 33;
        const rightLogoX = pageWidth - 12 - rightLogoWidth;

        doc.setFillColor(255, 255, 255);
        doc.rect(8, 5, pageWidth - 16, 21, 'F');
        doc.addImage(ministerioDataUrl, 'PNG', 10, 6.4, 82, 15);
        doc.addImage(correosDataUrl, 'PNG', rightLogoX, 5.8, rightLogoWidth, 16.5);
      } catch (error) {
        doc.setFillColor(255, 255, 255);
        doc.rect(8, 5, pageWidth - 16, 21, 'F');
      }
    },
    currentPdfUserLabel() {
      const user = this.$store?.state?.auth?.user || {};
      return user?.name || user?.nombre || user?.email || 'Usuario no identificado';
    },
    currentPdfTimestamp() {
      const now = new Date();
      const date = now.toLocaleDateString('es-BO', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
      });
      const time = now.toLocaleTimeString('es-BO', {
        hour: '2-digit',
        minute: '2-digit'
      });

      return `${date} ${time}`;
    },
    drawPdfFooter(doc, generatedBy, generatedAt) {
      const pageCount = doc.internal.getNumberOfPages();
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();

      for (let page = 1; page <= pageCount; page += 1) {
        doc.setPage(page);
        doc.setDrawColor(210, 218, 232);
        doc.line(10, pageHeight - 12, pageWidth - 10, pageHeight - 12);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.2);
        doc.setTextColor(90, 90, 90);
        doc.text(`Emitido por: ${generatedBy}`, 10, pageHeight - 7);
        doc.text(`Fecha y hora: ${generatedAt}`, pageWidth - 10, pageHeight - 7, { align: 'right' });
      }
    },
    pdfClientDetailRows(rows = []) {
      return (rows || []).map((row, index) => ([
        index + 1,
        row?.numeroFactura || '-',
        row?.descripcion || '-',
        this.formatDateTime(row?.fecha),
        this.formatCurrency(row?.totalLinea || 0)
      ]));
    },
    async fetchPdfClients(targetItem = null) {
      const params = this.parametrosReporteContrato();
      params.append('includeRows', '1');

      const pdfResponse = await this.$admin.$get(`ventas/reportes/servicios-contrato?${params.toString()}`);
      const pdfRows = Array.isArray(pdfResponse?.clientes) ? pdfResponse.clientes : [];
      const term = this.normalizeText(this.searchTerm);
      let selectedClients = !term ? pdfRows : pdfRows.filter((item) => this.clienteCoincideBusqueda(item, term));

      if (targetItem) {
        const targetRazonSocial = String(targetItem?.razonSocial || '').trim();
        const targetRazonNormalizada = this.normalizeText(targetRazonSocial);
        if (targetRazonNormalizada) {
          selectedClients = selectedClients.filter((item) => (
            this.normalizeText(item?.razonSocial) === targetRazonNormalizada
          ));
        } else {
          const targetNits = Array.isArray(targetItem?.nits) ? targetItem.nits : [targetItem?.nit];
          selectedClients = selectedClients.filter((item) => (
            (Array.isArray(item?.nits) ? item.nits : [item?.nit])
              .some((nit) => targetNits.includes(nit))
          ));
        }
      }

      return selectedClients;
    },
    sanitizeFileNameSegment(value, fallback = 'empresa') {
      return String(value || fallback)
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-zA-Z0-9_-]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .toLowerCase() || fallback;
    },
    async buildContractPdf(selectedClients, fileSuffix = 'general') {
      if (!selectedClients.length) {
        throw new Error('No hay datos para exportar.');
      }

        const doc = new jsPDF({
          orientation: 'portrait',
          unit: 'mm',
          format: 'letter'
        });

        await this.drawPdfHeader(doc);

        const generatedBy = this.currentPdfUserLabel();
        const generatedAt = this.currentPdfTimestamp();
        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();
        const searchText = this.searchTerm ? this.searchTerm : 'Todos los clientes';
        const totalVentas = selectedClients.reduce((acc, item) => acc + Number(item?.cantidadVentas || 0), 0);
        const totalDetalles = selectedClients.reduce((acc, item) => acc + Number(item?.cantidadDetalles || 0), 0);
        const totalFacturas = selectedClients.reduce((acc, item) => {
          const rows = Array.isArray(item?.rows) ? item.rows : [];
          const facturas = rows
            .map((row) => String(row?.numeroFactura || '').trim())
            .filter((value) => value !== '');

          return acc + new Set(facturas).size;
        }, 0);
        const totalGeneral = selectedClients.reduce((acc, item) => acc + Number(item?.totalMonto || 0), 0);
        const tableMargin = { left: 12, right: 12 };
        const sectionTableWidth = pageWidth - tableMargin.left - tableMargin.right;
        const metaTableWidths = {
          labelOne: 28,
          valueOne: 68,
          labelTwo: 32,
          valueTwo: sectionTableWidth - 28 - 68 - 32
        };
        const summaryTableWidths = {
          labelOne: 28,
          valueOne: 28,
          labelTwo: 32,
          valueTwo: 28,
          labelThree: 40,
          valueThree: sectionTableWidth - 28 - 28 - 32 - 28 - 40
        };
        const detailColumnStyles = {
          0: { cellWidth: 9, halign: 'center' },
          1: { cellWidth: 28, halign: 'center' },
          2: { cellWidth: 101 },
          3: { cellWidth: 26 },
          4: { cellWidth: sectionTableWidth - 9 - 28 - 101 - 26, halign: 'right' }
        };

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(15);
        doc.setTextColor(25, 55, 112);
        doc.text('REPORTE DE SERVICIOS CONTRATO Y ECA', pageWidth / 2, 35, { align: 'center' });

        autoTable(doc, {
          startY: 41,
          body: [[
            'Reporte:',
            'Servicios contrato y ECA por cliente',
            'Generado por:',
            generatedBy
          ], [
            'Filtro visible:',
            searchText,
            'Fecha de emisión:',
            generatedAt
          ]],
          theme: 'grid',
          styles: {
            fontSize: 7.4,
            cellPadding: 2,
            lineColor: [90, 90, 90],
            textColor: [20, 20, 20]
          },
          columnStyles: {
            0: { fontStyle: 'bold', fillColor: [250, 250, 250], cellWidth: metaTableWidths.labelOne },
            1: { cellWidth: metaTableWidths.valueOne },
            2: { fontStyle: 'bold', fillColor: [250, 250, 250], cellWidth: metaTableWidths.labelTwo },
            3: { cellWidth: metaTableWidths.valueTwo }
          },
          tableWidth: sectionTableWidth,
          margin: tableMargin
        });

        autoTable(doc, {
          startY: doc.lastAutoTable.finalY + 3,
          body: [['RESUMEN GENERAL']],
          theme: 'grid',
          styles: {
            fontSize: 7.8,
            fontStyle: 'bold',
            cellPadding: 2,
            fillColor: [245, 245, 245],
            textColor: [20, 20, 20]
          },
          margin: tableMargin
        });

        autoTable(doc, {
          startY: doc.lastAutoTable.finalY + 1.5,
          body: [[
            'CLIENTES',
            String(selectedClients.length),
            'FACTURAS',
            String(totalFacturas),
            'TOTAL GENERAL',
            this.formatCurrency(totalGeneral)
          ]],
          theme: 'grid',
          styles: {
            fontSize: 7.4,
            cellPadding: 2,
            lineColor: [90, 90, 90],
            textColor: [20, 20, 20]
          },
          columnStyles: {
            0: { fontStyle: 'bold', fillColor: [250, 250, 250], cellWidth: summaryTableWidths.labelOne },
            1: { cellWidth: summaryTableWidths.valueOne },
            2: { fontStyle: 'bold', fillColor: [250, 250, 250], cellWidth: summaryTableWidths.labelTwo },
            3: { cellWidth: summaryTableWidths.valueTwo },
            4: { fontStyle: 'bold', fillColor: [250, 250, 250], cellWidth: summaryTableWidths.labelThree },
            5: { cellWidth: summaryTableWidths.valueThree, halign: 'right' }
          },
          tableWidth: sectionTableWidth,
          margin: tableMargin
        });

        autoTable(doc, {
          startY: doc.lastAutoTable.finalY + 3,
          body: [['RESUMEN POR EMPRESA']],
          theme: 'grid',
          styles: {
            fontSize: 7.8,
            fontStyle: 'bold',
            cellPadding: 2,
            fillColor: [245, 245, 245],
            textColor: [20, 20, 20]
          },
          margin: tableMargin
        });

        autoTable(doc, {
          startY: doc.lastAutoTable.finalY + 1.5,
          head: [[
            'Empresa',
            'NIT(s)',
            'Facturas',
            'Total'
          ]],
          body: selectedClients.map((item) => {
            const rows = Array.isArray(item?.rows) ? item.rows : [];
            const facturas = rows
              .map((row) => String(row?.numeroFactura || '').trim())
              .filter((value) => value !== '');

            return [
              item?.razonSocial || 'Sin razon social',
              this.formatClientNit(item),
              new Set(facturas).size,
              this.formatCurrency(item?.totalMonto || 0)
            ];
          }),
          theme: 'grid',
          styles: {
            fontSize: 7.1,
            cellPadding: 1.8,
            lineColor: [90, 90, 90],
            textColor: [20, 20, 20],
            overflow: 'linebreak'
          },
          headStyles: {
            fillColor: [238, 243, 250],
            textColor: [20, 20, 20],
            fontStyle: 'bold'
          },
          columnStyles: {
            0: { cellWidth: 84, fontStyle: 'bold' },
            1: { cellWidth: 28 },
            2: { cellWidth: 22, halign: 'center' },
            3: { cellWidth: sectionTableWidth - 84 - 28 - 22, halign: 'right' }
          },
          margin: tableMargin
        });

        for (let index = 0; index < selectedClients.length; index += 1) {
          const item = selectedClients[index];
          const detailRows = Array.isArray(item?.rows) ? item.rows : [];
          let currentY = doc.lastAutoTable?.finalY || 43;
          const estimatedRowHeight = 14;
          const estimatedSectionHeight = 26 + (Math.max(detailRows.length, 1) * estimatedRowHeight);
          let sectionStartY = currentY + 3;

          if (currentY + estimatedSectionHeight > pageHeight - 18) {
            doc.addPage();
            await this.drawPdfHeader(doc);
            currentY = 28;
            sectionStartY = 31;
          }

          autoTable(doc, {
            startY: sectionStartY,
            body: [[`${item?.razonSocial || 'Sin razon social'} - NIT: ${this.formatClientNit(item)}`]],
            theme: 'grid',
            styles: {
              fontSize: 7.8,
              fontStyle: 'bold',
              cellPadding: 2,
              fillColor: [245, 245, 245],
              textColor: [20, 20, 20]
            },
            tableWidth: sectionTableWidth,
            margin: tableMargin,
            pageBreak: 'avoid',
            rowPageBreak: 'avoid'
          });

          autoTable(doc, {
            startY: doc.lastAutoTable.finalY + 1.5,
            head: [[
              'Nro.',
              'Número de factura',
              'Descripción',
              'Fecha',
              'Importe'
            ]],
            body: this.pdfClientDetailRows(detailRows).length
              ? this.pdfClientDetailRows(detailRows)
              : [[
                '-',
                '-',
                'No se encontraron detalles de contratos o ECA para este cliente.',
                '-',
                this.formatCurrency(0)
              ]],
            theme: 'grid',
            styles: {
              fontSize: 6.8,
              cellPadding: 1.6,
              lineColor: [90, 90, 90],
              textColor: [20, 20, 20],
              overflow: 'linebreak'
            },
            headStyles: {
              fillColor: [238, 243, 250],
              textColor: [20, 20, 20],
              fontStyle: 'bold'
            },
            columnStyles: detailColumnStyles,
            tableWidth: sectionTableWidth,
            margin: tableMargin,
            pageBreak: 'avoid',
            rowPageBreak: 'avoid'
          });

          autoTable(doc, {
            startY: doc.lastAutoTable.finalY,
            body: [[
              '',
              '',
              '',
              'Total:',
              this.formatCurrency(item?.totalMonto || 0)
            ]],
            theme: 'grid',
            styles: {
              fontSize: 6.8,
              cellPadding: 1.6,
              lineColor: [90, 90, 90],
              textColor: [20, 20, 20]
            },
            columnStyles: {
              0: { ...detailColumnStyles[0] },
              1: { ...detailColumnStyles[1] },
              2: { ...detailColumnStyles[2] },
              3: { ...detailColumnStyles[3], fontStyle: 'bold', halign: 'right' },
              4: { ...detailColumnStyles[4], fontStyle: 'bold', halign: 'right' }
            },
            tableWidth: sectionTableWidth,
            margin: tableMargin,
            pageBreak: 'avoid',
            rowPageBreak: 'avoid'
          });
        }

        this.drawPdfFooter(doc, generatedBy, generatedAt);
        doc.save(`servicios-contrato-eca-${fileSuffix}-${new Date().toISOString().slice(0, 10)}.pdf`);
    },
    async downloadContractReportPdf() {
      if (this.pdfLoading || !this.filteredClients.length) {
        return;
      }

      this.pdfLoading = true;

      try {
        const selectedClients = await this.fetchPdfClients();
        await this.buildContractPdf(selectedClients, 'general');
      } catch (error) {
        this.$toast?.error?.('No se pudo generar el PDF de servicios contrato.');
      } finally {
        this.pdfLoading = false;
      }
    },
    async downloadSingleCompanyPdf(item) {
      if (this.pdfLoading || !item) {
        return;
      }

      this.pdfLoading = true;

      try {
        const selectedClients = await this.fetchPdfClients(item);
        const suffix = this.sanitizeFileNameSegment(item?.razonSocial || item?.nit || 'empresa');
        await this.buildContractPdf(selectedClients, suffix);
      } catch (error) {
        this.$toast?.error?.('No se pudo generar el PDF de la empresa seleccionada.');
      } finally {
        this.pdfLoading = false;
      }
    },
    qrPngDataUrl(value, size = 280) {
      const hints = new Map();
      hints.set(EncodeHintType.MARGIN, 2);
      const matrix = new QRCodeWriter().encode(String(value), BarcodeFormat.QR_CODE, size, size, hints);
      const width = matrix.getWidth();
      const height = matrix.getHeight();
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext('2d');
      if (!context) throw new Error('No se pudo preparar el QR del reporte.');
      const image = context.createImageData(width, height);
      for (let y = 0; y < height; y += 1) {
        for (let x = 0; x < width; x += 1) {
          const pixel = (y * width + x) * 4;
          const color = matrix.get(x, y) ? 0 : 255;
          image.data[pixel] = color;
          image.data[pixel + 1] = color;
          image.data[pixel + 2] = color;
          image.data[pixel + 3] = 255;
        }
      }
      context.putImageData(image, 0, 0);
      return canvas.toDataURL('image/png');
    },
    async buildTreasuryPdf(bundle) {
      const report = bundle?.reporte || {};
      const rows = Array.isArray(report.facturas) ? report.facturas : [];
      if (!bundle?.verificationUrl || !bundle?.snapshotHash) throw new Error('El servidor no devolvió los datos de verificación del corte.');

      const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'legal' });
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      const marginLeft = 10;
      const marginRightWithQr = 43;
      const contentWidth = pageWidth - marginLeft - marginRightWithQr;
      const summary = report.resumen || {};
      const generatedAt = this.currentPdfTimestamp();
      const generatedBy = report.generadoPor || this.currentPdfUserLabel();
      const filters = report.filtros || {};
      const fechaDesde = report.periodo?.desde ? this.formatNoteDate(report.periodo.desde) : 'Inicio de historial';
      const fechaHasta = report.periodo?.hasta ? this.formatNoteDate(report.periodo.hasta) : 'Sin límite';
      const search = [filters.buscar, filters.numeroFactura ? `Factura ${filters.numeroFactura}` : '', filters.importeFactura ? `Importe Bs ${filters.importeFactura}` : '']
        .filter(Boolean).join(' · ') || 'Sin búsqueda por cliente o factura';
      const qrData = this.qrPngDataUrl(bundle.verificationUrl, 300);

      await this.drawPdfHeader(doc);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      doc.setTextColor(23, 52, 95);
      doc.text('REPORTE DE TESORERÍA · CUENTAS POR COBRAR', marginLeft, 33);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.2);
      doc.setTextColor(82, 100, 124);
      doc.text('Servicios contrato y ECA', marginLeft, 37);
      doc.addImage(qrData, 'PNG', pageWidth - 33, 28, 22, 22);
      doc.setFontSize(6.1);
      doc.textWithLink('Escanear para validar en SAFE', pageWidth - 39, 53, { url: bundle.verificationUrl });

      autoTable(doc, {
        startY: 41,
        body: [
          ['Corte', bundle.codigo, 'Período de facturas', `${fechaDesde} al ${fechaHasta}`],
          ['Estado', filters.estadoCobro || 'TODOS', 'Servicio', filters.tipoServicio || 'TODOS'],
          ['Generado por', generatedBy, 'Emitido', generatedAt],
          ['Búsqueda', search, 'Facturas incluidas', String(rows.length)]
        ],
        theme: 'grid',
        styles: { fontSize: 6.6, cellPadding: 1.4, lineColor: [210, 220, 232], textColor: [35, 53, 78], overflow: 'linebreak' },
        columnStyles: {
          0: { cellWidth: 27, fontStyle: 'bold', fillColor: [242, 246, 251] },
          1: { cellWidth: 67 },
          2: { cellWidth: 32, fontStyle: 'bold', fillColor: [242, 246, 251] },
          3: { cellWidth: contentWidth - 126 }
        },
        tableWidth: contentWidth,
        margin: { left: marginLeft, right: marginRightWithQr }
      });

      let y = doc.lastAutoTable.finalY + 2.5;
      doc.setFontSize(5.6);
      doc.setTextColor(88, 104, 126);
      doc.text(`Huella SHA-256 del corte guardado en SAFE: ${bundle.snapshotHash}`, marginLeft, y + 2);

      const metricCards = [
        ['FACTURAS / CLIENTES', `${summary.facturas || 0} / ${summary.clientes || 0}`],
        ['TOTAL FACTURADO', this.formatCurrency(summary.totalFacturado)],
        ['MULTAS DESCONTADAS', this.formatCurrency(summary.totalMultas)],
        ['RETENCIÓN CALCULADA', this.formatCurrency(summary.retencionCalculada)],
        ['GARANTÍA ACUMULADA · COBRADAS', this.formatCurrency(summary.garantiaAcumulada)],
        ['NETO CALCULADO / REGISTRADO', `${this.formatCurrency(summary.netoCalculado)} / ${this.formatCurrency(summary.netoACobrar)}`],
        ['TOTAL PAGADO', this.formatCurrency(summary.totalPagado)],
        ['SALDO PENDIENTE', this.formatCurrency(summary.saldoPendiente)],
        ['SALDO VENCIDO', `${this.formatCurrency(summary.saldoVencido)} · ${summary.cantidadVencidas || 0} facturas`],
        ['FACTURAS PARA REVISAR', `${summary.facturasParaRevisar || 0} · saldo ${this.formatCurrency(summary.saldoParaRevisar)}`],
        ['FACTURAS CON NOTAS DIFERENTES', `${summary.facturasConNotasDiferentes || 0}`],
        ['NETO GUARDADO DISTINTO AL CÁLCULO', `${summary.facturasConCalculoDiferente || 0} facturas · diferencia absoluta ${this.formatCurrency(summary.diferenciaNetoGuardado)}`],
        ['COBROS INCONSISTENTES', `${summary.inconsistenciasCobro || 0}`],
        ['FACTURAS SIN NOTA · SIN IMPORTE EN NOTA', `${summary.facturasSinNota || 0} · ${summary.facturasConNotaSinImporte || 0}`],
        ['NOTAS SIN RESPALDO', `${summary.facturasSinRespaldo || 0} facturas · saldo ${this.formatCurrency(summary.saldoSinRespaldo)}`]
      ];
      autoTable(doc, {
        startY: y + 4,
        body: [
          ...Array.from({ length: Math.ceil(metricCards.length / 3) }, (_, index) =>
            metricCards.slice(index * 3, index * 3 + 3).map(([label, amount]) => `${label}\n${amount}`)
          )
        ],
        theme: 'grid',
        styles: { fontSize: 6.4, fontStyle: 'bold', cellPadding: 2, lineColor: [210, 220, 232], textColor: [23, 52, 95], fillColor: [247, 250, 253], overflow: 'linebreak' },
        columnStyles: { 0: { cellWidth: contentWidth / 3 }, 1: { cellWidth: contentWidth / 3 }, 2: { cellWidth: contentWidth / 3 } },
        tableWidth: contentWidth,
        margin: { left: marginLeft, right: marginRightWithQr }
      });

      const tramos = Object.values(summary.tramosAntiguedad || {});
      if (tramos.length) {
        autoTable(doc, {
          startY: doc.lastAutoTable.finalY + 3,
          body: [['ANTIGÜEDAD DEL SALDO PENDIENTE · AL DÍA DEL CORTE']],
          theme: 'plain',
          styles: { fontSize: 7.2, fontStyle: 'bold', textColor: [23, 52, 95], cellPadding: 1.2 },
          margin: { left: 10, right: 10 }
        });
        autoTable(doc, {
          startY: doc.lastAutoTable.finalY,
          head: [['Tramo de cobranza', 'Facturas', 'Saldo pendiente (Bs)']],
          body: tramos.map((tramo) => [tramo.etiqueta, String(tramo.facturas || 0), this.formatCurrency(tramo.saldo)]),
          theme: 'grid',
          styles: { fontSize: 6.4, cellPadding: 1.4, lineColor: [210, 220, 232], textColor: [35, 53, 78] },
          headStyles: { fillColor: [23, 52, 95], textColor: [255, 255, 255], fontStyle: 'bold' },
          columnStyles: { 0: { cellWidth: 100 }, 1: { cellWidth: 28, halign: 'right' }, 2: { cellWidth: 38, halign: 'right', fontStyle: 'bold' } },
          tableWidth: 166,
          margin: { left: 10, right: 10 }
        });
      }

      const clientRows = [];
      (report.clientes || []).forEach((client) => {
        const summaryCells = (row, label) => [
          { content: label, styles: { fontStyle: 'bold' } },
          String(row.facturas || 0),
          this.formatCurrency(row.totalFacturado),
          this.formatCurrency(row.totalMultas),
          `${this.formatCurrency(row.retencionCalculada)} / ${this.formatCurrency(row.garantiaAcumulada)}`,
          this.formatCurrency(row.totalPagado),
          this.formatCurrency(row.saldoPendiente),
          this.formatCurrency(row.saldoVencido),
          this.formatCurrency(row.porVencerSaldo),
          this.formatCurrency(row.vencido1a30Saldo),
          this.formatCurrency(row.vencido31a60Saldo),
          this.formatCurrency(row.vencido61a90Saldo),
          this.formatCurrency(row.vencidoMas90Saldo),
          this.formatCurrency(row.sinFechaSaldo),
          `${row.sinNota || 0} · ${this.formatCurrency(row.sinNotaSaldo)}`,
          `${row.facturasSinRespaldo || 0} · ${this.formatCurrency(row.saldoSinRespaldo)}`,
          String(row.facturasConNotasDiferentes || 0),
          String(row.inconsistenciasCobro || 0),
          `${row.facturasConCalculoDiferente || 0} · ${this.formatCurrency(row.diferenciaNetoGuardado)}`
        ];
        clientRows.push(summaryCells(client, `${client.razonSocial || 'Sin razón social'} · ${client.subgrupos?.length || 0} subcuenta(s)`));
        (client.subgrupos || []).forEach((subgrupo) => {
          clientRows.push(summaryCells(subgrupo, `  NIT ${subgrupo.nit || '—'} · ${subgrupo.unidadCliente || 'Sin unidad asignada'}`));
        });
      });
      clientRows.push([
        { content: 'TOTAL GENERAL', styles: { fontStyle: 'bold' } }, String(summary.facturas || 0),
        this.formatCurrency(summary.totalFacturado), this.formatCurrency(summary.totalMultas),
        `${this.formatCurrency(summary.retencionCalculada)} / ${this.formatCurrency(summary.garantiaAcumulada)}`,
        this.formatCurrency(summary.totalPagado),
        this.formatCurrency(summary.saldoPendiente), this.formatCurrency(summary.saldoVencido),
        this.formatCurrency(summary.tramosAntiguedad?.porVencer?.saldo),
        this.formatCurrency(summary.tramosAntiguedad?.vencido1a30?.saldo),
        this.formatCurrency(summary.tramosAntiguedad?.vencido31a60?.saldo),
        this.formatCurrency(summary.tramosAntiguedad?.vencido61a90?.saldo),
        this.formatCurrency(summary.tramosAntiguedad?.vencidoMas90?.saldo),
        this.formatCurrency(summary.tramosAntiguedad?.sinFecha?.saldo),
        `${summary.facturasSinNota || 0} · ${this.formatCurrency(summary.saldoSinNota)}`,
        `${summary.facturasSinRespaldo || 0} · ${this.formatCurrency(summary.saldoSinRespaldo)}`,
        String(summary.facturasConNotasDiferentes || 0),
        String(summary.inconsistenciasCobro || 0),
        `${summary.facturasConCalculoDiferente || 0} · ${this.formatCurrency(summary.diferenciaNetoGuardado)}`
      ]);
      autoTable(doc, {
        startY: doc.lastAutoTable.finalY + 3,
        body: [['SALDOS POR CLIENTE · razón social con subcuentas por NIT/unidad; no sumar los dos niveles']],
        theme: 'plain',
        styles: { fontSize: 7.2, fontStyle: 'bold', textColor: [23, 52, 95], cellPadding: 1.2 },
        margin: { left: 10, right: 10 }
      });
      autoTable(doc, {
        startY: doc.lastAutoTable.finalY,
        head: [['Cliente / subcuenta', 'Facturas', 'Facturado', 'Multas', 'Retención calc. / garantía cobrada', 'Pagado', 'Saldo', 'Vencido', 'Por vencer', '1–30 d', '31–60 d', '61–90 d', '>90 d', 'Sin fecha', 'Sin nota · n/Bs', 'Sin respaldo · n/Bs', 'Notas difieren · n', 'Cobro inconsistente · n', 'Neto difiere · n/Bs (abs.)']],
        body: clientRows.length ? clientRows : [['Sin clientes', '0', ...Array(12).fill(this.formatCurrency(0)), '0 · Bs 0,00', '0 · Bs 0,00', '0', '0', '0 · Bs 0,00']],
        theme: 'grid',
        styles: { fontSize: 5.4, cellPadding: 1, lineColor: [210, 220, 232], textColor: [35, 53, 78], overflow: 'linebreak', valign: 'middle' },
        headStyles: { fillColor: [23, 52, 95], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 5.2 },
        alternateRowStyles: { fillColor: [248, 250, 253] },
        columnStyles: {
          0: { cellWidth: 42 }, 1: { cellWidth: 12, halign: 'right' }, 2: { cellWidth: 17, halign: 'right' },
          3: { cellWidth: 15, halign: 'right' }, 4: { cellWidth: 18, halign: 'right' },
          5: { cellWidth: 18, halign: 'right' }, 6: { cellWidth: 18, halign: 'right', fontStyle: 'bold' },
          7: { cellWidth: 18, halign: 'right' }, 8: { cellWidth: 16, halign: 'right' },
          9: { cellWidth: 14, halign: 'right' }, 10: { cellWidth: 14, halign: 'right' },
          11: { cellWidth: 14, halign: 'right' }, 12: { cellWidth: 14, halign: 'right' }, 13: { cellWidth: 14, halign: 'right' },
          14: { cellWidth: 19, halign: 'right' }, 15: { cellWidth: 21, halign: 'right' },
          16: { cellWidth: 12, halign: 'right' }, 17: { cellWidth: 14, halign: 'right' }, 18: { cellWidth: 21, halign: 'right' }
        },
        margin: { left: 10, right: 10 },
        rowPageBreak: 'avoid'
      });

      const groupedDetailRows = [];
      let previousCompany = '';
      let previousSubaccount = '';
      rows.forEach((invoice) => {
        const company = String(invoice.razonSocial || 'Sin razón social');
        const companyKey = this.normalizeText(company);
        const subaccount = `${invoice.nit || 'Sin NIT'} · ${invoice.unidadCliente || 'Sin unidad asignada'}`;
        const subaccountKey = `${companyKey}|${this.normalizeText(subaccount)}`;
        if (companyKey !== previousCompany) {
          groupedDetailRows.push([{ content: company.toUpperCase(), colSpan: 14, styles: { fillColor: [229, 237, 247], textColor: [23, 52, 95], fontStyle: 'bold' } }]);
          previousCompany = companyKey;
          previousSubaccount = '';
        }
        if (subaccountKey !== previousSubaccount) {
          groupedDetailRows.push([{ content: `Subcuenta · ${subaccount}`, colSpan: 14, styles: { fillColor: [244, 247, 251], textColor: [61, 82, 111], fontStyle: 'bold' } }]);
          previousSubaccount = subaccountKey;
        }

        const notaComparison = invoice.diferenciaNotasFactura == null
          ? (invoice.notas?.length ? 'Notas sin todos los importes para comparar' : '')
          : (invoice.notasCoincidenFactura
            ? `Total de notas ${this.formatCurrency(invoice.importeNotasTotal)} · coincide con factura`
            : `Total de notas ${this.formatCurrency(invoice.importeNotasTotal)} · diferencia ${this.formatCurrency(invoice.diferenciaNotasFactura)} frente a factura`);
        const support = [
          ...(invoice.notas || []).map((nota) => {
            return `Nota ${nota.numero || '—'} · ${this.formatNoteDate(nota.fecha)} · vence ${this.formatNoteDate(nota.fechaLimitePago)} · ${nota.importe == null ? 'sin importe' : this.formatCurrency(nota.importe)}${nota.documentos?.length ? ` · Respaldo: ${nota.documentos.join(', ')}` : ' · SIN RESPALDO'}`;
          }),
          ...(notaComparison ? [notaComparison] : []),
          ...(invoice.multa > 0 ? [`Multa ${invoice.multaDetalle?.numero ? `N.º ${invoice.multaDetalle.numero} · ` : ''}${this.formatCurrency(invoice.multa)}${invoice.multaDetalle?.fecha ? ` · ${this.formatNoteDate(invoice.multaDetalle.fecha)}` : ''}${invoice.multaDetalle?.documento ? ` · Respaldo: ${invoice.multaDetalle.documento}` : ''}`] : []),
          ...(invoice.calculoDifiere ? [`ALERTA · neto registrado ${this.formatCurrency(invoice.netoACobrar)} vs cálculo actual ${this.formatCurrency(invoice.netoCalculado)}`] : []),
          ...(invoice.pagos || []).map((pago) => `Pago ${pago.numero || '—'} · ${this.formatNoteDate(pago.fecha)} · ${this.formatCurrency(pago.importe)}${pago.registradoAt ? ` · registrado ${pago.registradoAt}` : ''}${pago.registradoPorNombre ? ` · por ${pago.registradoPorNombre}` : ''}${pago.registradoPorUserId ? ` · usuario ID ${pago.registradoPorUserId}` : ''}`),
          ...(invoice.numeroDocumentoCobro ? [`Imputación ${invoice.numeroDocumentoCobro} · ${this.formatNoteDate(invoice.fechaDocumentoCobro)}`] : [])
        ].join('\n') || 'Sin nota ni pago';
        const collectionStatus = invoice.estadoReporte === 'VENCIDO' ? 'VENCIDO' : (invoice.estadoCobro || 'PENDIENTE');
        const alertLabels = {
          SIN_NOTA: 'Falta nota',
          SIN_RESPALDO_DOCUMENTAL: 'Falta respaldo documental',
          NOTA_SIN_IMPORTE: 'Nota sin importe',
          NOTA_DIFIERE_DE_FACTURA: 'Nota difiere de factura',
          CALCULO_DIFIERE: 'Neto guardado difiere del cálculo',
          INCONSISTENCIA_DE_COBRO: 'Revisar cobro'
        };
        const alerts = (invoice.observaciones || []).map((alert) => alertLabels[alert] || alert);
        const status = `${collectionStatus}${invoice.estadoFiscal ? `\nFiscal: ${invoice.estadoFiscal}` : ''}${alerts.length ? `\n${alerts.join(' · ')}` : ''}`;
        groupedDetailRows.push([
          this.formatNoteDate(invoice.fechaFactura),
          invoice.numeroFactura || '—',
          `${invoice.razonSocial || '—'}\nNIT ${invoice.nit || '—'} · ${invoice.unidadCliente || 'Sin unidad asignada'}`,
          (invoice.tiposServicio || []).join(' / '),
          this.formatCurrency(invoice.totalFactura),
          this.formatCurrency(invoice.multa),
          `${Number(invoice.retencionPorcentaje || 0).toLocaleString('es-BO')}%\n${this.formatCurrency(invoice.retencion)}`,
          this.formatCurrency(invoice.netoCalculado),
          this.formatCurrency(invoice.netoACobrar),
          this.formatCurrency(invoice.pagado),
          this.formatCurrency(invoice.saldoPendiente),
          this.formatNoteDate(invoice.fechaVencimiento),
          status,
          support
        ]);
      });

      autoTable(doc, {
        startY: doc.lastAutoTable.finalY + 3,
        head: [['Fecha', 'N.º factura', 'Cliente / NIT', 'Tipo', 'Facturado (Bs)', 'Multa (Bs)', 'Retención % / Bs', 'Neto calc. (Bs)', 'Neto registrado (Bs)', 'Pagado (Bs)', 'Saldo (Bs)', 'Vence', 'Estado', 'Notas, pagos, multa y documento con imputación']],
        body: groupedDetailRows.length ? groupedDetailRows : [['—', '—', 'Sin facturas para estos filtros', '—', '0,00', '0,00', '0% / 0,00', '0,00', '0,00', '0,00', '0,00', '—', '—', '—']],
        theme: 'grid',
        styles: { fontSize: 5.6, cellPadding: 1, lineColor: [210, 220, 232], textColor: [35, 53, 78], overflow: 'linebreak', valign: 'middle' },
        headStyles: { fillColor: [23, 52, 95], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 5.5 },
        alternateRowStyles: { fillColor: [248, 250, 253] },
        columnStyles: {
          0: { cellWidth: 14 }, 1: { cellWidth: 17, fontStyle: 'bold' }, 2: { cellWidth: 49 }, 3: { cellWidth: 16 },
          4: { cellWidth: 18, halign: 'right' }, 5: { cellWidth: 15, halign: 'right' }, 6: { cellWidth: 19, halign: 'right' },
          7: { cellWidth: 17, halign: 'right' }, 8: { cellWidth: 17, halign: 'right' }, 9: { cellWidth: 17, halign: 'right' },
          10: { cellWidth: 17, halign: 'right', fontStyle: 'bold' }, 11: { cellWidth: 14 }, 12: { cellWidth: 18, fontStyle: 'bold' }, 13: { cellWidth: 76 }
        },
        margin: { left: 10, right: 10 },
        rowPageBreak: 'avoid'
      });

      const pageCount = doc.internal.getNumberOfPages();
      for (let page = 1; page <= pageCount; page += 1) {
        doc.setPage(page);
        doc.setDrawColor(210, 220, 232);
        doc.line(10, pageHeight - 11, pageWidth - 10, pageHeight - 11);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(6.3);
        doc.setTextColor(88, 104, 126);
        doc.text(`Corte ${bundle.codigo} · SAFE · ${generatedBy}`, 10, pageHeight - 6);
        doc.text(`Página ${page} de ${pageCount}`, pageWidth - 10, pageHeight - 6, { align: 'right' });
      }

      doc.save(`tesoreria-cuentas-por-cobrar-${bundle.codigo.toLowerCase()}.pdf`);
    },
    async generarReporteTesoreria() {
      if (this.tesoreriaLoading) return;
      const importeFactura = this.parseImporteContrato(this.filters.importeFactura);
      if (this.filters.importeFactura && importeFactura === null) {
        this.tesoreriaError = 'Ingresa un importe válido con hasta dos decimales en el filtro superior.';
        return;
      }
      this.tesoreriaLoading = true;
      this.tesoreriaError = '';

      try {
        const payload = {
          ...this.tesoreriaFilters,
          buscar: this.searchTerm || null,
          numeroFactura: this.filters.numeroFactura || null,
          importeFactura: importeFactura === null || importeFactura === undefined ? null : Number(importeFactura).toFixed(2)
        };
        const bundle = await this.$admin.$post('ventas/reportes/servicios-contrato/tesoreria', payload);
        this.tesoreriaLastReport = {
          codigo: bundle.codigo,
          verificationUrl: bundle.verificationUrl,
          reporte: { resumen: bundle?.reporte?.resumen || {} }
        };
        await this.buildTreasuryPdf(bundle);
        this.$toast?.success?.(`Corte ${bundle.codigo} generado y registrado para verificación.`);
      } catch (error) {
        const data = error?.response?.data || {};
        const fieldError = Object.values(data.errors || {})[0]?.[0];
        this.tesoreriaError = fieldError || data.message || 'No se pudo generar el reporte de Tesorería.';
      } finally {
        this.tesoreriaLoading = false;
      }
    },
    clearSearch() {
      this.searchTerm = '';
      this.filters.numeroFactura = '';
      this.filters.importeFactura = '';
      this.filtroFacturaError = '';
      if (this.error || this.filtrosReporteAplicados.numeroFactura || this.filtrosReporteAplicados.importeFactura !== null) {
        return this.aplicarFiltrosFacturas();
      }
    },
    async openClientModal(item, nit = '', empresaCodigoCliente = null) {
      if (!item) {
        this.activeClient = null;
        return;
      }

      if (!this.activeClient || this.companyKey(this.activeClient) !== this.companyKey(item)) {
        this.gestionGarantias = null;
      }

      this.activeClient = {
        ...(item || {}),
        ...(nit ? { nit, nits: nit === 'SIN NIT' ? [] : [nit] } : {}),
        ...(empresaCodigoCliente !== null ? { empresaCodigoCliente: empresaCodigoCliente === '__SIN_UNIDAD__' ? '' : empresaCodigoCliente } : {}),
        rows: []
      };
      this.detailLoading = true;

      try {
        const params = new URLSearchParams();
        if (nit) {
          params.append('nit', String(nit));
        }
        if (empresaCodigoCliente !== null) {
          params.append('empresaCodigoCliente', String(empresaCodigoCliente));
        }
        if (item?.razonSocial) {
          params.append('razonSocial', String(item.razonSocial));
        }

        const response = await this.$admin.$get(`ventas/reportes/servicios-contrato/detalle?${params.toString()}`);
        this.activeClient = response?.cliente
          ? { ...(item || {}), ...(response.cliente || {}), detalleNit: nit, detalleEmpresaCodigoCliente: empresaCodigoCliente }
          : { ...(item || {}), rows: [], detalleNit: nit, detalleEmpresaCodigoCliente: empresaCodigoCliente };
        this.retencionForm.porcentaje = String(this.activeClient?.retencionPorcentaje ?? 0);
        if (!this.gestionesGarantias.includes(this.gestionGarantias)) {
          this.gestionGarantias = this.activeClient.garantiasAnuales?.[0]?.gestion ?? this.gestionesGarantias[0];
        }
      } catch (err) {
        this.activeClient = {
          ...(item || {}),
          rows: [],
          detalleNit: nit,
          detalleEmpresaCodigoCliente: empresaCodigoCliente
        };
        this.retencionForm.porcentaje = String(this.activeClient?.retencionPorcentaje ?? 0);
        this.error = err?.response?.data?.message || 'No se pudo consultar el detalle del cliente.';
      } finally {
        this.detailLoading = false;
      }
    },
    openNotaFacturaModal(invoice, nota = null) {
      if (!this.puedeModificarNotasFactura(invoice) || this.notaGuardandoVentaId !== null) return;

      this.notaFacturaError = '';
      this.notaFacturaModal = invoice;
      this.notaFacturaEditada = nota;
      const codigoCliente = String(invoice?.empresaCodigoCliente || '').trim();
      const gruposFactor = this.unidadClienteGrupos(
        invoice?.razonSocial || this.activeClient?.razonSocial || '',
        codigoCliente
      );
      const codigoValidoParaCliente = gruposFactor.some((grupo) =>
        grupo.unidades.some((unidad) => unidad.codigo.toUpperCase() === codigoCliente.toUpperCase())
      );
      this.notaFacturaForm = {
        archivosNota: [],
        numeroNota: nota?.numero || '',
        importeNota: nota?.importe == null ? '' : String(nota.importe),
        fechaNota: nota?.fecha || this.localDateInputValue(),
        importeMulta: nota?.multaImporte == null ? '' : String(nota.multaImporte),
        empresaCodigoCliente: codigoValidoParaCliente ? codigoCliente : ''
      };
    },
    handleNotaFacturaFiles(event) {
      const files = Array.from(event?.target?.files || []);
      if (!files.length) {
        this.notaFacturaForm.archivosNota = [];
        return;
      }

      if (files.length > 10) {
        this.notaFacturaForm.archivosNota = [];
        event.target.value = '';
        this.$toast?.error?.('Puedes agregar hasta 10 documentos por carga.');
        return;
      }

      const invalidFile = files.find((file) => {
        const extension = String(file.name || '').toLowerCase().split('.').pop();
        return !['pdf', 'doc', 'docx'].includes(extension) || Number(file.size || 0) > 20 * 1024 * 1024;
      });
      if (invalidFile) {
        this.notaFacturaForm.archivosNota = [];
        event.target.value = '';
        const extension = String(invalidFile.name || '').toLowerCase().split('.').pop();
        this.$toast?.error?.(!['pdf', 'doc', 'docx'].includes(extension)
          ? 'Cada documento debe ser PDF, DOC o DOCX.'
          : 'Cada documento no puede superar los 20 MB.');
        return;
      }

      this.notaFacturaForm.archivosNota = files;
    },
    closeNotaFacturaModal() {
      if (this.notaGuardandoVentaId !== null) return;
      this.notaFacturaModal = null;
      this.notaFacturaEditada = null;
      this.notaFacturaError = '';
    },
    async uploadNotaFactura() {
      const ventaId = Number(this.notaFacturaModal?.ventaId || 0);
      const archivosNota = this.notaFacturaForm.archivosNota;
      if (!this.notaFacturaPuedeGuardarse || this.notaGuardandoVentaId !== null) return;

      const formData = new FormData();
      archivosNota.forEach((archivo) => formData.append('archivoNotas[]', archivo));
      formData.append('numeroNota', String(this.notaFacturaForm.numeroNota));
      formData.append('importeNota', this.parseImporteContrato(this.notaFacturaForm.importeNota).toFixed(2));
      formData.append('fechaNota', String(this.notaFacturaForm.fechaNota));
      formData.append('multaImporte', this.parseImporteContrato(this.notaFacturaForm.importeMulta)?.toFixed(2) ?? '');
      if (this.unidadClienteOpcionesModal.length) {
        formData.append('empresaCodigoCliente', String(this.notaFacturaForm.empresaCodigoCliente || ''));
      }
      const notaId = this.notaFacturaEditada?.id;
      const ruta = notaId ? `ventas/${ventaId}/notas-factura/${encodeURIComponent(notaId)}` : `ventas/${ventaId}/notas-factura`;
      this.notaFacturaError = '';
      this.notaGuardandoVentaId = ventaId;

      try {
        const response = await this.$admin.$post(ruta, formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        this.notaFacturaModal = null;
        this.notaFacturaEditada = null;
        this.$toast?.success?.(response?.message || 'Nota guardada.');
        await this.recargarFacturasCliente();
        if (formData.has('empresaCodigoCliente')) await this.loadReport();
      } catch (error) {
        this.notaFacturaError = this.mensajeErrorAccionContrato(error, 'No se pudo guardar la nota.');
      } finally {
        this.notaGuardandoVentaId = null;
      }
    },
    async eliminarNotaFactura(invoice, nota) {
      if (!this.puedeModificarNotasFactura(invoice) || !nota?.id || this.notaGuardandoVentaId !== null) return;

      const confirmacion = await this.$swal.fire({
        target: this.$refs.detalleFacturasBackdrop,
        icon: 'warning',
        titleText: nota.numero ? `Eliminar nota ${nota.numero}` : 'Eliminar nota',
        text: `Esta nota se quitará de la factura ${invoice.numeroFactura}.`,
        showCancelButton: true,
        confirmButtonText: 'Eliminar',
        cancelButtonText: 'Cancelar'
      });
      if (!confirmacion.isConfirmed || this.notaGuardandoVentaId !== null) return;

      this.notaGuardandoVentaId = invoice.ventaId;
      try {
        const response = await this.$admin.$delete(`ventas/${invoice.ventaId}/notas-factura/${encodeURIComponent(nota.id)}`);
        this.$toast?.success?.(response?.message || 'Nota eliminada.');
        await this.recargarFacturasCliente();
      } catch (error) {
        this.$toast?.error?.(this.mensajeErrorAccionContrato(error, 'No se pudo eliminar la nota.'));
      } finally {
        this.notaGuardandoVentaId = null;
      }
    },
    async recargarFacturasCliente() {
      const cliente = this.activeClient;
      if (cliente) await this.openClientModal(cliente, cliente.detalleNit || '', cliente.detalleEmpresaCodigoCliente ?? null);
    },
    async guardarRetencionCliente() {
      if (!this.puedeGestionarNotasYCobros || this.detailLoading || this.retencionSaving || this.retencionForm.porcentaje === '') return;
      const razonSocial = String(this.activeClient?.razonSocial || '').trim();
      const porcentaje = Number(this.retencionForm.porcentaje);
      if (!razonSocial) {
        this.$toast?.error?.('No se pudo identificar la razón social del cliente.');
        return;
      }
      if (!Number.isFinite(porcentaje) || porcentaje < 0 || porcentaje > 100) {
        this.$toast?.error?.('Ingresa un porcentaje de retención entre 0 y 100.');
        return;
      }

      this.retencionSaving = true;
      try {
        const response = await this.$admin.$put('ventas/reportes/servicios-contrato/retencion', {
          razonSocial,
          retencionPorcentaje: porcentaje
        });
        const retencionPorcentaje = Number(response?.retencionPorcentaje ?? porcentaje);
        this.activeClient = { ...this.activeClient, retencionPorcentaje };
        this.retencionForm.porcentaje = String(retencionPorcentaje);
        this.report = {
          ...this.report,
          clientes: (this.report?.clientes || []).map((item) =>
            this.normalizeText(item?.razonSocial) === this.normalizeText(razonSocial)
              ? { ...item, retencionPorcentaje }
              : item
          )
        };
        this.$toast?.success?.(response?.message || 'Retención del cliente guardada.');
      } catch (error) {
        this.$toast?.error?.(this.mensajeErrorAccionContrato(error, 'No se pudo guardar la retención del cliente.'));
      } finally {
        this.retencionSaving = false;
      }
    },
    openPagoFacturaModal(invoice) {
      if (this.cobrandoConformeVentaId !== null) return;
      if (!this.puedeCobrarConforme(invoice) && !this.facturaCobrada(invoice) && !this.pagosFactura(invoice).length) return;

      this.pagoFacturaForm = { numeroPago: '', fechaPago: '', importePagado: '' };
      this.pagoFacturaError = '';
      this.pagoFacturaModal = invoice;
    },
    closePagoFacturaModal() {
      if (this.cobrandoConformeVentaId !== null) return;
      this.pagoFacturaModal = null;
      this.pagoFacturaError = '';
    },
    actualizarCobroFactura(ventaId, cobro) {
      if (this.pagoFacturaModal?.ventaId === ventaId) {
        this.pagoFacturaModal = { ...this.pagoFacturaModal, contratoCobro: cobro };
      }
      if (this.activeClient) {
        this.activeClient = {
          ...this.activeClient,
          rows: (this.activeClient.rows || []).map((row) =>
            Number(row.ventaId) === ventaId ? { ...row, contratoCobro: cobro } : row
          )
        };
      }
    },
    async cobrarConforme() {
      if (!this.pagoFacturaModal || this.pagoConfirmacionBloqueo || this.cobrandoConformeVentaId !== null) return;

      const ventaId = Number(this.pagoFacturaModal.ventaId);
      this.pagoFacturaError = '';
      this.cobrandoConformeVentaId = ventaId;
      try {
        const response = await this.$admin.$post(`ventas/${ventaId}/cobrar-conforme`, {
          numeroPago: this.pagoFacturaForm.numeroPago,
          fechaPago: this.pagoFacturaForm.fechaPago,
          importePagado: this.pagoAConfirmar.importe.toFixed(2)
        });
        this.pagoFacturaForm = { numeroPago: '', fechaPago: '', importePagado: '' };
        this.$toast?.success?.(response?.message || 'Pago registrado.');
        if (response?.cobro) {
          this.actualizarCobroFactura(ventaId, response.cobro);
          if (response.cobro.estado === 'COBRADO') await this.recargarFacturasCliente();
        }
      } catch (error) {
        this.pagoFacturaError = this.mensajeErrorAccionContrato(error, 'No se pudo guardar el pago.');
        if ([409, 422].includes(error?.response?.status)) {
          await this.recargarFacturasCliente();
          const facturaActualizada = this.activeInvoices.find((invoice) => invoice.ventaId === ventaId);
          if (facturaActualizada) this.pagoFacturaModal = facturaActualizada;
        }
      } finally {
        this.cobrandoConformeVentaId = null;
      }
    },
    abrirDocumentoCobro(invoice) {
      if (!this.puedeGestionarNotasYCobros || !invoice?.ventaId || !this.facturaCobrada(invoice)) return;
      this.documentoCobroModal = invoice;
      this.documentoCobroForm = {
        numeroDocumento: invoice.contratoCobro.numeroDocumento || '',
        fechaDocumento: invoice.contratoCobro.fechaDocumento || ''
      };
      this.documentoCobroError = '';
    },
    cerrarDocumentoCobro() {
      if (this.documentoCobroGuardando) return;
      this.documentoCobroModal = null;
      this.documentoCobroError = '';
    },
    async guardarDocumentoCobro() {
      const factura = this.documentoCobroModal;
      const { numeroDocumento, fechaDocumento } = this.documentoCobroForm;
      if (!this.puedeGestionarNotasYCobros || !factura || !numeroDocumento.trim() || this.documentoCobroGuardando) return;

      this.documentoCobroGuardando = true;
      this.documentoCobroError = '';
      try {
        const response = await this.$admin.$put(`ventas/${factura.ventaId}/documento-cobro`, {
          numeroDocumento: numeroDocumento.trim(),
          fechaDocumento: fechaDocumento || null
        });
        this.actualizarCobroFactura(factura.ventaId, response.cobro);
        this.documentoCobroModal = null;
        this.$toast?.success?.('Documento con imputación guardado.');
      } catch (error) {
        this.documentoCobroError = this.mensajeErrorAccionContrato(error, 'No se pudo guardar el documento con imputación.');
      } finally {
        this.documentoCobroGuardando = false;
      }
    },
    abrirDocumentosNota(invoice, nota, indice = 0) {
      if (!invoice?.ventaId || !nota?.id || !nota.documentos.length) return;
      this.documentosNotaModal = { ventaId: invoice.ventaId, numeroFactura: invoice.numeroFactura, nota };
      return this.seleccionarDocumentoNota(indice);
    },
    rutaDocumentoNota(modal, indice) {
      return `ventas/${modal.ventaId}/notas-factura/${encodeURIComponent(modal.nota.id)}/documentos/${indice}`;
    },
    async seleccionarDocumentoNota(indice) {
      const modal = this.documentosNotaModal;
      if (!modal?.nota.documentos[indice]) return;

      const solicitud = ++this.documentoSolicitud;
      this.documentoIndice = indice;
      this.documentoError = '';
      this.documentoCargando = true;
      this.revocarVistaDocumentoNota();

      try {
        const pdf = await this.$admin.$get(this.rutaDocumentoNota(modal, indice), { responseType: 'blob' });
        if (solicitud === this.documentoSolicitud) {
          this.documentoVistaUrl = URL.createObjectURL(new Blob([pdf], { type: 'application/pdf' }));
        }
      } catch (error) {
        const mensaje = await this.mensajeErrorDocumentoNota(error, 'No se pudo cargar la vista previa.');
        if (solicitud === this.documentoSolicitud) this.documentoError = mensaje;
      } finally {
        if (solicitud === this.documentoSolicitud) this.documentoCargando = false;
      }
    },
    async descargarDocumentoNota() {
      const modal = this.documentosNotaModal;
      const documento = this.documentoNotaActivo;
      const indice = this.documentoIndice;
      if (!modal || !documento || this.documentoDescargando) return;

      this.documentoDescargando = true;
      try {
        const archivo = await this.$admin.$get(this.rutaDocumentoNota(modal, indice), {
          params: { descargar: true },
          responseType: 'blob'
        });
        saveAs(archivo, documento.nombre || `documento.${this.notaFacturaExtension(documento)}`);
      } catch (error) {
        this.$toast?.error?.(await this.mensajeErrorDocumentoNota(error, 'No se pudo descargar el documento.'));
      } finally {
        if (modal === this.documentosNotaModal) this.documentoDescargando = false;
      }
    },
    async mensajeErrorDocumentoNota(error, fallback) {
      const datos = error?.response?.data;
      if (typeof datos?.text === 'function') {
        try {
          return JSON.parse(await datos.text()).message || fallback;
        } catch {
          return fallback;
        }
      }
      return this.mensajeErrorAccionContrato(error, fallback);
    },
    revocarVistaDocumentoNota() {
      if (!this.documentoVistaUrl) return;
      URL.revokeObjectURL(this.documentoVistaUrl);
      this.documentoVistaUrl = '';
    },
    closeDocumentosNota() {
      this.documentoSolicitud++;
      this.documentosNotaModal = null;
      this.documentoCargando = false;
      this.documentoDescargando = false;
      this.documentoError = '';
      this.revocarVistaDocumentoNota();
    },
    mensajeErrorAccionContrato(error, fallback) {
      const data = error?.response?.data;
      if (data?.required_permission?.includes('ventas.contratos.cobros')) {
        return 'Tu sesión requiere permiso para gestionar cobros de Servicios contrato y ECA.';
      }
      if (data?.required_permission?.includes('ventas.write')) {
        return 'Tu sesión requiere el permiso Crear/editar ventas para esta acción.';
      }
      const fieldError = Object.values(data?.errors || {})[0]?.[0];
      return fieldError || data?.message || data?.error || fallback;
    },
    closeClientModal() {
      if (this.notaGuardandoVentaId !== null || this.cobrandoConformeVentaId !== null || this.documentoCobroGuardando || this.retencionSaving) return;
      this.activeClient = null;
      this.detailLoading = false;
      this.closeNotaFacturaModal();
      this.closePagoFacturaModal();
      this.cerrarDocumentoCobro();
      this.closeDocumentosNota();
    },
    aplicarFiltrosFacturas() {
      const { limite, numeroFactura, importeFactura: importeIngresado } = this.filters;
      const importeFactura = this.parseImporteContrato(importeIngresado);
      this.filtroFacturaError = '';
      if (importeIngresado && importeFactura === null) {
        this.filtroFacturaError = 'Ingresa un importe válido con hasta dos decimales.';
        return;
      }
      return this.loadReport({ limite, numeroFactura, importeFactura });
    },
    parametrosReporteContrato(filtros = this.filtrosReporteAplicados) {
      const params = new URLSearchParams({ limite: String(filtros.limite) });
      if (filtros.numeroFactura) params.append('numeroFactura', filtros.numeroFactura);
      if (filtros.importeFactura !== null) params.append('importeFactura', filtros.importeFactura.toFixed(2));
      return params;
    },
    async loadReport(filtros = this.filtrosReporteAplicados) {
      if (this.load) return;
      this.load = true;
      this.error = '';

      try {
        const params = this.parametrosReporteContrato(filtros);
        const response = await this.$admin.$get(`ventas/reportes/servicios-contrato?${params.toString()}`);
        this.filtrosReporteAplicados = filtros;
        this.report = {
          resumen: response?.resumen || this.report.resumen,
          clientes: Array.isArray(response?.clientes) ? response.clientes : []
        };
      } catch (err) {
        this.error = err?.response?.data?.message || 'No se pudo consultar el consolidado de contratos y ECA.';
      } finally {
        this.load = false;
      }
    }
  }
};
</script>

<style scoped>
.service-report-page {
  padding: 1rem 0 1.6rem;
}

.service-report-shell {
  width: 100%;
}

.service-hero-card {
  padding: 1.1rem;
  border-radius: 28px;
  background: linear-gradient(180deg, #fcfdff 0%, #f6f9ff 100%);
  border: 1px solid #dfe7f4;
  box-shadow: 0 22px 50px rgba(29, 51, 96, 0.08);
}

.service-kicker {
  margin: 0 0 0.35rem;
  font-size: 0.7rem;
  font-weight: 800;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: #7d8ca4;
}

.service-hero-copy h1 {
  margin: 0;
  color: #1c3563;
  font-size: 1.9rem;
  font-weight: 900;
}

.service-hero-copy p {
  margin: 0.5rem 0 0;
  color: #67778f;
  max-width: 780px;
  line-height: 1.55;
}

.service-toolbar {
  margin-top: 1.3rem;
  display: grid;
  grid-template-columns: minmax(200px, 1fr) minmax(110px, 0.28fr) minmax(150px, 0.35fr) 120px auto;
  gap: 0.9rem;
  align-items: end;
}

.service-field {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 0.45rem;
}

.service-field span {
  font-size: 0.7rem;
  font-weight: 800;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: #7182a0;
}

.service-field input,
.service-field select {
  min-height: 48px;
  border-radius: 15px;
  border: 1px solid #d5e0f1;
  background: #fff;
  padding: 0.85rem 1rem;
  color: #1d335f;
  outline: none;
}

.service-toolbar-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  justify-content: flex-end;
}

.treasury-report-card {
  margin-top: 1.1rem;
  padding: 1rem 1.1rem;
  border: 1px solid #d8e7e9;
  border-radius: 22px;
  background: linear-gradient(135deg, #f4fbfa 0%, #ffffff 68%);
  box-shadow: 0 10px 24px rgba(12, 91, 96, 0.05);
}

.treasury-report-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}

.treasury-report-heading h3 {
  margin: 0;
  color: #17345f;
  font-size: 1.15rem;
  font-weight: 850;
}

.treasury-report-heading p:last-child {
  margin: 0.25rem 0 0;
  color: #66778f;
  font-size: 0.82rem;
}

.treasury-report-badge {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  padding: 0.5rem 0.75rem;
  border: 1px solid #c7e7e2;
  border-radius: 999px;
  background: #e9f8f5;
  color: #087f83;
  font-size: 0.75rem;
  font-weight: 800;
  white-space: nowrap;
}

.treasury-report-toolbar {
  display: grid;
  grid-template-columns: minmax(150px, 0.9fr) minmax(150px, 0.9fr) minmax(170px, 1fr) minmax(155px, 0.9fr) auto;
  align-items: end;
  gap: 0.75rem;
  margin-top: 1rem;
}

.treasury-report-button {
  background: linear-gradient(135deg, #078d8d 0%, #08757d 100%);
  box-shadow: 0 12px 22px rgba(8, 127, 131, 0.18);
  white-space: nowrap;
}

.treasury-report-help {
  margin: 0.65rem 0 0;
  color: #71819a;
  font-size: 0.75rem;
}

.treasury-report-error {
  margin-top: 0.65rem;
  padding: 0.65rem 0.8rem;
  border: 1px solid #f1c8c8;
  border-radius: 12px;
  background: #fff5f5;
  color: #a22b2b;
  font-size: 0.82rem;
}

.treasury-report-result {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  margin-top: 0.75rem;
  padding: 0.7rem 0.85rem;
  border: 1px solid #c9e9d8;
  border-radius: 13px;
  background: #f1fbf5;
  color: #17613e;
  font-size: 0.8rem;
}

.treasury-report-result div {
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
}

.treasury-report-result a {
  color: #087f83;
  font-weight: 800;
  white-space: nowrap;
}

.service-btn {
  min-height: 48px;
  border-radius: 15px;
  border: 1px solid transparent;
  padding: 0 1rem;
  display: inline-flex;
  align-items: center;
  gap: 0.55rem;
  font-weight: 700;
  cursor: pointer;
}

.service-btn-primary {
  background: linear-gradient(135deg, #3a67d8 0%, #2853c7 100%);
  color: #fff;
  box-shadow: 0 14px 24px rgba(40, 83, 199, 0.2);
}

.service-btn-secondary {
  background: #fff;
  border-color: #d5e0f1;
  color: #315094;
}

.service-btn:disabled {
  cursor: not-allowed;
  opacity: 0.6;
}

.service-btn-inline {
  min-height: 38px;
  padding: 0 0.8rem;
  border-radius: 12px;
  white-space: nowrap;
}

.service-error-card,
.service-table-card {
  margin-top: 1.1rem;
  border-radius: 24px;
  border: 1px solid #dfe7f4;
  background: #fff;
  padding: 1rem;
}

.service-summary-grid {
  margin-top: 1.1rem;
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 0.9rem;
}

.service-summary-card {
  border-radius: 20px;
  border: 1px solid #dfe7f4;
  background: #fff;
  padding: 0.95rem 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.service-summary-card span {
  font-size: 0.72rem;
  font-weight: 800;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: #7a88a2;
}

.service-summary-card strong {
  color: #16366c;
  font-size: 1.6rem;
  font-weight: 900;
}

.service-summary-card-money {
  background: linear-gradient(135deg, #f7fcf7 0%, #f0fbf3 100%);
}

.service-table-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 0.8rem;
}

.service-table-head h3 {
  margin: 0;
  color: #18376b;
  font-size: 1.2rem;
  font-weight: 800;
}

.service-table-head p {
  margin: 0.2rem 0 0;
  color: #7182a0;
}

.service-empty-state {
  border-radius: 18px;
  border: 1px dashed #d4dff0;
  background: #f9fbff;
  padding: 2rem 1.2rem;
  text-align: center;
}

.service-empty-state h3 {
  margin: 0;
  color: #1b3766;
}

.service-empty-state p {
  margin: 0.45rem 0 0;
  color: #6e7c95;
}

.service-table-wrap {
  overflow: auto;
}

.service-table {
  width: 100%;
  border-collapse: collapse;
  min-width: 980px;
}

.service-table th,
.service-table td {
  border-bottom: 1px solid #e7eef8;
  padding: 0.95rem 0.75rem;
  text-align: left;
  vertical-align: top;
  color: #2c426d;
}

.service-table th {
  font-size: 0.74rem;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #7a88a2;
}

.service-company-actions {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 0.35rem;
  min-width: 145px;
}

.service-company-actions .service-btn + .service-btn {
  margin-top: 0;
}

.company-toggle {
  display: inline-flex;
  width: 1.3rem;
  height: 1.3rem;
  align-items: center;
  justify-content: center;
  margin-right: 0.35rem;
  border-radius: 50%;
  background: #e8f4f4;
  color: #007f87;
  font-weight: 900;
}

.service-subgroups-row > td {
  padding: 0.8rem 1rem 1rem;
  background: #f7fafc;
}

.service-subgroups-wrap {
  overflow: auto;
  padding: 0.8rem;
  border: 1px solid #dce7f2;
  border-radius: 12px;
  background: #fff;
}

.service-subgroups-title {
  margin-bottom: 0.55rem;
  color: #526582;
  font-size: 0.74rem;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.service-subgroups-table {
  width: 100%;
  min-width: 850px;
  border-collapse: collapse;
}

.service-subgroups-table th,
.service-subgroups-table td {
  padding: 0.7rem 0.55rem;
  border-bottom: 1px solid #edf1f6;
  text-align: left;
  color: #2c426d;
}

.service-subgroups-table th {
  color: #7a88a2;
  font-size: 0.68rem;
  text-transform: uppercase;
}

.service-name-cell {
  display: flex;
  flex-direction: column;
  gap: 0.28rem;
}

.service-name-cell strong {
  color: #17386f;
}

.service-name-cell small,
.contract-service-list {
  color: #67778f;
  line-height: 1.45;
}

.service-name-button {
  width: 100%;
  border: 0;
  background: transparent;
  padding: 0;
  text-align: left;
  cursor: pointer;
}

.service-name-button:hover strong {
  color: #2a5ad1;
}

.service-amount {
  white-space: nowrap;
  font-weight: 800;
  color: #17396f;
}

.service-modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(15, 29, 56, 0.45);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1.2rem;
  z-index: 2000;
}

.service-modal-card {
  width: min(1200px, 100%);
  max-height: 88vh;
  overflow: auto;
  border-radius: 24px;
  background: #fff;
  border: 1px solid #dfe7f4;
  padding: 1rem;
  box-shadow: 0 32px 60px rgba(14, 31, 60, 0.2);
}

.service-invoice-modal {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  padding: 0;
  border-color: var(--safe-line, #dfe7f4);
  background: var(--safe-surface, #fff);
}

.service-invoice-modal-head {
  flex: 0 0 auto;
  margin: 0;
  padding: 0.85rem 1rem;
  border-bottom: 1px solid var(--safe-line, #dfe7f4);
}

.service-invoice-modal-head > div {
  min-width: 0;
  overflow-wrap: anywhere;
}

.service-invoice-modal-head .service-btn {
  flex-shrink: 0;
}

.service-invoice-modal-body {
  min-height: 0;
  overflow: auto;
  overscroll-behavior: contain;
  padding: 1rem;
}

.service-retention-panel {
  display: flex;
  align-items: flex-end;
  gap: 0.8rem;
  padding: 0.9rem;
  margin: 0 0 0.8rem;
  border: 1px solid var(--safe-line, #dce5f1);
  border-radius: 14px;
  background: var(--safe-soft, #f7f9fc);
}

.service-retention-panel > div {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 0.2rem;
}

.service-retention-panel small {
  color: #7182a0;
}

.service-retention-input {
  width: min(180px, 30%);
}

.service-retention-panel .service-guarantee-amount {
  flex: 0 0 auto;
  min-width: 140px;
}

.service-guarantee-amount strong {
  color: #17695e;
  font-size: 1.2rem;
}

.service-collection-summary {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(135px, 1fr));
  gap: 0.6rem;
  margin: 0 0 0.9rem;
}

.service-collection-summary article {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  padding: 0.8rem;
  border: 1px solid var(--safe-line, #dfe7f4);
  border-radius: 12px;
  background: var(--safe-soft, #f9fbfe);
}

.service-collection-summary article span {
  color: var(--safe-muted, #7182a0);
  font-size: 0.74rem;
}

.service-collection-summary article strong {
  color: var(--safe-ink, #1c3563);
}

.service-collection-summary .service-collection-total {
  background: var(--safe-tint, #eef9f8);
}

.service-invoice-empty {
  margin: 0;
  padding: 1rem;
  border: 1px solid var(--safe-line, #dfe7f4);
  border-radius: 12px;
  color: var(--safe-muted, #7182a0);
}

.service-invoice-list {
  display: grid;
  gap: 0.75rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.service-invoice-card {
  min-width: 0;
  border: 1px solid var(--safe-line, #dfe7f4);
  border-radius: 14px;
  background: var(--safe-surface, #fff);
  color: var(--safe-ink, #1c3563);
  overflow-wrap: anywhere;
}

.service-invoice-heading {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: start;
  gap: 0.35rem 0.75rem;
  padding: 0.75rem 0.95rem;
  border-bottom: 1px solid var(--safe-line, #dfe7f4);
  border-radius: 13px 13px 0 0;
  background: var(--safe-soft, #f7f9fc);
}

.service-invoice-heading h4 {
  margin: 0;
  font-size: 1.05rem;
  font-weight: 800;
}

.service-invoice-status {
  display: grid;
  justify-items: end;
  gap: 0.25rem;
  max-width: 11rem;
  text-align: right;
}

.service-invoice-body {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr) minmax(0, 1.1fr);
}

.service-invoice-panel {
  min-width: 0;
  padding: 0.75rem 0.95rem;
}

.service-invoice-panel + .service-invoice-panel {
  border-left: 1px solid var(--safe-line, #dfe7f4);
}

.service-invoice-panel h5 {
  margin: 0 0 0.4rem;
  font-size: 0.84rem;
  font-weight: 750;
}

.service-eca-notice {
  margin: 0.75rem;
  border: 1px solid #cce8df;
  border-radius: 12px;
  background: #f3fbf8;
}

.service-eca-notice p {
  margin: 0.25rem 0;
  color: var(--safe-muted, #66758b);
}

.service-eca-notice strong {
  color: var(--safe-ink, #1c3563);
  font-variant-numeric: tabular-nums;
}

.service-invoice-panel-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.35rem 0.55rem;
  margin-bottom: 0.4rem;
}

.service-invoice-panel-head h5 {
  margin: 0;
}

.service-invoice-amounts,
.service-invoice-payment-values {
  display: grid;
  gap: 0.25rem;
  margin: 0;
  font-size: 0.82rem;
  font-variant-numeric: tabular-nums;
}

.service-invoice-amounts > div,
.service-cobro-documento {
  display: flex;
  justify-content: space-between;
  gap: 0.5rem;
}

.service-invoice-card dt {
  color: var(--safe-muted, #66758b);
  font-weight: 500;
}

.service-invoice-card dd {
  margin: 0;
  color: var(--safe-ink, #1c3563);
  font-weight: 750;
}

.service-invoice-amounts dd {
  text-align: right;
}

.service-invoice-calculation dt small {
  display: block;
  margin-top: 0.05rem;
  color: var(--safe-muted, #7182a0);
  font-size: 0.67rem;
  font-weight: 500;
}

.service-invoice-deduction dd {
  color: #8a5a24;
}

.service-invoice-subtotal {
  padding-top: 0.25rem;
  border-top: 1px dashed var(--safe-line, #dfe7f4);
}

.service-invoice-net {
  margin-top: 0.2rem;
  padding: 0.45rem 0.55rem;
  border-radius: 8px;
  background: var(--safe-tint, #eef9f8);
}

.service-invoice-net dt {
  color: var(--safe-ink, #1c3563);
  font-weight: 700;
}

.service-invoice-net dd {
  color: var(--safe-accent, #087f82);
  font-size: 0.88rem;
}

.service-invoice-payment-values {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.45rem;
}

.service-invoice-payment-values > div {
  padding: 0.5rem 0.6rem;
  border-radius: 8px;
  background: var(--safe-soft, #f7f9fc);
}

.service-invoice-payment-values .is-settled {
  background: var(--safe-tint, #eef9f8);
}

.service-invoice-payment-values .is-settled dd {
  color: var(--safe-accent, #087f82);
}

.service-invoice-payment-values dt,
.service-cobro-documento > dt {
  font-size: 0.74rem;
}

.service-invoice-payment-values dd {
  font-size: 0.88rem;
}

.service-cobro-documento {
  align-items: baseline;
  margin: 0.5rem 0 0;
  padding: 0.45rem 0.6rem;
  border: 1px solid var(--safe-line, #dfe7f4);
  border-radius: 8px;
}

.service-cobro-documento dd {
  display: flex;
  align-items: baseline;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: 0.15rem 0.5rem;
  text-align: right;
  font-size: 0.82rem;
}

.service-invoice-next-step,
.service-invoice-payment-hint {
  margin: 0.5rem 0 0;
  font-size: 0.74rem;
  line-height: 1.45;
}

.service-invoice-next-step {
  padding: 0.45rem 0.55rem;
  border-radius: 8px;
  background: #fff7e8;
  color: #80520b;
}

.service-invoice-payment-hint {
  color: var(--safe-muted, #7182a0);
}

.service-invoice-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  margin-top: 0.65rem;
}

.service-invoice-actions .service-btn {
  min-height: 36px;
  font-size: 0.78rem;
  text-align: left;
  white-space: normal;
}

.service-cobro-hint,
.service-save-block-reason {
  color: #9c4b00;
  font-size: 0.76rem;
}

.service-note-backdrop {
  z-index: 2010;
}

.service-note-modal-card {
  width: min(640px, 100%);
  padding: 1.2rem;
}

.service-payment-summary {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
  gap: 0.65rem;
  margin-bottom: 1rem;
}

.service-payment-summary div {
  display: grid;
  gap: 0.3rem;
  padding: 0.65rem 0.8rem;
  border: 1px solid #dce5f1;
  border-radius: 0.75rem;
  background: #f7f9fc;
  color: #315094;
}

.service-payment-summary span {
  font-size: 0.78rem;
}

.service-payment-documents {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem 0.85rem;
  margin-bottom: 0.8rem;
  font-size: 0.84rem;
}

.service-payment-table {
  min-width: 280px;
}

.service-payment-table th,
.service-payment-table td {
  padding: 0.6rem 0.5rem;
}

.service-document-backdrop {
  z-index: 2020;
}

.service-document-modal {
  width: min(980px, 100%);
}

.service-document-list {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
  margin-bottom: 0.8rem;
}

.service-document-list .service-btn {
  max-width: 100%;
  white-space: normal;
  overflow-wrap: anywhere;
  text-align: left;
}

.service-document-list [aria-pressed='true'] {
  background: #eaf1fb;
  border-color: #9fbbeb;
}

.service-document-frame {
  display: block;
  width: 100%;
  height: min(61vh, 720px);
  margin-bottom: 0.8rem;
  border: 1px solid #dce5f1;
  border-radius: 0.75rem;
  background: #f7f9fc;
}

.service-note-field {
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
  margin-top: 0.8rem;
  color: #445978;
  font-size: 0.86rem;
  font-weight: 700;
}

.service-note-field input,
.service-note-field select {
  width: 100%;
  min-height: 44px;
  border: 1px solid #d5e0f1;
  border-radius: 12px;
  padding: 0.65rem 0.8rem;
  color: #203b69;
  background: #fff;
}

.service-note-field small {
  color: #7182a0;
  font-weight: 500;
}

.service-note-optional-block {
  margin-top: 1rem;
  padding: 0.9rem 1rem;
  border: 1px solid #dce6f2;
  border-radius: 14px;
  background: #f8fafc;
}

.service-note-checkbox {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  color: #203b69;
  font-size: 0.9rem;
  font-weight: 750;
  cursor: pointer;
}

.service-note-checkbox input {
  width: 18px;
  height: 18px;
  margin: 0;
  accent-color: #078188;
}

.service-note-optional-hint {
  display: block;
  margin-top: 0.5rem;
  color: #9c4b00;
  font-size: 0.78rem;
}

.service-note-fields-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.8rem;
}

.service-note-comparison {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  margin-top: 1rem;
  padding: 0.85rem 1rem;
  border-radius: 14px;
  font-size: 0.86rem;
  background: #f5f8fc;
  border: 1px solid #dce5f3;
}

.service-note-comparison.is-match {
  color: #087647;
  background: #ecf9f1;
  border: 1px solid #c8efd8;
}

.service-note-comparison.is-mismatch {
  color: #9c4b00;
  background: #fff6e8;
  border: 1px solid #f7ddb0;
}

.service-note-status {
  display: inline-flex;
  align-items: center;
  border-radius: 999px;
  padding: 0.32rem 0.6rem;
  font-size: 0.72rem;
  font-weight: 800;
  white-space: nowrap;
}

.service-note-status-empty {
  color: #66758b;
  background: #f0f3f7;
}

.service-note-status-match {
  color: #087647;
  background: #e4f8ec;
}

.service-note-status-mismatch {
  color: #a55000;
  background: #fff1d6;
}

.service-note-link {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  color: #315094;
  font-weight: 700;
  white-space: nowrap;
}

.service-note-viewer-button {
  border: 0;
  background: transparent;
  padding: 0;
  justify-self: start;
  cursor: pointer;
  text-align: left;
}

.service-note-current-documents {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.35rem;
}

.service-invoice-empty-note {
  margin: 0.4rem 0 0;
  color: var(--safe-muted, #66758b);
  font-size: 0.82rem;
}

.service-invoice-note {
  display: grid;
  gap: 0.3rem;
  padding: 0.5rem 0.6rem;
  border: 1px solid var(--safe-line, #dfe7f4);
  border-radius: 8px;
  background: var(--safe-soft, #f7f9fc);
  font-size: 0.82rem;
}

.service-invoice-note + .service-invoice-note {
  margin-top: 0.45rem;
}

.service-invoice-note-heading,
.service-invoice-note-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}

.service-invoice-note-heading {
  justify-content: space-between;
  font-variant-numeric: tabular-nums;
}

.service-invoice-note-actions {
  align-items: center;
}

.service-invoice-note .service-note-link {
  color: var(--safe-accent, #087f82);
  font-size: 0.75rem;
  white-space: normal;
}

.service-invoice-small-button {
  min-height: 30px;
  padding: 0 0.65rem;
  border-radius: 8px;
  font-size: 0.75rem;
}

.service-note-delete {
  color: #a02938;
}

.service-note-current-documents {
  padding: 0.75rem;
  border: 1px solid #dce5f1;
  border-radius: 0.75rem;
  background: #f7f9fc;
}

.service-note-current-documents small {
  color: #7182a0;
}

.service-invoice-reference {
  display: flex;
  flex-wrap: wrap;
  gap: 0.2rem 0.65rem;
  margin-top: 0.15rem;
}

.service-service-type {
  display: inline-flex;
  align-items: center;
  min-height: 21px;
  padding: 0.1rem 0.5rem;
  border: 1px solid #cfe0fb;
  border-radius: 999px;
  background: #eff5ff;
  color: #275ba6;
  font-size: 0.68rem;
  font-weight: 700;
}

.service-service-type.is-eca {
  border-color: #cce8df;
  background: #eef9f4;
  color: #187650;
}

.service-service-type.is-mixed {
  border-color: #eadab0;
  background: #fff8e7;
  color: #8b6500;
}

.service-invoice-reference,
.service-invoice-card small {
  color: var(--safe-muted, #66758b);
  font-size: 0.74rem;
}

.service-invoice-settlement .service-cobro-hint {
  display: block;
  margin-top: 0.35rem;
  color: #9c4b00;
}

.service-invoice-detail {
  grid-column: 1 / -1;
  margin: 0;
  color: var(--safe-ink, #2c426d);
  font-size: 0.8rem;
  line-height: 1.45;
}

.service-note-modal-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 0.65rem;
  margin-top: 1.1rem;
}

.service-save-block-reason {
  margin-right: auto;
  max-width: 420px;
}

@media (max-width: 1390px) {
  .service-toolbar {
    grid-template-columns: minmax(0, 2fr) minmax(105px, 1fr) minmax(145px, 1fr) 115px;
  }

  .service-toolbar-actions {
    grid-column: 1 / -1;
    justify-content: flex-start;
  }

  .treasury-report-toolbar {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 1100px) {
  .service-summary-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .service-toolbar {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 900px) {
  .service-invoice-body {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .service-invoice-panel.service-invoice-settlement {
    grid-column: 1 / -1;
    border-top: 1px solid var(--safe-line, #dfe7f4);
    border-left: 0;
  }
}

@media (max-width: 640px) {
  .service-summary-grid,
  .service-toolbar {
    grid-template-columns: 1fr;
  }

  .treasury-report-heading,
  .treasury-report-result {
    align-items: flex-start;
    flex-direction: column;
  }

  .treasury-report-toolbar {
    grid-template-columns: 1fr;
  }

  .service-modal-backdrop {
    padding: 0.7rem;
  }

  .service-invoice-modal-head,
  .service-invoice-modal-body {
    padding: 0.7rem;
  }

  .service-invoice-body {
    grid-template-columns: minmax(0, 1fr);
  }

  .service-invoice-status {
    max-width: 8.5rem;
  }

  .service-invoice-panel + .service-invoice-panel {
    border-top: 1px solid var(--safe-line, #dfe7f4);
    border-left: 0;
  }

  .service-note-fields-row {
    grid-template-columns: 1fr;
    gap: 0;
  }

  .service-note-modal-actions {
    flex-direction: column-reverse;
  }

  .service-retention-panel {
    align-items: stretch;
    flex-direction: column;
  }

  .service-retention-input {
    width: 100%;
  }

  .service-collection-summary {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .service-save-block-reason {
    margin-right: 0;
  }

  .service-note-modal-actions .service-btn {
    justify-content: center;
  }
}
</style>

