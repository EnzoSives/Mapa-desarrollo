<template>
  <q-page class="marcadores-page" :style-fn="estiloPagina">
    <!-- Título, filtros y buscador -->
    <div class="page-header row items-center justify-between">
      <div>
        <h4 class="text-h5 text-weight-bold q-ma-none">Informes creados</h4>
        <div class="text-body2 text-grey-6" aria-live="polite">
          <template v-if="hayFiltrosActivos">
            {{ marcadoresFiltrados.length }} de {{ marcadoresLimpios.length }} marcadores
          </template>
          <template v-else>{{ marcadoresLimpios.length }} marcadores registrados</template>
        </div>
      </div>
      <div class="page-actions row items-center">
        <q-btn outline color="primary" icon="print" :label="$q.screen.gt.xs ? 'Imprimir' : undefined"
          aria-label="Imprimir resultados filtrados" no-caps @click="generarPDFFiltro"
          :disable="marcadoresFiltrados.length === 0">
          <q-tooltip>Imprimir resultados filtrados</q-tooltip>
        </q-btn>
        <q-btn unelevated color="primary" icon="refresh" :label="$q.screen.gt.xs ? 'Actualizar' : undefined"
          aria-label="Actualizar datos" no-caps @click="refrescarDatos"
          :loading="refreshing">
          <q-tooltip>Refrescar datos</q-tooltip>
        </q-btn>
      </div>
    </div>

    <q-card flat bordered class="filters-card">
      <div class="row q-col-gutter-sm">
        <div class="col-12 col-sm-4">
          <q-input v-model="filtro" outlined dense debounce="300" clearable placeholder="Buscar titular..."
            class="full-width">
            <template v-slot:prepend>
              <q-icon name="search" />
            </template>
          </q-input>
        </div>
        <div class="col-6 col-sm-4">
          <q-select v-model="filtroPrograma" :options="opcionesProgramasActivos" outlined dense clearable
            label="Programa activo" emit-value map-options class="full-width">
          </q-select>
        </div>
        <div class="col-6 col-sm-4">
          <q-input v-model="filtroIntegrante" outlined dense debounce="300" clearable
            label="Integrante" placeholder="Nombre o DNI" class="full-width">
          </q-input>
        </div>
      </div>
    </q-card>

    <!-- Tabla expandida con información de integrantes -->
    <div ref="espacioTabla" class="table-space">
      <q-table :rows="marcadoresFiltrados" :columns="columnsQuasar" :visible-columns="columnasVisibles"
        dense :loading="loading" row-key="dni"
        class="full-width custom-table cursor-pointer" flat bordered :rows-per-page-options="[]"
        no-data-label="No hay marcadores que coincidan con los filtros"
        v-model:pagination="paginacion" @row-click="abrirModalInfo" color="primary">
        <!-- Columna de icono -->
        <template #body-cell-icono="props">
          <q-td :props="props">
            <img v-if="props.value" :src="props.value" width="24" height="24" alt="icono" style="object-fit: contain" />
          </q-td>
        </template>

        <!-- Nueva columna de integrantes -->
        <template #body-cell-integrantes="props">
          <q-td :props="props">
            <div v-if="props.value && props.value.length > 0" class="table-chips">
              <q-chip v-for="integrante in props.value.slice(0, 2)" :key="integrante.dni" color="blue-1"
                text-color="blue-9" size="sm"
                :title="`${integrante.nombre} ${integrante.apellido} - DNI: ${integrante.dni}`">
                {{ integrante.nombre }} {{ integrante.apellido }}
              </q-chip>
              <q-chip v-if="props.value.length > 2" color="grey-3" text-color="grey-7" size="sm"
                :title="`Y ${props.value.length - 2} integrantes más`">
                +{{ props.value.length - 2 }}
              </q-chip>
            </div>
            <span v-else class="text-grey-5">Sin integrantes</span>
          </q-td>
        </template>

        <!-- Columna de programas activos -->
        <template #body-cell-programas="props">
          <q-td :props="props">
            <div v-if="getProgramasActivos(props.row).length > 0" class="table-chips">
              <q-chip v-for="programa in getProgramasActivos(props.row).slice(0, 2)" :key="programa.tipo" color="green-1"
                text-color="green-9" size="sm" :title="programa.ayuda">
                {{ programa.tipo }}
              </q-chip>
              <q-chip v-if="getProgramasActivos(props.row).length > 2" color="grey-3" text-color="grey-7" size="sm">
                +{{ getProgramasActivos(props.row).length - 2 }}
              </q-chip>
            </div>
            <span v-else class="text-grey-5">Ninguno</span>
          </q-td>
        </template>

        <!-- Columna de acciones -->
        <template #body-cell-acciones="props">
          <q-td :props="props">
            <q-btn flat dense icon="info" @click.stop="abrirModalInfo(null, props.row)" color="primary" size="sm">
              <q-tooltip>Ver información</q-tooltip>
            </q-btn>
          </q-td>
        </template>
      </q-table>
    </div>
    <!-- Modal de información - COMPLETAMENTE REACTIVO -->
    <q-dialog v-model="mostrarModal" :position="$q.screen.xs ? 'bottom' : 'standard'"
      aria-labelledby="nombre-ficha-marcador" persistent>
      <FichaMarcador v-if="marcadorActualEnTiempoReal" class="ficha-tabla"
        :marcador="marcadorActualEnTiempoReal"
        :puede-editar="permisos.puedeEditar && anioFicha === anioActual && !cargandoFichaAnual"
        :puede-eliminar="permisos.puedeEliminar && anioFicha === anioActual && !cargandoFichaAnual"
        @cerrar="cerrarModal" @imprimir="generarPDF" @editar="editarMarcador" @eliminar="eliminarMarcador">
        <template #periodo>
          <q-card-section class="q-px-md q-py-sm">
            <div class="row items-center q-gutter-sm">
              <q-select class="col" dense outlined emit-value map-options label="Año del informe"
                :model-value="anioFicha" :options="opcionesAnioFicha" :loading="cargandoFichaAnual"
                :disable="cargandoFichaAnual" @update:model-value="cambiarAnioFicha" />
              <q-btn flat no-caps icon="place" color="primary" label="Ver en mapa"
                :disable="cargandoFichaAnual" @click="verMarcadorEnMapa" />
            </div>
            <q-badge v-if="anioFicha !== anioActual" color="orange" class="q-mt-sm">
              <q-icon name="lock" size="xs" class="q-mr-xs" /> Informe de {{ anioFicha }} (solo lectura)
            </q-badge>
          </q-card-section>
          <q-separator />
        </template>

          <!-- 2. NIVEL DE ESTUDIOS -->
          <q-card-section v-if="marcadorActualEnTiempoReal.estudios?.length" class="q-pa-md">
            <div class="text-subtitle1 text-weight-medium q-mb-md flex items-center">
              <q-icon name="school" class="q-mr-xs" />
              Nivel de Estudios
              <q-chip :label="marcadorActualEnTiempoReal.estudios.length" color="blue" text-color="white" size="sm"
                class="q-ml-sm" />
            </div>
            <div v-for="(estudio, index) in marcadorActualEnTiempoReal.estudios" :key="index"
              class="text-body2 q-mb-xs q-pa-sm rounded-borders" :class="$q.dark.isActive ? 'bg-blue-9' : 'bg-blue-1'">
              {{ estudio.nivel }}
            </div>
          </q-card-section>

          <q-separator v-if="marcadorActualEnTiempoReal.estudios?.length" />

          <!-- 3. INFORMACIÓN DE SALUD -->
          <q-card-section v-if="marcadorActualEnTiempoReal.salud?.length" class="q-pa-md">
            <div class="text-subtitle1 text-weight-medium q-mb-md flex items-center">
              <q-icon name="medical_services" class="q-mr-xs" />
              Información de Salud
              <q-chip :label="marcadorActualEnTiempoReal.salud.length" color="red" text-color="white" size="sm"
                class="q-ml-sm" />
            </div>
            <div v-for="(saludItem, index) in marcadorActualEnTiempoReal.salud" :key="index"
              class="q-mb-xs q-pa-sm rounded-borders" :class="$q.dark.isActive ? 'bg-red-9' : 'bg-red-1'">
              <div class="row items-center">
                <div class="col">
                  <div v-if="saludItem.problema_salud" class="text-body2">
                    {{ saludItem.problema_salud }}
                  </div>
                  <div class="q-mt-xs">
                    <q-badge v-if="saludItem.cud" color="purple" text-color="white" class="q-mr-xs">CUD</q-badge>
                    <q-badge v-if="saludItem.obra_social" color="green" text-color="white">Obra Social</q-badge>
                  </div>
                </div>
              </div>
            </div>
          </q-card-section>

          <q-separator v-if="marcadorActualEnTiempoReal.salud?.length" />

          <!-- 4. VIVIENDA -->
          <q-card-section v-if="marcadorActualEnTiempoReal.viviendas?.length" class="q-pa-md">
            <div class="text-subtitle1 text-weight-medium q-mb-md flex items-center">
              <q-icon name="home" class="q-mr-xs" />
              Vivienda
              <q-chip :label="marcadorActualEnTiempoReal.viviendas.length" color="teal" text-color="white" size="sm"
                class="q-ml-sm" />
            </div>
            <div v-for="(vivienda, index) in marcadorActualEnTiempoReal.viviendas" :key="index"
              class="q-mb-xs q-pa-sm rounded-borders" :class="$q.dark.isActive ? 'bg-teal-9' : 'bg-teal-1'">
              <div class="text-body2">
                <strong>{{ vivienda.tipo }}</strong> • {{ vivienda.dominio }}
              </div>
              <div class="text-caption text-grey">
                <span v-if="vivienda.ambientes">{{ vivienda.ambientes }} ambientes</span>
                <span v-if="vivienda.ambientes && vivienda.baño"> • </span>
                <span v-if="vivienda.baño">Baño {{ vivienda.baño }}</span>
                <span v-if="vivienda.baño_opcion">
                  ({{ vivienda.baño_opcion }})</span>
              </div>
            </div>
          </q-card-section>

          <q-separator v-if="marcadorActualEnTiempoReal.viviendas?.length" />

          <!-- 5. OCUPACIÓN -->
          <q-card-section v-if="marcadorActualEnTiempoReal.ocupaciones?.length" class="q-pa-md">
            <div class="text-subtitle1 text-weight-medium q-mb-md flex items-center">
              <q-icon name="work" class="q-mr-xs" />
              Ocupación
              <q-chip :label="marcadorActualEnTiempoReal.ocupaciones.length" color="orange" text-color="white" size="sm"
                class="q-ml-sm" />
            </div>
            <div v-for="(
ocupacion, index
              ) in marcadorActualEnTiempoReal.ocupaciones" :key="index" class="q-mb-xs q-pa-sm rounded-borders"
              :class="$q.dark.isActive ? 'bg-orange-9' : 'bg-orange-1'">
              <div class="text-body2 text-weight-medium">
                {{ ocupacion.nombre || ocupacion.tipo_principal }}
              </div>
              <div class="text-caption text-grey">
                <span v-if="ocupacion.tipo_1">{{ ocupacion.tipo_1 }}</span>
                <span v-if="ocupacion.tipo_1 && ocupacion.tipo_2"> • </span>
                <span v-if="ocupacion.tipo_2">{{ ocupacion.tipo_2 }}</span>
              </div>
              <div v-if="ocupacion.ingresos" class="text-caption text-green text-weight-medium">
                Ingresos: ${{ ocupacion.ingresos.toLocaleString() }}
              </div>
            </div>
          </q-card-section>

          <q-separator v-if="marcadorActualEnTiempoReal.ocupaciones?.length" />

          <!-- 6. INTEGRANTES -->
          <q-card-section class="q-pa-md">
            <div class="text-subtitle1 text-weight-medium q-mb-md flex items-center">
              <q-icon name="people" class="q-mr-xs" />
              Integrantes
              <q-chip v-if="marcadorActualEnTiempoReal.integrantes?.length"
                :label="marcadorActualEnTiempoReal.integrantes.length" color="blue" text-color="white" size="sm"
                class="q-ml-sm" />
            </div>
            <div v-if="marcadorActualEnTiempoReal.integrantes?.length">
              <div v-for="(
integrante, index
                ) in marcadorActualEnTiempoReal.integrantes" :key="index"
                class="row items-center q-py-xs q-mb-xs rounded-borders q-pa-sm"
                :class="$q.dark.isActive ? 'bg-grey-9' : 'bg-grey-1'">
                <q-avatar size="28px" class="q-mr-sm" color="blue-5" text-color="white">
                  {{ integrante.nombre.charAt(0) }}
                </q-avatar>
                <div class="col">
                  <div class="text-body2 text-weight-medium">
                    {{ integrante.nombre }} {{ integrante.apellido }}
                  </div>
                  <div class="text-caption text-grey">
                    {{ integrante.edad }} años • {{ integrante.vinculo }} • DNI:
                    {{ integrante.dni }}
                  </div>
                  <!-- Salud del integrante -->
                  <div v-if="integrante.salud?.length" class="q-mt-xs">
                    <div v-for="(saludItem, sIndex) in integrante.salud" :key="sIndex" class="text-caption">
                      <q-badge v-if="saludItem.cud" color="purple" text-color="white" class="q-mr-xs">CUD</q-badge>
                      <q-badge v-if="saludItem.obra_social" color="green" text-color="white" class="q-mr-xs">Obra
                        Social</q-badge>
                      <span v-if="saludItem.problema_salud" class="text-red">{{
                        saludItem.problema_salud
                      }}</span>
                    </div>
                  </div>
                  <!-- Ocupaciones del integrante -->
                  <div v-if="integrante.ocupaciones?.length" class="q-mt-xs">
                    <div class="text-caption text-grey-7 q-mb-xs">
                      <q-icon name="work" size="xs" class="q-mr-xs" />
                      Ocupaciones:
                    </div>
                    <div v-for="(ocupacion, oIndex) in integrante.ocupaciones" :key="oIndex"
                      class="text-caption q-mb-xs">
                      <div class="row items-center q-gutter-xs">
                        <q-badge color="orange" text-color="white" class="q-mr-xs">
                          {{ ocupacion.tipo_principal }}
                        </q-badge>
                        <q-badge v-if="ocupacion.tipo_1" color="orange-3" text-color="dark" class="q-mr-xs">
                          {{ ocupacion.tipo_1 }}
                        </q-badge>
                        <q-badge v-if="ocupacion.tipo_2" color="orange-2" text-color="dark" class="q-mr-xs">
                          {{ ocupacion.tipo_2 }}
                        </q-badge>
                        <span v-if="ocupacion.ingresos" class="text-green text-weight-medium">
                          Ingresos: ${{ ocupacion.ingresos.toLocaleString() }}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div v-else class="text-caption text-grey">Sin integrantes</div>
          </q-card-section>

          <q-separator />

          <!-- 7. SERVICIOS -->
          <q-card-section v-if="marcadorActualEnTiempoReal.servicios?.length" class="q-pa-md">
            <div class="text-subtitle1 text-weight-medium q-mb-md flex items-center">
              <q-icon name="electrical_services" class="q-mr-xs" />
              Servicios
              <q-chip :label="marcadorActualEnTiempoReal.servicios.length" color="indigo" text-color="white" size="sm"
                class="q-ml-sm" />
            </div>
            <div class="row q-col-gutter-sm">
              <div v-for="(
servicio, index
                ) in marcadorActualEnTiempoReal.servicios" :key="index" class="col-6">
                <q-chip :color="'primary'" text-color="white" size="sm" class="full-width">
                  <q-icon :name="'check_circle'" class="q-mr-xs" />
                  {{ servicio.nombre }}
                </q-chip>
                <span v-if="servicio.opcion_servicio" class="q-ml-xs text-caption text-bold">
                  ({{ servicio.opcion_servicio }})
                </span>
              </div>
            </div>
          </q-card-section>

          <q-separator v-if="marcadorActualEnTiempoReal.servicios?.length" />

          <!-- 8. PROGRAMAS -->
          <q-card-section class="q-pa-md">
            <div class="text-subtitle1 text-weight-medium q-mb-md flex items-center">
              <q-icon name="assignment" class="q-mr-xs" />
              Programas
              <q-chip v-if="programasFiltradosPorMes.length" :label="programasFiltradosPorMes.length" color="primary"
                text-color="white" size="sm" class="q-ml-sm" />
            </div>

            <div class="q-mb-md">
              <q-select v-model="filtroMes" :options="opcionesMeses" label="Filtrar por Mes" clearable dense outlined />
            </div>

            <div v-if="programasFiltradosPorMes.length">
              <div v-for="(programa, index) in programasFiltradosPorMes" :key="index"
                class="text-body2 q-mb-xs q-pa-sm rounded-borders"
                :class="$q.dark.isActive ? 'bg-green-9' : 'bg-green-1'">
                <div class="row items-center">
                  <div class="col">
                    <div class="text-weight-medium">
                      {{ programa.tipo }}
                    </div>
                    <div class="text-caption">
                      {{ programa.ayuda }}
                    </div>
                    <div v-if="programa.detalle" class="text-caption text-grey q-mt-xs">
                      Detalle: {{ programa.detalle }}
                    </div>
                    <div class="text-caption q-mt-xs">
                      <span v-if="programa.mes" class="q-mr-md">
                        <q-icon name="event" size="xs" />
                        Mes: {{ programa.mes }}
                      </span>
                      <span v-if="programa.cantidad">
                        <q-icon name="format_list_numbered" size="xs" />
                        Cantidad: {{ programa.cantidad }}
                      </span>
                    </div>
                    <div v-if="programa.notas" class="text-caption text-grey q-mt-xs">
                      <q-icon name="note" size="xs" class="q-mr-xs" />
                      {{ programa.notas }}
                    </div>
                    <q-badge v-if="programa.fechaInicio" color="green" class="q-mt-xs" text-color="white">
                      Desde:
                      {{ new Date(programa.fechaInicio).toLocaleDateString() }}
                    </q-badge>
                  </div>
                </div>
              </div>
              <q-separator class="q-my-md" />
              <div class="text-subtitle1 text-weight-bold text-right">
                Total de Cantidad: {{ totalCantidadPorMes }}
              </div>
            </div>
            <div v-else class="text-caption text-grey">Ninguno</div>

            <div class="q-mt-sm">
              <q-btn label="Historial de Programas" color="primary" flat @click="mostrarModalHistorial = true"
                :badge="programasInactivosDirectos.length || undefined" />
            </div>
          </q-card-section>

          <!-- Notas (al final si existen) -->
          <div v-if="marcadorActualEnTiempoReal.notas">
            <q-separator />
            <q-card-section class="q-pa-md">
              <div class="text-subtitle1 text-weight-medium q-mb-md flex items-center">
                <q-icon name="note" class="q-mr-xs" />
                Observaciones
              </div>
              <div class="text-body2 q-pa-sm rounded-borders" :class="$q.dark.isActive ? 'bg-grey-8' : 'bg-grey-2'">
                {{ marcadorActualEnTiempoReal.notas }}
              </div>
            </q-card-section>
          </div>

        <template #acciones-adicionales>
          <HistorialMarcador :key="marcadorActualEnTiempoReal.id" :idMarcador="marcadorActualEnTiempoReal.id"
            :marcador="marcadorActualEnTiempoReal" />
          <HistorialAnual :key="'anual-' + marcadorActualEnTiempoReal.id" :idMarcador="marcadorActualEnTiempoReal.id"
            :marcador="marcadorActualEnTiempoReal" />
        </template>
      </FichaMarcador>
    </q-dialog>

    <!-- Modal historial - DIRECTAMENTE DEL STORE -->
    <q-dialog v-model="mostrarModalHistorial">
      <q-card style="min-width: 350px; max-width: 550px">
        <q-card-section>
          <div class="text-h6">
            Historial de Programas
            <q-chip v-if="programasInactivosDirectos.length" :label="programasInactivosDirectos.length" color="grey"
              text-color="white" size="sm" class="q-ml-sm" />
          </div>
        </q-card-section>

        <q-separator />

        <q-card-section :key="`historial-${dniMarcadorSeleccionado}-${lastUpdateTimestamp}`">
          <div v-if="programasInactivosDirectos.length">
            <div v-for="(programa, index) in programasInactivosDirectos"
              :key="`inactivo-${programa.tipo}-${programa.estado}-${index}-${lastUpdateTimestamp}`" class="q-mb-sm">
              <div class="row items-center q-gutter-sm">
                <q-badge :color="colorPorEstado(programa.estado)" class="q-mr-sm">
                  {{ programa.estado.toUpperCase() }}
                </q-badge>
                <div class="col text-body2">
                  <div>• {{ programa.tipo }}: {{ programa.ayuda }}</div>
                  <div class="text-caption text-grey">
                    Inicio:
                    {{
                      programa.fechaInicio
                        ? new Date(programa.fechaInicio).toLocaleDateString()
                        : 'N/A'
                    }}
                    <br />
                    Fin:
                    {{
                      programa.fechaFin
                        ? new Date(programa.fechaFin).toLocaleDateString()
                        : 'N/A'
                    }}
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div v-else class="text-caption text-grey">
            No hay programas inactivos.
          </div>
        </q-card-section>

        <q-separator />

        <q-card-actions align="right">
          <q-btn flat label="Cerrar" color="primary" v-close-popup />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup lang="ts">
import { useGisStore } from 'src/stores/gisStore';
import FichaMarcador from 'src/components/FichaMarcador.vue';
import HistorialMarcador from 'src/components/HistorialMarcador.vue';
import HistorialAnual from 'src/components/HistorialAnual.vue';
import type { Marcador as MarcadorGIS } from 'src/stores/gisStore';
import { useRouter } from 'vue-router';
import { useQuasar } from 'quasar';
import {
  onMounted,
  computed,
  ref,
  watch,
  nextTick,
  onBeforeUnmount,
} from 'vue';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

type PaginacionMarcadores = {
  page: number;
  rowsPerPage: number;
  sortBy: string | null;
  descending: boolean;
};

type VistaMarcadores = {
  filtro: string;
  filtroPrograma: string;
  filtroIntegrante: string;
  paginacion: PaginacionMarcadores;
};

const router = useRouter();
const historial = router.options.history;
const vistaGuardada = historial.state.vistaMarcadores as VistaMarcadores | undefined;
const gisStore = useGisStore();
const estiloPagina = (offset: number) => ({
  '--marcadores-offset': offset + 'px',
});
const espacioTabla = ref<HTMLElement | null>(null);
const paginacion = ref<PaginacionMarcadores>({
  ...(vistaGuardada?.paginacion ?? {
    page: 1,
    rowsPerPage: 1,
    sortBy: null,
    descending: false,
  }),
});
let observadorTabla: ResizeObserver | undefined;
const loading = ref(gisStore.anioMarcadores !== null);
const refreshing = ref(false);
const filtro = ref(vistaGuardada?.filtro ?? '');
const filtroPrograma = ref(vistaGuardada?.filtroPrograma ?? '');
const $q = useQuasar();
const mostrarModal = ref(false);
const mostrarModalHistorial = ref(false);
const filtroIntegrante = ref(vistaGuardada?.filtroIntegrante ?? '');
// SOLO guardamos el DNI del marcador seleccionado
const dniMarcadorSeleccionado = ref<string>('');
const anioActual = new Date().getFullYear();
const anioFicha = ref(anioActual);
const aniosArchivados = ref<number[]>([]);
const fichaAnual = ref<MarcadorGIS | null>(null);
const cargandoFichaAnual = ref(false);
let cargaAnual: AbortController | undefined;

// Timestamp para forzar actualizaciones
const lastUpdateTimestamp = ref(Date.now());

// Intervalo para refrescar automáticamente
let cargaMarcadores: AbortController | undefined;

interface Integrante {
  nombre: string;
  apellido: string;
  edad: number;
  dni: string;
}

interface Programa {
  tipo: string;
  ayuda: string;
  estado: string;
  cantidad?: number;
  mes?: string;
  detalle?: string;
  fechaInicio?: string;
  fechaFin?: string;
}

interface Marcador {
  nombre: string;
  apellido: string;
  direccion: string;
  telefono: string;
  dni: string;
  notas?: string;
  ayudas?: string[] | string;
  icono?: string;
  latitud?: number;
  longitud?: number;
  integrantes?: Integrante[];
  programas?: Programa[];
  [key: string]: any;
}

const rol = ref(localStorage.getItem('rol') || 'visor');

// ✅ NUEVO: Referencia para el filtro por mes
const filtroMes = ref<string | null>(null);

// ✅ NUEVO: Opciones de meses
const opcionesMeses = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

// ✅ NUEVO: Propiedad computada para filtrar programas por mes y estado
const programasFiltradosPorMes = computed(() => {
  if (!marcadorActualEnTiempoReal.value?.programas) {
    return [];
  }
  const programas = marcadorActualEnTiempoReal.value.programas.filter(p => p.estado === 'activo');
  if (filtroMes.value) {
    return programas.filter(p => p.mes === filtroMes.value);
  }
  return programas;
});

// ✅ NUEVO: Propiedad computada para calcular la cantidad total del mes filtrado
const totalCantidadPorMes = computed(() => {
  if (!programasFiltradosPorMes.value) {
    return 0;
  }
  return programasFiltradosPorMes.value.reduce((total, programa) => {
    return total + (programa.cantidad || 0);
  }, 0);
});

// Computed para verificar si hay filtros activos
const hayFiltrosActivos = computed(() => {
  return !!(filtro.value || filtroPrograma.value || filtroIntegrante.value);
});

// Función para obtener programas activos de un marcador
function getProgramasActivos(marcador: Marcador): Programa[] {
  if (!marcador.programas || !Array.isArray(marcador.programas)) {
    return [];
  }
  return marcador.programas.filter(
    (programa: Programa) => programa.estado === 'activo'
  );
}

// COMPUTED QUE SIEMPRE BUSCA EN EL STORE EN TIEMPO REAL
const marcadorVivo = computed(() => {
  if (!dniMarcadorSeleccionado.value) return null;

  // Agregamos esto para forzar la reactividad:
  lastUpdateTimestamp.value;

  const marcadorEncontrado = gisStore.marcadores.find(
    (marcador) => marcador.dni === dniMarcadorSeleccionado.value
  );

  if (!marcadorEncontrado) return null;

  const marcadorLimpio = limpiarObjeto(marcadorEncontrado);
  return {
    nombre: marcadorLimpio.nombre || '',
    apellido: marcadorLimpio.apellido || '',
    direccion: marcadorLimpio.direccion || '',
    telefono: marcadorLimpio.telefono || '',
    dni: marcadorLimpio.dni || '',
    notas: marcadorLimpio.notas || '',
    ayudas: marcadorLimpio.ayudas || '',
    icono: marcadorLimpio.icono || '',
    latitud: marcadorLimpio.latitud || 0,
    longitud: marcadorLimpio.longitud || 0,
    integrantes: marcadorLimpio.integrantes || [],
    programas: marcadorLimpio.programas || [],
    ...marcadorLimpio,
  };
});

const marcadorActualEnTiempoReal = computed(() => fichaAnual.value ?? marcadorVivo.value);
const opcionesAnioFicha = computed(() =>
  [...new Set<number>([anioActual, ...aniosArchivados.value])]
    .sort((a, b) => b - a)
    .map((anio) => ({ label: anio === anioActual ? `${anio} (actual)` : String(anio), value: anio }))
);

watch(() => marcadorVivo.value?.id, async (id, _anterior, onCleanup) => {
  cargaAnual?.abort();
  fichaAnual.value = null;
  anioFicha.value = anioActual;
  aniosArchivados.value = [];
  filtroMes.value = null;
  cargandoFichaAnual.value = false;
  if (!id) return;

  const carga = new AbortController();
  onCleanup(() => carga.abort());
  const anios = await gisStore.cargarAniosDisponibles(id, carga.signal);
  if (!carga.signal.aborted) aniosArchivados.value = anios;
});

async function cambiarAnioFicha(anio: number) {
  const marcador = marcadorVivo.value;
  if (!marcador?.id || anio === anioFicha.value) return;
  const { id, fechaCreacion } = marcador;
  cargaAnual?.abort();
  filtroMes.value = null;
  if (anio === anioActual) {
    fichaAnual.value = null;
    anioFicha.value = anioActual;
    cargandoFichaAnual.value = false;
    return;
  }

  const carga = new AbortController();
  cargaAnual = carga;
  cargandoFichaAnual.value = true;
  try {
    const datos = await gisStore.cargarDatosAnuales(id, anio, carga.signal);
    if (!carga.signal.aborted) {
      fichaAnual.value = {
        ...datos.marcador,
        id,
        fechaCreacion: datos.marcador.fechaCreacion ?? fechaCreacion,
        esDatoVivo: datos.esDatoVivo,
        anio_dato: datos.anio,
      };
      anioFicha.value = anio;
    }
  } catch (error) {
    if (!carga.signal.aborted) console.error('Error al consultar el año del informe:', error);
  } finally {
    if (cargaAnual === carga) cargandoFichaAnual.value = false;
  }
}

// COMPUTED PARA PROGRAMAS QUE SE ACTUALIZAN EN TIEMPO REAL
const programasActivosDirectos = computed(() => {
  if (!marcadorActualEnTiempoReal.value?.programas) return [];
  return marcadorActualEnTiempoReal.value.programas.filter(
    (p: Programa) => p.estado === 'activo'
  );
});

const programasInactivosDirectos = computed(() => {
  if (!marcadorActualEnTiempoReal.value?.programas) return [];
  return marcadorActualEnTiempoReal.value.programas
    .filter((p: Programa) => p.estado !== 'activo')
    .sort((a, b) => {
      const fechaA = a.fechaInicio ? new Date(a.fechaInicio).getTime() : 0;
      const fechaB = b.fechaInicio ? new Date(b.fechaInicio).getTime() : 0;
      return fechaB - fechaA;
    });
});

const permisos = computed(() => {
  return {
    puedeCrear:
      rol.value === 'superadmin' ||
      rol.value === 'admin' ||
      rol.value === 'user',
    puedeEditar:
      rol.value === 'superadmin' ||
      rol.value === 'admin' ||
      rol.value === 'user',
    puedeEliminar: rol.value === 'superadmin' || rol.value === 'admin',
    soloLectura: rol.value === 'visor',
  };
});

// Watcher para detectar cambios en el store y actualizar timestamp
watch(
  () => gisStore.marcadores,
  () => {
    lastUpdateTimestamp.value = Date.now();
  },
  { deep: true, flush: 'sync' }
);

// Watcher específico para cuando se abre el modal
watch(mostrarModal, (newVal) => {
  if (newVal && dniMarcadorSeleccionado.value) {
    // Forzar actualización cuando se abre el modal
    nextTick(() => {
      lastUpdateTimestamp.value = Date.now();
    });
  }
});

function colorPorEstado(estado: string): string {
  switch (estado) {
    case 'finalizado':
      return 'red';
    case 'inactivo':
      return 'grey';
    case 'suspendido':
      return 'orange';
    default:
      return 'blue';
  }
}

function abrirHistorialProgramas() {
  mostrarModalHistorial.value = true;
}

// Función para refrescar datos manualmente
async function refrescarDatos() {
  try {
    refreshing.value = true;
    cargaMarcadores?.abort();
    cargaMarcadores = new AbortController();
    await gisStore.cargarMarcadores(null, cargaMarcadores.signal);
  } catch (error) {
    console.error('Error refrescando datos:', error);
  } finally {
    refreshing.value = false;
  }
}

// NUEVO: Computed para opciones de programas activos únicamente
const opcionesProgramasActivos = computed(() => {
  const tiposActivos = new Set<string>();
  marcadoresLimpios.value.forEach((marcador) => {
    if (marcador.programas && Array.isArray(marcador.programas)) {
      marcador.programas
        .filter((programa: Programa) => programa.estado === 'activo') // Solo programas activos
        .forEach((programa: Programa) => {
          if (programa.tipo) {
            tiposActivos.add(programa.tipo);
          }
        });
    }
  });
  return Array.from(tiposActivos)
    .sort()
    .map((tipo) => ({
      label: tipo,
      value: tipo,
    }));
});

function limpiarObjeto(obj: any): any {
  if (obj === null || typeof obj !== 'object') {
    return obj;
  }
  if (Array.isArray(obj)) {
    return obj.map((item) => limpiarObjeto(item));
  }
  const objetoLimpio: any = {};
  for (const [key, value] of Object.entries(obj)) {
    if (typeof key === 'symbol' || key.startsWith('_')) {
      continue;
    }
    if (typeof value === 'object' && value !== null) {
      if (value.constructor === Object || Array.isArray(value)) {
        objetoLimpio[key] = limpiarObjeto(value);
      } else {
        objetoLimpio[key] = String(value);
      }
    } else {
      objetoLimpio[key] = value;
    }
  }
  return objetoLimpio;
}

// MODIFICADO: Filtro mejorado que incluye integrantes y búsqueda combinada
const marcadoresFiltrados = computed(() => {
  let marcadores = marcadoresLimpios.value;

  // Filtro por marcador (campos principales)
  if (filtro.value?.trim()) {
    const busqueda = filtro.value.toLowerCase().trim();
    marcadores = marcadores.filter((marcador) => {
      // Búsqueda combinada de nombre y apellido
      const nombreCompleto = `${marcador.nombre || ''} ${marcador.apellido || ''
        }`.toLowerCase();
      const apellidoNombre = `${marcador.apellido || ''} ${marcador.nombre || ''
        }`.toLowerCase();

      // Verificar si la búsqueda coincide con nombre completo en cualquier orden
      if (
        nombreCompleto.includes(busqueda) ||
        apellidoNombre.includes(busqueda)
      ) {
        return true;
      }

      // Búsqueda por palabras separadas (para buscar "Juan Pérez" o "Pérez Juan")
      const palabrasBusqueda = busqueda.split(/\s+/);
      if (palabrasBusqueda.length > 1) {
        const nombre = (marcador.nombre || '').toLowerCase();
        const apellido = (marcador.apellido || '').toLowerCase();

        // Verificar si todas las palabras están presentes en nombre o apellido
        const todasLasPalabrasPresentes = palabrasBusqueda.every(
          (palabra) => nombre.includes(palabra) || apellido.includes(palabra)
        );

        if (todasLasPalabrasPresentes) {
          return true;
        }
      }

      // Búsqueda en otros campos como antes
      const otrosCampos = [
        marcador.direccion,
        marcador.telefono,
        marcador.dni,
        marcador.notas,
        marcador.ayudas,
      ];

      return otrosCampos.some((campo) => {
        if (campo === null || campo === undefined) return false;
        return String(campo).toLowerCase().includes(busqueda);
      });
    });
  }

  // Filtro por integrantes (nombre o DNI) - TAMBIÉN MEJORADO
  if (filtroIntegrante.value?.trim()) {
    const busquedaIntegrante = filtroIntegrante.value.toLowerCase().trim();
    marcadores = marcadores.filter((marcador) => {
      if (!marcador.integrantes || !Array.isArray(marcador.integrantes)) {
        return false;
      }
      return marcador.integrantes.some((integrante: Integrante) => {
        // Búsqueda combinada para integrantes también
        const nombreCompletoIntegrante = `${integrante.nombre || ''} ${integrante.apellido || ''
          }`.toLowerCase();
        const apellidoNombreIntegrante = `${integrante.apellido || ''} ${integrante.nombre || ''
          }`.toLowerCase();

        if (
          nombreCompletoIntegrante.includes(busquedaIntegrante) ||
          apellidoNombreIntegrante.includes(busquedaIntegrante)
        ) {
          return true;
        }

        // Búsqueda por palabras separadas para integrantes
        const palabrasBusquedaIntegrante = busquedaIntegrante.split(/\s+/);
        if (palabrasBusquedaIntegrante.length > 1) {
          const nombreIntegrante = (integrante.nombre || '').toLowerCase();
          const apellidoIntegrante = (integrante.apellido || '').toLowerCase();

          const todasLasPalabrasPresentesIntegrante =
            palabrasBusquedaIntegrante.every(
              (palabra) =>
                nombreIntegrante.includes(palabra) ||
                apellidoIntegrante.includes(palabra)
            );

          if (todasLasPalabrasPresentesIntegrante) {
            return true;
          }
        }

        // Búsqueda en DNI
        const dni = integrante.dni;
        if (dni && String(dni).toLowerCase().includes(busquedaIntegrante)) {
          return true;
        }

        return false;
      });
    });
  }

  // Filtrar por programas activos
  if (filtroPrograma.value) {
    marcadores = marcadores.filter((marcador) => {
      if (!marcador.programas || !Array.isArray(marcador.programas)) {
        return false;
      }
      return marcador.programas.some(
        (programa: Programa) =>
          programa.tipo === filtroPrograma.value && programa.estado === 'activo'
      );
    });
  }

  return marcadores;
});

const marcadoresLimpios = computed(() => {
  if (gisStore.anioMarcadores !== null) {
    return [];
  }
  return gisStore.marcadores.map((marcador) => {
    const marcadorLimpio = limpiarObjeto(marcador);
    return {
      nombre: marcadorLimpio.nombre || '',
      apellido: marcadorLimpio.apellido || '',
      direccion: marcadorLimpio.direccion || '',
      telefono: marcadorLimpio.telefono || '',
      dni: marcadorLimpio.dni || '',
      notas: marcadorLimpio.notas || '',
      ayudas: marcadorLimpio.ayudas || '',
      icono: marcadorLimpio.icono || '',
      latitud: marcadorLimpio.latitud || 0,
      longitud: marcadorLimpio.longitud || 0,
      integrantes: marcadorLimpio.integrantes || [],
      programas: marcadorLimpio.programas || [],
      ...marcadorLimpio,
    };
  });
});

// MODIFICADO: Columnas actualizadas con integrantes y programas
const columnsQuasar = [
  {
    name: 'nombre',
    label: 'Nombre',
    field: 'nombre',
    align: 'left' as const,
    sortable: true,
  },
  {
    name: 'apellido',
    label: 'Apellido',
    field: 'apellido',
    align: 'left' as const,
    sortable: true,
  },
  {
    name: 'direccion',
    label: 'Dirección',
    field: 'direccion',
    align: 'left' as const,
    sortable: true,
  },
  {
    name: 'telefono',
    label: 'Teléfono',
    field: 'telefono',
    align: 'left' as const,
    sortable: true,
  },
  {
    name: 'dni',
    label: 'DNI',
    field: 'dni',
    align: 'left' as const,
    sortable: true,
  },
  {
    name: 'integrantes',
    label: 'Integrantes',
    field: 'integrantes',
    align: 'left' as const,
    sortable: false,
  },
  {
    name: 'programas',
    label: 'Programas Activos',
    field: 'programas',
    align: 'left' as const,
    sortable: false,
  },
  {
    name: 'icono',
    label: 'Ícono',
    field: 'icono',
    align: 'center' as const,
    headerStyle: 'width: 62px',
  },
  {
    name: 'acciones',
    label: 'Acciones',
    field: '',
    align: 'center' as const,
    sortable: false,
    headerStyle: 'width: 68px',
  },
];

const columnasVisibles = computed(() =>
  $q.screen.lt.md ? ['nombre', 'apellido', 'dni', 'acciones'] : undefined
);

function guardarVistaMarcadores() {
  const vistaMarcadores: VistaMarcadores = {
    filtro: filtro.value ?? '',
    filtroPrograma: filtroPrograma.value ?? '',
    filtroIntegrante: filtroIntegrante.value ?? '',
    paginacion: { ...paginacion.value },
  };
  historial.replace(router.currentRoute.value.fullPath, { vistaMarcadores });
}

function verMarcadorEnMapa() {
  const marcador = marcadorVivo.value;
  if (!marcador?.id) return;
  const activoEsteAnio = marcador.anios?.length
    ? marcador.anios.includes(anioActual)
    : new Date(marcador.fechaCreacion).getFullYear() === anioActual;
  const query = {
    ver: String(marcador.id),
    ...(anioFicha.value !== anioActual
      ? { anio: String(anioFicha.value) }
      : !activoEsteAnio && { anio: 'todos' }),
  };
  guardarVistaMarcadores();
  cerrarModal();
  void router.push({ path: '/home', query });
}

// La edición usa el formulario del mapa
function editarMarcador() {
  const id = marcadorVivo.value?.id;
  if (!id || anioFicha.value !== anioActual) return;

  guardarVistaMarcadores();
  cerrarModal();
  void router.push({
    path: '/home',
    query: { editar: String(id) },
    state: { edicionDesdeTabla: true },
  });
}

function eliminarMarcador() {
  const marcador = marcadorVivo.value;
  if (!marcador?.id || anioFicha.value !== anioActual) return;
  const { id, nombre, apellido } = marcador;

  $q.dialog({
    title: 'Confirmar eliminación',
    message: `¿Eliminar el marcador de ${nombre} ${apellido}? No se puede deshacer.`,
    cancel: { flat: true, label: 'Cancelar' },
    ok: { color: 'negative', label: 'Eliminar' },
    persistent: true,
  }).onOk(async () => {
    try {
      await gisStore.eliminarMarcador(id);
      cerrarModal();
      $q.notify({ type: 'positive', message: 'Marcador eliminado correctamente' });
    } catch {
      $q.notify({ type: 'negative', message: 'No se pudo eliminar el marcador' });
    }
  });
}

// SIMPLIFICAMOS: solo guardamos el DNI
function abrirModalInfo(evt: any, row: any) {
  const marcador = row || evt?.row;
  if (marcador && marcador.dni) {
    dniMarcadorSeleccionado.value = marcador.dni;
    mostrarModal.value = true;
    // Forzar actualización inmediata
    nextTick(() => {
      lastUpdateTimestamp.value = Date.now();
    });
  }
}

function cerrarModal() {
  cargaAnual?.abort();
  mostrarModal.value = false;
  dniMarcadorSeleccionado.value = '';
}

// Función mejorada para generar PDF con diseño de tarjetas/cuadros
async function generarPDF() {
  // CAMBIO PRINCIPAL: Usar marcadorActualEnTiempoReal en lugar de gisStore.marcadorSeleccionado
  if (!marcadorActualEnTiempoReal.value) {
    alert('No hay ningún marcador seleccionado');
    return;
  }

  try {
    // Verificar si jsPDF está disponible
    if (typeof jsPDF === 'undefined') {
      console.error('jsPDF no está disponible');
      alert(
        'Error: La librería jsPDF no está cargada. Verifique la conexión a internet.'
      );
      return;
    }

    // CAMBIO: Usar el marcador del computed que se actualiza en tiempo real
    const marcador = marcadorActualEnTiempoReal.value;
    const doc = new jsPDF('p', 'mm', 'a4');

    // ===== CONFIGURACIÓN OPTIMIZADA =====
    const CONFIG = {
      margins: { top: 12, right: 12, bottom: 15, left: 12 },
      pageWidth: doc.internal.pageSize.width,
      pageHeight: doc.internal.pageSize.height,
      colors: {
        primary: [25, 118, 210],
        success: [76, 175, 80],
        error: [244, 67, 54],
        warning: [255, 152, 0],
        info: [33, 150, 243],
        text: [33, 33, 33],
        textSecondary: [117, 117, 117],
        light: [248, 249, 250],
        cardBg: [250, 250, 250],
        cardBorder: [220, 220, 220],
      },
      fonts: {
        title: { size: 14, style: 'bold' },
        cardTitle: { size: 9, style: 'bold' },
        cardLabel: { size: 7, style: 'bold' },
        cardValue: { size: 7, style: 'normal' },
        small: { size: 6, style: 'normal' },
        tiny: { size: 5, style: 'normal' },
      },
      card: {
        padding: 3,
        margin: 2,
        cornerRadius: 1,
        headerHeight: 8,
        minHeight: 15,
      },
    };

    let yPos = CONFIG.margins.top;
    const contentWidth =
      CONFIG.pageWidth - CONFIG.margins.left - CONFIG.margins.right;

    // ===== FUNCIONES HELPER MEJORADAS =====

    // Función para limpiar caracteres especiales
    function cleanText(text, preserveSpaces = true) {
      if (!text || typeof text !== 'string') return '';

      let cleaned = text
        .replace(/%ª/g, '')
        .replace(/%Ï/g, '')
        .replace(/%[a-zA-Z]/g, '')
        .replace(/[^\w\s\-.,;:()\[\]\/]/g, '')
        .trim();

      if (preserveSpaces) {
        cleaned = cleaned.replace(/\s+/g, ' ');
      }

      return cleaned;
    }

    function getSafeValue(value, defaultValue = 'N/A') {
      if (value === null || value === undefined || value === '') {
        return defaultValue;
      }

      const cleanedValue = cleanText(String(value));
      return cleanedValue || defaultValue;
    }

    function setColor(colorArray) {
      doc.setTextColor(colorArray[0], colorArray[1], colorArray[2]);
    }

    function setFont(fontConfig) {
      doc.setFontSize(fontConfig.size);
      doc.setFont('helvetica', fontConfig.style);
    }

    function checkPageBreak(requiredSpace = 15) {
      if (yPos > CONFIG.pageHeight - CONFIG.margins.bottom - requiredSpace) {
        doc.addPage();
        yPos = CONFIG.margins.top + 5;
        return true;
      }
      return false;
    }

    // ===== FUNCIONES PARA TARJETAS =====

    // Crear tarjeta básica
    function createCard(
      x,
      y,
      width,
      height,
      title,
      color = CONFIG.colors.primary
    ) {
      // Fondo de la tarjeta
      doc.setFillColor(
        CONFIG.colors.cardBg[0],
        CONFIG.colors.cardBg[1],
        CONFIG.colors.cardBg[2]
      );
      doc.rect(x, y, width, height, 'F');

      // Borde de la tarjeta
      doc.setDrawColor(
        CONFIG.colors.cardBorder[0],
        CONFIG.colors.cardBorder[1],
        CONFIG.colors.cardBorder[2]
      );
      doc.setLineWidth(0.3);
      doc.rect(x, y, width, height, 'S');

      // Header de la tarjeta
      doc.setFillColor(color[0], color[1], color[2]);
      doc.rect(x, y, width, CONFIG.card.headerHeight, 'F');

      // Título de la tarjeta
      setFont(CONFIG.fonts.cardTitle);
      doc.setTextColor(255, 255, 255);
      doc.text(cleanText(title).toUpperCase(), x + CONFIG.card.padding, y + 5);

      return {
        contentX: x + CONFIG.card.padding,
        contentY: y + CONFIG.card.headerHeight + CONFIG.card.padding,
        contentWidth: width - CONFIG.card.padding * 2,
        contentHeight:
          height - CONFIG.card.headerHeight - CONFIG.card.padding * 2,
      };
    }

    // Agregar campo en tarjeta
    function addCardField(label, value, x, y, maxWidth) {
      const cleanLabel = getSafeValue(label);
      const cleanValue = getSafeValue(value);

      if (cleanValue === 'N/A') return y;

      // Label
      setFont(CONFIG.fonts.cardLabel);
      setColor(CONFIG.colors.textSecondary);
      doc.text(`${cleanLabel}:`, x, y);

      // Value
      setFont(CONFIG.fonts.cardValue);
      setColor(CONFIG.colors.text);

      const valueLines = doc.splitTextToSize(cleanValue, maxWidth - 5);
      valueLines.forEach((line, index) => {
        doc.text(line, x, y + 3 + index * 3);
      });

      return y + 3 + valueLines.length * 3 + 1;
    }

    // Agregar lista en tarjeta
    function addCardList(items, x, y, maxWidth, columns = 1) {
      const cleanItems = items
        .filter((item) => item && item.toString().trim())
        .map((item) => getSafeValue(item))
        .filter((item) => item !== 'N/A');

      if (cleanItems.length === 0) return y;

      const columnWidth = maxWidth / columns;
      let currentColumn = 0;
      let currentY = y;
      let maxY = y;

      setFont(CONFIG.fonts.cardValue);
      setColor(CONFIG.colors.text);

      cleanItems.forEach((item, index) => {
        const itemX = x + currentColumn * columnWidth;

        // Bullet
        doc.text('•', itemX, currentY);

        // Texto
        const lines = doc.splitTextToSize(item, columnWidth - 8);
        lines.forEach((line, lineIndex) => {
          doc.text(line, itemX + 4, currentY + lineIndex * 3);
        });

        const itemHeight = lines.length * 3;
        maxY = Math.max(maxY, currentY + itemHeight);

        currentColumn++;
        if (currentColumn >= columns) {
          currentColumn = 0;
          currentY = maxY + 2;
        }
      });

      return Math.max(maxY, currentY) + 2;
    }

    // Calcular altura necesaria para contenido
    function calculateContentHeight(fields) {
      let height = CONFIG.card.headerHeight + CONFIG.card.padding * 2;

      fields.forEach((field) => {
        if (field.value && getSafeValue(field.value) !== 'N/A') {
          height += 8; // Altura base por campo

          // Calcular líneas adicionales si el texto es largo
          const lines = doc.splitTextToSize(getSafeValue(field.value), 60);
          if (lines.length > 1) {
            height += (lines.length - 1) * 3;
          }
        }
      });

      return Math.max(height, CONFIG.card.minHeight);
    }

    // ===== GENERACIÓN DEL DOCUMENTO CON TARJETAS =====

    // Título principal
    doc.setFillColor(
      CONFIG.colors.primary[0],
      CONFIG.colors.primary[1],
      CONFIG.colors.primary[2]
    );
    doc.rect(CONFIG.margins.left - 5, yPos - 3, contentWidth + 10, 20, 'F');

    setFont(CONFIG.fonts.title);
    doc.setTextColor(255, 255, 255);
    const titleText = 'REPORTE DE INFORMACIÓN PERSONAL';
    const titleWidth = doc.getTextWidth(titleText);
    const titleX = (CONFIG.pageWidth - titleWidth) / 2;
    doc.text(titleText, titleX, yPos + 8);

    setFont(CONFIG.fonts.small);
    const subtitleText = `Generado: ${new Date().toLocaleDateString(
      'es-ES'
    )} ${new Date().toLocaleTimeString('es-ES')}`;
    const subtitleWidth = doc.getTextWidth(subtitleText);
    const subtitleX = (CONFIG.pageWidth - subtitleWidth) / 2;
    doc.text(subtitleText, subtitleX, yPos + 14);

    yPos += 25;

    // ===== TARJETAS DE INFORMACIÓN =====

    // 1. INFORMACIÓN BÁSICA
    {
      const baseHeight = CONFIG.card.headerHeight + CONFIG.card.padding * 2;
      const lineHeight = 5;
      const basicHeight = baseHeight + 3 * lineHeight;
      checkPageBreak(basicHeight);
      const basicCard = createCard(
        CONFIG.margins.left,
        yPos,
        contentWidth,
        basicHeight,
        'INFORMACION BASICA',
        CONFIG.colors.primary
      );

      let cardY = basicCard.contentY;
      cardY = addCardField(
        'Nombre Completo',
        `${getSafeValue(marcador.nombre)} ${getSafeValue(marcador.apellido)}`,
        basicCard.contentX,
        cardY,
        basicCard.contentWidth
      );
      cardY = addCardField(
        'DNI',
        marcador.dni,
        basicCard.contentX,
        cardY,
        basicCard.contentWidth
      );
      cardY = addCardField(
        'Domicilio',
        marcador.direccion,
        basicCard.contentX,
        cardY,
        basicCard.contentWidth
      );

      const col2X = basicCard.contentX + basicCard.contentWidth / 2;
      let cardY2 = basicCard.contentY;
      cardY2 = addCardField(
        'Teléfono',
        marcador.telefono,
        col2X,
        cardY2,
        basicCard.contentWidth / 2
      );
      cardY2 = addCardField(
        'Barrio',
        marcador.barrio,
        col2X,
        cardY2,
        basicCard.contentWidth / 2
      );
      cardY2 = addCardField(
        'Tiempo Residencia',
        marcador.tiempo_residencia,
        col2X,
        cardY2,
        basicCard.contentWidth / 2
      );

      yPos += basicHeight + 3;
    }

    // 2. EDUCACION Y SALUD
    {
      const cardWidth = (contentWidth - 5) / 2;

      // Educación
      let estudiosItems =
        marcador.estudios
          ?.map((e) => getSafeValue(e.nivel))
          .filter((e) => e !== 'N/A') || [];
      let alturaEstudios =
        CONFIG.card.headerHeight +
        CONFIG.card.padding * 2 +
        estudiosItems.length * 4;
      if (estudiosItems.length === 0) alturaEstudios += 4;

      checkPageBreak(alturaEstudios);
      const studyCard = createCard(
        CONFIG.margins.left,
        yPos,
        cardWidth,
        alturaEstudios,
        'EDUCACION',
        CONFIG.colors.info
      );
      if (estudiosItems.length > 0) {
        addCardList(
          estudiosItems,
          studyCard.contentX,
          studyCard.contentY,
          studyCard.contentWidth,
          1
        );
      } else {
        setFont(CONFIG.fonts.cardValue);
        setColor(CONFIG.colors.textSecondary);
        doc.text('Sin información', studyCard.contentX, studyCard.contentY);
      }

      // Salud
      let alturaSalud = CONFIG.card.headerHeight + CONFIG.card.padding * 2;
      if (marcador.salud?.length > 0) {
        marcador.salud.forEach((s) => {
          if (getSafeValue(s.problema_salud) !== 'N/A') {
            alturaSalud += 4;
            if (s.cud || s.obra_social) alturaSalud += 3;
          }
        });
        if (alturaSalud === CONFIG.card.headerHeight + CONFIG.card.padding * 2)
          alturaSalud += 4;
      } else {
        alturaSalud += 4;
      }

      const healthCard = createCard(
        CONFIG.margins.left + cardWidth + 5,
        yPos,
        cardWidth,
        alturaSalud,
        'SALUD',
        CONFIG.colors.error
      );
      if (marcador.salud?.length > 0) {
        let healthY = healthCard.contentY;
        let hasValidHealth = false;

        marcador.salud.forEach((saludItem) => {
          const problema = getSafeValue(saludItem.problema_salud);
          if (problema !== 'N/A') {
            hasValidHealth = true;
            setFont(CONFIG.fonts.cardValue);
            setColor(CONFIG.colors.text);
            doc.text(`• ${problema}`, healthCard.contentX, healthY);
            healthY += 4;

            let cobertura = [];
            if (saludItem.cud) cobertura.push('CUD');
            if (saludItem.obra_social) cobertura.push('O.S.');

            if (cobertura.length > 0) {
              setFont(CONFIG.fonts.tiny);
              setColor(CONFIG.colors.textSecondary);
              doc.text(
                `  ${cobertura.join(', ')}`,
                healthCard.contentX,
                healthY
              );
              healthY += 3;
            }
          }
        });

        if (!hasValidHealth) {
          setFont(CONFIG.fonts.cardValue);
          setColor(CONFIG.colors.textSecondary);
          doc.text('Sin información', healthCard.contentX, healthCard.contentY);
        }
      } else {
        setFont(CONFIG.fonts.cardValue);
        setColor(CONFIG.colors.textSecondary);
        doc.text('Sin información', healthCard.contentX, healthCard.contentY);
      }

      yPos += Math.max(alturaEstudios, alturaSalud) + 3;
    }

    {
      let alturaVivienda = CONFIG.card.headerHeight + CONFIG.card.padding * 2;

      if (marcador.viviendas?.length > 0) {
        // Cada vivienda ocupa 2 filas de campos → 2 * altura por vivienda
        alturaVivienda += marcador.viviendas.length * (2 * 6); // 6 es el alto estimado por campo
      } else {
        alturaVivienda += 5;
      }

      checkPageBreak(alturaVivienda);
      const housingCard = createCard(
        CONFIG.margins.left,
        yPos,
        contentWidth,
        alturaVivienda,
        'VIVIENDA',
        CONFIG.colors.warning
      );

      if (marcador.viviendas?.length > 0) {
        let housingY = housingCard.contentY;
        const col1X = housingCard.contentX;
        const col2X = housingCard.contentX + housingCard.contentWidth / 2;
        const colWidth = housingCard.contentWidth / 2;

        marcador.viviendas.forEach((vivienda, index) => {
          // Fila 1
          housingY = addCardField(
            'Tipo',
            getSafeValue(vivienda.tipo),
            col1X,
            housingY,
            colWidth
          );
          housingY = addCardField(
            'Dominio',
            getSafeValue(vivienda.dominio),
            col2X,
            housingY - 6,
            colWidth
          ); // misma fila

          // Fila 2
          housingY = addCardField(
            'Ambientes',
            getSafeValue(vivienda.ambientes),
            col1X,
            housingY,
            colWidth
          );

          const bañoInfo =
            getSafeValue(vivienda.baño) +
            (vivienda.baño_opcion
              ? ` (${getSafeValue(vivienda.baño_opcion)})`
              : '');
          housingY = addCardField(
            'Baño',
            bañoInfo,
            col2X,
            housingY - 6,
            colWidth
          ); // misma fila

          housingY += 2; // espacio entre viviendas
        });
      } else {
        setFont(CONFIG.fonts.cardValue);
        setColor(CONFIG.colors.textSecondary);
        doc.text(
          'Sin información de vivienda',
          housingCard.contentX,
          housingCard.contentY
        );
      }

      yPos += alturaVivienda + 3;
    }

    // 4. OCUPACION
    // 4. TARJETA DE OCUPACIÓN (con altura dinámica)
    if (marcador.ocupaciones && marcador.ocupaciones.length > 0) {
      // Calcular altura necesaria
      const ocupacionesAltura = marcador.ocupaciones.reduce(
        (acc, ocupacion) => {
          let altura = 6; // ocupación + título
          if (ocupacion.tipo_1 || ocupacion.tipo_2) altura += 5;
          if (ocupacion.ingresos) altura += 5;
          return acc + altura + 2; // +2 de espacio extra
        },
        CONFIG.card.headerHeight + CONFIG.card.padding * 2
      );

      checkPageBreak(ocupacionesAltura);
      const jobCard = createCard(
        CONFIG.margins.left,
        yPos,
        contentWidth,
        ocupacionesAltura,
        'OCUPACIÓN',
        CONFIG.colors.success
      );

      let jobY = jobCard.contentY;

      marcador.ocupaciones.forEach((ocupacion, index) => {
        const nombreOcupacion = getSafeValue(
          ocupacion.nombre || ocupacion.tipo_principal
        );
        if (nombreOcupacion !== 'N/A') {
          jobY = addCardField(
            `Ocupación ${index + 1}`,
            nombreOcupacion,
            jobCard.contentX,
            jobY,
            jobCard.contentWidth
          );

          const tipo1 = getSafeValue(ocupacion.tipo_1);
          const tipo2 = getSafeValue(ocupacion.tipo_2);
          if (tipo1 !== 'N/A' || tipo2 !== 'N/A') {
            jobY = addCardField(
              'Tipo',
              `${tipo1} - ${tipo2}`,
              jobCard.contentX + 10,
              jobY,
              jobCard.contentWidth - 10
            );
          }

          if (ocupacion.ingresos && !isNaN(ocupacion.ingresos)) {
            jobY = addCardField(
              'Ingresos',
              `$${ocupacion.ingresos.toLocaleString('es-ES')}`,
              jobCard.contentX + 10,
              jobY,
              jobCard.contentWidth - 10
            );
          }

          jobY += 2; // espacio entre ocupaciones
        }
      });

      yPos += ocupacionesAltura + 3;
    } else {
      checkPageBreak(25);
      const jobCard = createCard(
        CONFIG.margins.left,
        yPos,
        contentWidth,
        22,
        'OCUPACIÓN',
        CONFIG.colors.success
      );
      setFont(CONFIG.fonts.cardValue);
      setColor(CONFIG.colors.textSecondary);
      doc.text(
        'Sin ocupaciones registradas',
        jobCard.contentX,
        jobCard.contentY
      );
      yPos += 25;
    }

    // 5. INTEGRANTES
    // 5. INTEGRANTES
    {
      let alturaIntegrantes =
        CONFIG.card.headerHeight + CONFIG.card.padding * 2;
      if (marcador.integrantes?.length > 0)
        alturaIntegrantes += 10 + marcador.integrantes.length * 4;
      else alturaIntegrantes += 4;

      checkPageBreak(alturaIntegrantes);
      const membersCard = createCard(
        CONFIG.margins.left,
        yPos,
        contentWidth,
        alturaIntegrantes,
        'INTEGRANTES DEL HOGAR',
        CONFIG.colors.success
      );

      if (marcador.integrantes?.length > 0) {
        let membersY = membersCard.contentY;

        const totalIntegrantes = marcador.integrantes.length;
        const edadesValidas = marcador.integrantes
          .filter((i) => i.edad && !isNaN(i.edad))
          .map((i) => parseInt(i.edad));
        const edadPromedio =
          edadesValidas.length > 0
            ? Math.round(
              edadesValidas.reduce((sum, edad) => sum + edad, 0) /
              edadesValidas.length
            )
            : 'N/A';

        membersY = addCardField(
          'Total',
          `${totalIntegrantes} integrantes`,
          membersCard.contentX,
          membersY,
          membersCard.contentWidth / 2
        );
        addCardField(
          'Edad Promedio',
          edadPromedio !== 'N/A' ? `${edadPromedio} años` : 'N/A',
          membersCard.contentX + membersCard.contentWidth / 2,
          membersCard.contentY,
          membersCard.contentWidth / 2
        );

        setFont(CONFIG.fonts.cardLabel);
        setColor(CONFIG.colors.textSecondary);
        doc.text('DETALLE:', membersCard.contentX, membersY + 2);
        membersY += 6;

        marcador.integrantes.forEach((i, index) => {
          const nombre = getSafeValue(i.nombre);
          const apellido = getSafeValue(i.apellido);
          const edad = getSafeValue(i.edad);
          const vinculo = getSafeValue(i.vinculo);

          setFont(CONFIG.fonts.cardValue);
          setColor(CONFIG.colors.text);
          doc.text(
            `${index + 1}. ${nombre} ${apellido} (${edad} años) - ${vinculo}`,
            membersCard.contentX,
            membersY
          );
          membersY += 4;

          // Ocupaciones del integrante
          if (i.ocupaciones && i.ocupaciones.length > 0) {
            i.ocupaciones.forEach((ocup, oidx) => {
              const tipoPrincipal = getSafeValue(ocup.tipo_principal);
              const tipo1 = getSafeValue(ocup.tipo_1);
              const tipo2 = getSafeValue(ocup.tipo_2);
              const ingresos =
                ocup.ingresos && !isNaN(ocup.ingresos)
                  ? `$${ocup.ingresos.toLocaleString('es-ES')}`
                  : '';

              let ocupacionLinea = `   - Ocupación: ${tipoPrincipal}`;
              if (tipo1 !== 'N/A' || tipo2 !== 'N/A') {
                ocupacionLinea += ` (${[tipo1, tipo2]
                  .filter((t) => t && t !== 'N/A')
                  .join(' - ')})`;
              }
              if (ingresos) {
                ocupacionLinea += ` | Ingresos: ${ingresos}`;
              }

              setFont(CONFIG.fonts.small);
              setColor(CONFIG.colors.textSecondary);
              doc.text(ocupacionLinea, membersCard.contentX + 4, membersY);
              membersY += 3;
            });
          }
        });
      } else {
        setFont(CONFIG.fonts.cardValue);
        setColor(CONFIG.colors.textSecondary);
        doc.text(
          'No hay integrantes registrados',
          membersCard.contentX,
          membersCard.contentY
        );
      }

      yPos += alturaIntegrantes + 3;
    }

    {
      const cardWidth = (contentWidth - 5) / 2;

      // ==== Servicios ====
      let conectados =
        marcador.servicios?.filter((s) => s.opcion_servicio === 'Conectado') ||
        [];
      let noConectados =
        marcador.servicios?.filter((s) => s.opcion_servicio !== 'Conectado') ||
        [];
      let serviciosAltura = CONFIG.card.headerHeight + CONFIG.card.padding * 2;

      if (conectados.length > 0) serviciosAltura += 4 + conectados.length * 3;
      if (noConectados.length > 0)
        serviciosAltura += 4 + noConectados.length * 3;
      if (conectados.length === 0 && noConectados.length === 0)
        serviciosAltura += 4;

      checkPageBreak(serviciosAltura);
      const servicesCard = createCard(
        CONFIG.margins.left,
        yPos,
        cardWidth,
        serviciosAltura,
        'SERVICIOS',
        CONFIG.colors.info
      );

      let servicesY = servicesCard.contentY;

      if (conectados.length > 0) {
        setFont(CONFIG.fonts.cardLabel);
        setColor(CONFIG.colors.success);
        // doc.text('✓ CONECTADOS:', servicesCard.contentX, servicesY);
        servicesY += 4;

        conectados.forEach((s) => {
          const nombre = getSafeValue(s.nombre);
          if (nombre !== 'N/A') {
            setFont(CONFIG.fonts.cardValue);
            setColor(CONFIG.colors.text);
            doc.text(`• ${nombre}`, servicesCard.contentX, servicesY);
            servicesY += 3;
          }
        });
      }

      if (noConectados.length > 0) {
        setFont(CONFIG.fonts.cardLabel);
        setColor(CONFIG.colors.error);
        // doc.text('✗ NO CONECTADOS:', servicesCard.contentX, servicesY);
        servicesY += 4;

        noConectados.forEach((s) => {
          const nombre = getSafeValue(s.nombre);
          if (nombre !== 'N/A') {
            setFont(CONFIG.fonts.cardValue);
            setColor(CONFIG.colors.text);
            doc.text(`• ${nombre}`, servicesCard.contentX, servicesY);
            servicesY += 3;
          }
        });
      }

      if (conectados.length === 0 && noConectados.length === 0) {
        setFont(CONFIG.fonts.cardValue);
        setColor(CONFIG.colors.textSecondary);
        doc.text('Sin servicios registrados', servicesCard.contentX, servicesY);
      }

      // ==== Programas ====
      let activos =
        marcador.programas?.filter((p) => p.estado === 'activo') || [];
      let inactivos =
        marcador.programas?.filter((p) => p.estado !== 'activo') || [];
      let programasAltura = CONFIG.card.headerHeight + CONFIG.card.padding * 2;

      if (activos.length > 0) programasAltura += 4 + activos.length * 3;
      if (inactivos.length > 0) programasAltura += 4 + inactivos.length * 3;
      if (activos.length === 0 && inactivos.length === 0) programasAltura += 4;

      const programsCard = createCard(
        CONFIG.margins.left + cardWidth + 5,
        yPos,
        cardWidth,
        programasAltura,
        'PROGRAMAS',
        CONFIG.colors.warning
      );
      let programsY = programsCard.contentY;

      if (activos.length > 0) {
        setFont(CONFIG.fonts.cardLabel);
        setColor(CONFIG.colors.success);
        doc.text('ACTIVOS:', programsCard.contentX, programsY);
        programsY += 4;

        activos.forEach((p) => {
          const tipo = getSafeValue(p.tipo);
          const ayuda = getSafeValue(p.ayuda);
          const mes = getSafeValue(p.mes);
          const cantidad = getSafeValue(p.cantidad);
          if (tipo !== 'N/A' || ayuda !== 'N/A') {
            setFont(CONFIG.fonts.cardValue);
            setColor(CONFIG.colors.text);
            doc.text(`• ${tipo} - ${ayuda}`, programsCard.contentX, programsY);
            programsY += 3;
            // Add mes and cantidad
            if (mes !== 'N/A' || cantidad !== 'N/A') {
              setFont(CONFIG.fonts.small);
              setColor(CONFIG.colors.textSecondary);
              doc.text(`Mes: ${mes} | Cantidad: ${cantidad}`, programsCard.contentX + 5, programsY);
              programsY += 3;
            }
          }
        });
      }

      if (inactivos.length > 0) {
        setFont(CONFIG.fonts.cardLabel);
        setColor(CONFIG.colors.textSecondary);
        doc.text('FINALIZADOS:', programsCard.contentX, programsY);
        programsY += 4;

        inactivos.forEach((p) => {
          const tipo = getSafeValue(p.tipo);
          const ayuda = getSafeValue(p.ayuda);
          if (tipo !== 'N/A' || ayuda !== 'N/A') {
            setFont(CONFIG.fonts.cardValue);
            setColor(CONFIG.colors.textSecondary);
            doc.text(`• ${tipo} - ${ayuda}`, programsCard.contentX, programsY);
            programsY += 3;
          }
        });
      }

      if (activos.length === 0 && inactivos.length === 0) {
        setFont(CONFIG.fonts.cardValue);
        setColor(CONFIG.colors.textSecondary);
        doc.text(
          'Sin programas asignados',
          programsCard.contentX,
          programsCard.contentY
        );
      }

      yPos += Math.max(serviciosAltura, programasAltura) + 3;
    }

    {
      if (marcador.notas && marcador.notas.trim()) {
        const notasLimpias = getSafeValue(marcador.notas.trim());
        if (notasLimpias !== 'N/A') {
          const notasLines = doc.splitTextToSize(notasLimpias, contentWidth);
          const notasAltura =
            CONFIG.card.headerHeight +
            CONFIG.card.padding * 2 +
            notasLines.length * 4;

          checkPageBreak(notasAltura);
          const notesCard = createCard(
            CONFIG.margins.left,
            yPos,
            contentWidth,
            notasAltura,
            'NOTAS ADICIONALES',
            [121, 85, 72]
          );

          setFont(CONFIG.fonts.cardValue);
          setColor(CONFIG.colors.text);

          notasLines.forEach((linea, index) => {
            doc.text(linea, notesCard.contentX, notesCard.contentY + index * 4);
          });

          yPos += notasAltura + 3;
        }
      }
    }

    // ===== FOOTER =====
    const totalPages = doc.internal.getNumberOfPages();
    for (let i = 1; i <= totalPages; i++) {
      doc.setPage(i);

      // Línea decorativa
      doc.setDrawColor(
        CONFIG.colors.primary[0],
        CONFIG.colors.primary[1],
        CONFIG.colors.primary[2]
      );
      doc.setLineWidth(0.5);
      doc.line(
        CONFIG.margins.left,
        CONFIG.pageHeight - 12,
        CONFIG.pageWidth - CONFIG.margins.right,
        CONFIG.pageHeight - 12
      );

      // Información del sistema
      setFont(CONFIG.fonts.tiny);
      setColor(CONFIG.colors.textSecondary);
      doc.text(
        `Sistema GIS - ${new Date().toLocaleDateString(
          'es-ES'
        )} ${new Date().toLocaleTimeString('es-ES')}`,
        CONFIG.margins.left,
        CONFIG.pageHeight - 6
      );
      doc.text(
        `Página ${i} de ${totalPages}`,
        CONFIG.pageWidth - CONFIG.margins.right - 15,
        CONFIG.pageHeight - 6
      );
    }

    // ===== GENERAR PDF =====
    const nombreLimpio = getSafeValue(marcador.nombre) || 'Usuario';
    const apellidoLimpio = getSafeValue(marcador.apellido) || 'Desconocido';
    const fileName = `Reporte_${nombreLimpio}_${apellidoLimpio}_${new Date().toISOString().split('T')[0]
      }.pdf`;

    const pdfBlob = doc.output('blob');
    const blobUrl = URL.createObjectURL(pdfBlob);

    // Abrir para imprimir
    const printWindow = window.open(blobUrl, '_blank');
    if (printWindow) {
      printWindow.onload = function () {
        printWindow.focus();
        setTimeout(() => {
          printWindow.print();
        }, 1000);
      };
    } else {
      // Fallback: descargar
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      alert('PDF generado y descargado. Verifique su carpeta de descargas.');
    }

    // Limpiar URL después de 10 segundos
    setTimeout(() => {
      URL.revokeObjectURL(blobUrl);
    }, 10000);
  } catch (error) {
    console.error('Error detallado al generar el PDF:', error);
    alert(
      `Error al generar el PDF: ${error.message}. Verifique que jsPDF esté correctamente cargado.`
    );
  }
}

function generarPDFFiltro() {
  const doc = new jsPDF();

  // Configuración del encabezado
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text('Lista de Marcadores', 14, 22);

  let yPosition = 35;
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('Filtros Aplicados:', 14, yPosition);
  yPosition += 8;

  // Mostrar filtros aplicados
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');

  if (filtro.value) {
    doc.text(`• Búsqueda por texto: "${filtro.value}"`, 20, yPosition);
    yPosition += 6;
  }

  if (filtroPrograma.value) {
    doc.text(
      `• Programa activo filtrado: "${filtroPrograma.value}"`,
      20,
      yPosition
    );
    yPosition += 6;
  }

  if (!filtro.value && !filtroPrograma.value) {
    doc.text(
      '• Sin filtros aplicados (mostrando todos los registros)',
      20,
      yPosition
    );
    yPosition += 6;
  }

  // Información adicional
  yPosition += 4;
  doc.text(
    `Total de registros mostrados: ${marcadoresFiltrados.value.length}`,
    14,
    yPosition
  );
  yPosition += 6;
  doc.text(
    `Fecha de generación: ${new Date().toLocaleDateString()} a las ${new Date().toLocaleTimeString()}`,
    14,
    yPosition
  );
  yPosition += 10;

  // Preparar datos para la tabla
  const headers = [
    'Nombre',
    'Apellido',
    'Dirección',
    'Teléfono',
    'DNI',
    filtroPrograma.value
      ? `Programa: ${filtroPrograma.value}`
      : 'Programas Activos',
    'Notas',
  ];

  const data = marcadoresFiltrados.value.map((marcador) => {
    let programasTexto = '';

    if (filtroPrograma.value) {
      // Si hay un filtro de programa específico, mostrar solo ese programa
      const programasFiltrados =
        marcador.programas
          ?.filter(
            (p: Programa) =>
              p.estado === 'activo' && p.tipo === filtroPrograma.value
          )
          .map((p: Programa) => `${p.ayuda}${p.notas ? ` (${p.notas})` : ''}`)
          .join(', ') || 'Sin este programa';
      programasTexto = programasFiltrados;
    } else {
      // Si no hay filtro específico, mostrar todos los programas activos
      const todosLosActivos =
        marcador.programas
          ?.filter((p: Programa) => p.estado === 'activo')
          .map((p: Programa) => `${p.tipo}: ${p.ayuda}`)
          .join(', ') || 'Ninguno';
      programasTexto = todosLosActivos;
    }

    return [
      marcador.nombre || '',
      marcador.apellido || '',
      marcador.direccion || '',
      marcador.telefono || '',
      marcador.dni || '',
      programasTexto,
      marcador.notas || '',
    ];
  });

  // Generar tabla
  autoTable(doc, {
    head: [headers],
    body: data,
    startY: yPosition,
    styles: {
      fontSize: 8,
      cellPadding: 3,
      overflow: 'linebreak',
      halign: 'left',
    },
    headStyles: {
      fillColor: [63, 81, 181],
      textColor: 255,
      fontStyle: 'bold',
      fontSize: 9,
    },
    columnStyles: {
      0: { cellWidth: 25 }, // Nombre
      1: { cellWidth: 25 }, // Apellido
      2: { cellWidth: 35 }, // Dirección
      3: { cellWidth: 20 }, // Teléfono
      4: { cellWidth: 20 }, // DNI
      5: { cellWidth: 45 }, // Programas (más ancho para el contenido)
      6: { cellWidth: 25 }, // Notas
    },
    margin: { left: 14, right: 14 },
    pageBreak: 'auto',
    showHead: 'everyPage',
    // Agregar pie de página con número de página
    didDrawPage: function (data) {
      const pageNumber = doc.internal.getNumberOfPages();
      const pageHeight = doc.internal.pageSize.height;
      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      doc.text(
        `Página ${data.pageNumber} de ${pageNumber}`,
        14,
        pageHeight - 10
      );
      doc.text(
        `Generado el ${new Date().toLocaleDateString()}`,
        doc.internal.pageSize.width - 50,
        pageHeight - 10
      );
    },
  });

  // Generar y mostrar el PDF
  const nombreArchivo = `marcadores_${filtroPrograma.value ? filtroPrograma.value.replace(/\s+/g, '_') : 'todos'
    }_${new Date().toISOString().split('T')[0]}.pdf`;

  const pdfBlob = doc.output('blob');
  const blobUrl = URL.createObjectURL(pdfBlob);

  const printWindow = window.open(blobUrl);
  if (printWindow) {
    printWindow.onload = function () {
      printWindow.focus();
      printWindow.print();
      // Opcional: cerrar la ventana después de imprimir
      // setTimeout(() => printWindow.close(), 1000);
    };
  } else {
    // Fallback: descargar el archivo si no se puede abrir ventana
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = nombreArchivo;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    alert(
      'No se pudo abrir la ventana de impresión. El archivo se ha descargado automáticamente.'
    );
  }

  // Limpiar el URL del blob después de un tiempo
  setTimeout(() => URL.revokeObjectURL(blobUrl), 30000);
}
function ajustarFilasPorPagina() {
  if (loading.value && vistaGuardada) return;
  const espacio = espacioTabla.value;
  const tabla = espacio?.querySelector('.custom-table');
  if (!espacio || !tabla) return;

  const estilo = getComputedStyle(tabla);
  const altoFila = Number.parseFloat(
    estilo.getPropertyValue('--marcador-row-height')
  );
  if (!(altoFila > 0)) return;
  const encabezado =
    tabla.querySelector('thead')?.getBoundingClientRect().height ?? 0;
  const pie =
    tabla.querySelector('.q-table__bottom')?.getBoundingClientRect().height ?? 0;
  const bordes =
    Number.parseFloat(estilo.borderTopWidth) +
    Number.parseFloat(estilo.borderBottomWidth);
  const altoDisponible = espacio.clientHeight - encabezado - pie - bordes;
  const filas = Math.max(1, Math.floor(altoDisponible / altoFila));

  const { page, rowsPerPage } = paginacion.value;
  if (filas === rowsPerPage) return;

  const primeraFila = (page - 1) * rowsPerPage;
  paginacion.value = {
    ...paginacion.value,
    page: Math.floor(primeraFila / filas) + 1,
    rowsPerPage: filas,
  };
}

watch([filtro, filtroPrograma, filtroIntegrante], () => {
  paginacion.value.page = 1;
});
watch([marcadoresFiltrados, loading], ajustarFilasPorPagina, { flush: 'post' });

onMounted(async () => {
  if (espacioTabla.value) {
    observadorTabla = new ResizeObserver(ajustarFilasPorPagina);
    observadorTabla.observe(espacioTabla.value);
  }
  ajustarFilasPorPagina();
  await refrescarDatos();
  loading.value = false;
});

onBeforeUnmount(() => {
  observadorTabla?.disconnect();
  cargaMarcadores?.abort();
  cargaAnual?.abort();
});
</script>
<style scoped>
.marcadores-page {
  display: grid;
  grid-template-rows: auto auto minmax(0, 1fr);
  gap: 10px;
  padding: 12px;
  height: calc(100vh - var(--marcadores-offset)) !important;
  height: calc(100dvh - var(--marcadores-offset)) !important;
  min-height: 0 !important;
  overflow: hidden !important;
}

.page-header,
.page-actions {
  gap: 6px;
}

.table-space {
  min-width: 0;
  min-height: 0;
}

.custom-table {
  --marcador-row-height: 36px;
  background: var(--app-surface);
}

.custom-table :deep(.q-table__middle) {
  overflow: visible;
}

.custom-table :deep(.q-table) {
  table-layout: fixed;
}

.custom-table :deep(.q-table th),
.custom-table :deep(.q-table td) {
  height: var(--marcador-row-height);
  padding: 2px 7px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.custom-table :deep(.q-table__bottom) {
  min-height: 38px;
  padding: 4px 8px;
}

.table-chips {
  display: flex;
  align-items: center;
  gap: 2px;
}

.filters-card {
  padding: 8px;
  background: var(--app-surface);
}

.cursor-pointer :deep(tbody tr) {
  cursor: pointer;
}

@media (max-width: 599px) {
  .ficha-tabla {
    max-width: calc(100vw - 20px);
    margin-bottom: 10px;
    margin-bottom: max(10px, env(safe-area-inset-bottom));
    border-radius: var(--app-radius) !important;
  }
}

.q-badge {
  font-weight: bold;
  text-transform: uppercase;
}

.custom-table :deep(.q-chip) {
  min-width: 0;
  margin: 0;
  max-width: 100%;
}

.custom-table :deep(.q-chip__content) {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

@media (max-width: 599px) {
  .marcadores-page {
    gap: 8px;
    padding: 8px;
  }

  .page-header h4 {
    font-size: 1.14rem;
    line-height: 1.3;
  }

  .custom-table :deep(.q-table th),
  .custom-table :deep(.q-table td) {
    padding-right: 5px;
    padding-left: 5px;
  }
}

@media (max-height: 400px) {
  .marcadores-page {
    gap: 6px;
    padding: 6px 8px;
  }

  .filters-card {
    padding: 4px 6px;
  }

  .custom-table {
    --marcador-row-height: 32px;
  }

  .custom-table :deep(.q-table__bottom) {
    min-height: 34px;
    padding-block: 2px;
  }
}

@media (max-height: 400px) and (min-width: 600px) {
  .page-header > div:first-child {
    display: flex;
    align-items: baseline;
    gap: 10px;
  }
}
</style>
