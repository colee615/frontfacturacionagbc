<template>
  <div>
    <JcLoader :load="load" />
    <input
      ref="contractPdfInput"
      type="file"
      accept="application/pdf,.pdf,application/msword,.doc,application/vnd.openxmlformats-officedocument.wordprocessingml.document,.docx"
      class="visually-hidden-input"
      @change="handleContractPdfSelected"
    />
    <AdminTemplate :page="page" :modulo="modulo">
      <div slot="body" class="branch-dashboard-page enterprise-page-shell">
        <section v-if="error" class="error-card">
          <h3>No se pudo cargar el reporte</h3>
          <p>{{ error }}</p>
        </section>

        <template v-else>
          <section class="branch-hero-card enterprise-content-card">
            <div class="branch-hero-head">
              <BasePageHeading :title="'Kardex · ' + branchLabel" icon="store" eyebrow="Detalle de sucursal" :description="branchHeroSubtitle" />
              <div class="branch-hero-meta">
                <div class="branch-context-chip">
                  <i class="fas fa-store"></i>
                  <span v-if="isConsolidatedKardex">Kardex consolidado · Sucursales {{ branchCodeLabel }} · Punto {{ branchPointLabel }}</span>
                  <span v-else>Sucursal {{ branchCodeLabel }} · Punto {{ branchPointLabel }}</span>
                </div>

                <div class="branch-status-chip" :class="`branch-status-chip-${branchHealth.key}`">
                  <i :class="branchHealth.icon"></i>
                  <span>{{ branchHealth.label }}</span>
                </div>
              </div>
            </div>

            <div class="branch-hero-toolbar">
              <div v-if="activeTab === 'fechas'" class="branch-toolbar-group branch-period-group">
                <div class="branch-period-copy">
                  <span class="branch-period-label">Periodo del reporte</span>
                  <span class="branch-period-hint">Selecciona las fechas para actualizar el kardex</span>
                </div>
                <div class="branch-date-inline-group">
                  <label class="branch-date-inline">
                    <i class="far fa-calendar-alt"></i>
                    <input v-model="dateDraft.fechaInicio" type="date" aria-label="Fecha inicio" />
                  </label>

                  <span class="branch-date-separator" aria-hidden="true">hasta</span>

                  <label class="branch-date-inline">
                    <i class="far fa-calendar-alt"></i>
                    <input v-model="dateDraft.fechaFin" type="date" aria-label="Fecha fin" />
                  </label>

                  <button
                    type="button"
                    class="branch-filter-btn"
                    :disabled="load || isDateDraftInvalid"
                    @click="applyDateFilters"
                  >
                    <i class="fas fa-filter"></i>
                    <span>Filtrar</span>
                  </button>
                </div>
              </div>
            </div>
          </section>

          <section class="stats-grid branch-overview-grid">
            <div class="stat-card stat-card-blue">
              <div class="stat-icon"><i class="fas fa-shopping-cart"></i></div>
              <div class="stat-copy">
                <span>Total vendido</span>
                <strong>{{ formatCurrency(branchOverview.totalGeneral) }}</strong>
                <small>{{ branchOverview.countCobrado }} transacciones cobradas</small>
              </div>
            </div>

            <div class="stat-card stat-card-green">
              <div class="stat-icon"><i class="fas fa-cash-register"></i></div>
              <div class="stat-copy">
                <span>Efectivo / caja</span>
                <strong>{{ formatCurrency(branchOverview.totalCaja) }}</strong>
                <small>No incluye QR, tarjeta ni ECA</small>
              </div>
            </div>

            <div class="stat-card stat-card-violet">
              <div class="stat-icon"><i class="fas fa-qrcode"></i></div>
              <div class="stat-copy">
                <span>QR confirmado</span>
                <strong>{{ formatCurrency(branchOverview.totalQrConfirmado) }}</strong>
                <small>{{ branchOverview.qrConfirmados }} venta(s) QR facturadas</small>
              </div>
            </div>

            <div class="stat-card stat-card-card">
              <div class="stat-icon"><i class="fas fa-credit-card"></i></div>
              <div class="stat-copy">
                <span>Tarjeta NFC confirmada</span>
                <strong>{{ formatCurrency(branchOverview.totalTarjetaConfirmado) }}</strong>
                <small>{{ branchOverview.tarjetaConfirmados }} venta(s) con tarjeta</small>
              </div>
            </div>

            <div class="stat-card stat-card-yellow">
              <div class="stat-icon"><i class="fas fa-clock"></i></div>
              <div class="stat-copy">
                <span>ECA / depósitos</span>
                <strong>{{ formatCurrency(branchOverview.totalEca) }}</strong>
                <small>{{ branchOverview.ecaConfirmados }} venta(s) ECA por depositar</small>
              </div>
            </div>

            <div class="stat-card stat-card-red">
              <div class="stat-icon"><i class="fas fa-exclamation-triangle"></i></div>
              <div class="stat-copy">
                <span>Pagos por revisar</span>
                <strong>{{ formatCurrency(branchOverview.totalQrPendiente + branchOverview.totalTarjetaPendiente) }}</strong>
                <small>{{ branchOverview.qrPendientes + branchOverview.tarjetaPendientes }} QR / tarjeta pendiente(s)</small>
              </div>
            </div>
          </section>

          <section
            v-if="branchHealth.key !== 'ok'"
            class="branch-alert"
            :class="`branch-alert-${branchHealth.key}`"
          >
            <i :class="branchHealth.icon"></i>
            <span>{{ branchHealth.message }}</span>
          </section>

          <section class="branch-workspace">
            <section class="branch-main-card enterprise-content-card">
              <div class="branch-main-head">
                <div>
                  <p class="branch-kicker mb-1">Vista</p>
                  <h3 class="branch-main-title">{{ activeTab === 'fechas' ? 'Fechas seleccionadas' : 'Todas las ventas' }}</h3>
                </div>
                <div class="branch-toolbar-actions">
                  <button
                    type="button"
                    class="branch-export-btn"
                    @click="downloadKardexPdfForUser('all')"
                  >
                    <i class="fas fa-file-pdf"></i>
                    <span>{{ activeTab === 'todas' ? 'Exportar PDF general' : 'Exportar PDF sucursal' }}</span>
                  </button>
                  <button
                    type="button"
                    class="branch-export-btn"
                    @click="downloadDailyTotalsPdf"
                  >
                    <i class="fas fa-calendar-alt"></i>
                    <span>Exportar totales por fechas</span>
                  </button>
                </div>
              </div>

              <div class="branch-tabs">
                <div class="branch-tabs-group">
                  <button
                    type="button"
                    class="branch-tab"
                    :class="{ active: activeTab === 'fechas' }"
                    @click="selectTab('fechas')"
                  >
                    Fechas seleccionadas
                  </button>
                  <button
                    type="button"
                    class="branch-tab"
                    :class="{ active: activeTab === 'todas' }"
                    @click="selectTab('todas')"
                  >
                    Todas las ventas
                  </button>
                </div>
              </div>

              <div v-if="false" class="table-wrap enterprise-table-wrap branch-resume-table">
                <table class="sales-table enterprise-table">
                  <thead>
                    <tr>
                      <th>Cajero</th>
                      <th>Ventas</th>
                      <th>Total general</th>
                      <th>Total caja</th>
                      <th>Factura electrónica</th>
                      <th>Total factura electrónica</th>
                      <th>QR</th>
                      <th>Total QR</th>
                      <th>Tarjeta NFC</th>
                      <th>Total tarjeta NFC</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="user in filteredUserSummaries" :key="user.id">
                      <td><strong>{{ user.nombre }}</strong></td>
                      <td>{{ user.ventas }}</td>
                      <td><strong class="amount-text">{{ formatCurrency(user.total) }}</strong></td>
                      <td>{{ formatCurrency(user.totalCaja) }}</td>
                      <td>{{ user.deliveries.factura_electronica.count }}</td>
                      <td>{{ formatCurrency(user.deliveries.factura_electronica.total) }}</td>
                      <td>{{ user.deliveries.qr_facturado.count + user.deliveries.qr_pagado_pendiente_factura.count + user.deliveries.qr_pendiente.count }}</td>
                      <td>{{ formatCurrency(user.deliveries.qr_facturado.total + user.deliveries.qr_pagado_pendiente_factura.total + user.deliveries.qr_pendiente.total) }}</td>
                      <td>{{ user.deliveries.tarjeta_facturado.count + user.deliveries.tarjeta_pagado_pendiente_factura.count + user.deliveries.tarjeta_pendiente.count }}</td>
                      <td>{{ formatCurrency(user.deliveries.tarjeta_facturado.total + user.deliveries.tarjeta_pagado_pendiente_factura.total + user.deliveries.tarjeta_pendiente.total) }}</td>
                    </tr>
                    <tr v-if="!filteredUserSummaries.length">
                      <td colspan="10" class="empty-state-cell">No hay cajeros visibles para el rango seleccionado.</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div class="table-wrap enterprise-table-wrap">
                <div class="detail-filters">
                    <label class="detail-filter-field detail-filter-field-search">
                      <i class="fas fa-search"></i>
                      <input v-model.trim="detailFilters.q" type="text" placeholder="Buscar por orden, factura, cliente, seguimiento o código de paquete..." />
                    </label>
                    <label class="detail-filter-field">
                      <span>Estado</span>
                      <select v-model="detailFilters.estado">
                        <option value="all">Todos</option>
                        <option value="emitido">Emitido</option>
                        <option value="pendiente_pago">Pendiente QR</option>
                        <option value="borrador">Borrador</option>
                      </select>
                    </label>
                    <label class="detail-filter-field">
                      <span>Emisión</span>
                      <select v-model="detailFilters.estadoEmision">
                        <option value="all">Todos</option>
                        <option value="FACTURADA">Facturada</option>
                        <option value="PENDIENTE">Pendiente</option>
                        <option value="RECHAZADA">Rechazada</option>
                        <option value="NO_APLICA">No aplica</option>
                        <option value="ERROR">Error</option>
                      </select>
                    </label>
                    <label class="detail-filter-field">
                      <span>Registros</span>
                      <select v-model.number="pageSize">
                        <option :value="15">15</option>
                        <option :value="30">30</option>
                        <option :value="50">50</option>
                        <option :value="100">100</option>
                      </select>
                    </label>
                </div>

                <div v-if="!filteredVentas.length" class="empty-state">
                  <h3>Sin coincidencias</h3>
                  <p>No encontramos ventas para esta sucursal con los filtros actuales. Cambia la búsqueda o los filtros para intentarlo de nuevo.</p>
                </div>

                <div v-else class="sales-table-scroll">
                    <table class="sales-table enterprise-table sales-table-detail">
                    <thead>
                      <tr>
                        <th>Fecha</th>
                        <th>Código de orden</th>
                        <th>Cliente</th>
                        <th>Nro. factura</th>
                        <th>Medio de pago</th>
                        <th>Estado</th>
                        <th>Items</th>
                        <th>Monto</th>
                        <th>Acciones</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr v-for="venta in paginatedVentas" :key="venta.id">
                        <td>
                          <div class="cell-stack">
                            <strong>{{ formatDate(venta.fecha) }}</strong>
                            <small>{{ usuarioNombre(venta) }}</small>
                            <small v-if="isConsolidatedKardex" class="consolidated-origin-label">Origen: {{ saleBranchLabel(venta) }}</small>
                          </div>
                        </td>
                        <td>
                          <div class="cell-stack">
                            <strong>{{ venta.codigoOrden || `#${venta.id}` }}</strong>
                          </div>
                        </td>
                        <td>
                          <div class="cell-stack">
                            <strong>{{ venta.cliente?.razonSocial || 'SIN NOMBRE' }}</strong>
                            <small>{{ venta.cliente?.documentoIdentidad || 'Sin documento' }}</small>
                          </div>
                        </td>
                        <td>
                          <div class="cell-stack">
                            <strong>{{ numeroFacturaValue(venta) || '-' }}</strong>
                          </div>
                        </td>
                        <td>
                          <div class="cell-stack">
                            <strong>
                              <span class="status-pill" :class="channelPillClass(venta)">
                                {{ paymentOriginLabel(venta) }}
                              </span>
                            </strong>
                          </div>
                        </td>
                        <td>
                          <div class="cell-stack">
                            <strong>
                              <span class="status-pill" :class="ventaStatusMeta(venta).pillClass">
                                {{ ventaStatusMeta(venta).label }}
                              </span>
                            </strong>
                            <small
                              v-for="(detailLine, detailIndex) in ventaStatusMeta(venta).detailLines"
                              :key="`${venta.id}-status-${detailIndex}`"
                              class="audit-inline-copy"
                            >
                              {{ detailLine }}
                            </small>
                          </div>
                        </td>
                        <td><strong>{{ ventaItemsCount(venta) }}</strong></td>
                        <td>
                          <div class="cell-stack">
                            <strong class="amount-text">{{ formatCurrency(venta.total) }}</strong>
                            <small v-if="isQrPaymentVenta(venta)">Origen de cobro: QR</small>
                            <small v-if="isQrFacturadoVenta(venta)">QR facturado fuera de caja</small>
                          </div>
                        </td>
                        <td>
                          <div class="table-actions">
                            <button
                              v-if="ventaActionKeys(venta).includes('retry_invoice')"
                              class="action-secondary-btn"
                              type="button"
                              aria-label="Reemitir factura de la venta"
                              title="Consultar SEFE y reemitir solo si la orden no existe"
                              @click="consultarQrVenta(venta, true)"
                            >
                              <i class="fas fa-file-invoice"></i>
                              <span class="table-action-label">Reemitir</span>
                            </button>
                            <button
                              v-else-if="ventaActionKeys(venta).includes('view_qr')"
                              class="action-secondary-btn"
                              type="button"
                              aria-label="Ver código QR"
                              title="Ver código QR"
                              @click="verQrVenta(venta)"
                            >
                              <i class="fas fa-qrcode"></i>
                              <span class="table-action-label">Ver QR</span>
                            </button>
                            <button
                              v-else-if="ventaActionKeys(venta).includes('consult')"
                              class="action-secondary-btn"
                              type="button"
                              aria-label="Consultar estado del QR"
                              title="Consultar estado del QR"
                              @click="consultarQrVenta(venta, false)"
                            >
                              <i class="fas fa-sync-alt"></i>
                              <span class="table-action-label">Consultar</span>
                            </button>
                            <button
                              v-else-if="ventaActionKeys(venta).includes('invoice_qr')"
                              class="action-secondary-btn"
                              type="button"
                              aria-label="Facturar venta QR"
                              title="Facturar venta QR"
                              @click="consultarQrVenta(venta, true)"
                            >
                              <i class="fas fa-file-invoice"></i>
                              <span class="table-action-label">Facturar venta</span>
                            </button>
                            <button
                              v-if="ventaActionKeys(venta).includes('cancel_qr')"
                              class="action-danger-btn"
                              type="button"
                              :aria-label="qrCancelActionLabel(venta)"
                              :title="qrCancelActionLabel(venta)"
                              @click="cancelarPagoQrVenta(venta)"
                            >
                              <i class="fas fa-ban"></i>
                              <span class="table-action-label">{{ qrCancelActionLabel(venta) }}</span>
                            </button>
                            <button
                              v-if="ventaActionKeys(venta).includes('anular')"
                              class="action-danger-btn"
                              type="button"
                              :aria-label="isRejectedVenta(venta) && isCartVenta(venta) ? 'Anular venta' : 'Anular'"
                              :title="isRejectedVenta(venta) && isCartVenta(venta) ? 'Anular venta' : 'Anular'"
                              @click="anularVenta(venta)"
                            >
                              <i class="fas fa-ban"></i>
                              <span class="table-action-label">{{ isRejectedVenta(venta) && isCartVenta(venta) ? 'Anular venta' : 'Anular' }}</span>
                            </button>
                            <button class="action-view-btn" type="button" aria-label="Ver detalle de venta" title="Ver detalle de venta" @click="openVentaDetail(venta)">
                              <i class="fas fa-eye"></i>
                              <span class="table-action-label">Detalle</span>
                            </button>
                            <button
                              v-if="isServicioContratoVenta(venta) && !isAnuladaVenta(venta)"
                              class="action-secondary-btn"
                              type="button"
                              :aria-label="contractPdfUploadingVentaId === venta.id ? 'Subiendo documento de contrato' : (contractPdfUrl(venta) ? 'Reemplazar documento de contrato' : 'Subir documento de contrato')"
                              :title="contractPdfUploadingVentaId === venta.id ? 'Subiendo documento de contrato' : (contractPdfUrl(venta) ? 'Reemplazar documento de contrato' : 'Subir documento de contrato')"
                              :disabled="contractPdfUploadingVentaId === venta.id"
                              @click="openContractPdfPicker(venta)"
                            >
                              <i class="fas fa-upload"></i>
                              <span class="table-action-label">{{ contractPdfUploadingVentaId === venta.id ? 'Subiendo...' : (contractPdfUrl(venta) ? 'Reemplazar documento' : 'Subir documento') }}</span>
                            </button>
                            <button
                              v-if="contractPdfUrl(venta)"
                              class="action-secondary-btn"
                              type="button"
                              :aria-label="`Abrir documento ${contractPdfFormat(venta)} del contrato`"
                              :title="`Abrir documento ${contractPdfFormat(venta)} del contrato`"
                              @click="openContractDocument(venta)"
                            >
                              <i :class="contractPdfIcon(venta)"></i>
                              <span class="table-action-label">{{ contractPdfFormat(venta) }} contrato</span>
                            </button>
                            <a
                              v-if="pdfOriginalUrl(venta)"
                              class="action-secondary-btn"
                              aria-label="Abrir PDF de venta"
                              title="Abrir PDF de venta"
                              :href="pdfOriginalUrl(venta)"
                              target="_blank"
                              rel="noopener"
                            >
                              <i class="fas fa-file-pdf"></i>
                              <span class="table-action-label">PDF</span>
                            </a>
                            <button
                              v-else-if="ventaActionKeys(venta).includes('open_invoice')"
                              class="action-secondary-btn"
                              type="button"
                              aria-label="Ver factura"
                              title="Ver factura"
                              @click="$router.push(`/cajero/ventas/invoice/${venta.id}`)"
                            >
                              <i class="fas fa-receipt"></i>
                              <span class="table-action-label">Ver</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    </tbody>
                    </table>
                  </div>

                <div v-if="filteredVentas.length" class="table-footer">
                    <p class="footer-copy">
                      Mostrando {{ rangeStart }} a {{ rangeEnd }} de {{ filteredVentas.length }} ventas
                    </p>

                    <div class="pager">
                      <span class="pager-count">Página {{ currentPage }} de {{ totalPages }}</span>
                      <button class="pager-btn" type="button" aria-label="Página anterior" :disabled="currentPage === 1" @click="goToPage(currentPage - 1)">
                        <i class="fa fa-angle-left"></i>
                      </button>

                      <template v-for="item in paginationItems">
                        <button
                          v-if="item.type === 'page'"
                          :key="item.key"
                          type="button"
                          class="pager-btn"
                          :class="{ active: item.value === currentPage }"
                          :aria-label="`Ir a la página ${item.value}`"
                          :aria-current="item.value === currentPage ? 'page' : null"
                          @click="goToPage(item.value)"
                        >
                          {{ item.value }}
                        </button>
                        <button
                          v-else
                          :key="item.key"
                          type="button"
                          class="pager-ellipsis"
                          :aria-label="item.label"
                          :title="item.label"
                          @click="goToPage(item.target)"
                        >…</button>
                      </template>

                      <button class="pager-btn" type="button" aria-label="Página siguiente" :disabled="currentPage === totalPages" @click="goToPage(currentPage + 1)">
                        <i class="fa fa-angle-right"></i>
                      </button>
                    </div>
                </div>
              </div>
            </section>

            <aside class="branch-selector-card enterprise-content-card">
              <div class="selector-head">
                <div>
                  <h3 class="mb-1">Resumen</h3>
                </div>
                <button type="button" class="selector-export-btn" @click="downloadUserSummaryPdf">
                  <i class="fas fa-file-pdf"></i>
                  <span>Exportar PDF</span>
                </button>
              </div>

              <label class="selector-search">
                <i class="fas fa-search"></i>
                <input v-model.trim="userSearch" type="text" placeholder="Buscar usuario..." aria-label="Buscar usuario en el resumen" />
              </label>

              <div ref="selectorList" class="selector-list">
                <div
                  class="selector-item"
                  :class="{ active: activeUserId === 'all' }"
                  data-user-id="all"
                  role="button"
                  tabindex="0"
                  @click="selectUser('all')"
                  @keydown.enter.prevent="selectUser('all')"
                  @keydown.space.prevent="selectUser('all')"
                >
                    <span class="selector-content">
                    <span class="selector-name">Todos los usuarios</span>
                    <span class="selector-metrics">
                      <small><strong>Ventas</strong> {{ branchGlobalOverview.countResumen }}</small>
                      <small><strong>Total</strong> {{ formatCurrency(branchGlobalOverview.totalResumen) }}</small>
                      <small class="selector-metric-chip selector-metric-chip-info">QR {{ formatCurrency(branchGlobalOverview.totalQr) }}</small>
                      <small class="selector-metric-chip selector-metric-chip-card">Tarj. {{ formatCurrency(branchGlobalOverview.totalTarjeta) }}</small>
                      <small class="selector-metric-chip selector-metric-chip-neutral">Ef {{ formatCurrency(branchGlobalOverview.totalEf) }}</small>
                      <small class="selector-metric-chip selector-metric-chip-warning">ECA {{ formatCurrency(branchGlobalOverview.totalEca) }}</small>
                      <small class="selector-metric-chip selector-metric-chip-contract">Cont {{ formatCurrency(branchGlobalOverview.totalContratos) }}</small>
                    </span>
                  </span>
                  <button
                    type="button"
                    class="selector-card-export-btn"
                    title="Exportar PDF de todos los usuarios"
                    @click.stop="downloadKardexPdfForUser('all')"
                  >
                    <i class="fas fa-file-pdf"></i>
                  </button>
                </div>

                <div
                  v-for="user in filteredUserSummaries"
                  :key="user.id"
                  class="selector-item"
                  :class="{ active: activeUserId === user.id }"
                  :data-user-id="String(user.id)"
                  role="button"
                  tabindex="0"
                  @click="selectUser(user.id)"
                  @keydown.enter.prevent="selectUser(user.id)"
                  @keydown.space.prevent="selectUser(user.id)"
                >
                  <span class="selector-content">
                    <span class="selector-name">{{ user.nombre }}</span>
                    <span class="selector-metrics">
                      <small><strong>Ventas</strong> {{ user.countResumen }}</small>
                      <small><strong>Total</strong> {{ formatCurrency(user.totalResumen) }}</small>
                      <small class="selector-metric-chip selector-metric-chip-info">QR {{ formatCurrency(user.totalQr) }}</small>
                      <small class="selector-metric-chip selector-metric-chip-card">Tarj. {{ formatCurrency(user.totalTarjeta) }}</small>
                      <small class="selector-metric-chip selector-metric-chip-neutral">Ef {{ formatCurrency(user.totalCaja) }}</small>
                      <small class="selector-metric-chip selector-metric-chip-warning">ECA {{ formatCurrency(user.totalEca) }}</small>
                      <small class="selector-metric-chip selector-metric-chip-contract">Cont {{ formatCurrency(user.totalContratos) }}</small>
                    </span>
                  </span>
                  <button
                    type="button"
                    class="selector-card-export-btn"
                    :title="`Exportar PDF de ${user.nombre}`"
                    @click.stop="downloadKardexPdfForUser(user.id)"
                  >
                    <i class="fas fa-file-pdf"></i>
                  </button>
                </div>
              </div>
            </aside>
          </section>
        </template>

        <div v-if="activeDetailVenta" class="detail-modal-backdrop" @click.self="activeDetailVenta = null">
          <div class="detail-modal-card" role="dialog" aria-modal="true" aria-labelledby="detail-modal-title">
            <div class="detail-modal-head">
              <div>
                <p class="detail-kicker mb-1">Detalle de venta</p>
                <h3 id="detail-modal-title">{{ activeDetailVenta.codigoOrden || `Venta ${activeDetailVenta.id}` }}</h3>
                <p class="detail-copy mb-0">{{ activeDetailVenta.cliente?.razonSocial || 'Sin cliente registrado' }}</p>
              </div>
              <button type="button" class="detail-modal-close" aria-label="Cerrar detalle de venta" @click="activeDetailVenta = null">
                <i class="fas fa-times" aria-hidden="true"></i>
              </button>
            </div>

            <div class="detail-modal-meta">
              <span class="detail-meta-chip"><i class="far fa-calendar-alt" aria-hidden="true"></i>{{ formatDate(activeDetailVenta.fecha) }}</span>
              <span class="detail-meta-chip detail-payment-chip" :class="`detail-payment-${paymentChannelKey(activeDetailVenta)}`">
                <span class="detail-payment-icon"><i :class="paymentChannelIcon(activeDetailVenta)" aria-hidden="true"></i></span>
                <span class="detail-payment-copy"><small>Forma de pago</small><strong>{{ paymentOriginLabel(activeDetailVenta) }}</strong></span>
              </span>
              <span class="detail-meta-chip detail-meta-status"><i class="fas fa-circle" aria-hidden="true"></i>{{ emissionStateLabel(activeDetailVenta) }}</span>
              <div class="detail-total-block"><small>Total de la venta</small><strong>{{ formatCurrency(activeDetailVenta.total) }}</strong></div>
            </div>

            <div v-if="detailVentaHistory(activeDetailVenta).length" class="detail-audit-card">
              <h4><i class="fas fa-history" aria-hidden="true"></i> Historial de venta <span v-if="isQrPaymentVenta(activeDetailVenta)">QR</span></h4>
              <div class="detail-history-list">
                <article
                  v-for="(historyVenta, historyIndex) in detailVentaHistory(activeDetailVenta)"
                  :key="`detail-history-${historyVenta.id || historyVenta.codigoOrden || historyIndex}`"
                  class="detail-history-item"
                >
                  <div class="detail-history-head">
                    <span class="status-pill" :class="detailHistoryPillClass(historyVenta, historyIndex)">
                      {{ detailHistoryRoleLabel(historyVenta, historyIndex) }}
                    </span>
                    <strong>{{ historyVenta.codigoOrden || `Venta ${historyVenta.id}` }}</strong>
                  </div>
                  <div class="detail-audit-grid">
                    <div><strong>Factura:</strong> {{ numeroFacturaValue(historyVenta) || '-' }}</div>
                    <div><strong>Estado:</strong> {{ isAnuladaVenta(historyVenta) ? 'ANULADA' : emissionStateLabel(historyVenta) }}</div>
                    <div><strong>Fecha y hora:</strong> {{ formatDateTime(historyVenta.fecha || historyVenta.created_at) }}</div>
                    <div><strong>Tx QR:</strong> {{ historyVenta.qr_transaction_id || '-' }}</div>
                    <div><strong>Seguimiento:</strong> {{ historyVenta.codigoSeguimiento || '-' }}</div>
                    <div><strong>Total:</strong> {{ formatCurrency(historyVenta.total || 0) }}</div>
                  </div>
                </article>
              </div>
            </div>

            <div v-if="isReviewedQrIncident(activeDetailVenta)" class="detail-modal-meta">
              <span>Incidencia revisada</span>
              <span>{{ activeDetailVenta.incidencia_revisada_por || 'Sin usuario' }}</span>
              <span>{{ formatDate(activeDetailVenta.incidencia_revisada_at) }}</span>
            </div>

            <div v-if="canMarkQrIncidentReviewed(activeDetailVenta)" class="detail-modal-actions">
              <button type="button" class="action-secondary-btn" @click="markQrIncidentReviewed(activeDetailVenta)">
                <i class="fas fa-check-circle"></i>
                <span>Marcar revisada</span>
              </button>
            </div>

            <div v-if="isReviewedQrIncident(activeDetailVenta) && activeDetailVenta.incidencia_revision_nota" class="detail-modal-note">
              {{ activeDetailVenta.incidencia_revision_nota }}
            </div>

            <div v-if="hasAnulacionAudit(activeDetailVenta)" class="detail-audit-card">
              <h4>Auditoria de anulacion</h4>
              <div class="detail-audit-grid">
                <div><strong>Factura:</strong> {{ detailAnulacionVenta(activeDetailVenta)?.anulacion?.numeroFactura || numeroFacturaValue(detailAnulacionVenta(activeDetailVenta)) || '-' }}</div>
                <div><strong>Orden:</strong> {{ detailAnulacionVenta(activeDetailVenta)?.anulacion?.codigoOrden || detailAnulacionVenta(activeDetailVenta)?.codigoOrden || '-' }}</div>
                <div><strong>CUF:</strong> {{ detailAnulacionVenta(activeDetailVenta)?.anulacion?.cuf || detailAnulacionVenta(activeDetailVenta)?.status?.cuf || detailAnulacionVenta(activeDetailVenta)?.cuf || '-' }}</div>
                <div><strong>Anulada por:</strong> {{ detailAnulacionVenta(activeDetailVenta)?.anulacion?.anuladaPorNombre || detailAnulacionVenta(activeDetailVenta)?.anulacion?.anuladaPorEmail || 'Sin registro' }}</div>
                <div><strong>Fecha y hora:</strong> {{ formatDateTime(detailAnulacionVenta(activeDetailVenta)?.anulacion?.anuladaAt) }}</div>
                <div><strong>Tipo:</strong> {{ detailAnulacionVenta(activeDetailVenta)?.anulacion?.tipo || 'Sin registro' }}</div>
                <div class="detail-audit-full"><strong>Motivo:</strong> {{ detailAnulacionVenta(activeDetailVenta)?.anulacion?.motivo || 'Sin motivo registrado' }}</div>
                <div v-if="anulacionRespaldoUrl(detailAnulacionVenta(activeDetailVenta))" class="detail-audit-full">
                  <strong>Respaldo:</strong>
                  <a
                    :href="anulacionRespaldoUrl(detailAnulacionVenta(activeDetailVenta))"
                    target="_blank"
                    rel="noopener"
                  >
                    {{ anulacionRespaldoNombre(detailAnulacionVenta(activeDetailVenta)) || 'Ver archivo adjunto' }}
                  </a>
                  <span v-if="anulacionRespaldoMime(detailAnulacionVenta(activeDetailVenta)) || anulacionRespaldoSize(detailAnulacionVenta(activeDetailVenta))">
                    · {{ anulacionRespaldoMime(detailAnulacionVenta(activeDetailVenta)) || 'Archivo' }}
                    <span v-if="anulacionRespaldoSize(detailAnulacionVenta(activeDetailVenta))"> · {{ formatFileSize(anulacionRespaldoSize(detailAnulacionVenta(activeDetailVenta))) }}</span>
                  </span>
                </div>
                <div v-if="detailAnulacionVenta(activeDetailVenta)?.anulacion?.autorizadaPorEmail" class="detail-audit-full">
                  <strong>Autorizada por:</strong> {{ detailAnulacionVenta(activeDetailVenta).anulacion.autorizadaPorEmail }}
                </div>
              </div>
            </div>

            <div v-if="hasQrCancelacionAudit(activeDetailVenta)" class="detail-audit-card">
              <h4>Auditoría de cancelación QR</h4>
              <div class="detail-audit-grid">
                <div><strong>Orden:</strong> {{ activeDetailVenta.qrCancelacion?.codigoOrden || activeDetailVenta.codigoOrden || '-' }}</div>
                <div><strong>Tx QR:</strong> {{ activeDetailVenta.qrCancelacion?.transactionId || activeDetailVenta.qr_transaction_id || '-' }}</div>
                <div><strong>Estado pago:</strong> {{ activeDetailVenta.qrCancelacion?.estadoPago || activeDetailVenta.estado_pago || '-' }}</div>
                <div><strong>Cancelado por:</strong> {{ activeDetailVenta.qrCancelacion?.canceladaPorNombre || activeDetailVenta.qrCancelacion?.canceladaPorEmail || 'Sin registro' }}</div>
                <div><strong>Fecha y hora:</strong> {{ formatDateTime(activeDetailVenta.qrCancelacion?.canceladaAt) }}</div>
                <div><strong>Origen:</strong> {{ activeDetailVenta.qrCancelacion?.origen || 'Sin registro' }}</div>
                <div class="detail-audit-full"><strong>Motivo:</strong> {{ activeDetailVenta.qrCancelacion?.motivo || 'Sin motivo registrado' }}</div>
                <div class="detail-audit-full"><strong>Detalle:</strong> {{ activeDetailVenta.qrCancelacion?.mensaje || activeDetailVenta.mensaje_emision || 'Sin detalle registrado' }}</div>
              </div>
            </div>

            <div class="detail-modal-body">
              <div class="detail-items-heading">
                <div><h4>Artículos</h4><span>{{ (activeDetailVenta.detalle || []).length }} {{ (activeDetailVenta.detalle || []).length === 1 ? 'artículo' : 'artículos' }}</span></div>
                <strong>{{ formatCurrency(activeDetailVenta.total) }}</strong>
              </div>
              <div class="detail-items-scroll">
              <table class="sales-table enterprise-table detail-items-table">
                <thead>
                  <tr>
                    <th>Código</th>
                    <th>Detalle</th>
                    <th>Cantidad</th>
                    <th>Total</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="(item, index) in activeDetailVenta.detalle || []" :key="`${activeDetailVenta.id}-${index}`">
                    <td>{{ item.codigo || `ITEM-${index + 1}` }}</td>
                    <td>
                      <div class="cell-stack">
                        <strong>{{ item.descripcion || item.titulo || 'Sin detalle' }}</strong>
                        <small>{{ item.subtitulo || item.titulo || item.origen_tipo || '' }}</small>
                      </div>
                    </td>
                    <td>{{ item.cantidad || 1 }}</td>
                    <td>{{ formatCurrency(item.total_linea || ((item.precio || 0) * (item.cantidad || 1))) }}</td>
                  </tr>
                </tbody>
              </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AdminTemplate>
  </div>
</template>

<script>
import { financialState, addMoney } from "~/utils/financial";
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const DELIVERY_SECTION_KEYS = new Set([
  'factura_electronica',
  'eca',
  'qr_facturado',
  'qr_pagado_pendiente_factura',
  'qr_pendiente',
  'qr_cancelado',
  'oficial'
]);

export default {
  data() {
    return {
      load: false,
      page: 'Reportes',
      modulo: 'Kardex',
      error: '',
      isSyncingFilters: false,
      searchTimer: null,
      filters: {
        fechaInicio: '',
        fechaFin: '',
        codigoSucursal: '',
        puntoVenta: '',
        q: ''
      },
      dateDraft: {
        fechaInicio: '',
        fechaFin: ''
      },
      userSearch: '',
      activeUserId: 'all',
      activeTab: 'fechas',
      currentPage: 1,
      pageSize: 15,
      detailFilters: {
        q: '',
        estado: 'all',
        estadoEmision: 'all'
      },
      activeDetailVenta: null,
      pendingContractPdfVentaId: null,
      contractPdfUploadingVentaId: null,
      branchName: '',
      branchDepartment: '',
      ventas: []
    };
  },
  computed: {
    branchLabel() {
      if (this.isConsolidatedKardex) {
        return 'LA PAZ';
      }
      return this.branchDepartment || this.branchName || 'Sucursal';
    },
    isConsolidatedKardex() {
      return String(this.$route.query.consolidarKardex || '') === 'la-paz-el-alto'
        && Number(this.filters.codigoSucursal) === 0
        && Number(this.filters.puntoVenta || 0) === 0;
    },
    branchExportCodeLabel() {
      return this.isConsolidatedKardex ? '000-010' : (this.filters.codigoSucursal || 'sucursal');
    },
    branchCodeLabel() {
      if (this.isConsolidatedKardex) {
        return '000 + 010';
      }
      return String(this.filters.codigoSucursal || '0').padStart(3, '0');
    },
    branchPointLabel() {
      return String(this.filters.puntoVenta || '0');
    },
    hasDateRange() {
      return Boolean(this.filters.fechaInicio || this.filters.fechaFin);
    },
    isDateDraftInvalid() {
      return Boolean(
        this.dateDraft.fechaInicio
        && this.dateDraft.fechaFin
        && this.dateDraft.fechaInicio > this.dateDraft.fechaFin
      );
    },
    currentDateRangeLabel() {
      if (!this.filters.fechaInicio && !this.filters.fechaFin) {
        return 'Seleccionar fechas';
      }

      if (this.filters.fechaInicio && this.filters.fechaFin) {
        const start = this.formatShortDate(this.filters.fechaInicio);
        const end = this.formatShortDate(this.filters.fechaFin);
        return start === end ? start : `${start} - ${end}`;
      }

      if (this.filters.fechaInicio) {
        return `Desde ${this.formatShortDate(this.filters.fechaInicio)}`;
      }

      return `Hasta ${this.formatShortDate(this.filters.fechaFin)}`;
    },
    branchHeroSubtitle() {
      const base = this.activeTab === 'todas'
        ? 'Historial completo'
        : (this.hasDateRange ? this.currentDateRangeLabel : 'Sin rango de fechas aplicado');

      const consolidatedScope = this.isConsolidatedKardex ? 'Consolidado con El Alto · ' : '';
      const location = this.activeUserId === 'all'
        ? (this.isConsolidatedKardex ? 'en La Paz y El Alto' : 'en la sucursal')
        : `para ${this.activeUserName}`;
      return `${consolidatedScope}${base} · ${this.scopeVentas.length} venta(s) visibles ${location}`;
    },
    exportButtonLabel() {
      if (this.activeTab === 'todas' && this.activeUserId === 'all') {
        return 'Exportar PDF general';
      }

      if (this.activeUserId === 'all') {
        return 'Exportar PDF sucursal';
      }

      return 'Exportar PDF cajero';
    },
    visibleVentas() {
      if (this.activeTab === 'todas') {
        return this.ventas;
      }

      return this.ventas.filter((venta) => this.isVentaInDateRange(venta));
    },
    scopeVentas() {
      return this.activeUserId === 'all'
        ? this.visibleVentas
        : this.visibleVentas.filter((venta) => this.usuarioId(venta) === this.activeUserId);
    },
    activeUserName() {
      if (this.activeUserId === 'all') {
        return 'la sucursal';
      }

      const match = this.userSummaries.find((user) => user.id === this.activeUserId);
      return match?.nombre || 'el usuario seleccionado';
    },
    filteredVentas() {
      const ventas = this.scopeVentas;

      return ventas
        .filter((venta) => this.matchesDetailFilters(venta))
        .slice()
        .sort((a, b) => this.compareVentasByFactura(a, b));
    },
    userSummaries() {
      const map = new Map();

        this.visibleVentas.forEach((venta) => {
          const id = this.usuarioId(venta);
          const nombre = this.usuarioNombre(venta);
          const sectionKey = this.resolveSectionKey(venta);
          const total = Number(venta.total || 0);
          const isContrato = this.isServicioContratoVenta(venta) && !this.isAnuladaVenta(venta) && (financialState(venta).documentoEmitido ?? financialState(venta).facturaVigente);

        if (!map.has(id)) {
          map.set(id, {
            id,
            nombre,
            ventas: 0,
            countCobrado: 0,
            countEca: 0,
            countResumen: 0,
            total: 0,
            totalCobrado: 0,
            totalResumen: 0,
            totalCaja: 0,
            totalQr: 0,
            totalTarjeta: 0,
            totalEca: 0,
            countContratos: 0,
            totalContratos: 0,
            deliveries: this.buildDeliveryAccumulator()
          });
        }

        const current = map.get(id);
        if (isContrato) {
          current.countContratos += 1;
          current.totalContratos = addMoney(current.totalContratos, total);
        } else {
          current.ventas += 1;
        }
        if (this.countsTowardCollectedTotal(venta)) {
          current.countCobrado += 1;
          current.total = addMoney(current.total, total);
          current.totalCobrado = addMoney(current.totalCobrado, total);
        }
        if (this.countsTowardCashTotal(venta)) {
          current.totalCaja = addMoney(current.totalCaja, total);
        }
        if (this.countsTowardCollectedQrTotal(venta)) {
          current.totalQr = addMoney(current.totalQr, total);
        }
        if (this.countsTowardCardTotal(venta)) {
          current.totalTarjeta = addMoney(current.totalTarjeta, total);
        }
        if (this.countsTowardEcaTotal(venta)) {
          current.countEca += 1;
          current.totalEca = addMoney(current.totalEca, total);
        }
        const deliverySummary = current.deliveries[sectionKey] || current.deliveries.factura_electronica;
        deliverySummary.count += 1;
        deliverySummary.total += total;
        current.countResumen = Number(current.countCobrado || 0) + Number(current.countEca || 0) + Number(current.countContratos || 0);
        current.totalResumen = Number(current.total || 0) + Number(current.totalEca || 0) + Number(current.totalContratos || 0);
      });

      return Array.from(map.values()).sort((a, b) => (b.ventas + b.countContratos) - (a.ventas + a.countContratos));
    },
    filteredUserSummaries() {
      const term = (this.userSearch || '').toString().toLowerCase();
      return this.userSummaries.filter((user) => {
        const nombre = (user.nombre || '').toString().toLowerCase();
        const hasOperationalData = Number(user.countCobrado || 0) > 0
          || Number(user.countEca || 0) > 0
          || Number(user.countResumen || 0) > 0
          || Number(user.total || 0) > 0
          || Number(user.totalResumen || 0) > 0
          || Number(user.totalCaja || 0) > 0
          || Number(user.totalQr || 0) > 0
          || Number(user.totalTarjeta || 0) > 0
          || Number(user.totalEca || 0) > 0
          || Number(user.countContratos || 0) > 0
          || Number(user.totalContratos || 0) > 0;

        return nombre.includes(term) && hasOperationalData;
      });
    },
    branchOverview() {
      return this.scopeVentas.reduce((acc, venta) => {
        const total = Number(venta.total || 0);
        const sectionKey = this.resolveSectionKey(venta);
        const reviewedQrIncident = this.isReviewedQrIncident(venta);

        if (this.countsTowardCollectedTotal(venta)) {
          acc.totalGeneral = addMoney(acc.totalGeneral, total);
          acc.countCobrado += 1;
        }

        if (this.countsTowardCashTotal(venta)) {
          acc.totalCaja = addMoney(acc.totalCaja, total);
        }

        if (this.countsTowardEcaTotal(venta)) {
          acc.totalEca = addMoney(acc.totalEca, total);
          acc.ecaConfirmados += 1;
        }

        if (this.countsTowardCollectedQrTotal(venta)) {
          acc.totalQrConfirmado = addMoney(acc.totalQrConfirmado, total);
          acc.qrConfirmados += 1;
        }

        if (this.countsTowardCardTotal(venta)) {
          acc.totalTarjetaConfirmado = addMoney(acc.totalTarjetaConfirmado, total);
          acc.tarjetaConfirmados += 1;
        }

        if (sectionKey === 'qr_pagado_pendiente_factura' || sectionKey === 'qr_pendiente') {
          acc.totalQrPendiente = addMoney(acc.totalQrPendiente, total);
          acc.qrPendientes += 1;
        }

        if (sectionKey === 'tarjeta_pagado_pendiente_factura' || sectionKey === 'tarjeta_pendiente') {
          acc.totalTarjetaPendiente = addMoney(acc.totalTarjetaPendiente, total);
          acc.tarjetaPendientes += 1;
        }

        if (this.isReviewableCartIncident(venta) && !reviewedQrIncident) {
          acc.incidencias += 1;
        }

        return acc;
      }, {
        totalGeneral: 0,
        countCobrado: 0,
        totalCaja: 0,
        totalEca: 0,
        totalQrConfirmado: 0,
        totalTarjetaConfirmado: 0,
        qrConfirmados: 0,
        tarjetaConfirmados: 0,
        ecaConfirmados: 0,
        totalQrPendiente: 0,
        qrPendientes: 0,
        totalTarjetaPendiente: 0,
        tarjetaPendientes: 0,
        incidencias: 0
      });
    },
    branchGlobalOverview() {
      return this.visibleVentas.reduce((acc, venta) => {
        const total = Number(venta.total || 0);
        const isContrato = this.isServicioContratoVenta(venta) && !this.isAnuladaVenta(venta) && (financialState(venta).documentoEmitido ?? financialState(venta).facturaVigente);

        if (isContrato) {
          acc.countContratos += 1;
          acc.totalContratos = addMoney(acc.totalContratos, total);
        }

        if (this.countsTowardCollectedTotal(venta)) {
          acc.countCobrado += 1;
          acc.totalGeneral = addMoney(acc.totalGeneral, total);
        }

        if (this.countsTowardCollectedQrTotal(venta)) {
          acc.totalQr = addMoney(acc.totalQr, total);
        }

        if (this.countsTowardCardTotal(venta)) {
          acc.totalTarjeta = addMoney(acc.totalTarjeta, total);
        }

        if (this.countsTowardCashTotal(venta)) {
          acc.totalEf = addMoney(acc.totalEf, total);
        }

        if (this.countsTowardEcaTotal(venta)) {
          acc.countEca += 1;
          acc.totalEca = addMoney(acc.totalEca, total);
        }

        acc.countResumen = Number(acc.countCobrado || 0) + Number(acc.countEca || 0) + Number(acc.countContratos || 0);
        acc.totalResumen = Number(acc.totalGeneral || 0) + Number(acc.totalEca || 0) + Number(acc.totalContratos || 0);

        return acc;
      }, {
        countCobrado: 0,
        countEca: 0,
        countResumen: 0,
        totalGeneral: 0,
        totalResumen: 0,
        totalQr: 0,
        totalTarjeta: 0,
        totalEf: 0,
        totalEca: 0,
        countContratos: 0,
        totalContratos: 0
      });
    },
    branchDeliverySummary() {
      return this.scopeVentas.reduce((acc, venta) => {
        const sectionKey = this.resolveSectionKey(venta);
        const deliverySummary = acc[sectionKey] || acc.factura_electronica;
        deliverySummary.count += 1;
        deliverySummary.total += Number(venta.total || 0);
        return acc;
      }, this.buildDeliveryAccumulator());
    },
    branchHealth() {
      const observed = this.scopeVentas.filter((venta) => this.isReviewableCartIncident(venta) && !this.isReviewedQrIncident(venta)).length;
      const pending = this.branchDeliverySummary.qr_pagado_pendiente_factura.count
        + this.branchDeliverySummary.qr_pendiente.count
        + this.branchDeliverySummary.tarjeta_pagado_pendiente_factura.count
        + this.branchDeliverySummary.tarjeta_pendiente.count;

      if (!this.scopeVentas.length) {
        return {
          key: 'empty',
          label: 'Sin ventas',
          icon: 'far fa-times-circle',
          message: this.activeUserId === 'all'
            ? (this.isConsolidatedKardex
              ? 'No se encontraron ventas para este rango en La Paz ni en El Alto.'
              : 'No se encontraron ventas para este rango en la sucursal.')
            : `No se encontraron ventas para ${this.activeUserName} en este rango.`
        };
      }

      if (observed > 0) {
        return {
          key: 'alert',
          label: 'Con observaciones',
          icon: 'fas fa-exclamation-triangle',
          message: `Se detectaron ${observed} venta(s) anuladas o con observación para revisar.`
        };
      }

      if (pending > 0) {
        return {
          key: 'pending',
          label: 'Con pendientes',
          icon: 'far fa-clock',
          message: `Hay ${pending} pago(s) QR o con tarjeta pendientes o pagados sin cierre final de factura.`
        };
      }

      return {
        key: 'ok',
        label: 'Sin observaciones',
        icon: 'far fa-check-circle',
        message: this.isConsolidatedKardex
          ? 'La Paz y El Alto no presentan incidencias visibles en el rango seleccionado.'
          : 'La sucursal no presenta incidencias visibles en el rango seleccionado.'
      };
    },
    totalPages() {
      return Math.max(1, Math.ceil(this.filteredVentas.length / this.pageSize));
    },
    paginatedVentas() {
      const start = (this.currentPage - 1) * this.pageSize;
      return this.filteredVentas.slice(start, start + this.pageSize);
    },
    rangeStart() {
      if (!this.filteredVentas.length) {
        return 0;
      }

      return ((this.currentPage - 1) * this.pageSize) + 1;
    },
    rangeEnd() {
      return Math.min(this.currentPage * this.pageSize, this.filteredVentas.length);
    },
    paginationItems() {
      const total = this.totalPages;
      const current = this.currentPage;
      const items = [];
      const addPage = (value) => items.push({ type: 'page', value, key: `page-${value}` });
      const addEllipsis = (key, target) => items.push({
        type: 'ellipsis',
        key,
        target,
        label: key === 'ellipsis-start' ? 'Retroceder cinco páginas' : 'Avanzar cinco páginas'
      });

      if (total <= 7) {
        for (let page = 1; page <= total; page += 1) {
          addPage(page);
        }

        return items;
      }

      let start = Math.max(2, current - 1);
      let end = Math.min(total - 1, current + 1);

      if (current <= 4) {
        start = 2;
        end = 5;
      } else if (current >= total - 3) {
        start = total - 4;
        end = total - 1;
      }

      addPage(1);
      if (start > 2) {
        addEllipsis('ellipsis-start', Math.max(2, current - 5));
      }
      for (let page = start; page <= end; page += 1) {
        addPage(page);
      }
      if (end < total - 1) {
        addEllipsis('ellipsis-end', Math.min(total - 1, current + 5));
      }
      addPage(total);

      return items;
    }
  },
  mounted() {
    console.log('[ventas/sucursal] mounted', {
      routeQuery: { ...this.$route.query }
    });
    this.syncRouteFilters();
    this.loadVentas();
  },
  beforeDestroy() {
    if (this.searchTimer) {
      clearTimeout(this.searchTimer);
    }
  },
  watch: {
    'filters.q'() {
      this.currentPage = 1;
      this.activeUserId = 'all';
      this.scheduleLoadVentas();
    },
    'detailFilters.q'() {
      this.currentPage = 1;
    },
    'detailFilters.estado'() {
      this.currentPage = 1;
    },
    'detailFilters.estadoEmision'() {
      this.currentPage = 1;
    },
    pageSize() {
      this.currentPage = 1;
    },
    activeUserId() {
      this.scrollActiveSelectorIntoView();
    },
    filteredUserSummaries() {
      this.scrollActiveSelectorIntoView();
    },
    '$route.query': {
      deep: true,
      handler(nextQuery, previousQuery) {
        const nextSignature = JSON.stringify(nextQuery || {});
        const previousSignature = JSON.stringify(previousQuery || {});

        if (nextSignature === previousSignature) {
          return;
        }

        this.syncRouteFilters();
        this.loadVentas();
      }
    }
  },
  methods: {
    hasValidBranchContext() {
      const codigoSucursal = String(this.filters.codigoSucursal ?? '').trim();
      console.log('[ventas/sucursal] hasValidBranchContext', {
        codigoSucursal,
        puntoVenta: this.filters.puntoVenta ?? '',
        isValid: codigoSucursal !== ''
      });
      return codigoSucursal !== '';
    },
    todayIso() {
      const date = new Date();
      const year = date.getFullYear();
      const month = `${date.getMonth() + 1}`.padStart(2, '0');
      const day = `${date.getDate()}`.padStart(2, '0');
      return `${year}-${month}-${day}`;
    },
    scrollActiveSelectorIntoView() {
      this.$nextTick(() => {
        const container = this.$refs.selectorList;
        if (!container || typeof container.querySelector !== 'function') {
          return;
        }

        const activeId = String(this.activeUserId || 'all');
        const target = container.querySelector(`[data-user-id="${activeId}"]`);
        if (!target) {
          container.scrollTo({ top: 0, behavior: 'smooth' });
          return;
        }

        const targetTop = target.offsetTop - 12;
        container.scrollTo({
          top: Math.max(0, targetTop),
          behavior: 'smooth'
        });
      });
    },
    syncRouteFilters() {
      this.isSyncingFilters = true;
      const defaultDate = this.todayIso();
      const hasFechaInicio = Object.prototype.hasOwnProperty.call(this.$route.query, 'fechaInicio');
      const hasFechaFin = Object.prototype.hasOwnProperty.call(this.$route.query, 'fechaFin');
      const fechaInicio = hasFechaInicio ? this.$route.query.fechaInicio : defaultDate;
      const fechaFin = hasFechaFin ? this.$route.query.fechaFin : defaultDate;

      this.filters.fechaInicio = fechaInicio;
      this.filters.fechaFin = fechaFin;
      this.dateDraft.fechaInicio = fechaInicio;
      this.dateDraft.fechaFin = fechaFin;
      this.filters.codigoSucursal = this.$route.query.codigoSucursal || '';
      this.filters.puntoVenta = this.$route.query.puntoVenta || '';
      this.branchName = this.$route.query.nombre || '';
      this.branchDepartment = this.$route.query.departamento || '';
      this.isSyncingFilters = false;
      console.log('[ventas/sucursal] syncRouteFilters', {
        filters: { ...this.filters },
        branchName: this.branchName,
        branchDepartment: this.branchDepartment
      });
    },
    syncFiltersToRoute() {
      if (this.isSyncingFilters) {
        return false;
      }

      const nextQuery = {
        ...this.$route.query,
        fechaInicio: this.filters.fechaInicio || '',
        fechaFin: this.filters.fechaFin || '',
        codigoSucursal: this.filters.codigoSucursal || '',
        puntoVenta: this.filters.puntoVenta || '',
        nombre: this.branchName || this.$route.query.nombre || '',
        departamento: this.branchDepartment || this.$route.query.departamento || ''
      };

      Object.keys(nextQuery).forEach((key) => {
        if (nextQuery[key] === '') {
          delete nextQuery[key];
        }
      });

      const currentSignature = JSON.stringify(this.$route.query || {});
      const nextSignature = JSON.stringify(nextQuery);

      if (currentSignature === nextSignature) {
        return false;
      }

      this.$router.replace({ query: nextQuery });
      return true;
    },
    applyDateFilters() {
      if (this.isDateDraftInvalid) {
        return;
      }

      this.filters.fechaInicio = this.dateDraft.fechaInicio;
      this.filters.fechaFin = this.dateDraft.fechaFin;
      this.currentPage = 1;

      const routeUpdated = this.syncFiltersToRoute();
      if (!routeUpdated) {
        this.loadVentas();
      }
    },
    formatShortDate(value) {
      if (!value) {
        return '-';
      }

      const date = new Date(`${value}T00:00:00`);
      if (Number.isNaN(date.getTime())) {
        return value;
      }

      return date.toLocaleDateString('es-BO', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      });
    },
    ventaDateValue(venta) {
      if (!venta?.fecha) {
        return '';
      }

      if (typeof venta.fecha === 'string') {
        const match = venta.fecha.match(/^(\d{4}-\d{2}-\d{2})/);
        if (match) {
          return match[1];
        }
      }

      const date = new Date(venta.fecha);
      if (Number.isNaN(date.getTime())) {
        return '';
      }

      const year = date.getFullYear();
      const month = `${date.getMonth() + 1}`.padStart(2, '0');
      const day = `${date.getDate()}`.padStart(2, '0');
      return `${year}-${month}-${day}`;
    },
    isVentaInDateRange(venta) {
      const ventaDate = this.ventaDateValue(venta);
      if (!ventaDate) {
        return true;
      }

      if (this.filters.fechaInicio && ventaDate < this.filters.fechaInicio) {
        return false;
      }

      if (this.filters.fechaFin && ventaDate > this.filters.fechaFin) {
        return false;
      }

      return true;
    },
    buildDeliveryAccumulator() {
      return {
        factura_electronica: { key: 'factura_electronica', label: 'Factura electrónica', count: 0, total: 0 },
        eca: { key: 'eca', label: 'ECA', count: 0, total: 0 },
        qr_facturado: { key: 'qr_facturado', label: 'QR facturado', count: 0, total: 0 },
        qr_pagado_pendiente_factura: { key: 'qr_pagado_pendiente_factura', label: 'QR pagado pendiente de factura', count: 0, total: 0 },
        qr_pendiente: { key: 'qr_pendiente', label: 'QR pendiente', count: 0, total: 0 },
        qr_cancelado: { key: 'qr_cancelado', label: 'QR cancelado', count: 0, total: 0 },
        tarjeta_facturado: { key: 'tarjeta_facturado', label: 'Tarjeta NFC facturada', count: 0, total: 0 },
        tarjeta_pagado_pendiente_factura: { key: 'tarjeta_pagado_pendiente_factura', label: 'Tarjeta pagada pendiente de factura', count: 0, total: 0 },
        tarjeta_pendiente: { key: 'tarjeta_pendiente', label: 'Tarjeta pendiente', count: 0, total: 0 },
        tarjeta_cancelado: { key: 'tarjeta_cancelado', label: 'Tarjeta cancelada', count: 0, total: 0 },
        oficial: { key: 'oficial', label: 'Registro oficial', count: 0, total: 0 }
      };
    },
    isQrPaymentVenta(venta) {
      const f = financialState(venta);
      return f.medioPago === 'QR';
    },
    isCashPaymentVenta(venta) {
      return financialState(venta).medioPago === 'EFECTIVO';
    },
    isCardPaymentVenta(venta) {
      const medioPago = String(financialState(venta).medioPago || '').trim().toUpperCase();
      return medioPago.includes('TARJETA');
    },
    countsTowardCardTotal(venta) {
      const f = financialState(venta);
      return f.incluidaEnTotalVendido && this.isCardPaymentVenta(venta);
    },
    hasFacturaEmitidaEvidence(venta) {
      const f = financialState(venta);
      return f.facturaVigente;
    },
    isQrFacturadoVenta(venta) {
      const f = financialState(venta);
      return f.incluidaEnTotalVendido && f.medioPago === 'QR';
    },
    isAnuladaVenta(venta) {
      const f = financialState(venta);
      return f.anulada;
    },
    isServicioContratoVenta(venta) {
      const f = financialState(venta);
      return f.categoria === 'CONTRATO';
    },
    isEcaServiceVenta(venta) {
      const f = financialState(venta);
      return f.categoria === 'ECA';
    },
    isExcludedServiceVenta(venta) {
      return this.isServicioContratoVenta(venta);
    },
    contratoEmpresaLabel(venta) {
      return String(
        venta?.cliente?.razonSocial
        || venta?.razon_social
        || venta?.cliente?.nombre
        || 'Sin empresa'
      ).trim() || 'Sin empresa';
    },
    contratoDescripcionLabel(venta) {
      const detalle = Array.isArray(venta?.detalle) ? venta.detalle : [];
      const descripciones = detalle
        .map((item) => {
          const exactCandidates = [
            item?.resumen_origen?.descripcion_servicio,
            item?.descripcion,
            item?.titulo,
            item?.nombre_servicio
          ]
            .map((value) => String(value || '').trim())
            .filter(Boolean);

          const preferred = exactCandidates.find((value) => {
            const normalized = value.toLowerCase();
            return normalized !== 'contratos'
              && normalized !== 'contrato'
              && normalized !== 'servicio contratos'
              && normalized !== 'servicio contrato';
          });

          return preferred || exactCandidates[0] || '';
        })
        .filter(Boolean);

      return descripciones.length ? descripciones.join(', ') : 'Servicio no sumado';
    },
    excludedServiceTypeLabel(venta) {
      if (this.isEcaServiceVenta(venta)) {
        return 'ECA';
      }

      if (this.isServicioContratoVenta(venta)) {
        return 'Contrato';
      }

      const detalle = Array.isArray(venta?.detalle) ? venta.detalle : [];
      const labels = detalle
        .flatMap((item) => [
          item?.resumen_origen?.descripcion_servicio,
          item?.descripcion,
          item?.titulo,
          item?.nombre_servicio,
          item?.servicio,
          item?.detalle,
          item?.nombre
        ])
        .filter(Boolean)
        .map((value) => String(value).trim().toLowerCase());

      return labels.some((value) => value.includes('servicio eca') || /(^|[^a-z0-9])eca([^a-z0-9]|$)/.test(value)) ? 'ECA' : 'Contrato';
    },
    countsTowardEcaTotal(venta) {
      const f = financialState(venta);
      return f.categoria === 'ECA' && (f.documentoEmitido ?? f.facturaVigente) && !f.anulada;
    },
    countsTowardCashTotal(venta) {
      const f = financialState(venta);
      return f.incluidaEnTotalVendido && f.medioPago === 'EFECTIVO';
    },
    countsTowardCollectedTotal(venta) {
      const f = financialState(venta);
      return f.incluidaEnTotalVendido;
    },
    countsTowardCollectedQrTotal(venta) {
      const f = financialState(venta);
      return f.incluidaEnTotalVendido && f.medioPago === 'QR';
    },
    resolveSectionKey(venta) {
      const deliveryType = this.resolveDeliveryType(venta);
      const isQrDelivery = this.isQrPaymentVenta(venta) || deliveryType?.key === 'qr';

      if (this.isCardPaymentVenta(venta)) {
        const estadoPago = String(venta?.estado_pago || financialState(venta).estadoPago || 'pendiente').trim().toLowerCase();

        if (this.countsTowardCardTotal(venta)) {
          return 'tarjeta_facturado';
        }

        if (estadoPago === 'pagado' || estadoPago === 'confirmado') {
          return 'tarjeta_pagado_pendiente_factura';
        }

        if (['cancelado', 'fallido', 'anulado', 'reembolsado', 'revertido'].includes(estadoPago)) {
          return 'tarjeta_cancelado';
        }

        return 'tarjeta_pendiente';
      }

      if (isQrDelivery) {
        const estadoPago = String(venta?.estado_pago || 'pendiente').trim().toLowerCase();

        if (estadoPago === 'pagado' && this.isQrFacturadoVenta(venta)) {
          return 'qr_facturado';
        }

        if (estadoPago === 'pagado') {
          return 'qr_pagado_pendiente_factura';
        }

        if (estadoPago === 'cancelado' || estadoPago === 'fallido') {
          return 'qr_cancelado';
        }

        return 'qr_pendiente';
      }

      return DELIVERY_SECTION_KEYS.has(deliveryType?.key)
        ? deliveryType.key
        : 'factura_electronica';
    },
    resolveDeliveryType(venta) {
      const codigoOrden = String(venta?.codigoOrden || '').trim().toUpperCase();
      const razonSocial = String(venta?.cliente?.razonSocial || venta?.razon_social || '').trim().toUpperCase();
      const estadoSufeRaw = String(
        venta?.respuesta_emision?.estadoSufe
        || venta?.estadoSufe
        || venta?.estado_sufe
        || ''
      ).trim().toUpperCase();
      const canalEmisionRaw = String(venta?.canal_emision || venta?.canalEmision || '').trim().toLowerCase();
      const metodoPagoRaw = String(venta?.metodo_pago || venta?.metodoPago || '').trim().toLowerCase();
      const isOficial = Boolean(venta?.es_oficial)
        || codigoOrden.startsWith('OFI-')
        || razonSocial === 'ENVIO OFICIAL'
        || estadoSufeRaw === 'REGISTRADA_OFICIAL';

      if (canalEmisionRaw === 'oficial') {
        return { key: 'oficial', label: 'Registro oficial' };
      }

      if (this.isEcaServiceVenta(venta)) {
        return { key: 'eca', label: 'ECA' };
      }

      if (metodoPagoRaw === 'qr' || canalEmisionRaw === 'qr') {
        return { key: 'qr', label: 'QR' };
      }

      if (canalEmisionRaw === 'factura_electronica') {
        return { key: 'factura_electronica', label: 'Factura electrónica' };
      }

      if (isOficial) {
        return { key: 'oficial', label: 'Registro oficial' };
      }

      if (codigoOrden.startsWith('VQ-')) {
        return { key: 'qr', label: 'QR' };
      }

      if (codigoOrden.startsWith('VF-') || codigoOrden.startsWith('V-')) {
        return { key: 'factura_electronica', label: 'Factura electrónica' };
      }

      const hasQrAsset = Boolean(
        venta?.qr
        || venta?.qrUrl
        || venta?.urlQr
        || venta?.codigoQr
        || venta?.codigoQR
        || venta?.seguimiento?.qr
        || venta?.seguimiento?.urlQr
      );

      if (hasQrAsset) {
        return { key: 'qr', label: 'QR' };
      }

      const candidates = [
        venta?.canal_emision,
        venta?.canalEmision,
        venta?.metodo_pago,
        venta?.metodoPago,
        venta?.estado_pago,
        venta?.estadoPago,
        venta?.tipoEntrega,
        venta?.entrega,
        venta?.canalEntrega,
        venta?.formatoEntrega,
        venta?.modalidadEntrega,
        venta?.metodoEntrega,
        venta?.metodoPagoLabel,
        venta?.metodoPagoDescripcion,
        venta?.tipoFactura,
        venta?.formatoFactura,
        venta?.seguimiento?.tipoEntrega,
        venta?.seguimiento?.tipoEmision
      ]
        .filter(Boolean)
        .map((value) => String(value).toLowerCase());

      if (candidates.some((value) => value.includes('qr') || value.includes('digital'))) {
        return { key: 'qr', label: 'QR' };
      }

      if (candidates.some((value) => value.includes('oficial'))) {
        return { key: 'oficial', label: 'Registro oficial' };
      }

      return { key: 'factura_electronica', label: 'Factura electrónica' };
    },
    isCartVenta(venta) {
      return String(venta?.origenVentaTipo || '').includes('facturacion_cart')
        || String(venta?.id || '').startsWith('cart-')
        || Number(venta?.cartId || 0) > 0;
    },
    normalizedEstado(venta) {
      if (this.isCartVenta(venta)) {
        return String(venta?.status?.key || venta?.estado || '').toUpperCase();
      }

      const statusKey = String(venta?.status?.key || '').toUpperCase();
      if (statusKey === 'PENDIENTE') {
        return 'PENDIENTE_PAGO';
      }

      return 'EMITIDO';
    },
    normalizedEstadoEmision(venta) {
      if (venta.financiero) {
        const state = venta.financiero.estadoFiscal;
        return ['PROCESADA', 'PROCESADO'].includes(state) ? 'FACTURADA' : state;
      }
      if (this.isCartVenta(venta)) {
        const statusKey = String(venta?.status?.key || '').toUpperCase();
        if (statusKey === 'DESCARTADA') return 'DESCARTADA';
        return String(venta?.estado_emision || '').toUpperCase() || 'SIN_ESTADO';
      }

      const estadoSufe = String(venta?.estadoSufe || '').toUpperCase();
      if (estadoSufe === 'PROCESADA') return 'FACTURADA';
      if (estadoSufe === 'OBSERVADA') return 'RECHAZADA';
      if (estadoSufe === 'RECEPCIONADA' || estadoSufe === 'CONTINGENCIA_CREADA') return 'PENDIENTE';
      return estadoSufe || 'SIN_ESTADO';
    },
    matchesDetailFilters(venta) {
      const term = String(this.detailFilters.q || '').trim().toLowerCase();
      const estado = String(this.detailFilters.estado || 'all').toLowerCase();
      const estadoEmision = String(this.detailFilters.estadoEmision || 'all').toUpperCase();

      if (estado !== 'all') {
        const ventaEstado = this.normalizedEstado(venta).toLowerCase();
        if (estado === 'pendiente_pago') {
          if (ventaEstado !== 'pendiente_pago' && ventaEstado !== 'qr_pendiente') {
            return false;
          }
        } else if (ventaEstado !== estado) {
          return false;
        }
      }

      if (estadoEmision !== 'ALL' && this.normalizedEstadoEmision(venta) !== estadoEmision) {
        return false;
      }

      if (!term) {
        return true;
      }

      const haystack = [
        venta?.codigoOrden,
        venta?.codigoSeguimiento,
        venta?.qr_transaction_id,
        this.numeroFacturaValue(venta),
        venta?.codigo_paquete,
        venta?.codigoPaquete,
        ...(Array.isArray(venta?.codigo_paquetes) ? venta.codigo_paquetes : []),
        ...(Array.isArray(venta?.codigoPaquetes) ? venta.codigoPaquetes : []),
        ...(Array.isArray(venta?.detalle) ? venta.detalle.flatMap((item) => [
          item?.codigo,
          item?.codigoSeguimiento,
          item?.tracking,
          item?.guia,
          item?.codigo_paquete,
          item?.codigoPaquete,
          item?.resumen_origen?.codigo,
          item?.resumen_origen?.codigo_paquete,
          item?.resumen_origen?.codigoPaquete
        ]) : []),
        venta?.cliente?.razonSocial,
        venta?.cliente?.documentoIdentidad,
        venta?.usuario?.nombre,
        venta?.usuario?.alias,
        venta?.mensaje_emision
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return haystack.includes(term);
    },
    usuarioId(venta) {
      return venta?.usuario?.id || venta?.origen_usuario_id || 'sin-usuario';
    },
    saleBranchLabel(venta) {
      const sourceCode = venta?.sucursal?.codigoSucursal
        ?? venta?.sucursal?.codigo_sucursal
        ?? venta?.codigoSucursal
        ?? venta?.codigo_sucursal;
      const code = Number(String(sourceCode ?? '').trim() ? sourceCode : venta?._reportSourceBranchCode);
      if (code === 0) {
        return 'LA PAZ';
      }
      if (code === 10) {
        return 'EL ALTO';
      }

      const name = venta?.sucursal?.departamento
        || venta?.sucursal?.nombre
        || venta?.sucursalNombre
        || venta?.nombre_sucursal;
      if (name) {
        return String(name).toLocaleUpperCase('es-BO');
      }
      return Number.isFinite(code) ? `SUCURSAL ${String(code).padStart(3, '0')}` : 'SUCURSAL';
    },
    usuarioNombre(venta) {
      return venta?.usuario?.nombre || venta?.origen_usuario_nombre || 'Sin usuario';
    },
    numeroFacturaValue(venta) {
      const raw = String(
        venta?.numeroFactura
        || venta?.numero_factura
        || venta?.respuesta_emision?.factura?.nroFactura
        || venta?.respuesta_emision?.nroFactura
        || venta?.seguimiento?.numeroFactura
        || venta?.anulacion?.numeroFactura
        || ''
      ).trim();

      if (!raw) {
        return '';
      }

      return raw;
    },
    numeroFacturaSortable(venta) {
      const numeroFactura = this.numeroFacturaValue(venta);
      if (!numeroFactura) {
        return null;
      }

      const numeric = numeroFactura.replace(/\D+/g, '');
      return numeric ? Number(numeric) : null;
    },
    compareVentasByFactura(a, b) {
      const dateA = new Date(a?.fecha || a?.created_at || 0).getTime();
      const dateB = new Date(b?.fecha || b?.created_at || 0).getTime();

      if (this.activeTab === 'todas' && dateA !== dateB) {
        return dateB - dateA;
      }

      const priorityA = this.ventaListPriority(a);
      const priorityB = this.ventaListPriority(b);

      if (this.activeTab !== 'todas' && priorityA !== priorityB) {
        return priorityB - priorityA;
      }

      const facturaA = this.numeroFacturaSortable(a);
      const facturaB = this.numeroFacturaSortable(b);

      if (facturaA !== null && facturaB !== null && facturaA !== facturaB) {
        return facturaB - facturaA;
      }

      if (facturaA !== null && facturaB === null) {
        return -1;
      }

      if (facturaA === null && facturaB !== null) {
        return 1;
      }

      return dateB - dateA;
    },
    ventaListPriority(venta) {
      if (this.canCancelarQrVenta(venta)) {
        return 4;
      }

      if (this.resolveSectionKey(venta) === 'qr_pagado_pendiente_factura') {
        return 3;
      }

      if (this.canMarkQrIncidentReviewed(venta)) {
        return 2;
      }

      if (this.isReviewableCartIncident(venta)) {
        return 1;
      }

      return 0;
    },
    selectUser(userId) {
      this.activeUserId = userId;
      this.currentPage = 1;
    },
    async selectTab(tabKey) {
      if (this.activeTab === tabKey) {
        return;
      }

      this.activeTab = tabKey;
      this.activeUserId = 'all';
      this.currentPage = 1;
      await this.loadVentas();
    },
    ventaItemsCount(venta) {
      if (Array.isArray(venta?.detalle) && venta.detalle.length) {
        return venta.detalle.length;
      }

      return Number(venta?.itemsCount || venta?.cantidad || 1);
    },
    deliveryChannelLabel(venta) {
      if (this.isQrPaymentVenta(venta)) {
        return 'QR';
      }

      if (this.isCardPaymentVenta(venta)) {
        return 'Tarjeta NFC';
      }

      return this.resolveDeliveryType(venta).label;
    },
    paymentChannelIcon(venta) {
      if (this.isServicioContratoVenta(venta)) {
        return 'fas fa-file-contract';
      }

      if (this.isEcaServiceVenta(venta)) {
        return 'fas fa-file-invoice-dollar';
      }

      if (this.isQrPaymentVenta(venta)) {
        return 'fas fa-qrcode';
      }

      return this.isCardPaymentVenta(venta) ? 'fas fa-credit-card' : 'fas fa-money-bill-wave';
    },
    paymentOriginLabel(venta) {
      if (this.isServicioContratoVenta(venta)) {
        return 'Contrato';
      }

      if (this.isEcaServiceVenta(venta)) {
        return 'ECA';
      }

      if (this.isQrPaymentVenta(venta)) {
        return 'QR';
      }

      return this.isCardPaymentVenta(venta) ? 'Tarjeta NFC' : 'Efectivo';
    },
    paymentChannelKey(venta) {
      if (this.isServicioContratoVenta(venta)) {
        return 'contrato';
      }

      if (this.isEcaServiceVenta(venta)) {
        return 'eca';
      }

      if (this.isQrPaymentVenta(venta)) {
        return 'qr';
      }

      return this.isCardPaymentVenta(venta) ? 'tarjeta' : 'efectivo';
    },
    detailVentaHistory(venta) {
      if (!venta) {
        return [];
      }

      const selectedKey = String(venta?.id || '');
      const isCartRecord = (record, key) => {
        const numericId = Number(key || 0);
        const explicitCartId = Number(record?.cartId || 0);
        const originType = String(record?.origenVentaTipo || record?.origen_venta_tipo || '').trim().toLowerCase();
        const originId = Number(record?.origenVentaId || record?.origen_venta_id || 0);

        return /^cart-\d+$/.test(key)
          || (explicitCartId > 0 && numericId === explicitCartId)
          || (originType.includes('facturacion_cart') && numericId > 0 && numericId === originId);
      };
      const selectedIsCartRecord = isCartRecord(venta, selectedKey);
      const selectedId = selectedIsCartRecord ? 0 : Number(selectedKey || 0);
      const selectedOriginType = String(venta?.origenVentaTipo || venta?.origen_venta_tipo || '');
      const selectedCartId = Number(
        venta?.cartId
        || (selectedIsCartRecord ? selectedKey.replace('cart-', '') : '')
        || (selectedOriginType.includes('facturacion_cart') ? (venta?.origenVentaId || venta?.origen_venta_id) : 0)
        || 0
      );
      const selectedQrId = String(venta?.qr_transaction_id || '').trim();
      const selectedTracking = String(venta?.codigoSeguimiento || '').trim();
      const related = [];
      const seenKeys = new Set();

      this.ventas.forEach((candidate) => {
        const candidateKey = String(candidate?.id || '');
        const candidateIsCartRecord = isCartRecord(candidate, candidateKey);
        const candidateId = candidateIsCartRecord ? 0 : Number(candidateKey || 0);
        const candidateOriginType = String(candidate?.origenVentaTipo || candidate?.origen_venta_tipo || '');
        const candidateCartId = Number(
          candidate?.cartId
          || (candidateIsCartRecord ? candidateKey.replace('cart-', '') : '')
          || (candidateOriginType.includes('facturacion_cart') ? (candidate?.origenVentaId || candidate?.origen_venta_id) : 0)
          || 0
        );
        const candidateQrId = String(candidate?.qr_transaction_id || '').trim();
        const candidateTracking = String(candidate?.codigoSeguimiento || '').trim();
        const matchesQr = selectedQrId !== '' && candidateQrId !== '' && candidateQrId === selectedQrId;
        const matchesTracking = selectedTracking !== '' && candidateTracking !== '' && candidateTracking === selectedTracking;
        const matchesSale = selectedId > 0 && candidateId > 0 && selectedId === candidateId;
        const matchesCart = selectedCartId > 0 && candidateCartId > 0 && selectedCartId === candidateCartId;
        const matchesOrigin = matchesSale || matchesCart;

        if (!matchesQr && !matchesTracking && !matchesOrigin) {
          return;
        }

        const dedupeReference = String(candidate?.id || candidate?.codigoOrden || `${candidateTracking}-${candidateQrId}`);
        const dedupeKey = `${candidateIsCartRecord ? 'cart' : 'venta'}:${dedupeReference}`;
        if (seenKeys.has(dedupeKey)) {
          return;
        }

        seenKeys.add(dedupeKey);
        related.push(candidate);
      });

      if (!related.length) {
        related.push(venta);
      }

      const backendHistory = Array.isArray(venta?.historial_qr) ? venta.historial_qr : [];
      backendHistory.forEach((candidate) => {
        const candidateKey = String(candidate?.id || candidate?.codigoOrden || candidate?.codigoSeguimiento || '');
        const dedupeKey = `venta:${candidateKey}`;
        if (!candidateKey || seenKeys.has(dedupeKey)) {
          return;
        }

        seenKeys.add(dedupeKey);
        related.push(candidate);
      });

      return related.sort((left, right) => {
        const leftDate = new Date(left?.fecha || left?.created_at || 0).getTime();
        const rightDate = new Date(right?.fecha || right?.created_at || 0).getTime();
        return leftDate - rightDate;
      });
    },
    detailHistoryRoleLabel(venta, index) {
      if (venta?.timelineRole === 'original_anulada') {
        return 'Venta original anulada';
      }

      if (this.isAnuladaVenta(venta)) {
        return 'Venta anulada';
      }

      if (index === 0) {
        return 'Venta original';
      }

      if (this.hasFacturaEmitidaEvidence(venta)) {
        return 'Venta nueva facturada';
      }

      return 'Venta relacionada';
    },
    detailHistoryPillClass(venta, index) {
      if (venta?.timelineRole === 'original_anulada') {
        return 'status-pill-dark';
      }

      if (this.isAnuladaVenta(venta)) {
        return 'status-pill-dark';
      }

      if (index === 0) {
        return 'status-pill-neutral';
      }

      if (this.hasFacturaEmitidaEvidence(venta)) {
        return 'status-pill-success';
      }

      return 'status-pill-warning';
    },
    detailAnulacionVenta(venta) {
      const history = this.detailVentaHistory(venta);
      const activeFactura = this.numeroFacturaValue(venta);
      const historicalAnulada = history.find((candidate) => (
        this.isAnuladaVenta(candidate)
        && this.numeroFacturaValue(candidate)
        && this.numeroFacturaValue(candidate) !== activeFactura
      ));

      if (historicalAnulada) {
        return historicalAnulada;
      }

      return history.find((candidate) => this.isAnuladaVenta(candidate)) || venta;
    },
    ventaStatusMeta(venta) {
      const hasFactura = this.hasFacturaEmitidaEvidence(venta);
      const qrStatus = String(venta?.estado_pago || '').trim().toLowerCase();

      if (this.isAnuladaVenta(venta)) {
        const detailLines = [];
        if (this.hasAnulacionAudit(venta)) {
          detailLines.push(`Anulada por ${venta.anulacion?.anuladaPorNombre || venta.anulacion?.anuladaPorEmail || 'usuario no identificado'}`);
          if (venta.anulacion?.anuladaAt) {
            detailLines.push(this.formatDateTime(venta.anulacion?.anuladaAt));
          }
        } else if (this.isQrPaymentVenta(venta) && this.hasQrCancelacionAudit(venta)) {
          detailLines.push(`QR cancelado por ${venta.qrCancelacion?.canceladaPorNombre || venta.qrCancelacion?.canceladaPorEmail || 'usuario no identificado'}`);
          if (venta.qrCancelacion?.canceladaAt) {
            detailLines.push(this.formatDateTime(venta.qrCancelacion?.canceladaAt));
          }
        }

        return {
          key: 'ANULADA',
          label: 'ANULADA',
          pillClass: 'status-pill-dark',
          detailLines
        };
      }

      if (financialState(venta).facturaEnContingencia) {
        return {
          key: 'CONTINGENCIA_CREADA',
          label: 'EN CONTINGENCIA',
          pillClass: 'status-pill-warning',
          detailLines: ['Documento de contingencia creado · regularización fiscal pendiente']
        };
      }

      if (this.isServicioContratoVenta(venta) && hasFactura) {
        return {
          key: 'CONTRATO_NO_SUMADO',
          label: 'CONTRATO NO SUMADO',
          pillClass: 'status-pill-contract',
          detailLines: ['Facturada, fuera del cierre fisico']
        };
      }

      if (this.isEcaServiceVenta(venta) && hasFactura) {
        return {
          key: 'ECA_NO_SUMADO',
          label: 'ECA NO SUMADO',
          pillClass: 'status-pill-contract',
          detailLines: ['Facturada, pendiente de deposito']
        };
      }

      if (this.isQrPaymentVenta(venta)) {
        if (qrStatus === 'cancelado' || qrStatus === 'fallido') {
          const detailLines = [];
          if (this.hasQrCancelacionAudit(venta)) {
            detailLines.push(`QR cancelado por ${venta.qrCancelacion?.canceladaPorNombre || venta.qrCancelacion?.canceladaPorEmail || 'usuario no identificado'}`);
            if (venta.qrCancelacion?.canceladaAt) {
              detailLines.push(this.formatDateTime(venta.qrCancelacion?.canceladaAt));
            }
          }

          return {
            key: 'QR_ANULADO',
            label: 'QR ANULADO',
            pillClass: 'status-pill-dark',
            detailLines
          };
        }

        if (this.isQrFacturadoVenta(venta)) {
          return {
            key: 'FACTURADA',
            label: 'FACTURADA',
            pillClass: 'status-pill-success',
            detailLines: ['QR cobrado y facturado']
          };
        }

        if (qrStatus === 'pagado') {
          const detailLines = ['Pendiente de facturación'];
          if (this.hasAnulacionAudit(venta) && venta?.anulacion?.numeroFactura) {
            detailLines.unshift(`Factura anulada Nro ${venta.anulacion.numeroFactura}`);
          }
          return {
            key: 'QR_PAGADO_SIN_FACTURA',
            label: 'QR PAGADO',
            pillClass: 'status-pill-warning',
            detailLines
          };
        }

        return {
          key: 'QR_PENDIENTE',
          label: 'QR PENDIENTE',
          pillClass: 'status-pill-warning',
          detailLines: ['Pendiente de pago']
        };
      }

      if (this.isRejectedVenta(venta)) {
        return {
          key: 'RECHAZADA',
          label: 'RECHAZADA',
          pillClass: 'status-pill-danger',
          detailLines: []
        };
      }

      if (hasFactura) {
        return {
          key: 'FACTURADA',
          label: 'FACTURADA',
          pillClass: 'status-pill-success',
          detailLines: []
        };
      }

      return {
        key: 'PENDIENTE',
        label: this.emissionStateLabel(venta),
        pillClass: this.statusPillClass(venta) || 'status-pill-neutral',
        detailLines: []
      };
    },
    ventaActionKeys(venta) {
      const actions = ['detail'];

      if (this.canRetryUncertainInvoice(venta)) {
        actions.push('retry_invoice');
      } else if (this.canViewQr(venta)) {
        actions.push('view_qr');
      } else if (this.canConsultarEstadoVenta(venta)) {
        actions.push('consult');
      } else if (this.canFacturarQrVenta(venta)) {
        actions.push('invoice_qr');
      }

      if (this.canCancelarQrVenta(venta)) {
        actions.push('cancel_qr');
      }

      if (this.canAnularVenta(venta)) {
        actions.push('anular');
      }

      if (this.pdfOriginalUrl(venta)) {
        actions.push('pdf');
      } else if (!this.isCartVenta(venta)) {
        actions.push('open_invoice');
      }

      return actions;
    },
    emissionStateLabel(venta) {
      if (this.isCartVenta(venta)) {
        if (this.isQrPaymentVenta(venta)) {
          const pago = String(venta?.estado_pago || '').toLowerCase();
          if (pago === 'pagado' && this.isQrFacturadoVenta(venta)) return 'QR FACTURADO';
          if (pago === 'pagado') return 'PAGADO QR';
          if (pago === 'cancelado' || pago === 'fallido') return 'QR ANULADO';
          return 'QR PENDIENTE';
        }

        const estado = this.normalizedEstadoEmision(venta);
        return estado.replace(/_/g, ' ');
      }

      return venta?.status?.label || 'Sin estado';
    },
    cartStateLabel(venta) {
      if (this.isCartVenta(venta)) {
        return String(venta?.status?.label || venta?.estado_emision || 'Sin estado');
      }

      return String(venta?.status?.key || 'EMITIDO').replace(/_/g, ' ');
    },
    statusPillClass(venta) {
      const label = this.emissionStateLabel(venta).toUpperCase();
      if (label.includes('FACTURAD') || label.includes('PAGADO')) return 'status-pill-success';
      if (label.includes('ANULAD')) return 'status-pill-dark';
      if (label.includes('DESCARTAD')) return 'status-pill-dark';
      if (label.includes('PENDIENTE')) return 'status-pill-warning';
      if (label.includes('RECHAZ')) return 'status-pill-danger';
      if (label.includes('ERROR')) return 'status-pill-dark';
      return '';
    },
    channelPillClass(venta) {
      const channel = this.paymentChannelKey(venta);
      if (channel === 'qr') return 'status-pill-warning';
      if (channel === 'contrato') return 'status-pill-contract';
      if (channel === 'eca') return 'status-pill-contract';
      return 'status-pill-neutral';
    },
    pdfOriginalUrl(venta) {
      const response = venta?.respuesta_emision || {};
      return response?.factura?.pdfUrl
        || response?.pdfUrl
        || venta?.seguimiento?.urlPdf
        || '';
    },
    contractPdfUrl(venta) {
      return String(
        venta?.contratoPdf?.url
        || venta?.contrato_pdf?.url
        || venta?.contratoPdfUrl
        || ''
      ).trim();
    },
    contractPdfDocument(venta) {
      return venta?.contratoPdf || venta?.contrato_pdf || null;
    },
    contractPdfFormat(venta) {
      const document = this.contractPdfDocument(venta);
      const name = String(document?.nombre || document?.path || this.contractPdfUrl(venta)).toLowerCase();
      const extension = name.split('.').pop();
      return ({ pdf: 'PDF', doc: 'Word', docx: 'Word' })[extension] || 'documento';
    },
    contractPdfIcon(venta) {
      return this.contractPdfFormat(venta) === 'Word' ? 'fas fa-file-word' : 'fas fa-file-pdf';
    },
    async openContractDocument(venta) {
      const documentUrl = this.contractPdfUrl(venta);
      if (!documentUrl) {
        await this.$swal.fire({
          icon: 'warning',
          title: 'Documento no disponible',
          text: 'Esta venta todavía no tiene un documento de contrato accesible.'
        });
        return;
      }

      const popup = window.open(documentUrl, '_blank', 'noopener');
      if (!popup) {
        window.location.href = documentUrl;
      }
    },
    openContractPdfPicker(venta) {
      const ventaId = Number(venta?.id || 0);
      if (!ventaId || !this.$refs.contractPdfInput) {
        return;
      }

      this.pendingContractPdfVentaId = ventaId;
      this.$refs.contractPdfInput.value = '';
      this.$refs.contractPdfInput.click();
    },
    async handleContractPdfSelected(event) {
      const file = event?.target?.files?.[0] || null;
      const ventaId = Number(this.pendingContractPdfVentaId || 0);
      event.target.value = '';

      if (!file || !ventaId) {
        this.pendingContractPdfVentaId = null;
        return;
      }

      const venta = this.ventas.find((item) => Number(item?.id || 0) === ventaId) || null;
      if (!venta) {
        this.pendingContractPdfVentaId = null;
        await this.$swal.fire({
          icon: 'error',
          title: 'Venta no encontrada',
          text: 'No se pudo identificar la venta de contrato para adjuntar el PDF.'
        });
        return;
      }

      const fileName = String(file.name || '').toLowerCase();
      const extension = fileName.split('.').pop();
      if (!['pdf', 'doc', 'docx'].includes(extension)) {
        this.pendingContractPdfVentaId = null;
        await this.$swal.fire({
          icon: 'warning',
          title: 'Archivo inválido',
          text: 'Adjunta un documento PDF, DOC o DOCX para la venta de contrato.'
        });
        return;
      }

      if (Number(file.size || 0) > 20 * 1024 * 1024) {
        this.pendingContractPdfVentaId = null;
        await this.$swal.fire({
          icon: 'warning',
          title: 'Archivo demasiado grande',
          text: 'El documento no puede superar los 20 MB.'
        });
        return;
      }

      await this.uploadContractPdf(venta, file);
    },
    async uploadContractPdf(venta, file) {
      const ventaId = Number(venta?.id || 0);
      if (!ventaId || !file) {
        return;
      }

      const formData = new FormData();
      formData.append('archivo', file);

      this.contractPdfUploadingVentaId = ventaId;
      this.pendingContractPdfVentaId = null;

      this.$swal.fire({
        title: 'Subiendo documento...',
        text: 'Estamos adjuntando el documento del contrato a la venta seleccionada.',
        allowOutsideClick: false,
        allowEscapeKey: false,
        showConfirmButton: false,
        didOpen: () => {
          this.$swal.showLoading();
        }
      });

      try {
        const response = await this.$admin.$post(`ventas/${ventaId}/contrato-pdf`, formData, {
          headers: {
            'Content-Type': 'multipart/form-data'
          }
        });

        const contratoPdf = response?.contratoPdf || null;
        const index = this.ventas.findIndex((item) => Number(item?.id || 0) === ventaId);
        if (index >= 0) {
          const mergedVenta = {
            ...this.ventas[index],
            contratoPdf
          };
          this.$set(this.ventas, index, mergedVenta);

          if (Number(this.activeDetailVenta?.id || 0) === ventaId) {
            this.activeDetailVenta = {
              ...this.activeDetailVenta,
              contratoPdf
            };
          }
        }

        this.$swal.close();
        await this.notifyAnulacion('success', 'Documento cargado', response?.message || 'El documento del contrato se cargó correctamente.');
      } catch (error) {
        this.$swal.close();
        await this.$swal.fire({
          icon: 'error',
          title: 'No se pudo subir el documento',
          text: error?.response?.data?.message || 'Ocurrió un problema al adjuntar el documento del contrato.'
        });
      } finally {
        this.contractPdfUploadingVentaId = null;
        this.pendingContractPdfVentaId = null;
      }
    },
    isRejectedVenta(venta) {
      const statusKey = String(venta?.status?.key || '').trim().toUpperCase();
      const statusLabel = String(venta?.status?.label || '').trim().toUpperCase();
      const estadoEmision = this.normalizedEstadoEmision(venta);

      return ['OBSERVADO', 'RECHAZADA'].includes(statusKey)
        || statusLabel.includes('OBSERVAD')
        || statusLabel.includes('RECHAZAD')
        || estadoEmision === 'RECHAZADA';
    },
    canAnularVenta(venta) {
      return Boolean(venta?.status?.cuf) && (Boolean(venta?.status?.can_annul) || this.isRejectedVenta(venta));
    },
    canCancelarQrVenta(venta) {
      const estadoPago = String(venta?.estado_pago || 'pendiente').trim().toLowerCase();
      const statusKey = String(venta?.status?.key || '').trim().toUpperCase();
      const estadoEmision = this.normalizedEstadoEmision(venta);

      return this.isCartVenta(venta)
        && this.isQrPaymentVenta(venta)
        && ['pendiente', 'pending', 'holding'].includes(estadoPago)
        && (
          this.resolveSectionKey(venta) === 'qr_pendiente'
          || statusKey === 'QR_PENDIENTE'
          || estadoEmision === 'PENDIENTE'
        );
    },
    qrCancelActionLabel(venta) {
      return 'Cancelar pago';
    },
    isReviewedQrIncident(venta) {
      return Boolean(venta?.incidencia_revisada_at);
    },
    isRejectedDiscardedIncident(venta) {
      return this.isCartVenta(venta)
        && String(venta?.estado || '').trim().toLowerCase() === 'descartado'
        && this.normalizedEstadoEmision(venta) === 'DESCARTADA';
    },
    isReviewableCartIncident(venta) {
      return this.isCartVenta(venta)
        && (
          this.resolveSectionKey(venta) === 'qr_cancelado'
          || this.isRejectedDiscardedIncident(venta)
        );
    },
    canMarkQrIncidentReviewed(venta) {
      return this.isReviewableCartIncident(venta)
        && !this.isReviewedQrIncident(venta);
    },
    canViewQr(venta) {
      const estadoPago = String(venta?.estado_pago || 'pendiente').trim().toLowerCase();

      return this.isCartVenta(venta)
        && this.isQrPaymentVenta(venta)
        && ['pendiente', 'pending', 'holding'].includes(estadoPago)
        && this.resolveSectionKey(venta) === 'qr_pendiente';
    },
    needsFacturaRefresh(venta) {
      return this.isCartVenta(venta)
        && this.hasFacturaEmitidaEvidence(venta)
        && !this.pdfOriginalUrl(venta);
    },
    canConsultarEstadoVenta(venta) {
      const sectionKey = this.resolveSectionKey(venta);

      return this.isCartVenta(venta)
        && sectionKey !== 'qr_cancelado'
        && (Boolean(venta?.status?.can_consult) || this.needsFacturaRefresh(venta))
        && !this.canViewQr(venta);
    },
    canFacturarQrVenta(venta) {
      return this.isCartVenta(venta)
        && this.isQrPaymentVenta(venta)
        && String(venta?.estado_pago || '').trim().toLowerCase() === 'pagado'
        && !this.isQrFacturadoVenta(venta);
    },
    canRetryUncertainInvoice(venta) {
      return this.isCartVenta(venta)
        && (this.isQrPaymentVenta(venta) || this.isCashPaymentVenta(venta))
        && String(venta?.estado_pago || '').trim().toLowerCase() === 'pagado'
        && this.normalizedEstadoEmision(venta) === 'EMISION_INCIERTA'
        && Boolean(venta?.status?.can_retry_uncertain_invoice);
    },
    extractQrPayloadFromConsultResponse(payload) {
      const qrData = payload?.qr_data || {};
      const respuesta = payload?.respuesta || {};
      const qhantuy = respuesta?.qhantuy || {};
      const cart = payload?.cart || {};
      const imageData = String(
        qrData?.image_data
        || qrData?.qr_url
        || qrData?.qrUrl
        || qrData?.image_url
        || qrData?.imageUrl
        || respuesta?.image_data
        || respuesta?.qr_url
        || respuesta?.qrUrl
        || respuesta?.image_url
        || respuesta?.items?.[0]?.qr_url
        || respuesta?.items?.[0]?.image_data
        || respuesta?.items?.[0]?.image_url
        || qhantuy?.qr_url
        || qhantuy?.qrUrl
        || qhantuy?.image_data
        || qhantuy?.items?.[0]?.qr_url
        || qhantuy?.items?.[0]?.image_data
        || qhantuy?.items?.[0]?.image_url
        || cart?.respuesta_emision?.qr_url
        || cart?.respuesta_emision?.image_data
        || cart?.respuesta_emision?.items?.[0]?.qr_url
        || ''
      ).trim();
      const transactionId = String(
        qrData?.transaction_id
        || qrData?.transactionId
        || respuesta?.transaction_id
        || respuesta?.payment_id
        || respuesta?.paymentId
        || respuesta?.items?.[0]?.id
        || qhantuy?.transaction_id
        || qhantuy?.id
        || qhantuy?.items?.[0]?.id
        || cart?.qr_transaction_id
        || ''
      ).trim();
      const paymentStatus = String(
        qrData?.payment_status
        || qrData?.paymentStatus
        || respuesta?.payment_status
        || respuesta?.paymentStatus
        || respuesta?.items?.[0]?.payment_status
        || qhantuy?.payment_status
        || qhantuy?.status
        || qhantuy?.items?.[0]?.payment_status
        || cart?.estado_pago
        || 'holding'
      ).trim().toLowerCase();

      if (!imageData && !transactionId) {
        return null;
      }

      return {
        imageData,
        transactionId,
        paymentStatus,
        message: String(respuesta?.message || respuesta?.mensaje || '').trim()
      };
    },
    qrFeedbackMessage(payload, fallbackTitle = 'QR actualizado') {
      const feedback = payload?.feedback || {};
      return {
        icon: String(feedback?.type || '').trim().toLowerCase() || 'info',
        title: String(feedback?.title || '').trim() || fallbackTitle,
        text: String(feedback?.message || feedback?.detail || payload?.message || '').trim()
      };
    },
    findVentaByCartId(sourceVenta) {
      const cartId = Number(sourceVenta?.cartId || sourceVenta?.origenVentaId || String(sourceVenta?.id || '').replace('cart-', ''));
      return this.ventas.find((item) => String(item.id) === String(sourceVenta?.id) || Number(item.cartId || item.origenVentaId || 0) === cartId) || sourceVenta;
    },
    qrPayloadFromVenta(venta) {
      const respuesta = venta?.respuesta_emision || {};
      return this.extractQrPayloadFromConsultResponse({
        qr_data: respuesta?.qr_data || {},
        respuesta,
        cart: venta
      });
    },
    shouldKeepShowingQr(venta, qrPayload = null) {
      if (!this.canViewQr(venta)) {
        return false;
      }

      const resolvedPayload = qrPayload || this.qrPayloadFromVenta(venta);
      if (!resolvedPayload) {
        return Boolean(venta?.qr_transaction_id);
      }

      return ['holding', 'pending', 'pendiente'].includes(String(resolvedPayload.paymentStatus || '').trim().toLowerCase());
    },
    async showPendingQrModal(qrPayload, pendingText = 'El QR sigue vigente, pero no se recibio la imagen en esta consulta.') {
      const imageSrc = this.normalizeQrImageSrc(qrPayload?.imageData);
      const html = imageSrc
        ? `<div style="text-align:center"><img src="${imageSrc}" alt="QR" style="max-width:260px;width:100%;border-radius:12px;border:1px solid #e5e7eb;padding:8px;background:#fff"></div>`
        : `<p class="mb-0">${pendingText}</p>`;
      await this.$swal.fire({
        title: 'QR vigente',
        html,
        confirmButtonText: 'Entendido',
        footer: qrPayload?.transactionId ? `Tx: ${qrPayload.transactionId}` : ''
      });
    },
    normalizeQrImageSrc(value) {
      const image = String(value || '').trim();
      if (!image) {
        return '';
      }
      if (image.startsWith('data:image') || /^https?:\/\//i.test(image)) {
        return image;
      }
      return `data:image/png;base64,${image}`;
    },
    facturaVentaAuthConfig() {
      const token = this.$store?.state?.auth?.token
        || (process.client ? (sessionStorage.getItem('token') || localStorage.getItem('token')) : null);

      return token
        ? {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
        : {};
    },
    facturaVentaApiUrl(path) {
      const normalizedPath = `/${String(path || '').replace(/^\/+/, '')}`;
      const baseUrl = String(this.$config?.facturaApiBaseUrl || '').replace(/\/+$/, '');

      return baseUrl ? `${baseUrl}${normalizedPath}` : normalizedPath;
    },
    async verQrVenta(venta) {
      const originUserId = this.usuarioId(venta);
      const cartId = Number(venta?.cartId || venta?.origenVentaId || String(venta?.id || '').replace('cart-', ''));
      const localQrPayload = this.qrPayloadFromVenta(venta);

      if (!originUserId || !cartId) {
        await this.notifyAnulacion('warning', 'Venta no disponible', 'No se pudo identificar la venta QR para visualizar.');
        return;
      }

      this.load = true;
      try {
        const response = await this.$axios.$post(
          this.facturaVentaApiUrl('/api/factura-venta/cart/ver-qr'),
          {
            origen_usuario_id: originUserId,
            cart_id: cartId
          },
          this.facturaVentaAuthConfig()
        );
        const qrPayload = this.extractQrPayloadFromConsultResponse(response);

        await this.loadVentas();
        const refreshedVenta = this.findVentaByCartId(venta);
        const refreshedQrPayload = this.qrPayloadFromVenta(refreshedVenta);
        const activeQrPayload = refreshedQrPayload || qrPayload;

        if (Boolean(response?.force_open_qr) || this.shouldKeepShowingQr(refreshedVenta, activeQrPayload)) {
          this.load = false;
          await this.showPendingQrModal(
            activeQrPayload || {
              imageData: '',
              transactionId: String(response?.cart?.qr_transaction_id || refreshedVenta?.qr_transaction_id || ''),
              paymentStatus: String(response?.cart?.estado_pago || refreshedVenta?.estado_pago || 'pendiente')
            },
            'El QR sigue vigente, pero no se recibio la imagen en esta consulta.'
          );
          return;
        }

        const feedback = this.qrFeedbackMessage(response, 'Estado QR actualizado');
        this.load = false;
        await this.$swal.fire({
          icon: feedback.icon,
          title: feedback.title,
          text: feedback.text || 'La consulta del QR fue procesada correctamente.',
          confirmButtonText: 'Entendido'
        });
      } catch (error) {
        if (this.shouldKeepShowingQr(venta, localQrPayload)) {
          this.load = false;
          await this.showPendingQrModal(
            localQrPayload,
            'No se pudo refrescar el QR desde el proveedor, pero se muestra el ultimo QR disponible guardado localmente.'
          );
          return;
        }

        const message = error?.response?.data?.feedback?.message
          || error?.response?.data?.message
          || 'No se pudo recuperar el QR de la venta.';
        this.load = false;
        await this.$swal.fire({ icon: 'error', title: 'No se pudo mostrar el QR', text: message });
      } finally {
        this.load = false;
      }
    },
    async consultarQrVenta(venta, autoEmitInvoice = false) {
      const originUserId = this.usuarioId(venta);
      const cartId = Number(venta?.cartId || venta?.origenVentaId || String(venta?.id || '').replace('cart-', ''));
      const retryUncertainFiscalOrder = autoEmitInvoice && this.canRetryUncertainInvoice(venta);

      if (!originUserId || !cartId) {
        await this.notifyAnulacion('warning', 'Venta no disponible', 'No se pudo identificar la venta para consultar.');
        return;
      }

      if (retryUncertainFiscalOrder) {
        const confirmation = await this.$swal.fire({
          icon: 'warning',
          title: 'Verificar y reemitir factura',
          text: 'SAFE consultará primero la misma orden en SEFE. Si encuentra una factura, la vinculará. Solo si SEFE confirma que no existe, enviará una vez la misma orden y el pago ya registrado. No se hará otro cobro.',
          showCancelButton: true,
          confirmButtonText: 'Verificar y reemitir',
          cancelButtonText: 'Cancelar',
          reverseButtons: true
        });
        if (!confirmation.isConfirmed) return;
      }

      this.load = true;
      try {
        const directEmitPayload = autoEmitInvoice && !retryUncertainFiscalOrder && venta?.status?.emit_payload
          ? {
            origen_usuario_id: originUserId,
            cart_id: cartId,
            ...venta.status.emit_payload
          }
          : null;
        const response = directEmitPayload
          ? await this.$axios.$post(
            this.facturaVentaApiUrl('/api/factura-venta/cart/emitir'),
            directEmitPayload,
            this.facturaVentaAuthConfig()
          )
          : await this.$axios.$post(
            this.facturaVentaApiUrl('/api/factura-venta/cart/consultar'),
            {
              origen_usuario_id: originUserId,
              cart_id: cartId,
              auto_emit_invoice: autoEmitInvoice ? 1 : 0,
              reintentar_si_no_encontrada: retryUncertainFiscalOrder ? 1 : 0
            },
            this.facturaVentaAuthConfig()
          );

        if (response?.ok === false || Number(response?.status_code || 200) >= 400 || response?.respuesta?.ok === false) {
          const failedMessage = response?.respuesta?.mensaje || response?.respuesta?.message || response?.message || 'No se pudo emitir la factura de la venta.';
          this.load = false;
          await this.$swal.fire({ icon: 'error', title: 'No se pudo facturar', text: failedMessage });
          return;
        }
        const qrPayload = this.extractQrPayloadFromConsultResponse(response);

        await this.loadVentas();
        const refreshedVenta = this.findVentaByCartId(venta);
        const refreshedQrPayload = this.qrPayloadFromVenta(refreshedVenta);
        const activeQrPayload = refreshedQrPayload || qrPayload;

        if (this.shouldKeepShowingQr(refreshedVenta, activeQrPayload)) {
          this.load = false;
          await this.showPendingQrModal(
            activeQrPayload || {
              imageData: '',
              transactionId: String(refreshedVenta?.qr_transaction_id || ''),
              paymentStatus: String(refreshedVenta?.estado_pago || 'pendiente')
            },
            'El QR sigue pendiente, pero el proveedor no devolvio la imagen en esta consulta.'
          );
          return;
        }

        const finalState = this.emissionStateLabel(refreshedVenta);
        if (autoEmitInvoice && finalState === 'PAGADO QR') {
          this.load = false;
          await this.$swal.fire({
            icon: 'warning',
            title: 'Pago QR confirmado',
            text: 'El pago QR sigue vigente, pero la factura no se reemitio todavia.',
            confirmButtonText: 'Entendido'
          });
          return;
        }
        const message = response?.respuesta?.mensaje || response?.respuesta?.message || `Estado actualizado: ${finalState}`;

        this.load = false;
        await this.$swal.fire({
          icon: Number(response?.status_code) === 202 ? 'info' : 'success',
          title: Number(response?.status_code) === 202 ? 'Factura en verificación' : 'Venta actualizada',
          text: message,
          confirmButtonText: 'Entendido'
        });
      } catch (error) {
        const message = error?.response?.data?.message || 'No se pudo consultar el estado de la venta QR.';
        this.load = false;
        await this.$swal.fire({ icon: 'error', title: 'No se pudo consultar', text: message });
      } finally {
        this.load = false;
      }
    },
    async fetchAnulacionGuardStatus() {
      try {
        const response = await this.$admin.$get('ventas/anulacion/guard-status');
        console.log('[ventas/sucursal] fetchAnulacionGuardStatus:success', {
          response
        });
        return response?.guard || null;
      } catch (error) {
        console.error('[ventas/sucursal] fetchAnulacionGuardStatus:error', {
          status: error?.response?.status || null,
          data: error?.response?.data || null,
          message: error?.message || null
        });
        return null;
      }
    },
    async promptSupervisorAuthorization() {
      const { value } = await this.$swal.fire({
        title: 'Autorización requerida',
        html: `
          <div class="text-left">
            <p class="small text-muted mb-2">Ingresa credenciales de un rol superior para habilitar la anulación temporal.</p>
            <label class="d-block small font-weight-bold mb-1">Correo supervisor</label>
            <input id="auth-supervisor-email" class="swal2-input" type="email" placeholder="supervisor@dominio.com">
            <label class="d-block small font-weight-bold mt-3 mb-1">Contraseña del supervisor</label>
            <input id="auth-supervisor-password" class="swal2-input" type="password" placeholder="Contraseña">
          </div>
        `,
        focusConfirm: false,
        showCancelButton: true,
        confirmButtonText: 'Autorizar',
        cancelButtonText: 'Cancelar',
        preConfirm: () => {
          const supervisor_email = document.getElementById('auth-supervisor-email')?.value?.trim();
          const supervisor_password = document.getElementById('auth-supervisor-password')?.value || '';
          if (!supervisor_email || !supervisor_password) {
            this.$swal.showValidationMessage('El correo y la contraseña del supervisor son obligatorios.');
            return false;
          }
          return { supervisor_email, supervisor_password, duracion_minutos: 15 };
        }
      });

      return value || null;
    },
    async ensureAnulacionAuthorization() {
      const singleRole = this.$store?.state?.auth?.role || this.$store?.state?.auth?.user?.role || null;
      const roles = this.$store?.state?.auth?.roles || [];
      const permissions = this.$store?.state?.auth?.permissions || [];
      const hasAnnulPermission = Array.isArray(permissions)
        && permissions.some((permission) => String(permission).toLowerCase() === 'ventas.void');
      const isHigherRole =
        ['admin', 'administrador', 'supervisor'].includes(String(singleRole || '').toLowerCase())
        || 
        (Array.isArray(roles) && roles.some((r) => ['admin', 'administrador', 'supervisor'].includes(String(r).toLowerCase())))
        || (Array.isArray(permissions) && permissions.some((p) => ['rbac.manage', 'usuarios.manage', 'ventas.manage'].includes(String(p).toLowerCase())));
      console.log('[ventas/sucursal] ensureAnulacionAuthorization:start', {
        singleRole,
        roles,
        permissions,
        isHigherRole
      });
      if (isHigherRole || hasAnnulPermission) return true;

      const guard = await this.fetchAnulacionGuardStatus();
      console.log('[ventas/sucursal] ensureAnulacionAuthorization:guard', {
        guard
      });
      if (guard?.allowed) return true;

      const credentials = await this.promptSupervisorAuthorization();
      console.log('[ventas/sucursal] ensureAnulacionAuthorization:credentials-provided', {
        provided: Boolean(credentials)
      });
      if (!credentials) return false;

      try {
        const response = await this.$admin.$post('ventas/anulacion/autorizar', credentials);
        console.log('[ventas/sucursal] ensureAnulacionAuthorization:authorized', {
          response
        });
        await this.notifyAnulacion('success', 'Autorización concedida', response?.message || 'Anulación habilitada temporalmente.');
        return true;
      } catch (error) {
        console.error('[ventas/sucursal] ensureAnulacionAuthorization:authorize-error', {
          status: error?.response?.status || null,
          data: error?.response?.data || null,
          message: error?.message || null
        });
        const data = error?.response?.data || {};
        const message = data.message || data.error || 'No se pudo validar la autorización del supervisor.';
        await this.notifyAnulacion('error', 'Autorización rechazada', message);
        return false;
      }
    },
    async promptAnulacion() {
      const { value } = await this.$swal.fire({
        title: 'Anular factura',
        html: `
          <div class="protocol-annul-form">
            <label class="protocol-annul-label" for="annul-motivo">Motivo</label>
            <input id="annul-motivo" class="swal2-input protocol-annul-input" value="Datos erroneos en la factura">
            <label class="protocol-annul-label" for="annul-tipo">Tipo de anulación</label>
            <select id="annul-tipo" class="swal2-select protocol-annul-select">
              <option value="1">1 - Factura mal emitida</option>
              <option value="2">2 - Nota credito-debito mal emitida</option>
              <option value="3" selected>3 - Datos de emisión incorrectos</option>
              <option value="4">4 - Factura o nota devuelta</option>
            </select>
          </div>
        `,
        focusConfirm: false,
        showCancelButton: true,
        confirmButtonText: 'Confirmar anulación',
        cancelButtonText: 'Cancelar',
        preConfirm: () => {
          const motivo = document.getElementById('annul-motivo')?.value?.trim();
          const tipoAnulacion = Number(document.getElementById('annul-tipo')?.value || 0);
          if (!motivo) {
            this.$swal.showValidationMessage('El motivo es obligatorio.');
            return false;
          }
          return { motivo, tipoAnulacion };
        }
      });

      return value || null;
    },
    async anularVenta(venta) {
      console.log('[ventas/sucursal] anularVenta:start', {
        ventaId: venta?.id || null,
        codigoOrden: venta?.codigoOrden || null,
        numeroFactura: this.numeroFacturaValue(venta) || null,
        cuf: venta?.status?.cuf || venta?.cuf || null,
        status: venta?.status || null,
        estadoSufe: venta?.estadoSufe || venta?.estado_sufe || null,
        canAnular: this.canAnularVenta(venta),
        isRejected: this.isRejectedVenta(venta),
        isCart: this.isCartVenta(venta)
      });
      if (!this.canAnularVenta(venta)) {
        await this.notifyAnulacion('warning', 'No disponible', 'Solo se puede anular una factura procesada y con CUF.');
        return;
      }

      if (this.isRejectedVenta(venta) && this.isCartVenta(venta)) {
        const { value } = await this.$swal.fire({
          title: 'Anular venta rechazada',
          html: `
            <div class="protocol-annul-form">
              <label class="protocol-annul-label" for="discard-rejected-note">Motivo</label>
              <input id="discard-rejected-note" class="swal2-input protocol-annul-input" value="Venta rechazada descartada localmente">
            </div>
          `,
          focusConfirm: false,
          showCancelButton: true,
          confirmButtonText: 'Anular venta',
          cancelButtonText: 'Volver',
          preConfirm: () => {
            const note = document.getElementById('discard-rejected-note')?.value?.trim();
            return { note: note || 'Venta rechazada descartada localmente' };
          }
        });

        if (!value) return;

        this.load = true;
        try {
          const response = await this.$admin.$post('ventas/rechazadas/descartar', {
            cart_id: Number(venta?.cartId || venta?.origenVentaId || String(venta?.id || '').replace('cart-', '')),
            note: value.note
          });
          await this.notifyAnulacion('success', 'Venta anulada', response?.message || 'La venta rechazada fue descartada localmente.');
          try {
            await this.refreshVentaInPlace(venta);
          } catch (refreshError) {
            await this.loadVentas();
          }
          if (this.activeDetailVenta?.id === venta.id) {
            this.activeDetailVenta = this.findVentaByCartId(venta);
          }
        } catch (error) {
          const data = error?.response?.data || {};
          const message = data.message || data.error || 'No se pudo anular la venta rechazada.';
          await this.notifyAnulacion('error', 'No se pudo anular', message);
        } finally {
          this.load = false;
        }
        return;
      }

      const authorized = await this.ensureAnulacionAuthorization();
      console.log('[ventas/sucursal] anularVenta:authorized', {
        authorized
      });
      if (!authorized) return;

      const payload = await this.promptAnulacion();
      console.log('[ventas/sucursal] anularVenta:payload', payload);
      if (!payload) return;

      this.load = true;
      try {
        console.log('[ventas/sucursal] anularVenta:request', {
          url: `ventas/anular/${venta.status.cuf}`,
          motivo: payload.motivo,
          tipoAnulacion: payload.tipoAnulacion
        });
        const response = await this.$admin.$request({
          method: 'patch',
          url: `ventas/anular/${venta.status.cuf}`,
          data: {
            motivo: payload.motivo,
            tipoAnulacion: payload.tipoAnulacion
          }
        });
        console.log('[ventas/sucursal] anularVenta:success', {
          response
        });
        await this.notifyAnulacion('success', 'Solicitud enviada', response?.message || 'La anulación fue recibida correctamente.');
        try {
          await this.refreshVentaInPlace(venta);
        } catch (refreshError) {
          console.error('[ventas/sucursal] anularVenta:refresh-error', {
            status: refreshError?.response?.status || null,
            data: refreshError?.response?.data || null,
            message: refreshError?.message || null
          });
          await this.loadVentas();
        }
        if (this.activeDetailVenta?.id === venta.id) {
          this.activeDetailVenta = this.ventas.find((item) => item.id === venta.id) || null;
        }
      } catch (error) {
        console.error('[ventas/sucursal] anularVenta:error', {
          status: error?.response?.status || null,
          data: error?.response?.data || null,
          message: error?.message || null
        });
        const data = error?.response?.data || {};
        const message = data.message || data.error || data.details?.mensaje || 'No se pudo solicitar la anulación.';
        await this.notifyAnulacion('error', 'No se pudo anular', message);
      } finally {
        this.load = false;
      }
    },
    async promptCancelQrReason() {
      const { value } = await this.$swal.fire({
        title: 'Cancelar cobro QR',
        html: `
          <div class="protocol-annul-form">
            <label class="protocol-annul-label" for="cancel-qr-reason">Motivo</label>
            <input id="cancel-qr-reason" class="swal2-input protocol-annul-input" value="Cobro generado por error">
          </div>
        `,
        focusConfirm: false,
        showCancelButton: true,
        confirmButtonText: 'Cancelar cobro',
        cancelButtonText: 'Volver',
        preConfirm: () => {
          const reason = document.getElementById('cancel-qr-reason')?.value?.trim();
          return { reason: reason || 'Cobro generado por error' };
        }
      });

      return value || null;
    },
    async cancelarPagoQrVenta(venta) {
      if (!this.canCancelarQrVenta(venta)) {
        await this.notifyAnulacion('warning', 'No disponible', 'Solo se puede cancelar un QR pendiente de pago.');
        return;
      }

      const payload = await this.promptCancelQrReason();
      if (!payload) return;

      const cartId = Number(venta?.cartId || venta?.origenVentaId || String(venta?.id || '').replace('cart-', ''));
      const internalCode = String(venta?.codigoOrden || '').trim();
      const transactionId = Number(venta?.qr_transaction_id || venta?.respuesta_emision?.transaction_id || 0);

      this.load = true;
      try {
        const response = await this.$admin.$post('qr/cancel-payment', {
          cart_id: cartId > 0 ? cartId : undefined,
          internal_code: internalCode || undefined,
          transaction_id: transactionId > 0 ? transactionId : undefined,
          reason: payload.reason
        });
        const isLocalOnly = Boolean(response?.local_only);
        await this.notifyAnulacion(
          'success',
          'Cobro QR cancelado',
          response?.message || (isLocalOnly
            ? 'El cobro QR fue cancelado localmente porque no existia un QR activo para anular.'
            : 'El QR pendiente fue cancelado correctamente.')
        );
        await this.loadVentas();
        if (this.activeDetailVenta?.id === venta.id) {
          this.activeDetailVenta = this.ventas.find((item) => item.id === venta.id) || null;
        }
      } catch (error) {
        const data = error?.response?.data || {};
        const message = data.message || data.error || 'No se pudo cancelar el cobro QR.';
        await this.notifyAnulacion('error', 'No se pudo cancelar', message);
      } finally {
        this.load = false;
      }
    },
    async markQrIncidentReviewed(venta) {
      if (!this.canMarkQrIncidentReviewed(venta)) {
        return;
      }

      const { value } = await this.$swal.fire({
        title: 'Marcar incidencia revisada',
        html: `
          <div class="protocol-annul-form">
            <label class="protocol-annul-label" for="review-incident-note">Nota</label>
            <input id="review-incident-note" class="swal2-input protocol-annul-input" value="${this.isRejectedDiscardedIncident(venta) ? 'Factura rechazada descartada y validada manualmente' : 'QR cancelado validado manualmente'}">
          </div>
        `,
        focusConfirm: false,
        showCancelButton: true,
        confirmButtonText: 'Guardar revisión',
        cancelButtonText: 'Volver',
        preConfirm: () => {
          const note = document.getElementById('review-incident-note')?.value?.trim();
          return {
            note: note || (this.isRejectedDiscardedIncident(venta)
              ? 'Factura rechazada descartada y validada manualmente'
              : 'QR cancelado validado manualmente')
          };
        }
      });

      if (!value) return;

      this.load = true;
      try {
        const response = await this.$admin.$post('qr/incidencia/revisar', {
          cart_id: Number(venta?.cartId || venta?.origenVentaId || String(venta?.id || '').replace('cart-', '')),
          note: value.note
        });
        await this.notifyAnulacion(
          'success',
          'Incidencia revisada',
          response?.message || (this.isRejectedDiscardedIncident(venta)
            ? 'La factura rechazada descartada fue marcada como revisada.'
            : 'La incidencia QR fue marcada como revisada.')
        );
        await this.loadVentas();
        if (this.activeDetailVenta?.id === venta.id) {
          this.activeDetailVenta = this.findVentaByCartId(venta);
        }
      } catch (error) {
        const message = error?.response?.data?.message || 'No se pudo marcar la incidencia como revisada.';
        await this.notifyAnulacion('error', 'No se pudo revisar', message);
      } finally {
        this.load = false;
      }
    },
    notifyAnulacion(icon, title, text = '') {
      return this.$swal.fire({
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        icon,
        title,
        text,
        timer: icon === 'error' ? 4200 : 2400,
        timerProgressBar: true
      });
    },
    async openVentaDetail(venta) {
      this.activeDetailVenta = venta;

      const cartId = Number(venta?.cartId || venta?.origenVentaId || 0);
      const originUserId = this.usuarioId(venta);
      if (!cartId || !originUserId || !this.isCartVenta(venta)) {
        return;
      }

      try {
        const response = await this.$axios.$get(
          this.facturaVentaApiUrl(`/api/factura-venta/cart/ventas/${cartId}`),
          {
            params: {
              origen_usuario_id: originUserId
            },
            ...(this.facturaVentaAuthConfig() || {})
          }
        );

        const detailedVenta = response?.cart || null;
        if (!detailedVenta) {
          return;
        }

        const mergedVenta = {
          ...venta,
          ...detailedVenta,
          cliente: {
            ...(venta?.cliente || {}),
            ...(detailedVenta?.cliente || {})
          },
          usuario: {
            ...(venta?.usuario || {}),
            ...(detailedVenta?.usuario || {})
          },
          sucursal: {
            ...(venta?.sucursal || {}),
            ...(detailedVenta?.sucursal || {})
          },
          status: {
            ...(venta?.status || {}),
            ...(detailedVenta?.status || {})
          },
          anulacion: {
            ...(venta?.anulacion || {}),
            ...(detailedVenta?.anulacion || {})
          },
          qrCancelacion: {
            ...(venta?.qrCancelacion || {}),
            ...(detailedVenta?.qrCancelacion || {})
          }
        };

        this.activeDetailVenta = mergedVenta;
      } catch (error) {
        console.error('[ventas/sucursal] openVentaDetail:error', {
          cartId,
          status: error?.response?.status || null,
          data: error?.response?.data || null,
          message: error?.message || null
        });
      }
    },
    scheduleLoadVentas() {
      if (this.isSyncingFilters) {
        return;
      }

      if (this.searchTimer) {
        clearTimeout(this.searchTimer);
      }

      this.searchTimer = setTimeout(() => {
        this.loadVentas();
      }, 350);
    },
    async loadVentas() {
      if (!this.hasValidBranchContext()) {
        console.warn('[ventas/sucursal] loadVentas:invalid-branch-context', {
          filters: { ...this.filters },
          routeQuery: { ...this.$route.query }
        });
        this.error = 'La sucursal seleccionada no tiene un código de sucursal válido para consultar el kardex.';
        this.ventas = [];
        this.load = false;
        return;
      }

      this.load = true;
      this.error = '';

      try {
        const branchCodes = this.isConsolidatedKardex
          ? ['0', '10']
          : [String(this.filters.codigoSucursal)];
        const paths = branchCodes.map((codigoSucursal) => {
          const params = new URLSearchParams();
          params.append('codigoSucursal', codigoSucursal);
          params.append('puntoVenta', this.filters.puntoVenta || '0');
          if (this.activeTab === 'fechas' && this.filters.fechaInicio) {
            params.append('fechaInicio', this.filters.fechaInicio);
          }
          if (this.activeTab === 'fechas' && this.filters.fechaFin) {
            params.append('fechaFin', this.filters.fechaFin);
          }
          if (this.filters.q) {
            params.append('q', this.filters.q);
          }
          return `ventas?${params.toString()}`;
        });
        console.log('[ventas/sucursal] loadVentas:start', {
          filters: { ...this.filters },
          consolidated: this.isConsolidatedKardex,
          paths
        });
        const responses = await Promise.all(paths.map((path) => this.$admin.$get(path)));
        const sourceVentas = responses.flatMap((response, index) => (
          Array.isArray(response)
            ? response.map((venta) => ({ ...venta, _reportSourceBranchCode: branchCodes[index] }))
            : []
        ));
        const seen = new Set();
        const ventas = sourceVentas.filter((venta) => {
          const sourceCode = venta?.sucursal?.codigoSucursal
            ?? venta?.sucursal?.codigo_sucursal
            ?? venta?.codigoSucursal
            ?? venta?.codigo_sucursal;
          const branchCode = String(String(sourceCode ?? '').trim() ? sourceCode : (venta?._reportSourceBranchCode ?? ''));
          const id = String(venta?.id ?? venta?.cartId ?? '').trim();
          const order = String(venta?.codigoOrden || '').trim();
          const tracking = String(venta?.codigoSeguimiento || '').trim();
          const identity = id
            ? `branch:${branchCode}:id:${id}`
            : order
              ? `branch:${branchCode}:orden:${order}`
              : tracking
                ? `branch:${branchCode}:seguimiento:${tracking}`
                : null;
          if (!identity) {
            return true;
          }
          if (seen.has(identity)) {
            return false;
          }
          seen.add(identity);
          return true;
        });
        console.log('[ventas/sucursal] loadVentas:success', {
          totalVentas: ventas.length,
          firstVenta: ventas.length ? ventas[0] : null
        });
        this.ventas = ventas;
        this.activeUserId = 'all';
        this.currentPage = 1;
        this.scrollActiveSelectorIntoView();
      } catch (err) {
        console.error('[ventas/sucursal] loadVentas:error', {
          filters: { ...this.filters },
          status: err?.response?.status || null,
          data: err?.response?.data || null,
          message: err?.message || null
        });
        const status = Number(err?.response?.status || 0);
        this.error = err?.response?.data?.message
          || err?.response?.data?.error
          || (status === 401
            ? 'La sesión venció. Vuelve a iniciar sesión para consultar las ventas.'
            : status === 403
              ? 'Tu usuario no tiene permiso para leer las ventas.'
              : status === 404
                ? 'No se encontró el endpoint de ventas.'
                : err?.code === 'ECONNABORTED'
                  ? 'La consulta de ventas tardó demasiado. Intenta nuevamente o usa un rango de fechas.'
                  : err?.message === 'Network Error'
                    ? 'No se pudo conectar con el servidor de facturación.'
                    : `No se pudo cargar el detalle de ventas${status ? ` (HTTP ${status})` : ''}. Revisa la conexión con el servidor.`);
      } finally {
        this.load = false;
      }
    },
    async refreshVentaInPlace(sourceVenta) {
      const ventaId = Number(sourceVenta?.id || 0);
      if (!ventaId) {
        return null;
      }

      const refreshed = await this.$admin.$get(`ventas/${ventaId}`);
      const index = this.ventas.findIndex((item) => String(item.id) === String(ventaId));

      if (index >= 0) {
        const mergedVenta = {
          ...this.ventas[index],
          ...refreshed
        };
        this.$set(this.ventas, index, mergedVenta);

        if (this.activeDetailVenta?.id === ventaId) {
          this.activeDetailVenta = mergedVenta;
        }

        return mergedVenta;
      }

      return refreshed;
    },
    resetFilters() {
      if (this.searchTimer) {
        clearTimeout(this.searchTimer);
      }

      const defaultDate = this.todayIso();
      this.filters = {
        fechaInicio: Object.prototype.hasOwnProperty.call(this.$route.query, 'fechaInicio')
          ? this.$route.query.fechaInicio
          : defaultDate,
        fechaFin: Object.prototype.hasOwnProperty.call(this.$route.query, 'fechaFin')
          ? this.$route.query.fechaFin
          : defaultDate,
        codigoSucursal: this.$route.query.codigoSucursal || '',
        puntoVenta: this.$route.query.puntoVenta || '',
        q: ''
      };
      this.dateDraft.fechaInicio = this.filters.fechaInicio;
      this.dateDraft.fechaFin = this.filters.fechaFin;

      this.loadVentas();
    },
    async downloadKardexPdf() {
      return this.downloadKardexPdfForUser(this.activeUserId);
    },
    async loadImageDataUrl(src) {
      const response = await fetch(src);
      const blob = await response.blob();

      return await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
    },
    async drawPdfHeader(doc) {
      try {
        const ministerioDataUrl = await this.loadImageDataUrl('/assets/imagenes/MOPSV.png');
        const correosDataUrl = await this.loadImageDataUrl('/assets/imagenes/AGBClogo1.png');
        const pageWidth = doc.internal.pageSize.getWidth();
        const rightLogoWidth = 46;
        const rightLogoX = pageWidth - 8 - rightLogoWidth;

        doc.setFillColor(255, 255, 255);
        doc.rect(8, 5, pageWidth - 16, 21, 'F');
        doc.addImage(ministerioDataUrl, 'PNG', 10, 6.4, 82, 15);
        doc.addImage(correosDataUrl, 'PNG', rightLogoX, 5.8, rightLogoWidth, 16.5);
      } catch (error) {
        const pageWidth = doc.internal.pageSize.getWidth();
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
    async downloadUserSummaryPdf() {
      this.load = true;

      try {
        const doc = new jsPDF({
          orientation: 'portrait',
          unit: 'mm',
          format: 'letter'
        });
        const pageWidth = doc.internal.pageSize.getWidth();
        const generatedBy = this.currentPdfUserLabel();
        const generatedAt = this.currentPdfTimestamp();
        const recaudacionLabel = this.activeTab === 'fechas'
          ? (this.filters.fechaFin || this.filters.fechaInicio || this.todayIso())
          : this.todayIso();
        const contractRows = this.visibleVentas
          .filter((venta) => this.isServicioContratoVenta(venta))
          .map((venta) => ([
            this.usuarioNombre(venta),
            this.contratoEmpresaLabel(venta),
            `${this.excludedServiceTypeLabel(venta)}\n${this.contratoDescripcionLabel(venta)}`,
            this.formatCurrency(venta.total || 0)
          ]));
        const rows = [
          [
            'Todos los usuarios',
            String(this.branchGlobalOverview.countCobrado || 0),
            this.formatCurrency(this.branchGlobalOverview.totalGeneral || 0),
            this.formatCurrency(this.branchGlobalOverview.totalQr || 0),
            this.formatCurrency(this.branchGlobalOverview.totalTarjeta || 0),
            this.formatCurrency(this.branchGlobalOverview.totalEf || 0),
            this.formatCurrency(this.branchGlobalOverview.totalEca || 0)
          ],
          ...this.filteredUserSummaries.map((user) => ([
            user.nombre || 'Sin usuario',
            String(user.countCobrado || 0),
            this.formatCurrency(user.total || 0),
            this.formatCurrency(user.totalQr || 0),
            this.formatCurrency(user.totalTarjeta || 0),
            this.formatCurrency(user.totalCaja || 0),
            this.formatCurrency(user.totalEca || 0)
          ]))
        ];
        const rangeLabel = this.activeTab === 'fechas'
          ? `${this.filters.fechaInicio || '-'} al ${this.filters.fechaFin || '-'}`
          : 'Todas las ventas';
        await this.drawPdfHeader(doc);

        autoTable(doc, {
          startY: 28,
          body: [[
            'Oficina Postal:',
            this.branchLabel || 'Sin sucursal',
            'Encargado sucursal:',
            generatedBy
          ], [
            'Ventanilla:',
            `Punto ${this.branchPointLabel || '0'}`,
            'Fecha de recaudacion:',
            recaudacionLabel
          ]],
          theme: 'grid',
          tableWidth: 180,
          styles: {
            fontSize: 7.5,
            cellPadding: 2,
            minCellHeight: 10,
            lineColor: [90, 90, 90],
            textColor: [20, 20, 20]
          },
          columnStyles: {
            0: { cellWidth: 32, fontStyle: 'bold' },
            1: { cellWidth: 58 },
            2: { cellWidth: 32, fontStyle: 'bold' },
            3: { cellWidth: 58 }
          },
          margin: { left: 15, right: 15 }
        });

        autoTable(doc, {
          startY: doc.lastAutoTable.finalY + 4,
          body: [['RESUMEN POR USUARIO']],
          theme: 'grid',
          tableWidth: 180,
          styles: {
            fontSize: 8.1,
            fontStyle: 'bold',
            cellPadding: 2.2,
            lineColor: [90, 90, 90],
            textColor: [20, 20, 20],
            fillColor: [250, 250, 250]
          },
          margin: { left: 15, right: 15 }
        });

        autoTable(doc, {
          startY: doc.lastAutoTable.finalY + 2,
          body: [[
            'Cajeros visibles',
            String(this.filteredUserSummaries.length),
            'Total ventas',
            String(this.branchGlobalOverview.countCobrado || 0)
          ], [
            'Vista',
            this.activeTab === 'fechas' ? 'Fechas seleccionadas' : 'Todas las ventas',
            'Total emitido',
            this.formatCurrency(this.branchGlobalOverview.totalGeneral || 0)
          ], [
            'Rango',
            rangeLabel,
            'Total QR',
            this.formatCurrency(this.branchGlobalOverview.totalQr || 0)
          ], [
            'Total tarjeta NFC',
            this.formatCurrency(this.branchGlobalOverview.totalTarjeta || 0),
            'Total efectivo',
            this.formatCurrency(this.branchGlobalOverview.totalEf || 0)
          ], [
            'Total ECA',
            this.formatCurrency(this.branchGlobalOverview.totalEca || 0),
            'Contratos no sumados',
            this.formatCurrency(this.branchGlobalOverview.totalContratos || 0)
          ], [
            'QR pendientes',
            this.formatCurrency(this.branchOverview.totalQrPendiente || 0),
            'Tarjeta pendiente',
            this.formatCurrency(this.branchOverview.totalTarjetaPendiente || 0)
          ]],
          theme: 'grid',
          tableWidth: 180,
          styles: {
            fontSize: 7.3,
            cellPadding: 1.8,
            minCellHeight: 8,
            lineColor: [90, 90, 90],
            textColor: [20, 20, 20]
          },
          columnStyles: {
            0: { cellWidth: 45, fontStyle: 'bold' },
            1: { cellWidth: 45 },
            2: { cellWidth: 45, fontStyle: 'bold' },
            3: { cellWidth: 45 }
          },
          margin: { left: 15, right: 15 }
        });

        autoTable(doc, {
          startY: doc.lastAutoTable.finalY + 4,
          body: [['RESUMEN VISIBLE DEL PANEL']],
          theme: 'grid',
          tableWidth: 180,
          styles: {
            fontSize: 8.1,
            fontStyle: 'bold',
            cellPadding: 2.2,
            lineColor: [90, 90, 90],
            textColor: [20, 20, 20],
            fillColor: [250, 250, 250]
          },
          margin: { left: 15, right: 15 }
        });

        autoTable(doc, {
          startY: doc.lastAutoTable.finalY + 2,
          head: [['Usuario', 'Ventas', 'Total', 'QR', 'Tarjeta NFC', 'Efectivo', 'ECA']],
          body: rows,
          theme: 'grid',
          tableWidth: 180,
          headStyles: {
            fillColor: [241, 245, 249],
            textColor: [20, 20, 20],
            fontStyle: 'bold',
            halign: 'center',
            lineColor: [90, 90, 90]
          },
          styles: {
            fontSize: 8.2,
            cellPadding: 2.1,
            lineColor: [90, 90, 90],
            textColor: [20, 20, 20]
          },
          columnStyles: {
            0: { cellWidth: 47 },
            1: { cellWidth: 16, halign: 'center' },
            2: { cellWidth: 23, halign: 'right' },
            3: { cellWidth: 23, halign: 'right' },
            4: { cellWidth: 23, halign: 'right' },
            5: { cellWidth: 23, halign: 'right' },
            6: { cellWidth: 25, halign: 'right' }
          },
          margin: { left: 15, right: 15 }
        });

        if (contractRows.length) {
          autoTable(doc, {
            startY: doc.lastAutoTable.finalY + 4,
            body: [['DETALLE DE SERVICIOS NO SUMADOS']],
            theme: 'grid',
            tableWidth: 180,
            styles: {
              fontSize: 8.1,
              fontStyle: 'bold',
              cellPadding: 2.2,
              lineColor: [90, 90, 90],
              textColor: [20, 20, 20],
              fillColor: [250, 250, 250]
            },
            margin: { left: 15, right: 15 }
          });

          autoTable(doc, {
            startY: doc.lastAutoTable.finalY + 2,
            head: [['Cajero', 'Empresa', 'Descripción', 'Importe']],
            body: contractRows,
            theme: 'grid',
            tableWidth: 180,
            headStyles: {
              fillColor: [241, 245, 249],
              textColor: [20, 20, 20],
              fontStyle: 'bold',
              halign: 'center',
              lineColor: [90, 90, 90]
            },
            styles: {
              fontSize: 7.8,
              cellPadding: 2,
              lineColor: [90, 90, 90],
              textColor: [20, 20, 20],
              overflow: 'linebreak',
              valign: 'top'
            },
            columnStyles: {
              0: { cellWidth: 38 },
              1: { cellWidth: 46 },
              2: { cellWidth: 68 },
              3: { cellWidth: 28, halign: 'right' }
            },
            margin: { left: 15, right: 15 }
          });
        }

        this.drawPdfFooter(doc, generatedBy, generatedAt);
        const blob = doc.output('blob');
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');

        link.href = url;
        link.download = `resumen-usuarios-${this.branchExportCodeLabel}-${this.todayIso()}.pdf`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(url);
      } catch (error) {
        this.$swal.fire({
          icon: 'error',
          title: 'Exportación no disponible',
          text: 'No se pudo generar el PDF del resumen.',
          confirmButtonText: 'Entendido'
        });
      } finally {
        this.load = false;
      }
    },
    async downloadDailyTotalsPdf() {
      this.load = true;

      try {
        const exportVentas = this.filteredVentas;
        if (!exportVentas.length) {
          throw new Error('No hay ventas visibles para exportar.');
        }

        const dailyTotalsMap = new Map();
        const dailySummaryTotals = {
          qr: 0,
          tarjeta: 0,
          efectivo: 0,
          total: 0
        };
        exportVentas.forEach((venta) => {
          if (!this.countsTowardCollectedTotal(venta)) {
            return;
          }

          const rawDate = String(venta?.fecha || '').trim();
          const dayKey = rawDate.slice(0, 10) || 'SIN_FECHA';
          if (!dailyTotalsMap.has(dayKey)) {
            dailyTotalsMap.set(dayKey, {
              ventas: 0,
              qr: 0,
              tarjeta: 0,
              efectivo: 0,
              total: 0
            });
          }

          const day = dailyTotalsMap.get(dayKey);
          const amount = Number(venta?.total || 0);
          day.ventas += 1;
          day.total += amount;
          dailySummaryTotals.total += amount;

          if (this.countsTowardCollectedQrTotal(venta)) {
            day.qr += amount;
            dailySummaryTotals.qr += amount;
          } else if (this.countsTowardCardTotal(venta)) {
            day.tarjeta += amount;
            dailySummaryTotals.tarjeta += amount;
          } else if (this.countsTowardCashTotal(venta)) {
            day.efectivo += amount;
            dailySummaryTotals.efectivo += amount;
          }
        });

        const dailyRows = Array.from(dailyTotalsMap.entries())
          .sort(([left], [right]) => right.localeCompare(left))
          .map(([dayKey, day]) => ([
            dayKey === 'SIN_FECHA' ? dayKey : this.formatShortDate(dayKey),
            String(day.ventas),
            this.formatCurrency(day.qr),
            this.formatCurrency(day.tarjeta),
            this.formatCurrency(day.efectivo),
            this.formatCurrency(day.total)
          ]));

        if (!dailyRows.length) {
          throw new Error('No hay ventas cobradas para resumir por fecha.');
        }

        const doc = new jsPDF({
          orientation: 'portrait',
          unit: 'mm',
          format: 'letter'
        });
        const pageWidth = doc.internal.pageSize.getWidth();
        const generatedBy = this.currentPdfUserLabel();
        const generatedAt = this.currentPdfTimestamp();
        const rangeLabel = this.activeTab === 'fechas'
          ? this.currentDateRangeLabel
          : 'Historial completo';

        await this.drawPdfHeader(doc);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(13);
        doc.setTextColor(29, 51, 96);
        doc.text('TOTALES GENERALES POR FECHA', pageWidth / 2, 31.5, { align: 'center' });

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.8);
        doc.setTextColor(107, 114, 128);
        doc.text(`${this.branchLabel || 'Sin sucursal'} · ${rangeLabel}`, pageWidth / 2, 36.2, { align: 'center' });

        autoTable(doc, {
          startY: 41,
          body: [[
            'Oficina Postal:',
            this.branchLabel || 'Sin sucursal',
            'Ventanilla:',
            `Punto ${this.branchPointLabel || '0'}`
          ], [
            'Generado por:',
            generatedBy,
            'Rango:',
            rangeLabel
          ]],
          theme: 'grid',
          tableWidth: 180,
          styles: {
            fontSize: 7.5,
            cellPadding: 2,
            minCellHeight: 10,
            lineColor: [90, 90, 90],
            textColor: [20, 20, 20]
          },
          columnStyles: {
            0: { cellWidth: 32, fontStyle: 'bold' },
            1: { cellWidth: 58 },
            2: { cellWidth: 32, fontStyle: 'bold' },
            3: { cellWidth: 58 }
          },
          margin: { left: 15, right: 15 }
        });

        autoTable(doc, {
          startY: doc.lastAutoTable.finalY + 5,
          body: [['TOTALES POR FECHA']],
          theme: 'grid',
          tableWidth: 180,
          styles: {
            fontSize: 8.1,
            fontStyle: 'bold',
            cellPadding: 2.2,
            lineColor: [90, 90, 90],
            textColor: [20, 20, 20],
            fillColor: [250, 250, 250]
          },
          margin: { left: 15, right: 15 }
        });

        autoTable(doc, {
          startY: doc.lastAutoTable.finalY + 2,
          head: [['Fecha', 'Ventas', 'Total QR', 'Tarjeta NFC', 'Total efectivo', 'Total general']],
          body: dailyRows,
          theme: 'grid',
          tableWidth: 180,
          headStyles: {
            fillColor: [248, 250, 252],
            textColor: [20, 20, 20],
            fontStyle: 'bold',
            halign: 'center',
            lineColor: [90, 90, 90]
          },
          styles: {
            fontSize: 8,
            cellPadding: 2.2,
            lineColor: [90, 90, 90],
            textColor: [20, 20, 20]
          },
          columnStyles: {
            0: { cellWidth: 36, halign: 'center' },
            1: { cellWidth: 20, halign: 'center' },
            2: { cellWidth: 31, halign: 'right' },
            3: { cellWidth: 31, halign: 'right' },
            4: { cellWidth: 31, halign: 'right' },
            5: { cellWidth: 31, halign: 'right' }
          },
          margin: { left: 15, right: 15 },
          didDrawPage: () => {
            this.drawPdfHeader(doc);
          }
        });

        autoTable(doc, {
          startY: doc.lastAutoTable.finalY + 4,
          body: [[
            'TOTAL QR',
            this.formatCurrency(dailySummaryTotals.qr),
            'TARJETA NFC',
            this.formatCurrency(dailySummaryTotals.tarjeta),
            'TOTAL EFECTIVO',
            this.formatCurrency(dailySummaryTotals.efectivo),
            'TOTAL GENERAL',
            this.formatCurrency(dailySummaryTotals.total)
          ]],
          theme: 'grid',
          tableWidth: 180,
          styles: {
            fontSize: 6.8,
            cellPadding: 2,
            lineColor: [90, 90, 90],
            textColor: [20, 20, 20],
            fontStyle: 'bold'
          },
          columnStyles: {
            0: { cellWidth: 24 },
            1: { cellWidth: 21, halign: 'right' },
            2: { cellWidth: 24 },
            3: { cellWidth: 21, halign: 'right' },
            4: { cellWidth: 24 },
            5: { cellWidth: 21, halign: 'right' },
            6: { cellWidth: 24 },
            7: { cellWidth: 21, halign: 'right' }
          },
          margin: { left: 15, right: 15 }
        });

        this.drawPdfFooter(doc, generatedBy, generatedAt);
        const blob = doc.output('blob');
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `totales-por-fecha-${this.branchExportCodeLabel}-${this.todayIso()}.pdf`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(url);
      } catch (error) {
        this.$swal.fire({
          icon: 'error',
          title: 'Exportación no disponible',
          text: error?.message || 'No se pudo generar el PDF de totales por fecha.',
          confirmButtonText: 'Entendido'
        });
      } finally {
        this.load = false;
      }
    },
    async downloadKardexPdfForUser(userId = 'all') {
      this.load = true;

      try {
        const isAllVentasPdf = this.activeTab === 'todas' && userId === 'all';
        const exportVentas = this.filteredVentas;

        if (!exportVentas.length) {
          throw new Error('No hay ventas visibles para exportar.');
        }

        const doc = new jsPDF({
          orientation: 'portrait',
          unit: 'mm',
          format: 'letter'
        });
        const pageWidth = doc.internal.pageSize.getWidth();
        const generatedBy = this.currentPdfUserLabel();
        const generatedAt = this.currentPdfTimestamp();
        const recaudacionLabel = this.activeTab === 'fechas'
          ? (this.filters.fechaFin || this.filters.fechaInicio || this.todayIso())
          : this.todayIso();
        const title = isAllVentasPdf
          ? 'LISTADO GENERAL DE VENTAS'
          : (userId === 'all' ? 'KARDEX DE SUCURSAL' : 'RESUMEN KARDEX DE CAJERO');
        const subtitle = isAllVentasPdf
          ? 'Ventas visibles ordenadas por número de factura'
          : (userId === 'all'
            ? 'Resumen detallado por cajero y ventas del rango seleccionado'
            : `Resumen detallado de ventas de ${this.activeUserName}`);
        const totalEmitido = exportVentas.reduce((sum, venta) => (
          this.countsTowardCollectedTotal(venta) ? sum + Number(venta.total || 0) : sum
        ), 0);
        const totalCaja = exportVentas.reduce((sum, venta) => (
          this.countsTowardCashTotal(venta) ? sum + Number(venta.total || 0) : sum
        ), 0);
        const totalQr = exportVentas.reduce((sum, venta) => (
          this.countsTowardCollectedQrTotal(venta) ? sum + Number(venta.total || 0) : sum
        ), 0);
        const totalTarjeta = exportVentas.reduce((sum, venta) => (
          this.countsTowardCardTotal(venta) ? sum + Number(venta.total || 0) : sum
        ), 0);
        const totalVentas = exportVentas.filter((venta) => this.countsTowardCollectedTotal(venta)).length;
        const dailyTotalsMap = new Map();
        exportVentas.forEach((venta) => {
          if (!this.countsTowardCollectedTotal(venta)) {
            return;
          }

          const rawDate = String(venta?.fecha || '').trim();
          const dayKey = rawDate.slice(0, 10) || 'SIN_FECHA';
          if (!dailyTotalsMap.has(dayKey)) {
            dailyTotalsMap.set(dayKey, {
              ventas: 0,
              qr: 0,
              tarjeta: 0,
              efectivo: 0,
              total: 0
            });
          }

          const day = dailyTotalsMap.get(dayKey);
          const amount = Number(venta?.total || 0);
          day.ventas += 1;
          day.total += amount;

          if (this.countsTowardCollectedQrTotal(venta)) {
            day.qr += amount;
          } else if (this.countsTowardCardTotal(venta)) {
            day.tarjeta += amount;
          } else if (this.countsTowardCashTotal(venta)) {
            day.efectivo += amount;
          }
        });
        const dailyTotalsRows = Array.from(dailyTotalsMap.entries())
          .sort(([left], [right]) => right.localeCompare(left))
          .map(([dayKey, day]) => ([
            dayKey === 'SIN_FECHA' ? dayKey : this.formatShortDate(dayKey),
            String(day.ventas),
            this.formatCurrency(day.qr),
            this.formatCurrency(day.tarjeta),
            this.formatCurrency(day.efectivo),
            this.formatCurrency(day.total)
          ]));
        const contractExportVentas = exportVentas.filter((venta) => this.isServicioContratoVenta(venta));
        const operationalExportVentas = exportVentas.filter((venta) => !this.isServicioContratoVenta(venta));
        const summaryLabel = userId === 'all' ? 'KARDEX AGRUPADO POR CAJERO' : 'RESUMEN DEL CAJERO';
        const buildDetailRows = (ventas, rowOffset = 0) => ventas.map((venta, index) => {
          const detailItems = Array.isArray(venta?.detalle) ? venta.detalle : [];
          const detailText = detailItems.length
            ? detailItems
              .map((item) => {
                const servicio = item?.descripcion || item?.nombre || item?.detalle || item?.servicio || 'SIN SERVICIO';
                const codigoPaquete = item?.codigo || item?.codigoSeguimiento || item?.tracking || item?.guia || '';
                return codigoPaquete ? `${servicio}\nCod.: ${codigoPaquete}` : servicio;
              })
              .join('\n')
            : (venta?.cliente?.razonSocial || 'Sin cliente');

          const codeText = detailItems.length
            ? detailItems
              .map((item) => item?.codigo || item?.codigoSeguimiento || item?.tracking || '')
              .filter(Boolean)
              .join('\n')
            : '-';

          return [
            String(rowOffset + index + 1),
            this.formatDate(venta.fecha),
            detailText,
            codeText || '-',
            String(this.numeroFacturaValue(venta) || '-'),
            this.isAnuladaVenta(venta) ? 'ANULADA' : this.emissionStateLabel(venta),
            this.formatCurrency(venta.total || 0)
          ];
        });
        const buildContractDetailRows = (ventas, rowOffset = 0) => ventas.map((venta, index) => ([
          String(rowOffset + index + 1),
          this.formatDate(venta.fecha),
          `${this.contratoEmpresaLabel(venta)}\n${this.excludedServiceTypeLabel(venta)}\n${this.contratoDescripcionLabel(venta)}`,
          String(this.numeroFacturaValue(venta) || '-'),
          this.isAnuladaVenta(venta) ? 'ANULADA' : this.emissionStateLabel(venta),
          this.formatCurrency(venta.total || 0)
        ]));
        const buildGeneralContractDetailRows = (ventas, rowOffset = 0) => ventas.map((venta, index) => ([
          String(rowOffset + index + 1),
          this.formatDate(venta.fecha),
          this.usuarioNombre(venta),
          `${this.contratoEmpresaLabel(venta)}\n${this.excludedServiceTypeLabel(venta)}\n${this.contratoDescripcionLabel(venta)}`,
          String(this.numeroFacturaValue(venta) || '-'),
          this.isAnuladaVenta(venta) ? 'ANULADA' : this.emissionStateLabel(venta),
          this.formatCurrency(venta.total || 0)
        ]));
        const groupedVentas = [];
        const groupedMap = new Map();

        exportVentas.forEach((venta) => {
          const currentUserId = this.usuarioId(venta);
          const currentUserName = this.usuarioNombre(venta);

          if (!groupedMap.has(currentUserId)) {
            const bucket = {
              id: currentUserId,
              nombre: currentUserName,
              ventas: []
            };
            groupedMap.set(currentUserId, bucket);
            groupedVentas.push(bucket);
          }

          groupedMap.get(currentUserId).ventas.push(venta);
        });
        const hasOperationalVentas = (ventas = []) => ventas.some((venta) => !this.isServicioContratoVenta(venta) && this.countsTowardCollectedTotal(venta));
        const groupedOperationalVentas = groupedVentas.filter((group) => hasOperationalVentas(group.ventas));
        const groupedContractVentas = groupedVentas
          .map((group) => ({
            ...group,
            ventas: group.ventas.filter((venta) => this.isServicioContratoVenta(venta))
          }))
          .filter((group) => group.ventas.length);

        await this.drawPdfHeader(doc);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(13);
        doc.setTextColor(29, 51, 96);
        doc.text(title, pageWidth / 2, 31.5, { align: 'center' });

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.8);
        doc.setTextColor(107, 114, 128);
        doc.text(subtitle, pageWidth / 2, 36.2, { align: 'center' });

        autoTable(doc, {
          startY: 41,
          body: [[
            'Oficina Postal:',
            this.branchLabel || 'Sin sucursal',
            userId === 'all' ? 'Encargado sucursal:' : 'Cajero:',
            userId === 'all' ? generatedBy : this.activeUserName
          ], [
            'Ventanilla:',
            `Punto ${this.branchPointLabel || '0'}`,
            'Fecha de recaudacion:',
            recaudacionLabel
          ]],
          theme: 'grid',
          tableWidth: 180,
          styles: {
            fontSize: 7.5,
            cellPadding: 2,
            minCellHeight: 10,
            lineColor: [90, 90, 90],
            textColor: [20, 20, 20]
          },
          columnStyles: {
            0: { cellWidth: 32, fontStyle: 'bold' },
            1: { cellWidth: 58 },
            2: { cellWidth: 32, fontStyle: 'bold' },
            3: { cellWidth: 58 }
          },
          margin: { left: 15, right: 15 }
        });

        if (isAllVentasPdf) {
          const visibleVentas = operationalExportVentas
            .slice()
            .sort((a, b) => this.compareVentasByFactura(a, b));

          autoTable(doc, {
            startY: doc.lastAutoTable.finalY + 4,
            body: [[
              'TOTAL GENERAL',
              this.formatCurrency(totalEmitido),
              'TOTAL VENTAS',
              String(totalVentas)
            ], [
              'TOTAL EFECTIVO',
              this.formatCurrency(totalCaja),
              'TOTAL QR',
              this.formatCurrency(totalQr)
            ], [
              'TOTAL TARJETA NFC',
              this.formatCurrency(totalTarjeta),
              '',
              ''
            ]],
            theme: 'grid',
            tableWidth: 180,
            styles: {
              fontSize: 7.5,
              cellPadding: 2,
              minCellHeight: 9,
              lineColor: [90, 90, 90],
              textColor: [20, 20, 20]
            },
            columnStyles: {
              0: { cellWidth: 45, fontStyle: 'bold' },
              1: { cellWidth: 45 },
              2: { cellWidth: 45, fontStyle: 'bold' },
              3: { cellWidth: 45 }
            },
            margin: { left: 15, right: 15 }
          });

          if (dailyTotalsRows.length) {
            autoTable(doc, {
              startY: doc.lastAutoTable.finalY + 4,
              body: [['TOTALES GENERALES POR DÍA']],
              theme: 'grid',
              tableWidth: 180,
              styles: {
                fontSize: 8.1,
                fontStyle: 'bold',
                cellPadding: 2.2,
                lineColor: [90, 90, 90],
                textColor: [20, 20, 20],
                fillColor: [250, 250, 250]
              },
              margin: { left: 15, right: 15 },
              didDrawPage: () => {
                this.drawPdfHeader(doc);
              }
            });

            autoTable(doc, {
              startY: doc.lastAutoTable.finalY + 2,
              head: [['Fecha', 'Ventas', 'Total QR', 'Tarjeta NFC', 'Total efectivo', 'Total general']],
              body: dailyTotalsRows,
              theme: 'grid',
              tableWidth: 180,
              headStyles: {
                fillColor: [248, 250, 252],
                textColor: [20, 20, 20],
                fontStyle: 'bold',
                halign: 'center',
                lineColor: [90, 90, 90]
              },
              styles: {
                fontSize: 7.4,
                cellPadding: 1.9,
                lineColor: [90, 90, 90],
                textColor: [20, 20, 20]
              },
              columnStyles: {
                0: { cellWidth: 34, halign: 'center' },
                1: { cellWidth: 20, halign: 'center' },
                2: { cellWidth: 31, halign: 'right' },
                3: { cellWidth: 31, halign: 'right' },
                4: { cellWidth: 31, halign: 'right' },
                5: { cellWidth: 31, halign: 'right' }
              },
              margin: { left: 15, right: 15 },
              didDrawPage: () => {
                this.drawPdfHeader(doc);
              }
            });
          }

          autoTable(doc, {
            startY: doc.lastAutoTable.finalY + 4,
            body: [['DETALLE DE TODAS LAS VENTAS']],
            theme: 'grid',
            tableWidth: 180,
            styles: {
              fontSize: 8.1,
              fontStyle: 'bold',
              cellPadding: 2.2,
              lineColor: [90, 90, 90],
              textColor: [20, 20, 20],
              fillColor: [250, 250, 250]
            },
            margin: { left: 15, right: 15 }
          });

          autoTable(doc, {
            startY: doc.lastAutoTable.finalY + 2,
            head: [['Nro.', 'Fecha', 'Cajero', 'Detalle', 'Factura', 'Estado', 'Importe']],
            body: visibleVentas.map((venta, index) => {
              const detailItems = Array.isArray(venta?.detalle) ? venta.detalle : [];
              const detailText = detailItems.length
                ? detailItems
                  .map((item) => {
                    const servicio = item?.descripcion || item?.nombre || item?.detalle || item?.servicio || 'SIN SERVICIO';
                    const codigoPaquete = item?.codigo || item?.codigoSeguimiento || item?.tracking || item?.guia || '';
                    return codigoPaquete ? `${servicio}\nCod.: ${codigoPaquete}` : servicio;
                  })
                  .join('\n')
                : (venta?.cliente?.razonSocial || 'Sin cliente');

              return [
                String(index + 1),
                this.formatDate(venta.fecha),
                this.usuarioNombre(venta),
                detailText,
                String(this.numeroFacturaValue(venta) || '-'),
                this.isAnuladaVenta(venta) ? 'ANULADA' : this.emissionStateLabel(venta),
                this.formatCurrency(venta.total || 0)
              ];
            }),
            theme: 'grid',
            tableWidth: 180,
            headStyles: {
              fillColor: [248, 250, 252],
              textColor: [20, 20, 20],
              fontStyle: 'bold',
              halign: 'center',
              lineColor: [90, 90, 90]
            },
            styles: {
              fontSize: 7,
              cellPadding: 1.7,
              lineColor: [90, 90, 90],
              textColor: [20, 20, 20],
              overflow: 'linebreak',
              valign: 'top'
            },
            columnStyles: {
              0: { cellWidth: 10, halign: 'center' },
              1: { cellWidth: 22, halign: 'center' },
              2: { cellWidth: 28 },
              3: { cellWidth: 66 },
              4: { cellWidth: 14, halign: 'center' },
              5: { cellWidth: 20, halign: 'center' },
              6: { cellWidth: 20, halign: 'right' }
            },
            margin: { left: 15, right: 15 },
            didDrawPage: () => {
              this.drawPdfHeader(doc);
            }
          });

          if (contractExportVentas.length) {
            const pageHeight = doc.internal.pageSize.getHeight();
            const nextContractsStartY = doc.lastAutoTable.finalY + 4;
            if ((pageHeight - nextContractsStartY) < 42) {
              doc.addPage();
              this.drawPdfHeader(doc);
            }

            autoTable(doc, {
              startY: doc.lastAutoTable.finalY + 4,
              body: [['DETALLE DE SERVICIOS NO SUMADOS']],
              theme: 'grid',
              tableWidth: 180,
              styles: {
                fontSize: 8.1,
                fontStyle: 'bold',
                cellPadding: 2.2,
                lineColor: [90, 90, 90],
                textColor: [20, 20, 20],
                fillColor: [250, 250, 250]
              },
              margin: { left: 15, right: 15 },
              didDrawPage: () => {
                this.drawPdfHeader(doc);
              }
            });

            autoTable(doc, {
              startY: doc.lastAutoTable.finalY + 2,
              head: [['Nro.', 'Fecha', 'Cajero', 'Detalle', 'Factura', 'Estado', 'Importe']],
              body: buildGeneralContractDetailRows(contractExportVentas),
              theme: 'grid',
              tableWidth: 180,
              headStyles: {
                fillColor: [241, 245, 249],
                textColor: [20, 20, 20],
                fontStyle: 'bold',
                halign: 'center',
                lineColor: [90, 90, 90]
              },
              styles: {
                fontSize: 7.1,
                cellPadding: 1.8,
                lineColor: [90, 90, 90],
                textColor: [20, 20, 20],
                overflow: 'linebreak',
                valign: 'top'
              },
              columnStyles: {
                0: { cellWidth: 10, halign: 'center' },
                1: { cellWidth: 22, halign: 'center' },
                2: { cellWidth: 28 },
                3: { cellWidth: 58 },
                4: { cellWidth: 14, halign: 'center' },
                5: { cellWidth: 24, halign: 'center' },
                6: { cellWidth: 24, halign: 'right' }
              },
              margin: { left: 15, right: 15 },
              didDrawPage: () => {
                this.drawPdfHeader(doc);
              }
            });
          }

          this.drawPdfFooter(doc, generatedBy, generatedAt);

          const blob = doc.output('blob');
          const url = window.URL.createObjectURL(blob);
          const link = document.createElement('a');

          link.href = url;
          link.download = `kardex-facturacion-${this.branchExportCodeLabel}-${this.todayIso()}.pdf`;
          document.body.appendChild(link);
          link.click();
          link.remove();
          window.URL.revokeObjectURL(url);
          return;
        }

        autoTable(doc, {
          startY: doc.lastAutoTable.finalY + 4,
          body: [['RESUMEN POR CAJERO']],
          theme: 'grid',
          tableWidth: 180,
          styles: {
            fontSize: 8.1,
            fontStyle: 'bold',
            cellPadding: 2.2,
            lineColor: [90, 90, 90],
            textColor: [20, 20, 20],
            fillColor: [250, 250, 250]
          },
          margin: { left: 15, right: 15 }
        });

        autoTable(doc, {
          startY: doc.lastAutoTable.finalY + 2,
          head: [['Cajero', 'Ventas', 'Total general', 'Efectivo', 'QR', 'Tarjeta NFC']],
          body: groupedOperationalVentas.map((group) => {
            const ventasUsuarioActivas = group.ventas.filter((venta) => this.countsTowardCollectedTotal(venta));
            const ventasEfectivoActivas = ventasUsuarioActivas.filter((venta) => this.countsTowardCashTotal(venta));
            const ventasQrActivas = ventasUsuarioActivas.filter((venta) => this.countsTowardCollectedQrTotal(venta));
            const ventasTarjetaActivas = ventasUsuarioActivas.filter((venta) => this.countsTowardCardTotal(venta));
            const totalUsuario = ventasUsuarioActivas.reduce((sum, venta) => sum + Number(venta.total || 0), 0);
            const totalUsuarioEf = ventasEfectivoActivas.reduce((sum, venta) => sum + Number(venta.total || 0), 0);
            const totalUsuarioQr = ventasQrActivas.reduce((sum, venta) => sum + Number(venta.total || 0), 0);
            const totalUsuarioTarjeta = ventasTarjetaActivas.reduce((sum, venta) => sum + Number(venta.total || 0), 0);

            return [
              group.nombre,
              String(ventasUsuarioActivas.length),
              this.formatCurrency(totalUsuario),
              this.formatCurrency(totalUsuarioEf),
              this.formatCurrency(totalUsuarioQr),
              this.formatCurrency(totalUsuarioTarjeta)
            ];
          }),
          theme: 'grid',
          tableWidth: 180,
          headStyles: {
            fillColor: [248, 250, 252],
            textColor: [20, 20, 20],
            fontStyle: 'bold',
            halign: 'center',
            lineColor: [90, 90, 90]
          },
          styles: {
            fontSize: 7.3,
            cellPadding: 1.9,
            minCellHeight: 8.5,
            lineColor: [90, 90, 90],
            textColor: [20, 20, 20]
          },
          columnStyles: {
            0: { cellWidth: 48 },
            1: { cellWidth: 18, halign: 'center' },
            2: { cellWidth: 29, halign: 'right' },
            3: { cellWidth: 28, halign: 'right' },
            4: { cellWidth: 28, halign: 'right' },
            5: { cellWidth: 29, halign: 'right' }
          },
          margin: { left: 15, right: 15 },
          didDrawPage: () => {
            this.drawPdfHeader(doc);
          }
        });

        let currentY = doc.lastAutoTable.finalY + 4;

        groupedOperationalVentas.forEach((group, groupIndex) => {
          const ventasUsuarioActivas = group.ventas.filter((venta) => this.countsTowardCollectedTotal(venta));
          const ventasAnuladas = group.ventas.filter((venta) => this.isAnuladaVenta(venta));
          const ventasEfectivo = group.ventas.filter((venta) => !this.isQrPaymentVenta(venta) && !this.isCardPaymentVenta(venta) && !this.isServicioContratoVenta(venta));
          const ventasQr = group.ventas.filter((venta) => this.isQrPaymentVenta(venta));
          const ventasTarjeta = group.ventas.filter((venta) => this.isCardPaymentVenta(venta));
          const ventasEfectivoActivas = ventasUsuarioActivas.filter((venta) => this.countsTowardCashTotal(venta));
          const ventasQrActivas = ventasUsuarioActivas.filter((venta) => this.countsTowardCollectedQrTotal(venta));
          const ventasTarjetaActivas = ventasUsuarioActivas.filter((venta) => this.countsTowardCardTotal(venta));
          const totalUsuario = ventasUsuarioActivas.reduce((sum, venta) => sum + Number(venta.total || 0), 0);
          const totalUsuarioEf = ventasEfectivoActivas.reduce((sum, venta) => sum + Number(venta.total || 0), 0);
          const totalUsuarioQr = ventasQrActivas.reduce((sum, venta) => sum + Number(venta.total || 0), 0);
          const totalUsuarioTarjeta = ventasTarjetaActivas.reduce((sum, venta) => sum + Number(venta.total || 0), 0);

          autoTable(doc, {
            startY: currentY,
            body: [[`${userId === 'all' ? `CAJERO ${groupIndex + 1}` : 'CAJERO'}: ${group.nombre}`]],
            theme: 'grid',
            tableWidth: 180,
            styles: {
              fontSize: 8,
              fontStyle: 'bold',
              cellPadding: 2.1,
              lineColor: [90, 90, 90],
              textColor: [20, 20, 20],
              fillColor: [250, 250, 250]
            },
            margin: { left: 15, right: 15 },
            didDrawPage: () => {
              this.drawPdfHeader(doc);
            }
          });
          currentY = doc.lastAutoTable.finalY + 2;

          autoTable(doc, {
            startY: currentY,
            body: [[
              ventasAnuladas.length
                ? `Total ventas: ${ventasUsuarioActivas.length} · Anuladas: ${ventasAnuladas.length}`
                : `Total ventas: ${ventasUsuarioActivas.length}`,
              `Total emitido: ${this.formatCurrency(totalUsuario)}`,
              `Efectivo: ${ventasEfectivoActivas.length} · ${this.formatCurrency(totalUsuarioEf)}`,
              `QR: ${ventasQrActivas.length} · ${this.formatCurrency(totalUsuarioQr)}`,
              `Tarjeta NFC: ${ventasTarjetaActivas.length} · ${this.formatCurrency(totalUsuarioTarjeta)}`
            ]],
            theme: 'grid',
            tableWidth: 180,
            styles: {
              fontSize: 7.6,
              cellPadding: 2.2,
              minCellHeight: 9,
              lineColor: [90, 90, 90],
              textColor: [20, 20, 20]
            },
            columnStyles: {
              0: { cellWidth: 36, fontStyle: 'bold' },
              1: { cellWidth: 36, fontStyle: 'bold' },
              2: { cellWidth: 36 },
              3: { cellWidth: 36 },
              4: { cellWidth: 36 }
            },
            margin: { left: 15, right: 15 },
            didDrawPage: () => {
              this.drawPdfHeader(doc);
            }
          });
          currentY = doc.lastAutoTable.finalY + 3;

          if (ventasEfectivo.length) {
            autoTable(doc, {
              startY: currentY,
              body: [[`VENTAS EFECTIVO · ${ventasEfectivo.length} · ${this.formatCurrency(totalUsuarioEf)}`]],
              theme: 'grid',
              tableWidth: 180,
              styles: {
                fontSize: 7.8,
                fontStyle: 'bold',
                cellPadding: 2,
                lineColor: [90, 90, 90],
                textColor: [20, 20, 20],
                fillColor: [248, 250, 252]
              },
              margin: { left: 15, right: 15 },
              didDrawPage: () => {
                this.drawPdfHeader(doc);
              }
            });
            currentY = doc.lastAutoTable.finalY + 1.5;

            autoTable(doc, {
              startY: currentY,
              head: [['Nro.', 'Fecha', 'Detalle', 'Factura', 'Estado', 'Importe']],
              body: buildDetailRows(ventasEfectivo).map((row) => [row[0], row[1], row[2], row[4], row[5], row[6]]),
              theme: 'grid',
              tableWidth: 180,
              headStyles: {
                fillColor: [248, 250, 252],
                textColor: [20, 20, 20],
                fontStyle: 'bold',
                halign: 'center',
                lineColor: [90, 90, 90]
              },
              styles: {
                fontSize: 7.1,
                cellPadding: 1.8,
                lineColor: [90, 90, 90],
                textColor: [20, 20, 20],
                overflow: 'linebreak',
                valign: 'top'
              },
              columnStyles: {
                0: { cellWidth: 10, halign: 'center' },
                1: { cellWidth: 22, halign: 'center' },
                2: { cellWidth: 86 },
                3: { cellWidth: 14, halign: 'center' },
                4: { cellWidth: 24, halign: 'center' },
                5: { cellWidth: 24, halign: 'right' }
              },
              margin: { left: 15, right: 15 },
              didDrawPage: () => {
                this.drawPdfHeader(doc);
              }
            });
            currentY = doc.lastAutoTable.finalY + 2;
          }

          if (ventasQr.length) {
            autoTable(doc, {
              startY: currentY,
              body: [[`VENTAS QR · ${ventasQr.length} · ${this.formatCurrency(totalUsuarioQr)}`]],
              theme: 'grid',
              tableWidth: 180,
              styles: {
                fontSize: 7.8,
                fontStyle: 'bold',
                cellPadding: 2,
                lineColor: [90, 90, 90],
                textColor: [20, 20, 20],
                fillColor: [248, 250, 252]
              },
              margin: { left: 15, right: 15 },
              didDrawPage: () => {
                this.drawPdfHeader(doc);
              }
            });
            currentY = doc.lastAutoTable.finalY + 1.5;

            autoTable(doc, {
              startY: currentY,
              head: [['Nro.', 'Fecha', 'Detalle', 'Factura', 'Estado', 'Importe']],
              body: buildDetailRows(ventasQr).map((row) => [row[0], row[1], row[2], row[4], row[5], row[6]]),
              theme: 'grid',
              tableWidth: 180,
              headStyles: {
                fillColor: [248, 250, 252],
                textColor: [20, 20, 20],
                fontStyle: 'bold',
                halign: 'center',
                lineColor: [90, 90, 90]
              },
              styles: {
                fontSize: 7.1,
                cellPadding: 1.8,
                lineColor: [90, 90, 90],
                textColor: [20, 20, 20],
                overflow: 'linebreak',
                valign: 'top'
              },
              columnStyles: {
                0: { cellWidth: 10, halign: 'center' },
                1: { cellWidth: 22, halign: 'center' },
                2: { cellWidth: 86 },
                3: { cellWidth: 14, halign: 'center' },
                4: { cellWidth: 24, halign: 'center' },
                5: { cellWidth: 24, halign: 'right' }
              },
              margin: { left: 15, right: 15 },
              didDrawPage: () => {
                this.drawPdfHeader(doc);
              }
            });
            currentY = doc.lastAutoTable.finalY + 2;
          }

          if (ventasTarjeta.length) {
            autoTable(doc, {
              startY: currentY,
              body: [[`VENTAS TARJETA NFC · ${ventasTarjeta.length} · ${this.formatCurrency(totalUsuarioTarjeta)}`]],
              theme: 'grid',
              tableWidth: 180,
              styles: {
                fontSize: 7.8,
                fontStyle: 'bold',
                cellPadding: 2,
                lineColor: [90, 90, 90],
                textColor: [20, 20, 20],
                fillColor: [248, 250, 252]
              },
              margin: { left: 15, right: 15 },
              didDrawPage: () => {
                this.drawPdfHeader(doc);
              }
            });
            currentY = doc.lastAutoTable.finalY + 1.5;

            autoTable(doc, {
              startY: currentY,
              head: [['Nro.', 'Fecha', 'Detalle', 'Factura', 'Estado', 'Importe']],
              body: buildDetailRows(ventasTarjeta).map((row) => [row[0], row[1], row[2], row[4], row[5], row[6]]),
              theme: 'grid',
              tableWidth: 180,
              headStyles: {
                fillColor: [248, 250, 252],
                textColor: [20, 20, 20],
                fontStyle: 'bold',
                halign: 'center',
                lineColor: [90, 90, 90]
              },
              styles: {
                fontSize: 7.1,
                cellPadding: 1.8,
                lineColor: [90, 90, 90],
                textColor: [20, 20, 20],
                overflow: 'linebreak',
                valign: 'top'
              },
              columnStyles: {
                0: { cellWidth: 10, halign: 'center' },
                1: { cellWidth: 22, halign: 'center' },
                2: { cellWidth: 86 },
                3: { cellWidth: 14, halign: 'center' },
                4: { cellWidth: 24, halign: 'center' },
                5: { cellWidth: 24, halign: 'right' }
              },
              margin: { left: 15, right: 15 },
              didDrawPage: () => {
                this.drawPdfHeader(doc);
              }
            });
            currentY = doc.lastAutoTable.finalY + 2;
          }
        });

        autoTable(doc, {
          startY: currentY,
          body: [[
            'TOTAL GENERAL',
            this.formatCurrency(totalEmitido),
            'TOTAL EFECTIVO',
            this.formatCurrency(totalCaja)
          ], [
            'TOTAL QR',
            this.formatCurrency(totalQr),
            'TOTAL TARJETA NFC',
            this.formatCurrency(totalTarjeta)
          ]],
          theme: 'grid',
          tableWidth: 180,
          styles: {
            fontSize: 7.5,
            cellPadding: 2,
            lineColor: [90, 90, 90],
            textColor: [20, 20, 20],
            fontStyle: 'bold'
          },
          columnStyles: {
            0: { cellWidth: 45, fontStyle: 'bold' },
            1: { cellWidth: 45 },
            2: { cellWidth: 45, fontStyle: 'bold' },
            3: { cellWidth: 45 }
          },
          margin: { left: 15, right: 15 },
          didDrawPage: () => {
            this.drawPdfHeader(doc);
          }
        });
        currentY = doc.lastAutoTable.finalY + 4;

        if (groupedContractVentas.length) {
          autoTable(doc, {
            startY: currentY,
            body: [['DETALLE DE SERVICIOS NO SUMADOS']],
            theme: 'grid',
            tableWidth: 180,
            styles: {
              fontSize: 8.1,
              fontStyle: 'bold',
              cellPadding: 2.2,
              lineColor: [90, 90, 90],
              textColor: [20, 20, 20],
              fillColor: [250, 250, 250]
            },
            margin: { left: 15, right: 15 },
            didDrawPage: () => {
              this.drawPdfHeader(doc);
            }
          });
          let contractsY = doc.lastAutoTable.finalY + 2;

          groupedContractVentas.forEach((group, groupIndex) => {
            const contractTotal = group.ventas.reduce((sum, venta) => sum + Number(venta.total || 0), 0);

            autoTable(doc, {
              startY: contractsY,
              body: [[`${userId === 'all' ? `CAJERO ${groupIndex + 1}` : 'CAJERO'}: ${group.nombre}`]],
              theme: 'grid',
              tableWidth: 180,
              styles: {
                fontSize: 8,
                fontStyle: 'bold',
                cellPadding: 2.1,
                lineColor: [90, 90, 90],
                textColor: [20, 20, 20],
                fillColor: [250, 250, 250]
              },
              margin: { left: 15, right: 15 },
              didDrawPage: () => {
                this.drawPdfHeader(doc);
              }
            });

            autoTable(doc, {
              startY: doc.lastAutoTable.finalY + 2,
              head: [['Nro.', 'Fecha', 'Detalle', 'Factura', 'Estado', 'Importe']],
              body: buildContractDetailRows(group.ventas),
              theme: 'grid',
              tableWidth: 180,
              headStyles: {
                fillColor: [248, 250, 252],
                textColor: [20, 20, 20],
                fontStyle: 'bold',
                halign: 'center',
                lineColor: [90, 90, 90]
              },
              styles: {
                fontSize: 7.1,
                cellPadding: 1.8,
                lineColor: [90, 90, 90],
                textColor: [20, 20, 20],
                overflow: 'linebreak',
                valign: 'top'
              },
              columnStyles: {
                0: { cellWidth: 10, halign: 'center' },
                1: { cellWidth: 22, halign: 'center' },
                2: { cellWidth: 86 },
                3: { cellWidth: 14, halign: 'center' },
                4: { cellWidth: 24, halign: 'center' },
                5: { cellWidth: 24, halign: 'right' }
              },
              margin: { left: 15, right: 15 },
              didDrawPage: () => {
                this.drawPdfHeader(doc);
              }
            });

            autoTable(doc, {
              startY: doc.lastAutoTable.finalY,
              body: [[
                { content: `SUBTOTAL SERVICIOS NO SUMADOS ${String(group.nombre || '').toUpperCase()}`, styles: { halign: 'right', fontStyle: 'bold' } },
                { content: this.formatCurrency(contractTotal), styles: { halign: 'right', fontStyle: 'bold' } }
              ]],
              theme: 'grid',
              styles: {
                fontSize: 7,
                cellPadding: 1.8,
                lineColor: [90, 90, 90],
                textColor: [20, 20, 20]
              },
              columnStyles: {
                0: { cellWidth: 156 },
                1: { cellWidth: 24 }
              },
              margin: { left: 15, right: 15 },
              didDrawPage: () => {
                this.drawPdfHeader(doc);
              }
            });

            contractsY = doc.lastAutoTable.finalY + 2;
          });
        }

        this.drawPdfFooter(doc, generatedBy, generatedAt);

        const blob = doc.output('blob');
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');

        link.href = url;
        link.download = userId === 'all'
          ? `kardex-sucursal-${this.branchExportCodeLabel}-${this.todayIso()}.pdf`
          : `kardex-cajero-${userId}-${this.todayIso()}.pdf`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(url);
      } catch (err) {
        const message = err?.message || 'No se pudo descargar el kardex PDF.';

        this.$swal.fire({
          icon: 'error',
          title: 'Descarga no disponible',
          text: message,
          confirmButtonText: 'Entendido'
        });
      } finally {
        this.load = false;
      }
    },
    goToPage(page) {
      if (page < 1 || page > this.totalPages) {
        return;
      }

      this.currentPage = page;
    },
    formatCurrency(value) {
      const amount = Number(value || 0);
      return `Bs ${amount.toFixed(2)}`;
    },
    formatFileSize(bytes) {
      const size = Number(bytes || 0);
      if (!size) {
        return '0 B';
      }

      if (size < 1024) {
        return `${size} B`;
      }

      if (size < 1024 * 1024) {
        return `${(size / 1024).toFixed(1)} KB`;
      }

      return `${(size / (1024 * 1024)).toFixed(1)} MB`;
    },
    formatDate(value) {
      if (!value) {
        return '-';
      }

      const date = new Date(value);
      if (Number.isNaN(date.getTime())) {
        return value;
      }

      return date.toLocaleString('es-BO', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
      });
    },
    formatDateTime(value) {
      return this.formatDate(value);
    },
    anulacionRespaldoUrl(venta) {
      return (
        venta?.anulacion?.respaldoUrl
        || venta?.anulacion?.respaldo_url
        || venta?.anulacion?.url
        || venta?.anulacion?.archivoUrl
        || venta?.anulacion?.archivo_url
        || null
      );
    },
    anulacionRespaldoNombre(venta) {
      return (
        venta?.anulacion?.respaldoNombre
        || venta?.anulacion?.respaldo_nombre
        || venta?.anulacion?.archivoNombre
        || venta?.anulacion?.archivo_nombre
        || venta?.anulacion?.nombre
        || null
      );
    },
    anulacionRespaldoMime(venta) {
      return (
        venta?.anulacion?.respaldoMime
        || venta?.anulacion?.respaldo_mime
        || venta?.anulacion?.archivoMime
        || venta?.anulacion?.archivo_mime
        || null
      );
    },
    anulacionRespaldoSize(venta) {
      return (
        venta?.anulacion?.respaldoSize
        || venta?.anulacion?.respaldo_size
        || venta?.anulacion?.archivoSize
        || venta?.anulacion?.archivo_size
        || null
      );
    },
    hasQrCancelacionAudit(venta) {
      if (!this.isQrPaymentVenta(venta)) {
        return false;
      }

      return Boolean(
        venta?.qrCancelacion?.canceladaAt
        || venta?.qrCancelacion?.motivo
        || venta?.qrCancelacion?.canceladaPorNombre
        || venta?.qrCancelacion?.canceladaPorEmail
        || venta?.qrCancelacion?.origen
      );
    },
    hasAnulacionAudit(venta) {
      return Boolean(
        venta?.anulacion?.anuladaAt
        || venta?.anulacion?.motivo
        || venta?.anulacion?.anuladaPorNombre
        || venta?.anulacion?.anuladaPorEmail
        || this.anulacionRespaldoUrl(venta)
      );
    }
  }
};
</script>

<style scoped>
.branch-dashboard-page {
  padding: 0.25rem 0 1rem;
}

.branch-hero-card,
.branch-selector-card,
.branch-main-card,
.error-card {
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.99) 0%, #ffffff 100%);
  border: 1px solid #e8edf5;
  border-radius: 22px;
  box-shadow: 0 10px 28px rgba(22, 42, 77, 0.06);
}

.branch-kicker,
.detail-kicker {
  margin: 0 0 0.3rem;
  font-size: 0.76rem;
  font-weight: 800;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: #8a94a8;
}

.detail-copy,
.error-card p,
.empty-state p {
  margin: 0.45rem 0 0;
  color: #6f7c92;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 0.7rem;
  margin: 0.85rem 0;
}

.stat-card {
  display: flex;
  align-items: center;
  gap: 0.7rem;
  padding: 0.82rem 0.92rem;
  border-radius: 18px;
  background: #fff;
  border: 1px solid #e6ebf3;
  box-shadow: 0 10px 20px rgba(15, 23, 42, 0.05);
}

.stat-icon {
  width: 50px;
  height: 50px;
  border-radius: 14px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 1rem;
  flex-shrink: 0;
}

.stat-copy {
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
}

.stat-copy span {
  color: #667085;
  font-size: 0.72rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

.stat-copy strong {
  color: #1f2937;
  font-size: 1.06rem;
  font-weight: 800;
}

.stat-copy small {
  color: #6f7c92;
  font-size: 0.8rem;
}

.stat-card-blue .stat-icon { background: #e8f0ff; color: #2862d4; }
.stat-card-red .stat-icon { background: #ffe7e7; color: #d23a3a; }
.stat-card-green .stat-icon { background: #e4f7df; color: #2b8a3e; }
.stat-card-yellow .stat-icon { background: #fff2cd; color: #d69a00; }
.stat-card-violet .stat-icon { background: #f2e8ff; color: #7c3aed; }
.stat-card-card .stat-icon { background: #e6f6f4; color: #16756d; }
.stat-card-gray .stat-icon { background: #eef2f7; color: #6b7280; }

.branch-hero-card {
  padding: 1rem 1.05rem;
  margin-bottom: 0.85rem;
}

.branch-hero-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
}

.branch-hero-copy h1 {
  margin: 0;
  color: #18315f;
  font-size: 1.8rem;
  font-weight: 900;
  letter-spacing: -0.04em;
}

.branch-hero-copy p {
  margin: 0.35rem 0 0;
  color: #6d7d96;
  font-size: 0.9rem;
}

.branch-hero-meta {
  display: flex;
  align-items: center;
  gap: 0.7rem;
  flex-wrap: wrap;
  justify-content: flex-end;
}

.branch-context-chip,
.branch-status-chip {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  min-height: 40px;
  padding: 0.55rem 0.85rem;
  border-radius: 14px;
  border: 1px solid #e3e9f3;
  background: #fff;
  font-size: 0.82rem;
  font-weight: 800;
  color: #26406f;
}

.branch-status-chip-ok {
  border-color: #d6efdc;
  background: #effbf2;
  color: #188247;
}

.branch-status-chip-pending {
  border-color: #fae7b9;
  background: #fff8e7;
  color: #d08b09;
}

.branch-status-chip-alert {
  border-color: #f6d2d2;
  background: #fff1f1;
  color: #d43a3a;
}

.branch-status-chip-empty {
  border-color: #e3e9f3;
  background: #f8fafc;
  color: #64748b;
}

.branch-hero-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.85rem;
  margin-top: 0.95rem;
  flex-wrap: wrap;
}

.branch-toolbar-group {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  flex-wrap: wrap;
}

.branch-range-chip-muted {
  margin-left: 0;
}

.branch-overview-grid {
  margin-bottom: 0.85rem;
}

.branch-alert {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  padding: 0.82rem 0.95rem;
  border-radius: 16px;
  border: 1px solid #e6ebf3;
  background: #fff;
  margin-bottom: 0.85rem;
  font-size: 0.84rem;
  font-weight: 700;
}

.branch-alert i {
  font-size: 0.9rem;
}

.branch-alert-pending {
  border-color: #f7e4b7;
  background: #fff8e8;
  color: #b97709;
}

.branch-alert-alert {
  border-color: #f6d1d1;
  background: #fff1f1;
  color: #cf3131;
}

.branch-workspace {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 320px;
  gap: 0.85rem;
  align-items: start;
}

.branch-selector-card,
.branch-main-card {
  padding: 0.85rem 0.95rem;
}

.branch-selector-card {
  position: sticky;
  top: 1rem;
}

.selector-head h3 {
  margin: 0;
  color: #1d3360;
  font-size: 0.98rem;
  font-weight: 800;
}

.selector-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}

.selector-export-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.4rem;
  min-height: 34px;
  padding: 0 0.78rem;
  border: 1px solid #f6c86f;
  border-radius: 10px;
  background: linear-gradient(180deg, #fff9ed 0%, #fff2d8 100%);
  color: #b46900;
  font-size: 0.76rem;
  font-weight: 800;
}

.selector-search {
  position: relative;
  display: block;
  margin: 0.85rem 0 0.7rem;
}

.selector-search i {
  position: absolute;
  left: 14px;
  top: 50%;
  transform: translateY(-50%);
  color: #94a3b8;
}

.selector-search input {
  width: 100%;
  height: 40px;
  padding: 0 0.95rem 0 2.45rem;
  border-radius: 12px;
  border: 1px solid #dde4ef;
  background: #fff;
  font-size: 0.84rem;
}

.selector-list {
  display: grid;
  gap: 0.45rem;
  max-height: 420px;
  overflow: auto;
}

.selector-item {
  position: relative;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.7rem;
  width: 100%;
  text-align: left;
  padding: 0.72rem 3.4rem 0.82rem 0.82rem;
  border-radius: 14px;
  border: 1px solid #e6ebf3;
  background: #fff;
  transition: all 0.18s ease;
}

.selector-item:hover {
  transform: translateY(-1px);
  border-color: #cfdaf0;
}

.selector-item.active {
  border-color: #c9d9f6;
  background: linear-gradient(180deg, #f8fbff 0%, #eef4ff 100%);
  box-shadow: 0 14px 24px rgba(40, 92, 190, 0.08);
}

.selector-content {
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
  min-width: 0;
  flex: 1 1 auto;
}

.selector-card-export-btn {
  position: absolute;
  top: 0.7rem;
  right: 0.75rem;
  border: 1px solid #f0c36a;
  background: linear-gradient(180deg, #fff7e5 0%, #fff1cc 100%);
  color: #9a6200;
  border-radius: 10px;
  width: 34px;
  height: 34px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
  cursor: pointer;
  transition: transform 0.16s ease, box-shadow 0.16s ease;
}

.selector-card-export-btn:hover {
  transform: translateY(-1px);
  box-shadow: 0 10px 18px rgba(154, 98, 0, 0.12);
}

.selector-name {
  display: block;
  color: #1d3360;
  font-weight: 800;
  font-size: 0.9rem;
  line-height: 1.35;
  word-break: break-word;
}

.selector-metrics {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.35rem 0.8rem;
  justify-items: start;
  align-items: center;
}

.selector-item small {
  color: #66758f;
  font-size: 0.76rem;
  line-height: 1.25;
}

.selector-metric-chip {
  display: inline-flex;
  align-items: center;
  min-height: 24px;
  padding: 0.16rem 0.5rem;
  border-radius: 999px;
  border: 1px solid transparent;
  font-size: 0.72rem;
  font-weight: 700;
  white-space: nowrap;
}

.selector-metric-chip-info {
  background: #eaf2ff;
  border-color: #cddfff;
  color: #265fce;
}

.selector-metric-chip-card {
  background: #eaf8f7;
  border-color: #c8e9e4;
  color: #187667;
}

.selector-metric-chip-neutral {
  background: #f3f6fb;
  border-color: #dfe7f3;
  color: #60718d;
}

.selector-metric-chip-warning {
  background: #fff6e4;
  border-color: #f6ddb0;
  color: #c98108;
}

.selector-metric-chip-contract {
  background: #f4eefc;
  border-color: #ddd0f3;
  color: #7550b2;
}

.selector-item small strong {
  display: block;
  color: #1d3360;
  font-size: 0.72rem;
  font-weight: 800;
  margin-bottom: 0.08rem;
}

.branch-tabs {
  display: flex;
  align-items: center;
  gap: 0.85rem;
  flex-wrap: wrap;
  border-bottom: 1px solid #edf1f6;
  padding-bottom: 0.7rem;
  margin-bottom: 0.85rem;
}

.branch-main-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 0.45rem;
}

.branch-main-title {
  margin: 0;
  color: #18315f;
  font-size: 1.02rem;
  font-weight: 800;
}

.branch-tabs-group {
  display: flex;
  align-items: center;
  gap: 0.85rem;
  flex-wrap: wrap;
}

.branch-tab {
  padding: 0.35rem 0;
  border: 0;
  background: transparent;
  color: #667085;
  font-weight: 700;
  border-bottom: 2px solid transparent;
  font-size: 0.84rem;
}

.branch-tab.active {
  color: #e11d2e;
  border-bottom-color: #e11d2e;
}

.branch-range-chip {
  display: inline-flex;
  align-items: center;
  gap: 0.55rem;
  padding: 0.45rem 0.72rem;
  border-radius: 14px;
  border: 1px solid #e6ebf3;
  background: #fff;
  color: #40506f;
  font-weight: 700;
  font-size: 0.82rem;
}

.branch-date-inline-group {
  display: flex;
  align-items: center;
  gap: 0.7rem;
  flex-wrap: wrap;
}

.branch-date-inline {
  display: inline-flex;
  align-items: center;
  gap: 0.55rem;
  min-height: 42px;
  padding: 0 0.85rem;
  border-radius: 14px;
  border: 1px solid #dbe4f0;
  background: #fff;
  color: #40506f;
}

.branch-date-inline i {
  color: #5d6d89;
  font-size: 0.92rem;
}

.branch-date-inline input {
  border: 0;
  outline: 0;
  background: transparent;
  color: #23314d;
  font-size: 0.84rem;
  font-weight: 700;
}

.branch-date-inline input::-webkit-calendar-picker-indicator {
  cursor: pointer;
}

.branch-resume-table {
  margin-top: 0.85rem;
}

.branch-comparative-card h4 {
  margin: 0 0 0.9rem;
  color: #1d3360;
  font-weight: 800;
}

.ranking-list {
  display: grid;
  gap: 0.65rem;
}

.ranking-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 0.75rem 0.85rem;
  border-radius: 14px;
  border: 1px solid #e6ebf3;
  background: #fff;
}

.ranking-item strong {
  color: #223658;
}

.ranking-item small {
  display: block;
  color: #6f7c92;
}

.empty-state-cell {
  text-align: center;
  color: #6f7c92;
  padding: 1rem;
}

.table-wrap {
  overflow-x: auto;
  border: 1px solid #edf1f6;
  border-radius: 16px;
}

.detail-filters {
  display: grid;
  grid-template-columns: minmax(320px, 2.2fr) repeat(3, minmax(150px, 1fr));
  gap: 0.7rem;
  padding: 0.82rem;
  border-bottom: 1px solid #edf1f6;
  background: #fff;
  align-items: end;
}

.detail-filter-field {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}

.detail-filter-field span {
  font-size: 0.7rem;
  font-weight: 700;
  color: #67768f;
}

.detail-filter-field input,
.detail-filter-field select {
  height: 40px;
  border-radius: 12px;
  border: 1px solid #dde4ef;
  background: #fff;
  color: #23314d;
  padding: 0 0.95rem;
  font-size: 0.82rem;
}

.detail-filter-field-search {
  position: relative;
}

.detail-filter-field-search i {
  position: absolute;
  left: 0.9rem;
  bottom: 0.95rem;
  color: #90a0b7;
}

.detail-filter-field-search input {
  padding-left: 2.5rem;
}

.sales-table {
  width: 100%;
  min-width: 1120px;
  border-collapse: collapse;
  background: #fff;
}

.sales-table-detail {
  min-width: 1260px;
}

.sales-table thead th {
  padding: 0.78rem 0.8rem;
  text-align: left;
  font-size: 0.72rem;
  font-weight: 700;
  color: #495468;
  background: linear-gradient(180deg, #ffffff 0%, #fafbfd 100%);
  border-bottom: 1px solid #edf1f6;
}

.sales-table tbody td {
  padding: 0.78rem 0.8rem;
  border-bottom: 1px solid #edf1f6;
  color: #33415c;
  vertical-align: middle;
  font-size: 0.84rem;
}

.sales-table-detail th:nth-child(1),
.sales-table-detail td:nth-child(1) {
  width: 17%;
}

.sales-table-detail th:nth-child(2),
.sales-table-detail td:nth-child(2) {
  width: 13%;
}

.sales-table-detail th:nth-child(3),
.sales-table-detail td:nth-child(3) {
  width: 16%;
}

.sales-table-detail th:nth-child(4),
.sales-table-detail td:nth-child(4) {
  width: 14%;
}

.sales-table-detail th:nth-child(5),
.sales-table-detail td:nth-child(5) {
  width: 12%;
}

.sales-table-detail th:nth-child(6),
.sales-table-detail td:nth-child(6) {
  width: 6%;
  text-align: center;
}

.sales-table-detail th:nth-child(7),
.sales-table-detail td:nth-child(7) {
  width: 10%;
}

.sales-table-detail th:nth-child(8),
.sales-table-detail td:nth-child(8) {
  width: 12%;
}

.sales-table tbody tr:last-child td {
  border-bottom: 0;
}

.table-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 0.95rem 1rem;
  border-top: 1px solid #edf1f6;
  background: #fff;
}

.footer-copy {
  margin: 0;
  color: #6f7c92;
  font-size: 0.82rem;
}

.pager {
  display: flex;
  align-items: center;
  gap: 0.45rem;
  flex-wrap: wrap;
}

.pager-btn {
  min-width: 36px;
  height: 36px;
  padding: 0 0.7rem;
  border: 1px solid #e5eaf2;
  border-radius: 8px;
  background: #fff;
  color: #627089;
  font-weight: 700;
}

.pager-btn.active {
  border-color: #ff6f6f;
  color: #e04f4f;
  box-shadow: inset 0 0 0 1px rgba(224, 79, 79, 0.08);
}

.pager-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.cell-stack {
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
  min-width: 0;
}

.cell-stack strong,
.amount-text {
  color: #223658;
  font-weight: 700;
}

.cell-stack strong {
  line-height: 1.3;
  word-break: break-word;
}

.cell-stack small,
.status-pill {
  color: #7d8798;
  font-size: 0.74rem;
}

.cell-stack small {
  line-height: 1.35;
  word-break: break-word;
}

.consolidated-origin-label {
  color: #3567bd !important;
  font-weight: 700;
}

.audit-inline-copy {
  color: #8a5a20 !important;
  font-size: 0.72rem !important;
  line-height: 1.2 !important;
}

.status-pill {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 28px;
  padding: 0.2rem 0.62rem;
  border-radius: 999px;
  border: 1px solid transparent;
  background: #f2f5fa;
  font-weight: 700;
  color: #53627d;
  white-space: nowrap;
  word-break: normal;
  text-align: center;
  line-height: 1.1;
}

.amount-text {
  font-size: 0.95rem;
}

.action-view-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.45rem;
  min-width: 88px;
  height: 34px;
  padding: 0 0.72rem;
  border: 1px solid #dbe4f0;
  border-radius: 10px;
  background: #fff;
  color: #2d4f8f;
  font-weight: 700;
  font-size: 0.8rem;
  transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;
}

.action-view-btn:hover {
  transform: translateY(-1px);
  border-color: #c8d7ee;
  box-shadow: 0 8px 16px rgba(29, 56, 104, 0.08);
}

.table-actions {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  gap: 0.45rem;
  flex-wrap: wrap;
}

.visually-hidden-input {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

.branch-toolbar-actions {
  display: inline-flex;
  align-items: center;
  gap: 0.75rem;
  flex-wrap: wrap;
}

.branch-export-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.55rem;
  min-height: 36px;
  padding: 0 0.82rem;
  border: 1px solid #f6c86f;
  border-radius: 12px;
  background: linear-gradient(180deg, #fff9ed 0%, #fff2d8 100%);
  color: #b46900;
  font-weight: 800;
  font-size: 0.82rem;
  box-shadow: 0 10px 24px rgba(246, 200, 111, 0.18);
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.branch-export-btn:hover {
  transform: translateY(-1px);
  box-shadow: 0 14px 28px rgba(246, 200, 111, 0.24);
}

.action-secondary-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.45rem;
  min-width: 72px;
  height: 34px;
  padding: 0 0.72rem;
  border: 1px solid #dbe4f0;
  border-radius: 10px;
  background: #fff;
  color: #40506f;
  font-weight: 700;
  font-size: 0.8rem;
  text-decoration: none;
}

.action-secondary-btn:disabled,
.action-danger-btn:disabled,
.action-view-btn:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}

.action-danger-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.45rem;
  min-width: 78px;
  height: 34px;
  padding: 0 0.72rem;
  border: 1px solid #f3c7c7;
  border-radius: 10px;
  background: #fff5f5;
  color: #b42318;
  font-weight: 700;
  font-size: 0.8rem;
}

.status-pill-success {
  background: #e8f7ec;
  border-color: #cfead8;
  color: #14803d;
}

.status-pill-warning {
  background: #fff6e4;
  border-color: #f6ddb0;
  color: #c98108;
}

.status-pill-contract {
  background: #f4eefc;
  border-color: #ddd0f3;
  color: #7550b2;
}

.status-pill-danger {
  background: #ffeded;
  border-color: #f6caca;
  color: #d64040;
}

.status-pill-dark {
  background: #eef2f7;
  border-color: #dfe7f3;
  color: #52607a;
}

.status-pill-neutral {
  background: #f3f6fb;
  border-color: #dfe7f3;
  color: #60718d;
}

.empty-state {
  padding: 1.8rem 1rem;
}

.empty-state h3,
.error-card h3 {
  margin: 0;
  color: #1d3360;
  font-size: 1.38rem;
  font-weight: 800;
}

.detail-modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 1200;
  background: rgba(15, 23, 42, 0.4);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1.5rem;
}

.detail-modal-card {
  width: min(920px, 100%);
  max-height: calc(100vh - 3rem);
  overflow: auto;
  background: #fff;
  border-radius: 24px;
  border: 1px solid #dfe7f2;
  box-shadow: 0 24px 70px rgba(15, 23, 42, 0.24);
  padding: 1.2rem;
}

.detail-modal-head {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
}

.detail-modal-head h3 {
  margin: 0;
  color: #1d3360;
}

.detail-modal-close {
  width: 42px;
  height: 42px;
  border-radius: 12px;
  border: 1px solid #dde4ef;
  background: #fff;
  color: #40506f;
}

.detail-modal-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin: 1rem 0;
  color: #61708a;
}

.detail-audit-card {
  margin: 0 0 1rem;
  padding: 1rem 1.1rem;
  border: 1px solid #e6ecf5;
  border-radius: 16px;
  background: #f8fbff;
}

.detail-audit-card h4 {
  margin: 0 0 0.8rem;
  color: #1d3360;
  font-size: 0.98rem;
}

.detail-audit-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.6rem 1rem;
  color: #40506f;
  font-size: 0.92rem;
}

.detail-audit-full {
  grid-column: 1 / -1;
}

.detail-history-list {
  display: grid;
  gap: 0.85rem;
}

.detail-history-item {
  padding: 0.9rem 1rem;
  border: 1px solid #dde7f3;
  border-radius: 14px;
  background: #ffffff;
}

.detail-history-head {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  flex-wrap: wrap;
  margin-bottom: 0.75rem;
  color: #1d3360;
}

.detail-modal-card {
  width: min(980px, 100%);
  padding: 1.5rem;
  color: #17345c;
}

.detail-modal-head {
  align-items: flex-start;
}

.detail-kicker {
  color: #7386a3;
  font-size: 0.72rem;
  font-weight: 800;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}

.detail-modal-head h3 {
  font-size: clamp(1.55rem, 3vw, 2rem);
  font-weight: 800;
  letter-spacing: -0.035em;
  overflow-wrap: anywhere;
}

.detail-copy {
  margin-top: 0.35rem;
  color: #667b99;
}

.detail-modal-close {
  flex: 0 0 42px;
  display: grid;
  place-items: center;
  cursor: pointer;
  transition: background-color 160ms ease, border-color 160ms ease, color 160ms ease;
}

.detail-modal-close:hover {
  border-color: #b8cbe1;
  background: #f4f8fc;
  color: #087f8c;
}

.detail-modal-meta {
  align-items: center;
  gap: 0.55rem;
  margin: 1.15rem 0 1.25rem;
}

.detail-meta-chip {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  min-height: 34px;
  padding: 0.4rem 0.7rem;
  border: 1px solid #e3eaf2;
  border-radius: 999px;
  background: #f8fafc;
  color: #526782;
  font-size: 0.82rem;
}

.detail-meta-chip i {
  color: #8293aa;
}

.detail-payment-chip {
  min-height: 46px;
  gap: 0.6rem;
  padding: 0.35rem 0.75rem 0.35rem 0.4rem;
  border-color: #cce9e2;
  background: linear-gradient(135deg, #f0fbf8, #e7f7f3);
  color: #12695d;
}

.detail-payment-icon {
  display: grid;
  width: 32px;
  height: 32px;
  flex: 0 0 32px;
  place-items: center;
  border-radius: 10px;
  background: #c9eee5;
  color: #087f71;
}

.detail-payment-icon i {
  color: inherit;
  font-size: 0.95rem;
}

.detail-payment-copy {
  display: grid;
  gap: 0.02rem;
  line-height: 1.15;
}

.detail-payment-copy small {
  color: #64877f;
  font-size: 0.64rem;
  font-weight: 650;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.detail-payment-copy strong {
  color: #12695d;
  font-size: 0.82rem;
  font-weight: 800;
}

.detail-payment-qr {
  border-color: #ddd5fb;
  background: linear-gradient(135deg, #f7f4ff, #eeeaff);
  color: #5e45b4;
}

.detail-payment-qr .detail-payment-icon {
  background: #e1d9ff;
  color: #6549c4;
}

.detail-payment-qr .detail-payment-copy small { color: #8172b1; }
.detail-payment-qr .detail-payment-copy strong { color: #5039a2; }

.detail-payment-tarjeta {
  border-color: #c8e9e4;
  background: linear-gradient(135deg, #f0fbfa, #e6f6f4);
}

.detail-payment-tarjeta .detail-payment-icon {
  background: #d7efeb;
  color: #187667;
}

.detail-payment-tarjeta .detail-payment-copy small { color: #5f938b; }
.detail-payment-tarjeta .detail-payment-copy strong { color: #187667; }

.detail-payment-contrato {
  border-color: #f0dfbb;
  background: linear-gradient(135deg, #fffaf0, #fff4dc);
}

.detail-payment-contrato .detail-payment-icon {
  background: #f8e7bc;
  color: #996712;
}

.detail-payment-contrato .detail-payment-copy small { color: #947c50; }
.detail-payment-contrato .detail-payment-copy strong { color: #83590a; }

.detail-payment-eca {
  border-color: #d4e4f4;
  background: linear-gradient(135deg, #f3f9ff, #eaf3fc);
}

.detail-payment-eca .detail-payment-icon {
  background: #d8e9fb;
  color: #356fa9;
}

.detail-payment-eca .detail-payment-copy small { color: #7188a0; }
.detail-payment-eca .detail-payment-copy strong { color: #285e93; }

.detail-meta-status {
  border-color: #c8e8dc;
  background: #f0faf5;
  color: #237657;
}

.detail-meta-status i {
  color: #28a174;
  font-size: 0.48rem;
}

.detail-total-block {
  display: grid;
  gap: 0.05rem;
  margin-left: auto;
  padding: 0.35rem 0.2rem 0.35rem 0.8rem;
  text-align: right;
}

.detail-total-block small {
  color: #71839c;
  font-size: 0.72rem;
}

.detail-total-block strong {
  color: #087f8c;
  font-size: 1.35rem;
  font-weight: 800;
  line-height: 1.15;
}

.detail-audit-card {
  padding: 1rem;
  border-color: #dfE9f5;
  background: linear-gradient(135deg, #f7faff 0%, #f3f8fc 100%);
}

.detail-audit-card h4 {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.98rem;
  font-weight: 750;
}

.detail-audit-card h4 i {
  color: #087f8c;
}

.detail-history-item {
  padding: 0.9rem 1rem;
  border-color: #e0e9f3;
  box-shadow: 0 2px 6px rgba(20, 43, 77, 0.025);
}

.detail-history-head strong {
  overflow-wrap: anywhere;
}

.detail-audit-grid > div {
  min-width: 0;
  overflow-wrap: anywhere;
  line-height: 1.5;
}

.detail-modal-body {
  margin-top: 1.2rem;
  overflow: hidden;
  border: 1px solid #e2e9f2;
  border-radius: 14px;
  background: #fff;
}

.detail-items-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 0.9rem 1rem;
  border-bottom: 1px solid #e8edf4;
}

.detail-items-heading > div {
  display: flex;
  align-items: baseline;
  gap: 0.6rem;
  flex-wrap: wrap;
}

.detail-items-heading h4 {
  margin: 0;
  color: #1d3360;
  font-size: 0.98rem;
  font-weight: 750;
}

.detail-items-heading span {
  color: #8290a5;
  font-size: 0.78rem;
}

.detail-items-heading > strong {
  color: #1d3360;
  font-size: 0.96rem;
  white-space: nowrap;
}

.detail-items-scroll {
  width: 100%;
  overflow-x: auto;
}

.detail-items-table {
  width: 100%;
  min-width: 620px;
  margin: 0;
}

.detail-items-table th,
.detail-items-table td {
  padding: 0.9rem 1rem;
  vertical-align: middle;
}

.detail-items-table td:last-child,
.detail-items-table th:last-child {
  text-align: right;
  white-space: nowrap;
}

@media (max-width: 767px) {
  .detail-modal-backdrop {
    align-items: flex-end;
    padding: 0;
  }

  .detail-modal-card {
    width: 100%;
    max-height: 92vh;
    padding: 1.15rem 1rem calc(1rem + env(safe-area-inset-bottom));
    border-radius: 20px 20px 0 0;
  }

  .detail-modal-meta {
    gap: 0.45rem;
  }

  .detail-meta-chip {
    font-size: 0.76rem;
  }

  .detail-total-block {
    width: 100%;
    margin: 0.25rem 0 0;
    padding: 0.75rem 0 0;
    border-top: 1px solid #e7edf4;
    text-align: left;
  }

  .detail-audit-grid {
    grid-template-columns: 1fr;
    gap: 0.55rem;
  }

  .detail-audit-full {
    grid-column: auto;
  }

  .detail-items-table {
    min-width: 560px;
  }
}

@media (max-width: 1199px) {
  .stats-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .branch-workspace {
    grid-template-columns: 1fr;
  }

  .branch-selector-card {
    position: static;
  }

  .selector-head {
    flex-direction: column;
    align-items: stretch;
  }

  .selector-metrics {
    grid-template-columns: 1fr;
  }

  .branch-hero-head {
    flex-direction: column;
  }

  .branch-hero-meta {
    justify-content: flex-start;
  }
}

@media (max-width: 991px) {
  .branch-hero-toolbar,
  .branch-toolbar-group {
    flex-direction: column;
    align-items: stretch;
  }

  .branch-toolbar-actions {
    width: 100%;
  }

  .detail-filters {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .sales-table-detail {
    min-width: 1120px;
  }

  .table-footer {
    flex-direction: column;
    align-items: stretch;
  }

  .pager {
    justify-content: center;
  }
}

@media (max-width: 767px) {
  .stats-grid {
    grid-template-columns: 1fr;
  }

  .branch-hero-copy h1 {
    font-size: 1.45rem;
  }

  .branch-toolbar-actions,
  .branch-export-btn {
    width: 100%;
  }

  .detail-filters {
    grid-template-columns: 1fr;
  }
}

/* Kardex layout refresh */
.branch-dashboard-page {
  --kardex-ink: #142b4d;
  --kardex-muted: #64748b;
  --kardex-line: #e2e9f2;
  --kardex-accent: #087f8c;
  padding: 0.65rem 0 1.5rem;
  color: var(--kardex-ink);
}

.branch-hero-card,
.branch-selector-card,
.branch-main-card {
  border-color: var(--kardex-line);
  border-radius: 18px;
  box-shadow: 0 8px 24px rgba(20, 43, 77, 0.045);
}

.branch-hero-card {
  padding: 1.35rem 1.45rem 1.15rem;
  background: linear-gradient(115deg, #fff 0%, #fff 68%, #f3fafb 100%);
  margin-bottom: 1.1rem;
}

.branch-hero-head {
  align-items: center;
  gap: 1.5rem;
}

.branch-hero-meta {
  align-self: flex-start;
  padding-top: 0.15rem;
}

.branch-context-chip,
.branch-status-chip {
  border-radius: 999px;
  min-height: 38px;
  padding: 0.5rem 0.85rem;
  font-size: 0.78rem;
}

.branch-context-chip {
  background: #f7f9fc;
}

.branch-hero-toolbar {
  justify-content: flex-start;
  margin-top: 1.2rem;
  padding-top: 1rem;
  border-top: 1px solid #edf1f5;
}

.branch-period-group {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1.25rem;
  width: 100%;
}

.branch-period-copy {
  display: grid;
  gap: 0.15rem;
}

.branch-period-label {
  color: #314563;
  font-size: 0.82rem;
  font-weight: 800;
}

.branch-period-hint {
  color: var(--kardex-muted);
  font-size: 0.76rem;
}

.branch-date-inline-group {
  gap: 0.55rem;
}

.branch-date-inline {
  min-height: 42px;
  padding: 0 0.75rem;
  border-color: #d8e2ec;
  border-radius: 11px;
  box-shadow: 0 1px 2px rgba(20, 43, 77, 0.025);
}

.branch-date-inline:focus-within {
  border-color: #72b8bf;
  box-shadow: 0 0 0 3px rgba(8, 127, 140, 0.1);
}

.branch-date-inline i {
  color: var(--kardex-accent);
}

.branch-date-separator {
  color: #8a98aa;
  font-size: 0.76rem;
  font-weight: 700;
}

.branch-filter-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.55rem;
  min-width: 142px;
  min-height: 42px;
  padding: 0 1.2rem;
  border: 1px solid #087f8c;
  border-radius: 10px;
  background: #087f8c;
  color: #fff;
  font-size: 0.8rem;
  font-weight: 800;
  transition: background 0.16s ease, box-shadow 0.16s ease, transform 0.16s ease;
}

.branch-filter-btn:hover:not(:disabled) {
  background: #066d78;
  box-shadow: 0 5px 14px rgba(8, 127, 140, 0.18);
  transform: translateY(-1px);
}

.branch-filter-btn:focus-visible {
  outline: 3px solid rgba(8, 127, 140, 0.22);
  outline-offset: 2px;
}

.branch-filter-btn:disabled {
  cursor: not-allowed;
  opacity: 0.55;
}

.branch-overview-grid {
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 0.8rem;
  margin: 0 0 1.05rem;
}

.stat-card {
  min-width: 0;
  min-height: 106px;
  align-items: flex-start;
  gap: 0.85rem;
  padding: 1rem;
  border-color: var(--kardex-line);
  border-radius: 16px;
  box-shadow: 0 4px 14px rgba(20, 43, 77, 0.035);
}

.stat-icon {
  width: 42px;
  height: 42px;
  border-radius: 12px;
  font-size: 0.95rem;
}

.stat-copy {
  min-width: 0;
  gap: 0.28rem;
}

.stat-copy span {
  color: #738198;
  font-size: 0.66rem;
  letter-spacing: 0.075em;
}

.stat-copy strong {
  color: var(--kardex-ink);
  font-size: clamp(0.94rem, 1vw, 1.12rem);
  letter-spacing: -0.025em;
  white-space: nowrap;
}

.stat-copy small {
  color: var(--kardex-muted);
  font-size: 0.73rem;
  line-height: 1.35;
}

.branch-alert {
  min-height: 48px;
  padding: 0.75rem 1rem;
  border-radius: 12px;
  margin-bottom: 1.05rem;
}

.branch-workspace {
  grid-template-columns: minmax(0, 1fr) minmax(290px, 330px);
  gap: 1rem;
}

.branch-main-card,
.branch-selector-card {
  padding: 1.15rem;
}

.branch-main-head {
  align-items: flex-start;
  margin-bottom: 0.9rem;
}

.branch-kicker {
  color: #75849a;
  font-size: 0.68rem;
  letter-spacing: 0.14em;
}

.branch-main-title {
  color: var(--kardex-ink);
  font-size: 1.15rem;
  letter-spacing: -0.02em;
}

.branch-tabs {
  margin: 0 0 1rem;
  padding-bottom: 0;
}

.branch-tabs-group {
  gap: 1.25rem;
}

.branch-tab {
  min-height: 40px;
  padding: 0.35rem 0.1rem 0.6rem;
  color: #718096;
  font-size: 0.82rem;
}

.branch-tab.active {
  color: #087f8c;
  border-bottom-color: #087f8c;
}

.branch-toolbar-actions {
  justify-content: flex-end;
  gap: 0.5rem;
}

.branch-export-btn,
.selector-export-btn {
  min-height: 36px;
  padding: 0 0.75rem;
  border-color: #f0d49b;
  border-radius: 10px;
  background: #fffaf0;
  color: #9a6200;
  box-shadow: none;
  font-size: 0.75rem;
}

.branch-export-btn:hover,
.selector-export-btn:hover {
  border-color: #e5be70;
  background: #fff4d9;
  box-shadow: none;
  transform: translateY(-1px);
}

.table-wrap {
  min-width: 0;
  overflow: hidden;
  border-color: var(--kardex-line);
  border-radius: 13px;
  background: #fff;
}

.sales-table-scroll {
  width: 100%;
  max-width: 100%;
  overflow-x: auto;
  overscroll-behavior-x: contain;
}

.detail-filters {
  grid-template-columns: minmax(220px, 2fr) repeat(3, minmax(105px, 0.8fr));
  gap: 0.65rem;
  padding: 0.85rem;
  background: #f8fafc;
}

.detail-filter-field span {
  color: #64748b;
  font-size: 0.68rem;
  letter-spacing: 0.025em;
}

.detail-filter-field input,
.detail-filter-field select,
.selector-search input {
  border-color: #dce4ed;
  border-radius: 10px;
  color: #243954;
}

.detail-filter-field input:focus,
.detail-filter-field select:focus,
.selector-search input:focus {
  outline: 0;
  border-color: #72b8bf;
  box-shadow: 0 0 0 3px rgba(8, 127, 140, 0.1);
}

.sales-table {
  min-width: 1080px;
}

.sales-table-detail {
  min-width: 1260px;
}

.sales-table-detail th:nth-child(1),
.sales-table-detail td:nth-child(1) { width: 14%; }
.sales-table-detail th:nth-child(2),
.sales-table-detail td:nth-child(2) { width: 11%; }
.sales-table-detail th:nth-child(3),
.sales-table-detail td:nth-child(3) { width: 14%; }
.sales-table-detail th:nth-child(4),
.sales-table-detail td:nth-child(4) { width: 10%; }
.sales-table-detail th:nth-child(5),
.sales-table-detail td:nth-child(5) { width: 10%; }
.sales-table-detail th:nth-child(6),
.sales-table-detail td:nth-child(6) { width: 11%; text-align: left; }
.sales-table-detail th:nth-child(7),
.sales-table-detail td:nth-child(7) { width: 5%; }
.sales-table-detail th:nth-child(8),
.sales-table-detail td:nth-child(8) { width: 13%; }
.sales-table-detail th:nth-child(9),
.sales-table-detail td:nth-child(9) { width: 12%; min-width: 150px; }

.sales-table thead th {
  padding: 0.78rem 0.72rem;
  color: #65758c;
  background: #f8fafc;
  font-size: 0.71rem;
  letter-spacing: 0.035em;
  text-transform: uppercase;
  white-space: nowrap;
}

.sales-table tbody td {
  padding: 0.82rem 0.72rem;
  border-bottom-color: #edf1f5;
  color: #47566d;
  font-size: 0.84rem;
}

.sales-table tbody tr:hover td {
  background: #fbfdff;
}

.cell-stack strong,
.amount-text {
  color: #203754;
}

.cell-stack small {
  color: #586a83;
  font-size: 0.78rem;
  line-height: 1.4;
}

.status-pill {
  min-height: 25px;
  padding: 0.18rem 0.52rem;
  font-size: 0.68rem;
}

.table-actions {
  display: grid;
  grid-template-columns: repeat(3, 34px);
  justify-content: center;
  gap: 0.35rem;
}

.action-view-btn,
.action-secondary-btn,
.action-danger-btn {
  min-width: 0;
  width: 34px;
  min-height: 34px;
  height: 34px;
  padding: 0;
  border-radius: 8px;
  font-size: 0.78rem;
  text-decoration: none;
}

.table-actions > button,
.table-actions > a {
  position: relative;
}

.table-action-label {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

.table-actions > button:focus-visible,
.table-actions > a:focus-visible {
  outline: 3px solid rgba(8, 127, 140, 0.25);
  outline-offset: 2px;
}

.table-footer {
  padding: 0.8rem 0.95rem;
  background: #fff;
}

.pager-count {
  margin-right: 0.35rem;
  color: #65758c;
  font-size: 0.76rem;
  font-weight: 700;
  white-space: nowrap;
}

.pager-ellipsis {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 16px;
  height: 32px;
  padding: 0 0.3rem;
  border: 1px solid transparent;
  border-radius: 8px;
  background: transparent;
  color: #738198;
  text-align: center;
  font-weight: 700;
  cursor: pointer;
}

.pager-ellipsis:hover,
.pager-ellipsis:focus-visible {
  border-color: #dce4ed;
  background: #f8fafc;
  color: #087f8c;
  outline: 0;
}

.pager-btn {
  min-width: 32px;
  height: 32px;
  border-radius: 8px;
}

.selector-head {
  min-height: 36px;
}

.selector-head h3 {
  color: var(--kardex-ink);
  font-size: 1.02rem;
}

.selector-search {
  margin: 0.9rem 0 0.7rem;
}

.selector-search input {
  height: 40px;
}

.selector-list {
  max-height: min(620px, calc(100vh - 390px));
  padding: 1px 3px 3px 1px;
  gap: 0.55rem;
}

.selector-item {
  padding: 0.82rem 3rem 0.85rem 0.85rem;
  border-color: #e5eaf1;
  border-radius: 12px;
  transition: border-color 0.16s ease, background 0.16s ease;
}

.selector-item:hover {
  transform: none;
  border-color: #b8d8dc;
}

.selector-item.active {
  border-color: #a9d2d6;
  background: #f2fafb;
  box-shadow: inset 3px 0 #087f8c;
}

.selector-name {
  color: #203754;
  font-size: 0.84rem;
}

.selector-metrics {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.38rem 0.5rem;
}

.selector-item small {
  font-size: 0.7rem;
}

.selector-metric-chip {
  min-height: 22px;
  padding: 0.13rem 0.42rem;
  font-size: 0.67rem;
}

.selector-card-export-btn {
  top: 0.65rem;
  right: 0.65rem;
  width: 30px;
  height: 30px;
  border-radius: 8px;
}

.empty-state {
  padding: 3rem 1rem;
  text-align: center;
  border: 1px dashed #d8e2ec;
  border-radius: 13px;
  background: #fbfcfe;
}

@media (max-width: 1450px) {
  .branch-overview-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .branch-workspace {
    grid-template-columns: minmax(0, 1fr) 300px;
  }

  .detail-filters {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .detail-filter-field-search {
    grid-column: 1 / -1;
  }
}

@media (max-width: 1199px) {
  .branch-overview-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .branch-workspace {
    grid-template-columns: 1fr;
  }

  .branch-selector-card {
    position: static;
  }

  .selector-head {
    flex-direction: row;
    align-items: center;
  }

  .selector-metrics {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .selector-list {
    max-height: 440px;
  }
}

@media (max-width: 767px) {
  .branch-dashboard-page {
    padding-top: 0.25rem;
  }

  .branch-hero-card,
  .branch-main-card,
  .branch-selector-card {
    padding: 0.9rem;
    border-radius: 14px;
  }

  .branch-period-group {
    align-items: flex-start;
    flex-direction: column;
  }

  .branch-date-inline-group {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
    width: 100%;
  }

  .branch-date-inline {
    flex: 1 1 0;
    min-width: 0;
  }

  .branch-date-inline input {
    width: 100%;
    min-width: 0;
    font-size: 0.75rem;
  }

  .branch-filter-btn {
    grid-column: 1 / -1;
    width: 100%;
  }

  .branch-overview-grid {
    grid-template-columns: 1fr;
  }

  .stat-card {
    min-height: 88px;
  }

  .branch-main-head {
    flex-direction: column;
    align-items: stretch;
  }

  .branch-toolbar-actions {
    display: grid;
    grid-template-columns: 1fr;
  }

  .branch-export-btn {
    width: 100%;
  }

  .detail-filters {
    grid-template-columns: 1fr;
  }

  .detail-filter-field-search {
    grid-column: auto;
  }
}
/* Sales detail and user summary surfaces in night mode */
body.enterprise-dark .branch-dashboard-page .branch-selector-card {
  background: #192638;
  border-color: #304056;
  color: #e5edf6;
}

body.enterprise-dark .branch-dashboard-page .selector-name,
body.enterprise-dark .branch-dashboard-page .selector-item small strong,
body.enterprise-dark .branch-dashboard-page .selector-head h3 {
  color: #e5edf6 !important;
}

body.enterprise-dark .branch-dashboard-page .selector-item {
  background: #202f43;
  border-color: #35475d;
}

body.enterprise-dark .branch-dashboard-page .selector-item:hover {
  background: #25374c;
  border-color: #52717e;
}

body.enterprise-dark .branch-dashboard-page .selector-item.active {
  background: #203844;
  border-color: #4a9d9a;
  box-shadow: inset 3px 0 #54c4b6;
}

body.enterprise-dark .branch-dashboard-page .selector-item small { color: #a8b8ca !important; }
body.enterprise-dark .branch-dashboard-page .selector-search input { color: #e5edf6; border-color: #3a4d64; background: #111d2c; }
body.enterprise-dark .branch-dashboard-page .selector-search input::placeholder { color: #8193a9; }
body.enterprise-dark .branch-dashboard-page .selector-metric-chip-info { background: #243956; border-color: #38577f; color: #a9c8ff; }
body.enterprise-dark .branch-dashboard-page .selector-metric-chip-card { background: #203b3a; border-color: #35605a; color: #9edacf; }
body.enterprise-dark .branch-dashboard-page .selector-metric-chip-neutral { background: #2a3748; border-color: #45566c; color: #c1cddd; }
body.enterprise-dark .branch-dashboard-page .selector-metric-chip-warning { background: #423723; border-color: #6c5935; color: #f2ca7b; }
body.enterprise-dark .branch-dashboard-page .selector-metric-chip-contract { background: #392f4d; border-color: #594979; color: #d2baff; }
body.enterprise-dark .branch-dashboard-page .selector-card-export-btn { background: #423723; border-color: #785d2a; color: #ffd27d; }
body.enterprise-dark .branch-dashboard-page .table-wrap { background: #192638; border-color: #304056; }
body.enterprise-dark .branch-dashboard-page .detail-filters { background: #202f43; border-color: #34475f; }
body.enterprise-dark .branch-dashboard-page .detail-filter-field span { color: #a8b8ca; }
body.enterprise-dark .branch-dashboard-page .detail-filter-field input,
body.enterprise-dark .branch-dashboard-page .detail-filter-field select { color: #e5edf6; border-color: #3a4d64; background-color: #111d2c; }
body.enterprise-dark .branch-dashboard-page .detail-filter-field input::placeholder { color: #8193a9; }
body.enterprise-dark .branch-dashboard-page .table-footer { background: #192638; border-color: #304056; }
body.enterprise-dark .branch-dashboard-page .footer-copy,
body.enterprise-dark .branch-dashboard-page .pager-count { color: #a8b8ca; }
body.enterprise-dark .branch-dashboard-page .pager-btn { color: #d5e0ed; border-color: #40536c; background: #202f43; }
body.enterprise-dark .branch-dashboard-page .pager-btn:hover:not(:disabled) { border-color: #528a8b; background: #263b4d; }
body.enterprise-dark .branch-dashboard-page .pager-btn.active { color: #102b35; border-color: #75d7cd; background: #75d7cd; box-shadow: none; }
body.enterprise-dark .branch-dashboard-page .pager-ellipsis { color: #b6c5d7; }
body.enterprise-dark .branch-dashboard-page .pager-ellipsis:hover,
body.enterprise-dark .branch-dashboard-page .pager-ellipsis:focus-visible { color: #8be1d5; border-color: #40536c; background: #263b4d; }
body.enterprise-dark .branch-dashboard-page .sales-table-scroll { scrollbar-color: #617287 #192638; }
body.enterprise-dark .branch-dashboard-page .sales-table-scroll::-webkit-scrollbar { height: 11px; }
body.enterprise-dark .branch-dashboard-page .sales-table-scroll::-webkit-scrollbar-track { background: #192638; }
body.enterprise-dark .branch-dashboard-page .sales-table-scroll::-webkit-scrollbar-thumb { border: 2px solid #192638; border-radius: 999px; background: #617287; }

body.enterprise-dark .detail-modal-backdrop { background: rgba(3, 9, 18, 0.76); backdrop-filter: blur(5px); }
body.enterprise-dark .detail-modal-card { background: #172538; border-color: #34475f; color: #e5edf6; box-shadow: 0 28px 80px rgba(0, 0, 0, 0.48); }
body.enterprise-dark .detail-modal-head h3,
body.enterprise-dark .detail-history-head,
body.enterprise-dark .detail-items-heading h4,
body.enterprise-dark .detail-items-heading > strong,
body.enterprise-dark .detail-total-block strong { color: #edf4fb; }
body.enterprise-dark .detail-kicker,
body.enterprise-dark .detail-copy,
body.enterprise-dark .detail-total-block small { color: #a6b6c9; }
body.enterprise-dark .detail-modal-close { color: #d8e4f1; border-color: #40536c; background: #202f43; }
body.enterprise-dark .detail-modal-close:hover { color: #8be1d5; border-color: #528a8b; background: #263b4d; }
body.enterprise-dark .detail-meta-chip { color: #c1cede; border-color: #3b4d63; background: #202f43; }
body.enterprise-dark .detail-meta-chip i { color: #9fb0c4; }
body.enterprise-dark .detail-meta-status { color: #9be2bc; border-color: #32644f; background: #1c3a34; }
body.enterprise-dark .detail-meta-status i { color: #5fc592; }
body.enterprise-dark .detail-total-block { border-color: #34475f; }
body.enterprise-dark .detail-total-block strong { color: #75d7cd; }

body.enterprise-dark .detail-payment-efectivo { border-color: #32685f; background: linear-gradient(135deg, #1d3a38, #203e3a); }
body.enterprise-dark .detail-payment-efectivo .detail-payment-icon { background: #28564e; color: #83dbc7; }
body.enterprise-dark .detail-payment-efectivo .detail-payment-copy small { color: #9bc7bb; }
body.enterprise-dark .detail-payment-efectivo .detail-payment-copy strong { color: #a5ead7; }
body.enterprise-dark .detail-payment-qr { border-color: #51487e; background: linear-gradient(135deg, #302c50, #342e58); }
body.enterprise-dark .detail-payment-qr .detail-payment-icon { background: #484075; color: #c5b5ff; }
body.enterprise-dark .detail-payment-qr .detail-payment-copy small { color: #b6a9df; }
body.enterprise-dark .detail-payment-qr .detail-payment-copy strong { color: #d1c5ff; }
body.enterprise-dark .detail-payment-tarjeta { border-color: #35605a; background: linear-gradient(135deg, #203b3a, #254643); }
body.enterprise-dark .detail-payment-tarjeta .detail-payment-icon { background: #2e5a54; color: #9edacf; }
body.enterprise-dark .detail-payment-tarjeta .detail-payment-copy small { color: #94c8be; }
body.enterprise-dark .detail-payment-tarjeta .detail-payment-copy strong { color: #b0e8df; }
body.enterprise-dark .detail-payment-contrato { border-color: #6a5736; background: linear-gradient(135deg, #3c3426, #433821); }
body.enterprise-dark .detail-payment-contrato .detail-payment-icon { background: #5a482b; color: #f3ce83; }
body.enterprise-dark .detail-payment-contrato .detail-payment-copy small { color: #d2bb8c; }
body.enterprise-dark .detail-payment-contrato .detail-payment-copy strong { color: #f2d694; }
body.enterprise-dark .detail-payment-eca { border-color: #3d5a7a; background: linear-gradient(135deg, #25374b, #283e56); }
body.enterprise-dark .detail-payment-eca .detail-payment-icon { background: #344f6c; color: #a8d0ff; }
body.enterprise-dark .detail-payment-eca .detail-payment-copy small { color: #a4bbd4; }
body.enterprise-dark .detail-payment-eca .detail-payment-copy strong { color: #c2ddfb; }

body.enterprise-dark .detail-audit-card { border-color: #344960; background: linear-gradient(135deg, #1b2b40, #1d3045); }
body.enterprise-dark .detail-audit-card h4,
body.enterprise-dark .detail-audit-grid { color: #d8e4f1; }
body.enterprise-dark .detail-audit-card h4 i { color: #75d7cd; }
body.enterprise-dark .detail-history-item { border-color: #3a4e66; background: #202f43; }
body.enterprise-dark .detail-items-heading { border-color: #34475f; }
body.enterprise-dark .detail-items-heading span { color: #9aacc1; }
body.enterprise-dark .detail-modal-body { border-color: #34475f; background: #172538; }
body.enterprise-dark .detail-items-table,
body.enterprise-dark .detail-items-table tbody,
body.enterprise-dark .detail-items-table tr,
body.enterprise-dark .detail-items-table td { background: #172538; color: #dce7f3; }
body.enterprise-dark .detail-items-table thead th { background: #202f43; color: #b7c7d9; border-color: #34475f; }
body.enterprise-dark .detail-items-table tbody tr:hover td { background: #203247; }
body.enterprise-dark .detail-items-table .cell-stack strong { color: #edf4fb; }
body.enterprise-dark .detail-items-table .cell-stack small { color: #a6b6c9 !important; }

</style>
