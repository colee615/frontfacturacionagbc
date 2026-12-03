<template>
  <div>
    <JcLoader :load="load" />
    <AdminTemplate :page="page" :modulo="modulo">
      <div slot="body" class="service-report-page">
        <div class="service-report-shell">
          <section class="service-hero-card">
            <BasePageHeading title="Servicios contrato" icon="file" eyebrow="Reportes y control" description="Explora las ventas por cliente, NIT y razón social. Exporta el detalle cuando lo necesites." />

            <div class="service-toolbar">
              <label class="service-field service-field-search">
                <span>Buscar cliente</span>
                <input v-model.trim="searchTerm" type="text" placeholder="NIT, raz&oacute;n social o servicio..." />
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
                <button type="button" class="service-btn service-btn-primary" @click="loadReport">
                  <i class="fas fa-sync-alt"></i>
                  <span>Actualizar</span>
                </button>
                <button type="button" class="service-btn service-btn-secondary" @click="clearSearch">
                  <i class="fas fa-eraser"></i>
                  <span>Limpiar</span>
                </button>
              </div>
            </div>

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
                  <p>No encontramos servicios contrato para el texto buscado.</p>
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

              <div v-if="activeClient" class="service-modal-backdrop" @click.self="closeClientModal">
                <div class="service-modal-card">
                  <div class="service-table-head">
                    <div>
                      <h3>{{ activeClient.razonSocial || 'Sin raz&oacute;n social' }}<small v-if="activeClient.empresaCodigoCliente"> · {{ unidadClienteLabel(activeClient.empresaCodigoCliente) }}</small></h3>
                      <p>NIT: {{ formatClientNit(activeClient) }} &middot; {{ activeClient.cantidadVentas }} factura(s) de contrato.</p>
                    </div>
                    <button type="button" class="service-btn service-btn-secondary" @click="closeClientModal">
                      Cerrar
                    </button>
                  </div>

                  <div class="service-table-wrap">
                    <table class="service-table">
                      <thead>
                        <tr>
                          <th>N&uacute;mero factura</th>
                          <th>NIT</th>
                          <th v-if="activeClientTieneFactor">Unidad / oficina</th>
                          <th>Detalle</th>
                          <th>Total factura</th>
                          <th>Número de nota</th>
                          <th>Importe de nota</th>
                          <th>Comparaci&oacute;n</th>
                          <th>Fecha de nota</th>
                          <th>Documento nota</th>
                          <th>Multa (número / Bs)</th>
                          <th>Fecha de multa</th>
                          <th>Documento multa</th>
                          <th>Acci&oacute;n</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr v-if="detailLoading">
                          <td :colspan="activeClientTieneFactor ? 14 : 13">Cargando detalle del cliente...</td>
                        </tr>
                        <tr v-else-if="!activeInvoices.length">
                          <td :colspan="activeClientTieneFactor ? 14 : 13">No hay facturas de contrato para este cliente con los filtros actuales.</td>
                        </tr>
                        <tr v-for="invoice in activeInvoices" :key="`nota-${invoice.ventaId || invoice.numeroFactura}`">
                          <td>
                            <strong>{{ invoice.numeroFactura || 'Sin n&uacute;mero' }}</strong>
                            <small class="service-invoice-reference">{{ invoice.codigoOrden || invoice.codigoSeguimiento || '' }}</small>
                          </td>
                          <td>{{ invoice.nit || '-' }}</td>
                          <td v-if="activeClientTieneFactor">{{ invoice.empresaCodigoCliente ? unidadClienteLabel(invoice.empresaCodigoCliente) : 'Sin unidad asignada' }}</td>
                          <td class="service-invoice-detail">{{ invoice.detalles.join(' · ') || invoice.servicios.join(' · ') || '-' }}</td>
                          <td class="service-amount">{{ formatCurrency(invoice.totalFactura) }}</td>
                          <td>{{ invoice.notaFactura ? (invoice.notaFactura.numero || '-') : '-' }}</td>
                          <td>{{ invoice.notaFactura ? formatCurrency(invoice.notaFactura.importe) : '-' }}</td>
                          <td>
                            <span v-if="!invoice.notaFactura" class="service-note-status service-note-status-empty">Sin nota</span>
                            <span v-else :class="['service-note-status', invoice.notaFactura.coincide ? 'service-note-status-match' : 'service-note-status-mismatch']">
                              {{ notaFacturaEstado(invoice.notaFactura) }}
                            </span>
                          </td>
                          <td>{{ formatNoteDate(invoice.notaFactura && invoice.notaFactura.fecha) }}</td>
                          <td>
                            <a v-if="invoice.notaFactura && invoice.notaFactura.url" class="service-note-link" :href="invoice.notaFactura.url" target="_blank" rel="noopener">
                              <i :class="notaFacturaIcon(invoice.notaFactura)"></i> Ver {{ notaFacturaFormato(invoice.notaFactura) }}
                            </a>
                            <span v-else>-</span>
                          </td>
                          <td>
                            <template v-if="invoice.multaFactura">
                              <strong>{{ invoice.multaFactura.numero || '-' }}</strong>
                              <small>{{ invoice.multaFactura.importe !== null && invoice.multaFactura.importe !== undefined ? formatCurrency(invoice.multaFactura.importe) : 'Sin importe' }}</small>
                            </template>
                            <span v-else>-</span>
                          </td>
                          <td>{{ formatNoteDate(invoice.multaFactura && invoice.multaFactura.fecha) }}</td>
                          <td>
                            <a v-if="invoice.multaFactura && invoice.multaFactura.url" class="service-note-link" :href="invoice.multaFactura.url" target="_blank" rel="noopener">
                              <i :class="notaFacturaIcon(invoice.multaFactura)"></i> Ver {{ notaFacturaFormato(invoice.multaFactura) }}
                            </a>
                            <span v-else>-</span>
                          </td>
                          <td>
                            <button
                              type="button"
                              class="service-btn service-btn-secondary service-btn-inline"
                              :disabled="!invoice.ventaId || noteUploadingVentaId === invoice.ventaId"
                              :title="invoice.ventaId ? '' : 'Esta factura no tiene una venta vinculada para adjuntar el documento.'"
                              @click="openNotaFacturaModal(invoice)"
                            >
                              <i class="fas fa-upload"></i>
                              {{ noteUploadingVentaId === invoice.ventaId ? 'Subiendo...' : 'Cargar nota' }}
                            </button>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              <div v-if="notaFacturaModal" class="service-modal-backdrop service-note-backdrop" @click.self="closeNotaFacturaModal">
                <form class="service-modal-card service-note-modal-card" @submit.prevent="uploadNotaFactura">
                  <div class="service-table-head">
                    <div>
                      <h3>Cargar nota de pago</h3>
                      <p>Factura {{ notaFacturaModal.numeroFactura || 'sin n&uacute;mero' }} · Total facturado {{ formatCurrency(notaFacturaModal.totalFactura) }}</p>
                    </div>
                    <button type="button" class="service-btn service-btn-secondary service-btn-inline" :disabled="noteUploadingVentaId !== null" @click="closeNotaFacturaModal">Cerrar</button>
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
                    </label>
                  </div>
                  <label class="service-note-field">
                    <span>Documento de respaldo de la nota (PDF o Word)</span>
                    <input type="file" accept="application/pdf,.pdf,application/msword,.doc,application/vnd.openxmlformats-officedocument.wordprocessingml.document,.docx" required @change="handleNotaFacturaFile($event, 'archivoNota')" />
                    <small v-if="notaFacturaForm.archivoNota">{{ notaFacturaForm.archivoNota.name }}</small>
                  </label>
                  <div class="service-note-fields-row">
                    <label class="service-note-field">
                      <span>Importe indicado en la nota (Bs)</span>
                      <input v-model.trim="notaFacturaForm.importeNota" type="number" min="0" step="0.01" placeholder="0,00" required />
                    </label>
                  </div>
                  <div v-if="notaImporteComparacion" :class="['service-note-comparison', notaImporteComparacion.coincide ? 'is-match' : 'is-mismatch']">
                    <strong>{{ notaImporteComparacion.coincide ? 'El importe coincide' : 'El importe no coincide' }}</strong>
                    <span>Factura: {{ formatCurrency(notaFacturaModal.totalFactura) }} · Nota: {{ formatCurrency(notaImporteComparacion.importe) }}</span>
                    <span v-if="!notaImporteComparacion.coincide">{{ notaDiferenciaTexto(notaImporteComparacion.diferencia) }}</span>
                  </div>
                  <div class="service-note-optional-block">
                    <label class="service-note-checkbox">
                      <input v-model="notaFacturaForm.tieneMulta" type="checkbox" />
                      <span>Esta nota incluye una multa</span>
                    </label>
                    <small v-if="!notaFacturaForm.tieneMulta && notaFacturaModal.multaFactura" class="service-note-optional-hint">
                      Al guardar sin multa, se quitarán los datos de multa registrados actualmente.
                    </small>
                    <template v-if="notaFacturaForm.tieneMulta">
                      <div class="service-note-fields-row">
                        <label class="service-note-field">
                          <span>Número de multa</span>
                          <input v-model.trim="notaFacturaForm.numeroMulta" type="text" maxlength="80" required />
                        </label>
                        <label class="service-note-field">
                          <span>Fecha de multa</span>
                          <input v-model="notaFacturaForm.fechaMulta" type="date" required />
                        </label>
                      </div>
                      <div class="service-note-fields-row">
                        <label class="service-note-field">
                          <span>Importe de la multa (Bs)</span>
                          <input v-model.trim="notaFacturaForm.importeMulta" type="number" min="0" step="0.01" placeholder="0,00" required />
                        </label>
                        <label class="service-note-field">
                          <span>Respaldo adicional de la multa (opcional)</span>
                          <input type="file" accept="application/pdf,.pdf,application/msword,.doc,application/vnd.openxmlformats-officedocument.wordprocessingml.document,.docx" @change="handleNotaFacturaFile($event, 'archivoMulta')" />
                          <small v-if="notaFacturaForm.archivoMulta">{{ notaFacturaForm.archivoMulta.name }}</small>
                          <small v-else-if="notaFacturaModal.multaFactura && notaFacturaModal.multaFactura.url">Se conservar&aacute; el respaldo ya cargado si no seleccionas otro.</small>
                        </label>
                      </div>
                      <div class="service-note-comparison">
                        La multa queda asociada a esta nota y se registra aparte del importe de la factura.
                      </div>
                    </template>
                  </div>
                  <div class="service-note-modal-actions">
                    <button type="button" class="service-btn service-btn-secondary" :disabled="noteUploadingVentaId !== null" @click="closeNotaFacturaModal">Cancelar</button>
                    <button type="submit" class="service-btn service-btn-primary" :disabled="noteUploadingVentaId !== null || !notaFacturaForm.archivoNota || !notaFacturaForm.fechaNota || !notaFacturaForm.numeroNota || notaFacturaForm.importeNota === '' || (notaFacturaForm.tieneMulta && (!notaFacturaForm.fechaMulta || !notaFacturaForm.numeroMulta || notaFacturaForm.importeMulta === ''))">
                      <i class="fas fa-upload"></i>{{ noteUploadingVentaId !== null ? 'Subiendo...' : 'Guardar nota' }}
                    </button>
                  </div>
                </form>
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
import { contratoUnidadesCliente } from '~/utils/contratoUnidadesCliente';

export default {
  data() {
    return {
      load: false,
      error: '',
      modulo: 'Kardex',
      page: 'Servicios contrato',
      searchTerm: '',
      expandedCompanies: {},
      filters: {
        limite: 200
      },
      pdfLoading: false,
      pdfAssetCache: {},
      activeClient: null,
      detailLoading: false,
      notaFacturaModal: null,
      unidadClienteOpciones: contratoUnidadesCliente,
      notaFacturaForm: {
        archivoNota: null,
        archivoMulta: null,
        numeroNota: '',
        importeNota: '',
        fechaNota: '',
        tieneMulta: false,
        numeroMulta: '',
        importeMulta: '',
        fechaMulta: '',
        empresaCodigoCliente: ''
      },
      noteUploadingVentaId: null,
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

        return haystack.includes(term);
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
            notaFactura: row?.notaFactura || null,
            multaFactura: row?.multaFactura || null,
            detalles: [],
            servicios: []
          });
        }

        const invoice = invoices.get(key);
        const descripcion = String(row?.descripcion || '').trim();
        const servicio = String(row?.servicio || '').trim();
        if (descripcion && !invoice.detalles.includes(descripcion)) invoice.detalles.push(descripcion);
        if (servicio && !invoice.servicios.includes(servicio)) invoice.servicios.push(servicio);
        if (!invoice.notaFactura && row?.notaFactura) invoice.notaFactura = row.notaFactura;
        if (!invoice.multaFactura && row?.multaFactura) invoice.multaFactura = row.multaFactura;
        if (!invoice.empresaCodigoCliente && row?.empresaCodigoCliente) invoice.empresaCodigoCliente = row.empresaCodigoCliente;
      });

      return Array.from(invoices.values());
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
    notaImporteComparacion() {
      const invoice = this.notaFacturaModal;
      const amount = Number(this.notaFacturaForm.importeNota);
      if (!invoice || this.notaFacturaForm.importeNota === '' || !Number.isFinite(amount)) {
        return null;
      }

      const diferencia = Math.round((amount - Number(invoice.totalFactura || 0)) * 100) / 100;
      return {
        importe: amount,
        diferencia,
        coincide: Math.abs(diferencia) <= 0.01
      };
    }
  },
  mounted() {
    this.loadReport();
  },
  methods: {
    normalizeText(value) {
      return String(value || '')
        .toLowerCase()
        .replace(/\s+/g, ' ')
        .trim();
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
    notaDiferenciaTexto(diferencia) {
      const amount = this.formatCurrency(Math.abs(Number(diferencia || 0)));
      return Number(diferencia) > 0
        ? `La nota supera el total de la factura por ${amount}.`
        : `La nota está por debajo del total de la factura por ${amount}.`;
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
      const params = new URLSearchParams();
      params.append('limite', String(Number(this.filters.limite || 200)));
      params.append('includeRows', '1');

      const pdfResponse = await this.$admin.$get(`ventas/reportes/servicios-contrato?${params.toString()}`);
      const pdfRows = Array.isArray(pdfResponse?.clientes) ? pdfResponse.clientes : [];
      const term = this.normalizeText(this.searchTerm);
      let selectedClients = !term ? pdfRows : pdfRows.filter((item) => {
        const haystack = [
          item?.nit,
            ...(Array.isArray(item?.nits) ? item.nits : []),
          item?.razonSocial,
          item?.servicioMuestra,
          ...(Array.isArray(item?.servicios) ? item.servicios : [])
        ]
          .map((value) => this.normalizeText(value))
          .join(' ');

        return haystack.includes(term);
      });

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
        doc.text('REPORTE DE SERVICIOS CONTRATO', pageWidth / 2, 35, { align: 'center' });

        autoTable(doc, {
          startY: 41,
          body: [[
            'Reporte:',
            'Servicios contrato por cliente',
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
                'No se encontraron detalles de contrato para este cliente.',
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
        doc.save(`servicios-contrato-${fileSuffix}-${new Date().toISOString().slice(0, 10)}.pdf`);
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
    clearSearch() {
      this.searchTerm = '';
    },
    async openClientModal(item, nit = '', empresaCodigoCliente = null) {
      if (!item) {
        this.activeClient = null;
        return;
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
          ? { ...(item || {}), ...(response.cliente || {}) }
          : { ...(item || {}), rows: [] };
      } catch (err) {
        this.activeClient = {
          ...(item || {}),
          rows: []
        };
        this.error = err?.response?.data?.message || 'No se pudo consultar el detalle del cliente.';
      } finally {
        this.detailLoading = false;
      }
    },
    openNotaFacturaModal(invoice) {
      if (!Number(invoice?.ventaId || 0)) {
        this.$toast?.error?.('Esta factura no tiene una venta vinculada para adjuntar el documento.');
        return;
      }

      this.notaFacturaModal = invoice;
      const codigoCliente = String(invoice?.empresaCodigoCliente || '').trim();
      const gruposFactor = this.unidadClienteGrupos(
        invoice?.razonSocial || this.activeClient?.razonSocial || '',
        codigoCliente
      );
      const codigoValidoParaCliente = gruposFactor.some((grupo) =>
        grupo.unidades.some((unidad) => unidad.codigo.toUpperCase() === codigoCliente.toUpperCase())
      );
      this.notaFacturaForm = {
        archivoNota: null,
        archivoMulta: null,
        numeroNota: invoice?.notaFactura?.numero || '',
        importeNota: invoice?.notaFactura?.importe !== undefined && invoice?.notaFactura?.importe !== null
          ? String(invoice.notaFactura.importe)
          : '',
        fechaNota: invoice?.notaFactura?.fecha || this.localDateInputValue(),
        tieneMulta: Boolean(invoice?.multaFactura),
        numeroMulta: invoice?.multaFactura?.numero || '',
        importeMulta: invoice?.multaFactura?.importe !== undefined && invoice?.multaFactura?.importe !== null
          ? String(invoice.multaFactura.importe)
          : '',
        fechaMulta: invoice?.multaFactura?.fecha || this.localDateInputValue(),
        empresaCodigoCliente: codigoValidoParaCliente ? codigoCliente : ''
      };
    },
    handleNotaFacturaFile(event, field = 'archivoNota') {
      const file = event?.target?.files?.[0] || null;
      if (!file) {
        this.notaFacturaForm[field] = null;
        return;
      }

      const extension = String(file.name || '').toLowerCase().split('.').pop();
      if (!['pdf', 'doc', 'docx'].includes(extension)) {
        this.notaFacturaForm[field] = null;
        event.target.value = '';
        this.$toast?.error?.('La nota o su respaldo de multa debe adjuntarse en formato PDF, DOC o DOCX.');
        return;
      }
      if (Number(file.size || 0) > 20 * 1024 * 1024) {
        this.notaFacturaForm[field] = null;
        event.target.value = '';
        this.$toast?.error?.('El documento no puede superar los 20 MB.');
        return;
      }

      this.notaFacturaForm[field] = file;
    },
    closeNotaFacturaModal() {
      if (this.noteUploadingVentaId !== null) return;
      this.notaFacturaModal = null;
      this.notaFacturaForm = {
        archivoNota: null,
        archivoMulta: null,
        numeroNota: '',
        importeNota: '',
        fechaNota: '',
        tieneMulta: false,
        numeroMulta: '',
        importeMulta: '',
        fechaMulta: '',
        empresaCodigoCliente: ''
      };
    },
    async uploadNotaFactura() {
      const ventaId = Number(this.notaFacturaModal?.ventaId || 0);
      const archivoNota = this.notaFacturaForm.archivoNota;
      if (!ventaId || !archivoNota || this.noteUploadingVentaId !== null) return;
      if (this.notaFacturaForm.tieneMulta && (!this.notaFacturaForm.numeroMulta || !this.notaFacturaForm.fechaMulta || this.notaFacturaForm.importeMulta === '')) return;

      const formData = new FormData();
      formData.append('archivoNota', archivoNota);
      formData.append('numeroNota', String(this.notaFacturaForm.numeroNota));
      formData.append('importeNota', String(this.notaFacturaForm.importeNota));
      formData.append('fechaNota', String(this.notaFacturaForm.fechaNota));
      formData.append('tieneMulta', this.notaFacturaForm.tieneMulta ? '1' : '0');
      if (this.unidadClienteOpcionesModal.length) {
        formData.append('empresaCodigoCliente', String(this.notaFacturaForm.empresaCodigoCliente || ''));
      }
      if (this.notaFacturaForm.tieneMulta) {
        formData.append('numeroMulta', String(this.notaFacturaForm.numeroMulta));
        formData.append('importeMulta', String(this.notaFacturaForm.importeMulta));
        formData.append('fechaMulta', String(this.notaFacturaForm.fechaMulta));
        if (this.notaFacturaForm.archivoMulta) formData.append('archivoMulta', this.notaFacturaForm.archivoMulta);
      }
      this.noteUploadingVentaId = ventaId;

      try {
        const response = await this.$admin.$post(`ventas/${ventaId}/nota-factura`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        this.notaFacturaModal = null;
        this.activeClient = null;
        this.notaFacturaForm = {
          archivoNota: null,
          archivoMulta: null,
          numeroNota: '',
          importeNota: '',
          fechaNota: '',
          tieneMulta: false,
          numeroMulta: '',
          importeMulta: '',
          fechaMulta: '',
          empresaCodigoCliente: ''
        };
        this.$toast?.success?.(response?.message || 'La nota de pago se guardó correctamente.');
        this.loadReport();
      } catch (error) {
        this.$toast?.error?.(error?.response?.data?.message || 'No se pudo guardar el documento.');
      } finally {
        this.noteUploadingVentaId = null;
      }
    },
    closeClientModal() {
      this.activeClient = null;
      this.detailLoading = false;
      this.closeNotaFacturaModal();
    },
    async loadReport() {
      this.load = true;
      this.error = '';

      try {
        const params = new URLSearchParams();
        params.append('limite', String(Number(this.filters.limite || 200)));

        const response = await this.$admin.$get(`ventas/reportes/servicios-contrato?${params.toString()}`);
        this.report = {
          resumen: response?.resumen || this.report.resumen,
          clientes: Array.isArray(response?.clientes) ? response.clientes : []
        };
      } catch (err) {
        this.error = err?.response?.data?.message || 'No se pudo consultar el consolidado de servicios contrato.';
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
  grid-template-columns: minmax(0, 1fr) 180px auto;
  gap: 0.9rem;
  align-items: end;
}

.service-field {
  display: flex;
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
  gap: 0.75rem;
  justify-content: flex-end;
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

.service-note-backdrop {
  z-index: 2010;
}

.service-note-modal-card {
  width: min(640px, 100%);
  padding: 1.2rem;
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

.service-invoice-reference {
  display: block;
  margin-top: 0.2rem;
  color: #7182a0;
  font-size: 0.72rem;
}

.service-invoice-detail {
  min-width: 200px;
  max-width: 360px;
  line-height: 1.45;
}

.service-note-modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.65rem;
  margin-top: 1.1rem;
}

@media (max-width: 1100px) {
  .service-summary-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .service-toolbar {
    grid-template-columns: 1fr;
  }

  .service-toolbar-actions {
    justify-content: flex-start;
  }
}

@media (max-width: 640px) {
  .service-summary-grid {
    grid-template-columns: 1fr;
  }

  .service-modal-backdrop {
    padding: 0.7rem;
  }

  .service-note-fields-row {
    grid-template-columns: 1fr;
    gap: 0;
  }

  .service-note-modal-actions {
    flex-direction: column-reverse;
  }

  .service-note-modal-actions .service-btn {
    justify-content: center;
  }
}
</style>

