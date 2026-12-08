<template>
  <q-page class="full-height no-scroll">
    <div ref="mapContainer" class="mapa" :class="{ 'mapa--agregando': modoAgregar }">

    </div>

    <div v-if="tooltipVisible" class="tooltip-marcador" :style="{
      left: tooltipPosition.x + 'px',
      top: tooltipPosition.y + 'px',
    }">
      {{ tooltipContent }}
    </div>

    <div id="area-imprimir">
      <FichaMarcador v-if="gisStore.marcadorSeleccionado" class="info-panel"
        :marcador="gisStore.marcadorSeleccionado"
        :puede-editar="permisos.puedeEditar && gisStore.marcadorSeleccionado.esDatoVivo !== false"
        :puede-eliminar="permisos.puedeEliminar && gisStore.marcadorSeleccionado.esDatoVivo !== false"
        @cerrar="gisStore.cerrarInfo" @imprimir="generarPDF"
        @editar="editarMarcadorSeleccionado" @eliminar="eliminarMarcadorSeleccionado">
        <template #periodo>
          <!-- Selector de año en el panel de info -->
          <q-card-section class="info-panel-periodo">
            <div class="row items-center q-gutter-sm">
              <q-select v-model="anioInfoPanel" :options="aniosInfoPanel" option-label="label" option-value="value"
                emit-value map-options dense outlined class="col" label="Año del informe"
                :loading="cargandoAnioInfo" :disable="cargandoAnioInfo"
                @update:model-value="cambiarAnioInfoPanel">
                <template v-slot:prepend>
                  <q-icon name="calendar_month" size="xs" />
                </template>
              </q-select>
            </div>
            <q-badge v-if="gisStore.marcadorSeleccionado.esDatoVivo === false" color="orange"
              class="q-mt-xs full-width text-center">
              <q-icon name="lock" size="xs" class="q-mr-xs" />
              Datos históricos (solo lectura)
            </q-badge>

            <!-- Años activos -->
            <div class="q-mt-sm">
              <div class="text-caption text-grey q-mb-xs">Activo en los años:</div>
              <div class="row items-center q-gutter-xs">
                <q-chip v-for="anio in marcadorAniosActivos" :key="anio" dense color="blue-1" text-color="blue-9"
                  :removable="permisos.puedeEditar && gisStore.marcadorSeleccionado.esDatoVivo !== false && marcadorAniosActivos.length > 1 && !guardandoAnio"
                  @remove="removerAnioDelMarcador(anio)">
                  {{ anio }}
                </q-chip>
              </div>
              <div v-if="permisos.puedeEditar" class="row items-center q-gutter-sm q-mt-xs">
                <q-btn v-if="!marcadorAniosActivos.includes(anioActual)" unelevated no-caps
                  color="primary" icon="event_available" :label="`Activar para ${anioActual}`"
                  :loading="guardandoAnio && !mostrarDialogAnio" :disable="cargandoAniosMarcador"
                  @click="activarMarcadorEnAnio(anioActual)" />
                <q-btn v-if="aniosDisponiblesParaAgregar.length" flat no-caps color="primary"
                  icon="event" label="Agregar a otro año" :disable="cargandoAniosMarcador || guardandoAnio"
                  @click="mostrarDialogAnio = true" />
              </div>
            </div>
          </q-card-section>

          <q-separator />

        </template>

          <q-card-section v-if="gisStore.marcadorSeleccionado.estudios?.length" class="q-pa-md">
            <div class="text-subtitle1 text-weight-medium q-mb-md flex items-center">
              <q-icon name="school" class="q-mr-xs" />
              Nivel de Estudios
              <q-chip :label="gisStore.marcadorSeleccionado.estudios.length" color="blue" text-color="white" size="sm"
                class="q-ml-sm" />
            </div>
            <div v-for="(estudio, index) in gisStore.marcadorSeleccionado.estudios" :key="index"
              class="text-body2 q-mb-xs q-pa-sm rounded-borders" :class="$q.dark.isActive ? 'bg-blue-9' : 'bg-blue-1'">
              {{ estudio.nivel }}
            </div>
          </q-card-section>

          <q-separator v-if="gisStore.marcadorSeleccionado.estudios?.length" />

          <q-card-section v-if="gisStore.marcadorSeleccionado.salud?.length" class="q-pa-md">
            <div class="text-subtitle1 text-weight-medium q-mb-md flex items-center">
              <q-icon name="medical_services" class="q-mr-xs" />
              Información de Salud
              <q-chip :label="gisStore.marcadorSeleccionado.salud.length" color="red" text-color="white" size="sm"
                class="q-ml-sm" />
            </div>
            <div v-for="(saludItem, index) in gisStore.marcadorSeleccionado.salud" :key="index"
              class="q-mb-xs q-pa-sm rounded-borders" :class="$q.dark.isActive ? 'bg-red-9' : 'bg-red-1'">
              <div class="row items-center">
                <div class="col">
                  <div v-if="saludItem.problema_salud" class="text-body2" style="
                      word-break: break-word;
                      white-space: pre-line;
                      max-width: 100%;
                    ">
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

          <q-separator v-if="gisStore.marcadorSeleccionado.salud?.length" />

          <q-card-section v-if="gisStore.marcadorSeleccionado.viviendas?.length" class="q-pa-md">
            <div class="text-subtitle1 text-weight-medium q-mb-md flex items-center">
              <q-icon name="home" class="q-mr-xs" />
              Vivienda
              <q-chip :label="gisStore.marcadorSeleccionado.viviendas.length" color="teal" text-color="white" size="sm"
                class="q-ml-sm" />
            </div>
            <div v-for="(vivienda, index) in gisStore.marcadorSeleccionado
              .viviendas" :key="index" class="q-mb-xs q-pa-sm rounded-borders"
              :class="$q.dark.isActive ? 'bg-teal-9' : 'bg-teal-1'">
              <div class="text-body2">
                <strong>{{ vivienda.tipo }}</strong> • {{ vivienda.dominio }}
              </div>
              <div class="text-caption text-grey">
                <span v-if="vivienda.ambientes">{{ vivienda.ambientes }} ambientes</span>
                <span v-if="vivienda.ambientes && vivienda.baño"> • </span>
                <span v-if="vivienda.baño">Baño {{ vivienda.baño }}</span>
                <span v-if="vivienda.baño_opcion">
                  ({{ vivienda.baño_opcion }})
                </span>
              </div>
            </div>
          </q-card-section>

          <q-separator v-if="gisStore.marcadorSeleccionado.viviendas?.length" />

          <q-card-section v-if="gisStore.marcadorSeleccionado.ocupaciones?.length" class="q-pa-md">
            <div class="text-subtitle1 text-weight-medium q-mb-md flex items-center">
              <q-icon name="work" class="q-mr-xs" />
              Ocupación
              <q-chip :label="gisStore.marcadorSeleccionado.ocupaciones.length" color="orange" text-color="white"
                size="sm" class="q-ml-sm" />
            </div>
            <div v-for="(ocupacion, index) in gisStore.marcadorSeleccionado
              .ocupaciones" :key="index" class="q-mb-xs q-pa-sm rounded-borders"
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

          <q-separator v-if="gisStore.marcadorSeleccionado.ocupaciones?.length" />

          <q-card-section class="q-pa-md">
            <div class="text-subtitle1 text-weight-medium q-mb-md flex items-center">
              <q-icon name="people" class="q-mr-xs" />
              Integrantes
              <q-chip v-if="gisStore.marcadorSeleccionado.integrantes?.length"
                :label="gisStore.marcadorSeleccionado.integrantes.length" color="blue" text-color="white" size="sm"
                class="q-ml-sm" />
            </div>
            <div v-if="gisStore.marcadorSeleccionado.integrantes?.length">
              <div v-for="(integrante, index) in gisStore.marcadorSeleccionado
                .integrantes" :key="index" class="row items-center q-py-xs q-mb-xs rounded-borders q-pa-sm"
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
                </div>
              </div>
            </div>
            <div v-else class="text-caption text-grey">Sin integrantes</div>
          </q-card-section>

          <q-separator />

          <q-card-section v-if="gisStore.marcadorSeleccionado.servicios?.length" class="q-pa-md">
            <div class="text-subtitle1 text-weight-medium q-mb-md flex items-center">
              <q-icon name="electrical_services" class="q-mr-xs" />
              Servicios
              <q-chip :label="gisStore.marcadorSeleccionado.servicios.length" color="indigo" text-color="white"
                size="sm" class="q-ml-sm" />
            </div>
            <div class="row q-col-gutter-sm">
              <div v-for="(servicio, index) in gisStore.marcadorSeleccionado
                .servicios" :key="index" class="col-6">
                <q-chip color="primary" text-color="white" size="sm" class="full-width">
                  <q-icon :name="servicio.opcion_servicio === 'Conectado'
                    ? 'check_circle'
                    : 'cancel'
                    " class="q-mr-xs" />
                  {{ servicio.nombre }}
                </q-chip>
              </div>
            </div>
          </q-card-section>

          <q-separator v-if="gisStore.marcadorSeleccionado.servicios?.length" />

          <q-card-section class="q-pa-md">
            <div class="text-subtitle1 text-weight-medium q-mb-md flex items-center">
              <q-icon name="assignment" class="q-mr-xs" />
              Programas
              <q-chip v-if="programasActivos.length" :label="programasActivos.length" color="primary" text-color="white"
                size="sm" class="q-ml-sm" />
            </div>

            <div class="row q-col-gutter-sm q-mb-xs">
              <div class="col-12">
                <q-select v-model="filtroMes" :options="opcionesMesesDisponibles" label="Filtrar por Mes" dense outlined
                  clearable />
              </div>
            </div>
            <div class="row justify-end q-mb-md">
              <q-btn v-if="filtroMes !== null" flat dense size="sm" icon="filter_alt_off" label="Quitar filtro"
                color="negative" @click="filtroMes = null" />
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
                :badge="programasInactivos.length || undefined" />
            </div>
          </q-card-section>

          <div v-if="gisStore.marcadorSeleccionado.notas">
            <q-separator />
            <q-card-section class="q-pa-md">
              <div class="text-subtitle1 text-weight-medium q-mb-md flex items-center">
                <q-icon name="note" class="q-mr-xs" />
                Observaciones
              </div>
              <div class="text-body2 q-pa-sm rounded-borders" :class="$q.dark.isActive ? 'bg-grey-8' : 'bg-grey-2'">
                {{ gisStore.marcadorSeleccionado.notas }}
              </div>
            </q-card-section>
          </div>
        <template #acciones-adicionales>
          <HistorialMarcador :idMarcador="gisStore.marcadorSeleccionado.id"
            :marcador="gisStore.marcadorSeleccionado" />
          <HistorialAnual :idMarcador="gisStore.marcadorSeleccionado.id" :marcador="gisStore.marcadorSeleccionado" />
        </template>
      </FichaMarcador>
    </div>

    <q-dialog v-model="mostrarModalHistorial">
      <q-card style="min-width: 350px; max-width: 550px">
        <q-card-section>
          <div class="text-h6">
            Historial de Programas
            <q-chip v-if="programasInactivos.length" :label="programasInactivos.length" color="grey" text-color="white"
              size="sm" class="q-ml-sm" />
          </div>
        </q-card-section>

        <q-separator />

        <q-card-section>
          <div v-if="programasInactivos.length">
            <div v-for="(programa, index) in programasInactivos" :key="index" class="q-mb-sm">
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
                    }}<br />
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

    <!-- Dialog para agregar año al marcador -->
    <q-dialog v-model="mostrarDialogAnio" :persistent="guardandoAnio" @hide="anioParaAgregar = null">
      <q-card style="width: 410px; max-width: 100%">
        <q-card-section>
          <div class="text-h6">Agregar a otro año</div>
          <div class="text-caption text-grey">El marcador también aparecerá en el año seleccionado</div>
        </q-card-section>
        <q-card-section>
          <q-select v-model="anioParaAgregar" :options="aniosDisponiblesParaAgregar" option-label="label"
            option-value="value" emit-value map-options label="Año" dense outlined :disable="guardandoAnio" />
          <q-banner v-if="avisoFichaArchivada" dense rounded class="q-mt-md ficha-anio-aviso" role="status">
            <template #avatar><q-icon name="info_outline" color="warning" size="20px" /></template>
            {{ avisoFichaArchivada }}
          </q-banner>
        </q-card-section>
        <q-card-actions align="right">
          <q-btn flat label="Cancelar" v-close-popup :disable="guardandoAnio" />
          <q-btn unelevated label="Agregar" color="primary" :disable="anioParaAgregar === null"
            :loading="guardandoAnio" @click="anioParaAgregar !== null && activarMarcadorEnAnio(anioParaAgregar)" />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <q-dialog :model-value="grupoAbierto !== null"
      @update:model-value="!$event && (grupoAbierto = null)"
      aria-labelledby="titulo-grupo-marcadores">
      <q-card class="grupo-marcadores">
        <q-card-section class="row items-center no-wrap justify-between">
          <div>
            <h2 id="titulo-grupo-marcadores" class="text-h6 q-my-none">{{ grupoAbierto?.length }} informes en este grupo</h2>
            <div class="text-caption text-grey-7">Elegí un informe para abrir su ficha.</div>
          </div>
          <q-btn flat round dense icon="close" aria-label="Cerrar grupo" @click="grupoAbierto = null" />
        </q-card-section>
        <q-separator />
        <q-list separator class="grupo-marcadores-lista">
          <q-item v-for="marcador in grupoAbierto" :key="marcador.id" clickable v-ripple
            @click="abrirMarcadorDelGrupo(marcador.id)">
            <q-item-section avatar>
              <q-avatar v-if="marcador.icono" size="30px">
                <img :src="marcador.icono" alt="" />
              </q-avatar>
              <q-icon v-else name="place" color="primary" />
            </q-item-section>
            <q-item-section>
              <q-item-label>{{ marcador.nombre }} {{ marcador.apellido }}</q-item-label>
              <q-item-label v-if="marcador.direccion" caption>{{ marcador.direccion }}</q-item-label>
            </q-item-section>
            <q-item-section side>
              <q-icon name="chevron_right" aria-hidden="true" />
            </q-item-section>
          </q-item>
        </q-list>
      </q-card>
    </q-dialog>

    <PanelMarcadores v-model:open="drawerVisible" v-model:busqueda="unifiedSearchTerm"
      :filtros="filtrosVulnerabilidad" :niveles="iconosDisponibles" :marcadores="marcadoresFiltrados"
      :base="marcadoresPorTexto" :total="totalDelAnio" :anio="filtroAño"
      :seleccionado-id="gisStore.marcadorSeleccionado?.id" @toggle-filtro="toggleFiltroVulnerabilidad"
      @limpiar="limpiarFiltrosPanel" @seleccionar="verInfoMarcador" />

    <!-- Alta de marcadores: se activa con el botón y se ubica con un clic -->
    <div v-if="puedeAgregarAhora && !modalVisible" class="agregar-control">
      <q-btn v-if="!modoAgregar" unelevated rounded no-caps color="primary" icon="add_location_alt"
        label="Agregar marcador" padding="10px 20px" class="agregar-boton" @click="activarModoAgregar" />
      <div v-else class="agregar-aviso row items-center no-wrap" role="status">
        <q-icon name="ads_click" size="22px" class="q-mr-sm" />
        <span>Hacé clic en el mapa para ubicar el marcador</span>
        <q-btn flat dense no-caps color="white" label="Cancelar" class="q-ml-md" @click="modoAgregar = false">
          <q-tooltip>Esc</q-tooltip>
        </q-btn>
      </div>
    </div>

    <!-- Selector de año sobre el mapa -->
    <div class="year-filter-control">
      <SelectorAnio v-model="filtroAño" :opciones="opcionesAño" :cantidad="totalDelAnio" :cargando="cargandoAnio" />
    </div>

    <div class="fixed-bottom-right q-mb-md q-mr-md" style="display: flex; flex-direction: column; gap: 12px">
      <q-btn icon="map" round size="lg" color="primary" @click="cambiarMapaBase">
        <q-tooltip anchor="center right" self="center left" :offset="[10, 10]" max-width="200px">
          {{
            capaBase === 'osm' ? 'Cambiar a Secundario' : 'Cambiar a Principal'
          }}
        </q-tooltip>
      </q-btn>
    </div>

    <q-drawer v-model="modalVisible" side="right" :width="820" overlay bordered behavior="desktop"
      @hide="volverATablaSiCorresponde"
      v-if="!permisos.soloLectura">
      <div class="full-height column no-wrap" style="height: 100vh">

        <!-- Header del formulario -->
        <div class="form-drawer-header" style="flex-shrink: 0">
          <div class="row items-center no-wrap q-pa-md">
            <q-avatar size="40px" color="white" text-color="blue-7" class="q-mr-md">
              <q-icon :name="editando ? 'edit_note' : 'person_add'" />
            </q-avatar>
            <div class="col">
              <div class="text-h6 text-weight-bold text-white">
                {{ editando ? 'Editar Informe' : 'Nuevo Informe Social' }}
              </div>
              <div class="text-caption text-white" style="opacity: 0.8">
                {{ editando ? 'Modifique los datos del beneficiario' : 'Complete la información del beneficiario' }}
              </div>
            </div>
            <q-btn icon="close" flat round dense color="white" @click="cerrarModal" :disable="guardando" />
          </div>
        </div>

        <!-- Contenido scrolleable -->
        <div style="flex: 1; overflow: hidden; position: relative">
          <q-scroll-area class="full-height">
            <q-form ref="formulario" @submit="guardarMarcador" class="q-pa-md">

              <!-- Información Básica -->
              <div class="form-section-label q-mb-sm">
                <q-avatar size="28px" color="blue-1" text-color="blue-8" class="q-mr-sm">
                  <q-icon name="person" size="xs" />
                </q-avatar>
                <span class="text-subtitle1 text-weight-bold text-blue-9">Información Básica del Beneficiario</span>
              </div>
              <q-card flat bordered class="q-mb-lg form-section-card">
                <q-card-section>
                  <div class="row q-col-gutter-md">
                    <div class="col-12 col-sm-6">
                      <q-input v-model="nuevoMarcador.nombre" label="Nombre *" dense outlined
                        :rules="[(val) => !!val || 'Requerido']" />
                    </div>
                    <div class="col-12 col-sm-6">
                      <q-input v-model="nuevoMarcador.apellido" label="Apellido *" dense outlined
                        :rules="[(val) => !!val || 'Requerido']" />
                    </div>
                    <div class="col-12 col-sm-6">
                      <q-input v-model="nuevoMarcador.dni" label="DNI *" type="number" dense outlined
                        :rules="[(val) => !!val || 'Requerido']" />
                      <div v-if="avisoMarcadorExistente && !editando"
                        class="text-caption text-orange-9 q-mt-xs row items-center q-gutter-xs">
                        <q-icon name="warning" size="xs" />
                        <span>{{ avisoMarcadorExistente }}</span>
                      </div>
                    </div>
                    <div class="col-12 col-sm-6">
                      <q-input v-model="nuevoMarcador.telefono" label="Teléfono" type="number" dense outlined />
                    </div>
                    <div class="col-12">
                      <q-input v-model="nuevoMarcador.direccion" label="Domicilio *" dense outlined
                        :rules="[(val) => !!val || 'Requerido']" />
                    </div>
                    <div class="col-12 col-sm-6">
                      <q-select v-model="nuevoMarcador.barrio" label="Barrio *" :options="opcionesBarrios" dense
                        outlined :rules="[(val) => !!val || 'Seleccione un barrio']" />
                    </div>
                    <div class="col-12 col-sm-6">
                      <q-select v-model="nuevoMarcador.tiempo_residencia" label="Tiempo de residencia"
                        :options="opcionesResidencia" dense outlined />
                    </div>
                  </div>
                </q-card-section>
              </q-card>

              <!-- Estudios -->
              <div class="form-section-label q-mb-sm">
                <q-avatar size="28px" color="green-1" text-color="green-8" class="q-mr-sm">
                  <q-icon name="school" size="xs" />
                </q-avatar>
                <span class="text-subtitle1 text-weight-bold text-green-9">Nivel de Estudios</span>
              </div>
              <q-card flat bordered class="q-mb-lg form-section-card">
                <q-card-section>
                  <div v-for="(estudio, index) in nuevoMarcador.estudios" :key="index">
                    <div class="row items-center no-wrap q-mb-xs">
                      <q-select v-model="estudio.nivel" label="Nivel de estudios" :options="opcionesEstudios" dense
                        outlined class="col" style="max-width: 50%" />
                      <q-btn icon="delete_outline" flat round color="negative" size="sm" class="q-ml-sm"
                        @click="eliminarEstudio(index)">
                        <q-tooltip>Eliminar</q-tooltip>
                      </q-btn>
                    </div>
                    <q-separator v-if="index < nuevoMarcador.estudios.length - 1" spaced="xs" />
                  </div>
                  <q-btn icon="add_circle" label="Agregar estudio" color="green-7" flat size="sm"
                    @click="agregarEstudio" class="q-mt-sm" />
                </q-card-section>
              </q-card>

              <!-- Salud -->
              <div class="form-section-label q-mb-sm">
                <q-avatar size="28px" color="red-1" text-color="red-8" class="q-mr-sm">
                  <q-icon name="health_and_safety" size="xs" />
                </q-avatar>
                <span class="text-subtitle1 text-weight-bold text-red-9">Información de Salud</span>
              </div>
              <q-card flat bordered class="q-mb-lg form-section-card">
                <q-card-section>
                  <div v-for="(saludItem, index) in nuevoMarcador.salud" :key="index">
                    <div class="row items-start no-wrap">
                      <div class="col">
                        <div class="row q-col-gutter-md">
                          <div class="col-12 col-md-4">
                            <q-select v-model="saludItem.cud" label="CUD" :options="[
                              { label: 'Sí', value: true },
                              { label: 'No', value: false },
                            ]" map-options emit-value dense outlined />
                          </div>
                          <div class="col-12 col-md-4">
                            <q-select v-model="saludItem.obra_social" label="Obra Social" :options="[
                              { label: 'Sí', value: true },
                              { label: 'No', value: false },
                            ]" map-options emit-value dense outlined />
                          </div>
                          <div class="col-12 col-md-4">
                            <q-input v-model="saludItem.problema_salud" label="Problema de salud" dense outlined />
                          </div>
                        </div>
                      </div>
                      <q-btn icon="delete_outline" flat round color="negative" size="sm" class="q-ml-sm q-mt-xs"
                        @click="eliminarSalud(index)">
                        <q-tooltip>Eliminar</q-tooltip>
                      </q-btn>
                    </div>
                    <q-separator v-if="index < nuevoMarcador.salud.length - 1" spaced="sm" />
                  </div>
                  <q-btn icon="add_circle" label="Agregar info salud" color="red-7" flat size="sm" @click="agregarSalud"
                    class="q-mt-sm" />
                </q-card-section>
              </q-card>

              <!-- Vivienda -->
              <div class="form-section-label q-mb-sm">
                <q-avatar size="28px" color="amber-1" text-color="amber-9" class="q-mr-sm">
                  <q-icon name="home" size="xs" />
                </q-avatar>
                <span class="text-subtitle1 text-weight-bold text-amber-9">Vivienda</span>
              </div>
              <q-card flat bordered class="q-mb-lg form-section-card">
                <q-card-section>
                  <div v-for="(vivienda, index) in nuevoMarcador.viviendas" :key="index">
                    <div class="row items-start no-wrap">
                      <div class="col">
                        <div class="row q-col-gutter-md">
                          <div class="col-12 col-md-3">
                            <q-select v-model="vivienda.tipo" label="Tipo de vivienda" :options="opcionesTipoVivienda"
                              dense outlined />
                          </div>
                          <div class="col-12 col-md-3">
                            <q-select v-model="vivienda.dominio" label="Dominio" :options="opcionesDominioVivienda"
                              dense outlined />
                          </div>
                          <div class="col-12 col-md-3">
                            <q-select v-model="vivienda.ambientes" label="Ambientes" :options="opcionesAmbientes" dense
                              outlined />
                          </div>
                          <div class="col-12 col-md-3">
                            <q-select v-model="vivienda.baño" label="Baño" :options="opcionesBaño" dense outlined />
                          </div>
                        </div>
                      </div>
                      <q-btn icon="delete_outline" flat round color="negative" size="sm" class="q-ml-sm q-mt-xs"
                        @click="eliminarVivienda(index)">
                        <q-tooltip>Eliminar</q-tooltip>
                      </q-btn>
                    </div>
                    <q-separator v-if="index < nuevoMarcador.viviendas.length - 1" spaced="sm" />
                  </div>
                  <q-btn icon="add_circle" label="Agregar vivienda" color="amber-8" flat size="sm"
                    @click="agregarVivienda" class="q-mt-sm" />
                </q-card-section>
              </q-card>

              <!-- Ocupación -->
              <div class="form-section-label q-mb-sm">
                <q-avatar size="28px" color="purple-1" text-color="purple-8" class="q-mr-sm">
                  <q-icon name="work" size="xs" />
                </q-avatar>
                <span class="text-subtitle1 text-weight-bold text-purple-9">Ocupación</span>
              </div>
              <q-card flat bordered class="q-mb-lg form-section-card">
                <q-card-section>
                  <div v-for="(ocupacion, index) in nuevoMarcador.ocupaciones" :key="index">
                    <div class="row items-start no-wrap">
                      <div class="col">
                        <div class="row q-col-gutter-md">
                          <div class="col-12 col-md-4">
                            <q-select v-model="ocupacion.tipo_principal" label="Tipo de ocupación"
                              :options="opcionesOcupacion" dense outlined
                              @update:model-value="resetearTiposOcupacion(index)" />
                          </div>
                          <div class="col-12 col-md-4">
                            <q-select v-model="ocupacion.tipo_1" label="Tipo 1"
                              :options="getTipoOcupacion1(ocupacion.tipo_principal)" dense outlined :disable="!ocupacion.tipo_principal ||
                                ![
                                  'Trabajo reproductivo',
                                  'Trabajo productivo',
                                  'Estudiante',
                                  'AUH/SUAF',
                                ].includes(ocupacion.tipo_principal)
                                " />
                          </div>
                          <div class="col-12 col-md-4">
                            <q-select v-model="ocupacion.tipo_2" label="Tipo 2"
                              :options="getTipoOcupacion2(ocupacion.tipo_principal)" dense outlined :disable="!ocupacion.tipo_principal ||
                                (ocupacion.tipo_principal !== 'Trabajo reproductivo' &&
                                  ocupacion.tipo_principal !== 'Estudiante' &&
                                  ocupacion.tipo_principal !== 'AUH/SUAF')
                                " />
                          </div>
                          <div class="col-12">
                            <q-input v-model.number="ocupacion.ingresos" label="Ingresos" type="number" dense outlined
                              :min="0" />
                          </div>
                        </div>
                      </div>
                      <q-btn icon="delete_outline" flat round color="negative" size="sm" class="q-ml-sm q-mt-xs"
                        @click="eliminarOcupacion(index)">
                        <q-tooltip>Eliminar</q-tooltip>
                      </q-btn>
                    </div>
                    <q-separator v-if="index < nuevoMarcador.ocupaciones.length - 1" spaced="sm" />
                  </div>
                  <q-btn icon="add_circle" label="Agregar ocupación" color="purple-7" flat size="sm"
                    @click="agregarOcupacion" class="q-mt-sm" />
                </q-card-section>
              </q-card>

              <!-- Integrantes -->
              <div class="form-section-label q-mb-sm">
                <q-avatar size="28px" color="teal-1" text-color="teal-8" class="q-mr-sm">
                  <q-icon name="people" size="xs" />
                </q-avatar>
                <span class="text-subtitle1 text-weight-bold text-teal-9">Integrantes</span>
              </div>
              <q-card flat bordered class="q-mb-lg form-section-card">
                <q-card-section>
                  <div v-for="(integrante, index) in nuevoMarcador.integrantes" :key="index" class="q-mb-md">
                    <q-card flat class="bg-grey-1" style="border-radius: 8px; border: 1px solid #e0e0e0">
                      <q-card-section class="q-pa-sm">

                        <div class="row items-center no-wrap q-mb-sm">
                          <q-icon name="person_outline" color="teal" class="q-mr-xs" size="sm" />
                          <span class="text-subtitle2 text-weight-bold text-teal-9 col">
                            {{ integrante.nombre || 'Integrante' }} {{ integrante.apellido || (index + 1) }}
                          </span>
                          <q-btn icon="delete_outline" flat round color="negative" size="sm"
                            @click="eliminarIntegrante(index)">
                            <q-tooltip>Eliminar integrante</q-tooltip>
                          </q-btn>
                        </div>

                        <div class="row q-col-gutter-md q-mb-sm">
                          <div class="col-12 col-md-4">
                            <q-input v-model="integrante.nombre" label="Nombre *" dense outlined
                              :rules="[(val) => !!val || 'El nombre es obligatorio']" />
                          </div>
                          <div class="col-12 col-md-4">
                            <q-input v-model="integrante.apellido" label="Apellido *" dense outlined
                              :rules="[(val) => !!val || 'El apellido es obligatorio']" />
                          </div>
                          <div class="col-12 col-md-4">
                            <q-select v-model="integrante.vinculo" label="Vínculo *" :options="opcionesVinculo" dense
                              outlined :rules="[(val) => !!val || 'Debe seleccionar un vínculo']" />
                          </div>
                        </div>

                        <div class="row q-col-gutter-md q-mb-sm">
                          <div class="col-12 col-md-6">
                            <q-input v-model.number="integrante.edad" label="Edad" type="number" dense outlined />
                          </div>
                          <div class="col-12 col-md-6">
                            <q-input v-model="integrante.dni" label="DNI" type="number" dense outlined />
                          </div>
                        </div>

                        <!-- Salud del integrante -->
                        <div class="text-caption text-weight-bold text-grey-7 q-mb-xs q-mt-sm">
                          <q-icon name="health_and_safety" size="xs" class="q-mr-xs" color="red-6" />Salud
                        </div>
                        <div v-for="(saludItem, saludIndex) in integrante.salud" :key="saludIndex"
                          class="q-mb-xs q-pa-xs bg-white rounded-borders">
                          <div class="row items-center no-wrap">
                            <div class="col">
                              <div class="row q-col-gutter-sm items-center">
                                <div class="col-12 col-md-4">
                                  <q-select v-model="saludItem.cud" label="CUD" :options="[
                                    { label: 'Sí', value: true },
                                    { label: 'No', value: false },
                                  ]" map-options emit-value dense outlined />
                                </div>
                                <div class="col-12 col-md-4">
                                  <q-select v-model="saludItem.obra_social" label="Obra Social" :options="[
                                    { label: 'Sí', value: true },
                                    { label: 'No', value: false },
                                  ]" map-options emit-value dense outlined />
                                </div>
                                <div class="col-12 col-md-4">
                                  <q-input v-model="saludItem.problema_salud" label="Problema de salud" dense
                                    outlined />
                                </div>
                              </div>
                            </div>
                            <q-btn icon="delete_outline" flat round color="negative" size="xs" class="q-ml-xs"
                              @click="eliminarSaludIntegrante(index, saludIndex)" />
                          </div>
                        </div>
                        <q-btn icon="add" label="Agregar salud" color="red-7" flat size="xs"
                          @click="agregarSaludIntegrante(index)" class="q-mt-xs" />

                        <!-- Ocupación del integrante -->
                        <div class="text-caption text-weight-bold text-grey-7 q-mb-xs q-mt-sm">
                          <q-icon name="work" size="xs" class="q-mr-xs" color="purple-6" />Ocupación
                        </div>
                        <div v-for="(ocupacion, ocupacionIndex) in integrante.ocupaciones" :key="ocupacionIndex"
                          class="q-mb-xs q-pa-xs bg-white rounded-borders">
                          <div class="row items-start no-wrap">
                            <div class="col">
                              <div class="row q-col-gutter-sm">
                                <div class="col-12 col-md-4">
                                  <q-select v-model="ocupacion.tipo_principal" label="Tipo de ocupación"
                                    :options="opcionesOcupacion" dense outlined @update:model-value="
                                      resetearTiposOcupacionIntegrante(index, ocupacionIndex)" />
                                </div>
                                <div class="col-12 col-md-4">
                                  <q-select v-model="ocupacion.tipo_1" label="Tipo 1"
                                    :options="getTipoOcupacion1(ocupacion.tipo_principal)" dense outlined :disable="!ocupacion.tipo_principal ||
                                      ![
                                        'Trabajo reproductivo',
                                        'Trabajo productivo',
                                        'Estudiante',
                                        'AUH/SUAF',
                                      ].includes(ocupacion.tipo_principal)
                                      " />
                                </div>
                                <div class="col-12 col-md-4">
                                  <q-select v-model="ocupacion.tipo_2" label="Tipo 2"
                                    :options="getTipoOcupacion2(ocupacion.tipo_principal)" dense outlined :disable="!ocupacion.tipo_principal ||
                                      (ocupacion.tipo_principal !== 'Trabajo reproductivo' &&
                                        ocupacion.tipo_principal !== 'Estudiante' &&
                                        ocupacion.tipo_principal !== 'AUH/SUAF')
                                      " />
                                </div>
                                <div class="col-12">
                                  <q-input v-model.number="ocupacion.ingresos" label="Ingresos" type="number" dense
                                    outlined :min="0" />
                                </div>
                              </div>
                            </div>
                            <q-btn icon="delete_outline" flat round color="negative" size="xs" class="q-ml-xs q-mt-xs"
                              @click="eliminarOcupacionIntegrante(index, ocupacionIndex)" />
                          </div>
                        </div>
                        <q-btn icon="add" label="Agregar ocupación" color="purple-7" flat size="xs"
                          @click="agregarOcupacionIntegrante(index)" class="q-mt-xs" />

                      </q-card-section>
                    </q-card>
                    <q-separator v-if="index < nuevoMarcador.integrantes.length - 1" spaced="md" />
                  </div>
                  <q-btn icon="add_circle" label="Agregar integrante" color="teal-7" flat size="sm"
                    @click="agregarIntegrante" class="q-mt-sm" />
                </q-card-section>
              </q-card>

              <!-- Servicios -->
              <div class="form-section-label q-mb-sm">
                <q-avatar size="28px" color="cyan-1" text-color="cyan-8" class="q-mr-sm">
                  <q-icon name="miscellaneous_services" size="xs" />
                </q-avatar>
                <span class="text-subtitle1 text-weight-bold text-cyan-9">Servicios</span>
              </div>
              <q-card flat bordered class="q-mb-lg form-section-card">
                <q-card-section>
                  <div v-for="(servicio, index) in nuevoMarcador.servicios" :key="index">
                    <div class="row items-center no-wrap">
                      <div class="col">
                        <div class="row q-col-gutter-md">
                          <div class="col-12 col-md-6">
                            <q-select v-model="servicio.nombre" label="Servicio" :options="opcionesServicios" dense
                              outlined @update:model-value="resetearOpcionServicio(index)" />
                          </div>
                          <div class="col-12 col-md-6">
                            <q-select v-model="servicio.opcion_servicio" label="Opción"
                              :options="getOpcionesxServicios(servicio.nombre)" dense outlined
                              :disable="!servicio.nombre" />
                          </div>
                        </div>
                      </div>
                      <q-btn icon="delete_outline" flat round color="negative" size="sm" class="q-ml-sm"
                        @click="eliminarServicio(index)">
                        <q-tooltip>Eliminar</q-tooltip>
                      </q-btn>
                    </div>
                    <q-separator v-if="index < nuevoMarcador.servicios.length - 1" spaced="sm" />
                  </div>
                  <q-btn icon="add_circle" label="Agregar servicio" color="cyan-8" flat size="sm"
                    @click="agregarServicio" class="q-mt-sm" />
                </q-card-section>
              </q-card>

              <!-- Programas -->
              <div class="form-section-label q-mb-sm">
                <q-avatar size="28px" color="indigo-1" text-color="indigo-8" class="q-mr-sm">
                  <q-icon name="library_books" size="xs" />
                </q-avatar>
                <span class="text-subtitle1 text-weight-bold text-indigo-9">Programas</span>
              </div>
              <q-card flat bordered class="q-mb-lg form-section-card">
                <q-card-section>
                  <div v-for="(programa, index) in nuevoMarcador.programas" :key="index">
                    <div class="row items-start no-wrap">
                      <div class="col">
                        <div class="row q-col-gutter-md">
                          <div class="col-12 col-md-4">
                            <q-select v-model="programa.tipo" label="Tipo *" :options="tiposPrograma" dense outlined
                              @update:model-value="resetearAyuda(index)"
                              :rules="[(val) => !!val || 'Debe seleccionar un tipo']" />
                          </div>
                          <div class="col-12 col-md-4">
                            <q-select v-model="programa.ayuda" label="Ayuda" :options="getOpcionesAyuda(programa.tipo)"
                              dense outlined :disable="!programa.tipo ||
                                (programa.tipo !== 'CONTRAPRESTACIÓN' &&
                                  programa.tipo !== 'PROGRAMAS ALIMENTARIOS' &&
                                  programa.tipo !== 'AYUDA SOCIAL SIN CONTRAPRESTACIÓN')
                                " />
                          </div>
                          <div class="col-12 col-md-4">
                            <q-select v-model="programa.detalle" label="Detalle"
                              :options="(detallesAyuda as Record<string, string[]>)[programa.ayuda] || []" dense
                              outlined :disable="!programa.ayuda || programa.ayuda !== 'Banco Materiales'" />
                          </div>
                        </div>
                        <div class="row q-col-gutter-md q-mt-xs">
                          <div class="col-12 col-md-6">
                            <q-select v-model="programa.mes" label="Mes" :options="opcionesMeses" dense outlined />
                          </div>
                          <div class="col-12 col-md-6">
                            <q-input v-model.number="programa.cantidad" label="Cantidad" type="number" dense outlined
                              :min="0" />
                          </div>
                        </div>
                        <div class="q-mt-xs">
                          <q-input v-model="programa.notas" label="Notas" type="textarea" dense outlined />
                        </div>
                      </div>
                      <q-btn icon="delete_outline" flat round color="negative" size="sm" class="q-ml-sm q-mt-xs"
                        @click="eliminarPrograma(index)">
                        <q-tooltip>Finalizar programa</q-tooltip>
                      </q-btn>
                    </div>
                    <q-separator v-if="index < nuevoMarcador.programas.length - 1" spaced="sm" />
                  </div>
                  <q-btn icon="add_circle" label="Agregar programa" color="indigo-7" flat size="sm"
                    @click="agregarPrograma" class="q-mt-sm" />
                </q-card-section>
              </q-card>

              <!-- Observaciones -->
              <div class="form-section-label q-mb-sm">
                <q-avatar size="28px" color="grey-2" text-color="grey-8" class="q-mr-sm">
                  <q-icon name="notes" size="xs" />
                </q-avatar>
                <span class="text-subtitle1 text-weight-bold text-grey-9">Observaciones</span>
              </div>
              <q-card flat bordered class="q-mb-lg form-section-card">
                <q-card-section>
                  <q-input v-model="nuevoMarcador.notas" label="Observaciones" type="textarea" dense outlined />
                </q-card-section>
              </q-card>

              <!-- Ícono -->
              <div class="form-section-label q-mb-sm">
                <q-avatar size="28px" color="orange-1" text-color="orange-8" class="q-mr-sm">
                  <q-icon name="place" size="xs" />
                </q-avatar>
                <span class="text-subtitle1 text-weight-bold text-orange-9">Ícono del Marcador</span>
              </div>
              <q-card flat bordered class="q-mb-sm form-section-card">
                <q-card-section>
                  <q-select v-model="nuevoMarcador.icono" label="Ícono del marcador *" :options="iconosDisponibles"
                    option-value="value" option-label="label" emit-value map-options outlined dense
                    :rules="[(val) => !!val || 'Debe seleccionar un ícono']">
                    <template v-slot:option="scope">
                      <q-item clickable v-bind="scope.itemProps">
                        <q-item-section avatar>
                          <q-img :src="scope.opt.value" :alt="scope.opt.label" style="width: 32px; height: 32px" />
                        </q-item-section>
                        <q-item-section>
                          <q-item-label>{{ scope.opt.label }}</q-item-label>
                        </q-item-section>
                      </q-item>
                    </template>
                    <template v-slot:selected-item="scope">
                      <q-chip dense square class="q-ma-none">
                        <q-img :src="scope.opt.value" style="width: 20px; height: 20px" class="q-mr-sm" />
                        {{ scope.opt.label }}
                      </q-chip>
                    </template>
                  </q-select>
                </q-card-section>
              </q-card>

            </q-form>
          </q-scroll-area>
        </div>

        <!-- Footer fijo -->
        <div class="form-drawer-footer" style="flex-shrink: 0">
          <div class="row q-gutter-sm justify-end q-pa-md">
            <q-btn outline label="Cancelar" @click="cerrarModal" color="grey-6" :disable="guardando" class="q-px-lg" />
            <q-btn unelevated :label="editando ? 'Guardar cambios' : 'Guardar'" @click="validarYGuardar" color="primary"
              :loading="guardando" :disable="guardando || (!!avisoMarcadorExistente && !editando)" icon-right="save"
              class="q-px-lg" />
          </div>
        </div>

      </div>
    </q-drawer>
  </q-page>
</template>
<script setup lang="ts">
import { ref, shallowRef, onMounted, onBeforeUnmount, watch, computed, nextTick } from 'vue';
import { useGisStore, Marcador } from 'src/stores/gisStore';
import 'ol/ol.css';
import { Map as MapaOL, View } from 'ol';
import { Tile as TileLayer } from 'ol/layer';
import { Cluster, OSM, XYZ } from 'ol/source';
import { fromLonLat, toLonLat, transformExtent } from 'ol/proj';
import { Feature } from 'ol';
import type { FeatureLike } from 'ol/Feature';
import { Point } from 'ol/geom';
import { boundingExtent, getHeight, getWidth } from 'ol/extent';
import { Vector as VectorLayer } from 'ol/layer';
import { Vector as VectorSource } from 'ol/source';
import { Style, Icon, Text, Fill, Stroke, Circle as CircleStyle } from 'ol/style';
import Overlay from 'ol/Overlay';
import Modify from 'ol/interaction/Modify';
import { jsPDF } from 'jspdf';
import { useQuasar } from 'quasar';
import { useRoute, useRouter } from 'vue-router';
import FichaMarcador from 'src/components/FichaMarcador.vue';
import { nivelesVulnerabilidad as iconosDisponibles } from 'src/utils/vulnerabilidad';
import HistorialMarcador from 'src/components/HistorialMarcador.vue';
import HistorialAnual from 'src/components/HistorialAnual.vue';
import InfoCard from 'src/components/InfoCard.vue';
import PanelMarcadores from 'src/components/PanelMarcadores.vue';
import SelectorAnio from 'src/components/SelectorAnio.vue';


let modifyInteraction: Modify | null = null;
let marcadorTemporal: Feature<Point> | null = null;

const $q = useQuasar();
const gisStore = useGisStore();
const route = useRoute();
const router = useRouter();
const marcadorVinculado = Number(route.query.ver);
const anioDelEnlace = Number(route.query.anio);
const anioHistoricoVinculado = marcadorVinculado > 0 && Number.isInteger(anioDelEnlace) &&
  anioDelEnlace >= 1900 && anioDelEnlace < new Date().getFullYear()
  ? anioDelEnlace
  : null;
const mapContainer = ref<HTMLElement | null>(null);
const modalVisible = ref(false);
const editando = ref(false);
const unifiedSearchTerm = ref('');
const guardando = ref(false);
const drawerVisible = ref(false);
const grupoAbierto = shallowRef<Marcador[] | null>(null);

const formulario = ref();

const tooltipVisible = ref(false);
const tooltipContent = ref('');
const tooltipPosition = ref({ x: 0, y: 0 });

const rol = ref(localStorage.getItem('rol') || 'Visor');

const mostrarModalHistorial = ref(false);
const avisoMarcadorExistente = ref<string | null>(null);
let dniSearchTimeout: ReturnType<typeof setTimeout> | null = null;

// === Gestión de años activos del marcador ===
const mostrarDialogAnio = ref(false);
const anioParaAgregar = ref<number | null>(null);
const anioActual = new Date().getFullYear();
const aniosArchivadosMarcador = ref<number[] | null>(null);
const cargandoAniosMarcador = ref(false);
const guardandoAnio = ref(false);

const marcadorAniosActivos = computed<number[]>(() => {
  const m = gisStore.marcadorSeleccionado;
  if (!m) return [];
  if (m.anios && m.anios.length > 0) return [...m.anios].sort();
  const anioAlta = new Date(m.fechaCreacion).getFullYear();
  return Number.isFinite(anioAlta) ? [anioAlta] : [];
});

const aniosDisponiblesParaAgregar = computed(() =>
  opcionesAño.value
    .filter((o) => o.value !== null && Number(o.value) < anioActual && !marcadorAniosActivos.value.includes(Number(o.value)))
    .map((o) => ({ label: o.label, value: Number(o.value) }))
);

const avisoFichaArchivada = computed(() => {
  const anio = anioParaAgregar.value;
  if (anio === null || aniosArchivadosMarcador.value?.includes(anio)) return '';
  if (aniosArchivadosMarcador.value === null) {
    return 'No se pudo comprobar si el año elegido tiene una ficha archivada.';
  }
  return `No hay una ficha archivada para ${anio}. En el mapa pueden verse datos actuales o de un año anterior.`;
});

async function activarMarcadorEnAnio(anio: number) {
  const id = gisStore.marcadorSeleccionado?.id;
  if (!id || !permisos.value.puedeEditar || guardandoAnio.value || cargandoAniosMarcador.value ||
    marcadorAniosActivos.value.includes(anio)) return;

  guardandoAnio.value = true;
  try {
    await gisStore.actualizarAniosMarcador(id, [...marcadorAniosActivos.value, anio]);
    mostrarDialogAnio.value = false;
    $q.notify({ type: 'positive', message: `Marcador activado para ${anio}`, position: 'top', timeout: 2000 });
  } catch {
    $q.notify({ type: 'negative', message: `No se pudo activar el marcador para ${anio}`, position: 'top' });
  } finally {
    guardandoAnio.value = false;
  }
}

async function removerAnioDelMarcador(anio: number) {
  if (!gisStore.marcadorSeleccionado || marcadorAniosActivos.value.length <= 1 || guardandoAnio.value || cargandoAniosMarcador.value) return;
  const nuevosAnios = marcadorAniosActivos.value.filter((a) => a !== anio);
  guardandoAnio.value = true;
  try {
    await gisStore.actualizarAniosMarcador(gisStore.marcadorSeleccionado.id, nuevosAnios);
    $q.notify({ type: 'positive', message: `Año ${anio} removido`, position: 'top', timeout: 2000 });
  } catch {
    $q.notify({ type: 'negative', message: 'Error al remover año', position: 'top' });
  } finally {
    guardandoAnio.value = false;
  }
}

// === Selector de año en el panel de info del marcador ===
const anioInfoPanel = ref<number | null>(null);
const aniosInfoPanel = ref<Array<{ label: string; value: number }>>([]);
const cargandoAnioInfo = ref(false);

watch(
  () => gisStore.marcadorSeleccionado?.id,
  async (id, _anterior, onCleanup) => {
    mostrarDialogAnio.value = false;
    anioParaAgregar.value = null;
    aniosArchivadosMarcador.value = null;
    cargandoAniosMarcador.value = Boolean(id);

    const informeInicial = gisStore.marcadorSeleccionado;
    const anioDelInforme = informeInicial?.anio_dato ?? anioActual;
    anioInfoPanel.value = anioDelInforme;
    aniosInfoPanel.value = opcionesDeConsulta([anioActual, anioDelInforme]);
    if (!id) return;

    const carga = new AbortController();
    onCleanup(() => carga.abort());
    try {
      const [anios, aniosActivos] = await Promise.all([
        gisStore.cargarAniosDisponibles(id, carga.signal),
        gisStore.cargarAniosActivosMarcador(id),
      ]);
      const marcador = gisStore.marcadorSeleccionado;
      if (carga.signal.aborted || marcador?.id !== id) return;

      // La API siempre incluye el año actual, también cuando no hay fichas archivadas.
      aniosArchivadosMarcador.value = anios.length ? anios.filter((anio) => anio < anioActual) : null;
      aniosInfoPanel.value = opcionesDeConsulta([anioActual, anioDelInforme, ...anios]);
      if (aniosActivos.length) gisStore.marcadorSeleccionado = { ...marcador, anios: aniosActivos };
    } finally {
      if (!carga.signal.aborted) cargandoAniosMarcador.value = false;
    }
  },
  { flush: 'post' }
);

function opcionesDeConsulta(anios: number[]) {
  return [...new Set(anios)].sort((a, b) => b - a).map((anio) => ({
    label: anio === anioActual ? anio + ' (actual)' : String(anio),
    value: anio,
  }));
}


async function seleccionarInformeAnual(id: number, anio: number) {
  const seleccionAnterior = gisStore.marcadorSeleccionado;
  const datos = await gisStore.cargarDatosAnuales(id, anio, cargaMapa.signal);
  if (cargaMapa.signal.aborted || gisStore.marcadorSeleccionado?.id !== seleccionAnterior?.id) return;

  gisStore.marcadorSeleccionado = {
    ...datos.marcador,
    id,
    esDatoVivo: datos.esDatoVivo,
    anio_dato: datos.anio,
    anios: seleccionAnterior?.id === id ? seleccionAnterior.anios ?? datos.marcador.anios : datos.marcador.anios,
  };
  gisStore.marcadorSeleccionadoProgramasCompletos = datos.marcador.programas || [];
}

async function cambiarAnioInfoPanel(anio: number) {
  const id = gisStore.marcadorSeleccionado?.id;
  if (!id) return;
  cargandoAnioInfo.value = true;

  try {
    if (anio === new Date().getFullYear()) {
      await gisStore.seleccionarMarcador(id, cargaMapa.signal);
    } else {
      await seleccionarInformeAnual(id, anio);
    }
  } catch (error) {
    if (!cargaMapa.signal.aborted) console.error('Error al cambiar el año del marcador:', error);
  } finally {
    cargandoAnioInfo.value = false;
  }
}


function esProgramaActivoEnAnio(p: { estado: string; fechaInicio: string; fechaFin?: string | null }, anio: number | null): boolean {
  if (p.estado !== 'activo') return false;
  if (!anio || !p.fechaInicio) return true;
  const anioInicio = new Date(p.fechaInicio).getFullYear();
  return anioInicio === anio;
}

const programasActivos = computed(
  () =>
    gisStore.marcadorSeleccionado?.programas?.filter(
      (p) => esProgramaActivoEnAnio(p, anioInfoPanel.value)
    ) || []
);
const programasInactivos = computed(
  () =>
    gisStore.marcadorSeleccionado?.programas?.filter(
      (p) => p.estado !== 'activo'
    ) || []
);

const filtroMes = ref<string | null>(null);

// Opciones de meses
const opcionesMeses = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

// Meses disponibles según los programas activos del marcador en el año seleccionado
const opcionesMesesDisponibles = computed(() => {
  const programas = gisStore.marcadorSeleccionado?.programas?.filter(
    (p) => esProgramaActivoEnAnio(p, anioInfoPanel.value)
  ) || [];
  const mesesPresentes = new Set(programas.map((p) => p.mes).filter(Boolean));
  return opcionesMeses.filter((m) => mesesPresentes.has(m));
});

// Programas activos en el año seleccionado, filtrados por mes
const programasFiltradosPorMes = computed(() => {
  if (!gisStore.marcadorSeleccionado?.programas) return [];
  let programas = gisStore.marcadorSeleccionado.programas.filter(
    (p) => esProgramaActivoEnAnio(p, anioInfoPanel.value)
  );
  if (filtroMes.value) {
    programas = programas.filter((p) => p.mes === filtroMes.value);
  }
  return programas;
});

const totalCantidadPorMes = computed(() =>
  programasFiltradosPorMes.value.reduce((total, programa) => total + (programa.cantidad || 0), 0)
);

function colorPorEstado(estado: any) {
  switch (estado) {
    case 'finalizado':
      return 'red';
    case 'cancelado':
      return 'grey';
    default:
      return 'primary';
  }
}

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
const filtrosVulnerabilidad = ref<string[]>([]);

const filtroAño = ref<string | null>(
  marcadorVinculado > 0 && route.query.anio === 'todos'
    ? null
    : String(anioHistoricoVinculado ?? new Date().getFullYear())
);
const cargaMapa = new AbortController();
let cargaMarcadores: AbortController | undefined;
const cargandoAnio = ref(false);

const opcionesAño = computed<Array<{ label: string; value: string | null }>>(() => {
  const currentYear = new Date().getFullYear();
  const opts: Array<{ label: string; value: string | null }> = [];
  for (let y = currentYear; y >= 2025; y--) {
    opts.push({ label: String(y), value: String(y) });
  }
  if (anioHistoricoVinculado !== null && anioHistoricoVinculado < 2025) {
    opts.push({ label: String(anioHistoricoVinculado), value: String(anioHistoricoVinculado) });
  }
  opts.push({ label: 'Todos', value: null });
  return opts;
});

const modoAgregar = ref(false);
// En años anteriores no se pueden crear marcadores
const puedeAgregarAhora = computed(
  () =>
    permisos.value.puedeCrear &&
    (filtroAño.value === null || filtroAño.value === new Date().getFullYear().toString()),
);
watch(puedeAgregarAhora, (puede) => {
  if (!puede) modoAgregar.value = false;
});

function activarModoAgregar() {
  gisStore.cerrarInfo();
  modoAgregar.value = true;
}

const cancelarConEsc = (e: KeyboardEvent) => {
  if (e.key === 'Escape') modoAgregar.value = false;
};
onMounted(() => window.addEventListener('keydown', cancelarConEsc));
onBeforeUnmount(() => {
  window.removeEventListener('keydown', cancelarConEsc);
  if (dniSearchTimeout) clearTimeout(dniSearchTimeout);
  cargaMapa.abort();
  cargaMarcadores?.abort();
  map?.getView().un('change:resolution', actualizarVistaGeneral);
  map?.getViewport().removeEventListener('pointerleave', limpiarCursorDelMapa);
  map?.dispose();
  fuenteGrupos.un('change', actualizarAnillo);
  fuenteGrupos.setSource(null);
});

// Helper para recargar marcadores respetando el filtro de año actual
async function recargarMarcadoresDesdeAPI() {
  if (cargaMapa.signal.aborted) return;
  cargaMarcadores?.abort();
  cargaMarcadores = new AbortController();
  const anio = filtroAño.value === null ? null : Number(filtroAño.value);
  const { signal } = cargaMarcadores;
  cargandoAnio.value = true;
  await gisStore.cargarMarcadores(anio, signal);
  // Si se canceló, la carga que la reemplazó apaga el indicador
  if (!signal.aborted) cargandoAnio.value = false;
}

function toggleFiltroVulnerabilidad(icono: string) {
  const index = filtrosVulnerabilidad.value.indexOf(icono);
  if (index === -1) {
    filtrosVulnerabilidad.value.push(icono);
  } else {
    filtrosVulnerabilidad.value.splice(index, 1);
  }
}

function limpiarFiltrosPanel() {
  filtrosVulnerabilidad.value = [];
  unifiedSearchTerm.value = '';
}

// Tipos de programa (primer selector)
const tiposPrograma = [
  'SUBSIDIO ECONÓMICO',
  'ALQUILER',
  'CONTRAPRESTACIÓN',
  'SEPELIO',
  'OTRAS AYUDAS',
  'INF. SOCIALES',
  'AYUDA SOCIAL SIN CONTRAPRESTACIÓN',
  'PROGRAMAS ALIMENTARIOS',
];

// Ayudas disponibles por tipo de programa (segundo selector)
const opcionesAyuda = {
  'PROGRAMAS ALIMENTARIOS': [
    'AM - Ayuda Mensual',
    'DBT - Diabéticos',
    'ES - Esp. Solidario',
    'AU - Ayuda Urgente',
    'DE - Dietas Especiales',
  ],
  'SUBSIDIO ECONÓMICO': [],
  ALQUILER: [],
  CONTRAPRESTACIÓN: [
    'Banco Materiales',
    'Gas',
    'Luz',
    'Desagote pozo',
    'Colchón',
    'Frazadas',
    'Otros',
  ],
  SEPELIO: [],
  'OTRAS AYUDAS': [],
  'INF. SOCIALES': [],
  'AYUDA SOCIAL SIN CONTRAPRESTACIÓN': [
    'Banco Materiales',
    'Gas',
    'Luz',
    'Desagote pozo',
    'Colchón',
    'Frazadas',
    'Otros',
  ],
};

// Detalles por ayuda (tercer selector, opcional según la ayuda)
const detallesAyuda = {
  'Banco Materiales': [
    'Membrana',
    'Chapa',
    'Tirante / Aislajás',
    'Aberturas',
    'Otros materiales',
    'Módulo habitacional',
    'Baño',
    'Otros',
  ],
  // Si en el futuro quisieras agregar detalles para otras ayudas, podés hacerlo acá.
};

// Agregar estas opciones después de las existentes
const opcionesVinculo = ['Pareja', 'Hijo/a', 'Padre/Madre', 'Otro'];

const opcionesEstudios = [
  'Primario incompleto',
  'Primario completo',
  'Secundario incompleto',
  'Secundario completo',
  'Terciario incompleto',
  'Terciario completo',
  'Universitario incompleto',
  'Universitario completo',
  'Analfabeto',
];

const opcionesOcupacion = [
  'Trabajo reproductivo',
  'Trabajo productivo',
  'Jubilado/Pensionado',
  'Estudiante',
  'Desocupado',
  'AUH/SUAF',
];
const opcionesTipoOcupacion1 = {
  'Trabajo reproductivo': ['No asalariado', 'Asalariado'],
  'Trabajo productivo': ['Formal', 'Informal'],
  Estudiante: ['No asalariado', 'Asalariado'],
  'AUH/SUAF': ['No asalariado', 'Asalariado'],
};

const opcionesTipoOcupacion2 = {
  'Trabajo reproductivo': ['Formal', 'Informal'],
  'AUH/SUAF': ['Formal', 'Informal'],
  Estudiante: ['Formal', 'Informal'],
};

const opcionesTipoVivienda = [
  'Casa',
  'Departamento',
  'Rancho',
  'Habitacion/Modulo',
  'Casilla',
  'Sin Vivienda',
  'Otro',
];

const opcionesBarrios = [
  'San Martin A',
  'San Martin B',
  'Kenedy',
  'Los Pinos',
  'Belgrano',
  'Barrio Norte',
  'Barrio Centro',
  'Quintanilla',
  'Zona Rural',
  'Otro',
];

const opcionesResidencia = [
  '- 1 año',
  '1-2 años',
  '2-5 años',
  '5-10 años',
  'Más de 10 años',
];

const opcionesDominioVivienda = [
  'Propia',
  'Alquilada',
  'Prestada',
  'Cedida',
  'Otro',
];

const opcionesAmbientes = ['1 ambiente', '2 ambientes', '3 ambientes o más'];

const opcionesBaño = [
  'Interior',
  'Exterior',
  'Compartido interior',
  'Compartido exterior',
  'Sin baño',
];

const opcionesServicios = [
  'Agua',
  'Luz',
  'Eliminacion de excretas',
  'Gas',
  'Calefaccion',
];

const opcionesxServicios = {
  Agua: [
    'Motor bombeador',
    'Bomba',
    'Corriente',
    'Canilla Publica',
    'Otro',
    'No posee',
  ],
  Luz: ['Si', 'No'],
  'Eliminacion de excretas': ['Pozo ciego', 'Cloaca', 'No posee'],
  Gas: ['Envasado', 'Natural'],
  Calefaccion: [
    'Gas Natural',
    'Salamandra/Hogar',
    'Pantalla eléctrica',
    'Pantalla a gas',
    'Otro',
    'No posee',
  ],
};

// Modificar la inicialización de nuevoMarcador
const nuevoMarcador = ref({
  nombre: '',
  apellido: '',
  direccion: '',
  telefono: '',
  dni: '',
  barrio: '',
  tiempo_residencia: '',
  programas: [] as Array<{
    tipo: string;
    ayuda: string;
    detalle: string;
    notas: string;
    mes?: string;
    cantidad?: number;
  }>,
  integrantes: [] as Array<{
    nombre: string;
    apellido: string;
    edad: number | null;
    dni: string;
    vinculo: string;
    salud: Array<{
      cud: boolean;
      obra_social: boolean;
      problema_salud: string;
    }>;
    ocupaciones: Array<{
      tipo_principal: string;
      tipo_1: string;
      tipo_2: string;
      ingresos: number | null;
    }>;
  }>,
  estudios: [] as Array<{
    nivel: string;
  }>,
  ocupaciones: [] as Array<{
    tipo_principal: string;
    tipo_1: string;
    tipo_2: string;
    ingresos: number | null;
  }>,
  viviendas: [] as Array<{
    tipo: string;
    dominio: string;
    ambientes: string;
    baño: string;
    baño_opcion: string;
  }>,
  servicios: [] as Array<{
    nombre: string;
    opcion_servicio: string;
  }>,
  salud: [] as Array<{
    cud: boolean;
    obra_social: boolean;
    problema_salud: string;
  }>,
  latitud: null as number | null,
  longitud: null as number | null,
  notas: '',
  icono: '',
  anios: [] as number[],
});

type PuntoMarcador = Feature<Point>;
type EstadoIcono = 'normal' | 'hover' | 'seleccionado';

let map: MapaOL;
let grupoBajoCursor: FeatureLike | undefined;
const zoomInicial = 14;
const distanciaDeGrupo = 36;
let zoomGeneral = zoomInicial;
let mostrandoVistaGeneral = true;
const fuenteMarcadores = new VectorSource<PuntoMarcador>({ wrapX: false });
const fuenteEdicion = new VectorSource<PuntoMarcador>({ wrapX: false });
const fuenteGrupos = new Cluster({
  source: fuenteMarcadores,
  distance: distanciaDeGrupo,
  minDistance: 20,
  wrapX: false,
});
const capaMarcadores = new VectorLayer({ source: fuenteGrupos, style: estiloGrupo });
const estilosIndividuales = new WeakMap<PuntoMarcador, Partial<Record<EstadoIcono, Style>>>();
const estilosGrupos = new Map<string, Style>();

// ---------- Resaltado del marcador seleccionado ----------
// Anillo que pulsa alrededor del marcador (elemento HTML sobre el mapa)
const anillo = document.createElement('div');
anillo.className = 'marcador-anillo';
const anilloOverlay = new Overlay({ element: anillo, positioning: 'center-center', stopEvent: false });

function puntosDelGrupo(grupo: FeatureLike): PuntoMarcador[] {
  return grupo.get('features');
}

function datosDelPunto(punto: PuntoMarcador): Marcador {
  return punto.get('marcador');
}

function nombreDelMarcador(marcador: Marcador) {
  return [marcador.nombre, marcador.apellido].filter(Boolean).join(' ');
}

function estiloMarcador(punto: PuntoMarcador, estado: EstadoIcono) {
  const estilos = estilosIndividuales.get(punto) ?? {};
  if (estilos[estado]) return estilos[estado];

  const marcador = datosDelPunto(punto);
  const seleccionado = estado === 'seleccionado';
  const hover = estado === 'hover';
  const estilo = new Style({
    image: marcador.icono
      ? new Icon({ src: marcador.icono, scale: seleccionado ? 0.18 : hover ? 0.15 : 0.1 })
      : new CircleStyle({
          radius: seleccionado || hover ? 9 : 7,
          fill: new Fill({ color: '#52657c' }),
          stroke: new Stroke({ color: '#fff', width: 2 }),
        }),
    zIndex: seleccionado ? 10 : hover ? 5 : 0,
    ...(seleccionado && {
      text: new Text({
        text: nombreDelMarcador(marcador),
        offsetY: -38,
        font: '600 13px Roboto, sans-serif',
        fill: new Fill({ color: '#fff' }),
        backgroundFill: new Fill({ color: '#1565c0' }),
        backgroundStroke: new Stroke({ color: '#fff', width: 1.5 }),
        padding: [4, 8, 2, 8],
      }),
    }),
  });
  estilos[estado] = estilo;
  estilosIndividuales.set(punto, estilos);
  return estilo;
}

function estiloGrupo(grupo: FeatureLike) {
  const puntos = puntosDelGrupo(grupo);
  const total = puntos.length;
  const idSeleccionado = gisStore.marcadorSeleccionado?.id;
  const seleccionado = idSeleccionado !== undefined &&
    puntos.some((punto) => punto.getId() === idSeleccionado);
  const hover = grupo === grupoBajoCursor;
  if (total === 1 && !mostrandoVistaGeneral) {
    return estiloMarcador(puntos[0], seleccionado ? 'seleccionado' : hover ? 'hover' : 'normal');
  }

  const etiqueta = mostrandoVistaGeneral ? String(total) : '…';
  const clave = etiqueta + ':' + hover + ':' + seleccionado;
  const estiloGuardado = estilosGrupos.get(clave);
  if (estiloGuardado) return estiloGuardado;

  const radio = 15 + Math.min(12, etiqueta.length * 3) + (hover ? 2 : 0);
  const estilo = new Style({
    image: new CircleStyle({
      radius: radio,
      fill: new Fill({ color: hover || seleccionado ? '#103f7b' : '#1565c0' }),
      stroke: new Stroke({ color: '#fff', width: 2.5 }),
    }),
    text: new Text({
      text: etiqueta,
      font: '700 13px Roboto, sans-serif',
      fill: new Fill({ color: '#fff' }),
    }),
    zIndex: seleccionado ? 10 : hover ? 5 : 1,
  });
  estilosGrupos.set(clave, estilo);
  return estilo;
}

function actualizarAnillo() {
  const id = gisStore.marcadorSeleccionado?.id;
  const grupo = id === undefined ? undefined : fuenteGrupos.getFeatures().find((feature) =>
    puntosDelGrupo(feature).some((punto) => punto.getId() === id),
  );
  anilloOverlay.setPosition((grupo?.getGeometry() as Point | undefined)?.getCoordinates());
}

fuenteGrupos.on('change', actualizarAnillo);
watch(() => gisStore.marcadorSeleccionado?.id, () => {
  capaMarcadores.changed();
  actualizarAnillo();
});

const mapTilerLayer = new TileLayer({
  source: new XYZ({
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
    attributions: 'Tiles © Esri & contributors',
    maxZoom: 20,
  }),
  visible: false, // inicia visible
});
const osmLayer = new TileLayer({
  source: new OSM(),
  visible: true, // inicia visible
});

const marcadoresPorTexto = computed(() => {
  const term = unifiedSearchTerm.value.trim().toLowerCase();
  const año = filtroAño.value ? parseInt(filtroAño.value) : null;

  const filtered = gisStore.marcadores
    .filter((m) => {
      // Filtrado por año (usa campo anios si existe, sino fechaCreacion)
      if (año !== null) {
        if (m.anios && m.anios.length > 0) {
          if (!m.anios.includes(año)) return false;
        } else {
          if (new Date(m.fechaCreacion).getFullYear() !== año) return false;
        }
      }

      // Filtrado por texto (si hay término de búsqueda)
      if (term) {
        const matchesMainSearch = [m.nombre, m.apellido, m.direccion, m.dni]
          .some((campo) => String(campo ?? '').toLowerCase().includes(term));

        const matchesIntegrantesSearch = m.integrantes?.some(
          (integrante: any) => {
            const nombreCompletoIntegrante = `${integrante.nombre || ''} ${integrante.apellido || ''
              }`.toLowerCase();
            return (
              nombreCompletoIntegrante.includes(term) ||
              String(integrante.dni || '')
                .toLowerCase()
                .includes(term)
            );
          }
        );

        return matchesMainSearch || matchesIntegrantesSearch;
      }

      return true;
    })
    .slice()
    .reverse();

  return filtered;
});

const marcadoresFiltrados = computed(() =>
  filtrosVulnerabilidad.value.length === 0
    ? marcadoresPorTexto.value
    : marcadoresPorTexto.value.filter((m) => filtrosVulnerabilidad.value.includes(m.icono)),
);

// Total del año elegido, sin búsqueda ni vulnerabilidad
const totalDelAnio = computed(() => {
  const año = filtroAño.value ? parseInt(filtroAño.value) : null;
  if (año === null) return gisStore.marcadores.length;
  return gisStore.marcadores.filter((m) =>
    m.anios && m.anios.length > 0
      ? m.anios.includes(año)
      : new Date(m.fechaCreacion).getFullYear() === año,
  ).length;
});

watch(marcadoresFiltrados, (nuevosMarcadores) => {
  grupoAbierto.value = null;
  limpiarCursorDelMapa();
  fuenteMarcadores.clear(true);
  fuenteMarcadores.addFeatures(nuevosMarcadores.map(crearPuntoMarcador));
}, { immediate: true });

// Avisar si el DNI ingresado ya pertenece a un marcador existente
watch(
  () => nuevoMarcador.value.dni,
  (nuevoDni) => {
    if (editando.value || !modalVisible.value) return;
    avisoMarcadorExistente.value = null;
    if (dniSearchTimeout) clearTimeout(dniSearchTimeout);
    const dni = String(nuevoDni || '').trim();
    if (dni.length < 7) return;
    dniSearchTimeout = setTimeout(async () => {
      const encontrado = await gisStore.buscarMarcadorPorDni(dni);
      if (encontrado) {
        avisoMarcadorExistente.value = `Ya existe: ${encontrado.nombre} ${encontrado.apellido}`;
      }
    }, 600);
  }
);

// Al cambiar el año, recargar datos históricos desde el backend y cerrar el panel
watch(
  () => filtroAño.value,
  async (nuevoAño, viejoAño) => {
    if (nuevoAño === viejoAño) return;
    gisStore.cerrarInfo();
    await recargarMarcadoresDesdeAPI();
  },
  { flush: 'post' }
);

function grupoEnPixel(pixel: number[]) {
  return map.forEachFeatureAtPixel(pixel, (grupo) => grupo, {
    layerFilter: (capa) => capa === capaMarcadores,
    hitTolerance: 4,
  });
}

function actualizarCursorDelMapa(grupo?: FeatureLike) {
  if (grupoBajoCursor !== grupo) {
    grupoBajoCursor = grupo;
    capaMarcadores.changed();
  }
  if (mapContainer.value) mapContainer.value.style.cursor = grupo ? 'pointer' : '';
}

function limpiarCursorDelMapa() {
  actualizarCursorDelMapa();
  tooltipVisible.value = false;
}

function seleccionarMarcadorEnMapa(id: number) {
  if (filtroAño.value !== null) {
    gisStore.seleccionarMarcadorDesdeCache(id);
  } else {
    void gisStore.seleccionarMarcador(id, cargaMapa.signal);
  }
}

function abrirMarcadorDelGrupo(id: number) {
  grupoAbierto.value = null;
  seleccionarMarcadorEnMapa(id);
}

function seleccionarGrupo(grupo: FeatureLike) {
  const puntos = puntosDelGrupo(grupo);
  if (puntos.length === 1) {
    seleccionarMarcadorEnMapa(datosDelPunto(puntos[0]).id);
    return;
  }

  const limites = boundingExtent(puntos.map((punto) => {
    const { longitud, latitud } = datosDelPunto(punto);
    return fromLonLat([longitud, latitud]);
  }));
  const vista = map.getView();
  const zoomActual = vista.getZoom() ?? 0;
  const zoomMaximo = vista.getMaxZoom();
  const distanciaAlZoomMaximo = vista.getResolutionForZoom(zoomMaximo) * distanciaDeGrupo;
  if (
    !mostrandoVistaGeneral ||
    Math.max(getWidth(limites), getHeight(limites)) <= distanciaAlZoomMaximo ||
    zoomActual >= zoomMaximo - 0.01
  ) {
    limpiarCursorDelMapa();
    grupoAbierto.value = puntos.map(datosDelPunto).sort(
      (a, b) => nombreDelMarcador(a).localeCompare(nombreDelMarcador(b), 'es-AR'),
    );
    return;
  }

  vista.fit(limites, {
    padding: [56, 56, 56, 56],
    maxZoom: Math.min(zoomActual + 3, zoomMaximo),
    duration: 360,
  });
}

function actualizarVistaGeneral() {
  const vistaGeneral = (map.getView().getZoom() ?? zoomGeneral) <= zoomGeneral + 0.001;
  if (vistaGeneral === mostrandoVistaGeneral) return;

  mostrandoVistaGeneral = vistaGeneral;
  limpiarCursorDelMapa();
  fuenteGrupos.setDistance(vistaGeneral ? distanciaDeGrupo : 0);
}

onMounted(async () => {
  const entradaConMarcador = Boolean(route.query.editar || route.query.ver);
  const centroInicial = fromLonLat([-57.1339, -37.0017]);

  const extent = transformExtent(
    [-57.2139, -37.0617, -57.0539, -36.9417],
    'EPSG:4326',
    'EPSG:3857'
  );
  map = new MapaOL({
    target: mapContainer.value as HTMLElement,
    layers: [
      mapTilerLayer,
      osmLayer,
      capaMarcadores,
      new VectorLayer({ source: fuenteEdicion }),
    ],
    view: new View({
      center: centroInicial,
      zoom: zoomInicial,
      minZoom: zoomInicial,
      maxZoom: 20,
      extent,
      showFullExtent: true,
      constrainOnlyCenter: false,
    }),
    controls: [],
    overlays: [anilloOverlay],
  });

  const vista = map.getView();
  const zoomAlAbrir = vista.getZoom();
  const centroAlAbrir = vista.getCenter()?.slice();
  vista.on('change:resolution', actualizarVistaGeneral);
  map.on('movestart', limpiarCursorDelMapa);
  map.getViewport().addEventListener('pointerleave', limpiarCursorDelMapa);
  map.on('pointermove', (event) => {
    const grupo = event.dragging || modoAgregar.value || modalVisible.value
      ? undefined
      : grupoEnPixel(event.pixel);
    actualizarCursorDelMapa(grupo);
    if (!grupo) {
      tooltipVisible.value = false;
      return;
    }

    const puntos = puntosDelGrupo(grupo);
    tooltipContent.value = puntos.length === 1
      ? nombreDelMarcador(datosDelPunto(puntos[0]))
      : mostrandoVistaGeneral ? puntos.length + ' informes' : 'Ver informes de este punto';
    tooltipPosition.value = { x: event.pixel[0] + 10, y: event.pixel[1] - 10 };
    tooltipVisible.value = true;
  });

  map.on('singleclick', (event) => {
    if (modoAgregar.value) {
      modoAgregar.value = false;
      abrirModal(toLonLat(event.coordinate) as [number, number]);
      return;
    }
    if (modalVisible.value) return;

    const grupo = grupoEnPixel(event.pixel);
    if (grupo) seleccionarGrupo(grupo);
  });

  await recargarMarcadoresDesdeAPI();
  await nextTick();
  if (cargaMapa.signal.aborted || entradaConMarcador || vista.getInteracting() || vista.getAnimating()) return;

  const centroActual = vista.getCenter();
  if (!centroAlAbrir || !centroActual || vista.getZoom() !== zoomAlAbrir ||
    centroActual.some((coordenada, indice) => coordenada !== centroAlAbrir[indice])) return;
  if (fuenteMarcadores.isEmpty() || !map.getSize()?.every((medida) => medida > 112)) return;

  vista.setMinZoom(0);
  vista.fit(fuenteMarcadores.getExtent(), { padding: [62, 56, 50, 56], maxZoom: zoomInicial });
  zoomGeneral = vista.getZoom() ?? zoomInicial;
  vista.setMinZoom(zoomGeneral);
  actualizarVistaGeneral();
});

const capaBase = ref<'osm' | 'esri'>('osm');

function cambiarMapaBase() {
  if (capaBase.value === 'osm') {
    osmLayer.setVisible(false);
    mapTilerLayer.setVisible(true);
    capaBase.value = 'esri';
  } else {
    osmLayer.setVisible(true);
    mapTilerLayer.setVisible(false);
    capaBase.value = 'osm';
  }
}

// ====== MÉTODOS DE VALIDACIÓN ======

// ✅ MÉTODO ACTUALIZADO: Validar y guardar con loading
async function validarYGuardar() {
  guardando.value = true; // ✅ NUEVO: Activar loading
  try {
    // Validar el formulario principal
    const esValido = await formulario.value?.validate();

    if (!esValido) {
      $q.notify({
        type: 'negative',
        message: 'Por favor corrige los errores en el formulario',
        position: 'top',
      });
      return;
    }

    // // Validaciones adicionales
    // if (!validarProgramas()) {
    //   $q.notify({
    //     type: 'negative',
    //     message: 'Debe agregar al menos un programa',
    //     position: 'top',
    //   });
    //   return;
    // }

    // if (!validarIntegrantes()) {
    //   $q.notify({
    //     type: 'negative',
    //     message: 'Debe agregar al menos un integrante',
    //     position: 'top',
    //   });
    //   return;
    // }

    // Si todo está válido, proceder a guardar
    await guardarMarcador();
  } catch (error) {
    console.error('Error en validación:', error);
    $q.notify({
      type: 'negative',
      message: 'Error al validar el formulario',
      position: 'top',
    });
  } finally {
    guardando.value = false; // ✅ NUEVO: Desactivar loading
  }
}

// ====== MÉTODOS EXISTENTES MODIFICADOS ======

function cerrarModal() {
  modalVisible.value = false;
  avisoMarcadorExistente.value = null;
  if (dniSearchTimeout) clearTimeout(dniSearchTimeout);
  desactivarEdicionTemporal();

  // Limpiar validaciones del formulario
  if (formulario.value) {
    formulario.value.resetValidation();
  }

  if (marcadorTemporal) {
    fuenteEdicion.removeFeature(marcadorTemporal);
    marcadorTemporal = null;
  }

  volverATablaSiCorresponde();
}

/** Mensaje del servidor si es un error del pedido (4xx); si no, el genérico */
function mensajeDeError(error: unknown, generico: string) {
  const { response } = error as { response?: { status: number; data?: { message?: string | string[] } } };
  const detalle = response && response.status < 500 ? response.data?.message : undefined;
  return detalle ? String(detalle) : generico;
}

async function guardarMarcador() {
  const marcador = { ...nuevoMarcador.value };

  // Asegurar que tenga un ícono
  if (!marcador.icono) {
    marcador.icono = iconosDisponibles[0].value;
  }


  try {
    if (editando.value) {
      const currentYear = new Date().getFullYear();
      const aniosExistentes: number[] = marcador.anios?.length
        ? marcador.anios
        : [new Date(gisStore.marcadorSeleccionado!.fechaCreacion).getFullYear()];
      const aniosActualizados = aniosExistentes.includes(currentYear)
        ? aniosExistentes
        : [...aniosExistentes, currentYear];

      const marcadorConId = {
        ...marcador,
        id: gisStore.marcadorSeleccionado!.id,
        fechaCreacion: gisStore.marcadorSeleccionado!.fechaCreacion,
        anios: aniosActualizados,
        programas: [...(marcador.programas ?? []), ...programasOcultos],
      };
      await gisStore.editarMarcador(marcadorConId as unknown as Marcador);
      if (!edicionDesdeTabla) await recargarMarcadoresDesdeAPI();
      $q.notify({
        type: 'positive',
        message: 'Marcador actualizado correctamente',
        position: 'top',
      });
    } else {
      const marcadorNuevo = {
        ...marcador,
        fechaCreacion: new Date().toISOString(),
      };
      const nuevoMarcadorCreado = await gisStore.agregarMarcador(marcadorNuevo as unknown as Omit<Marcador, 'id'>);

      if (nuevoMarcadorCreado?.id) {
        $q.notify({
          type: 'positive',
          message: 'Marcador creado correctamente',
          position: 'top',
        });
      } else {
        await recargarMarcadoresDesdeAPI();
        $q.notify({
          type: 'positive',
          message: 'Marcador creado correctamente',
          position: 'top',
        });
      }
    }

    cerrarModal();
  } catch (error: unknown) {
    console.error('Error completo al guardar marcador:', error);

    const mensajeError = mensajeDeError(error, 'No se pudo guardar el marcador. Tus datos siguen en el formulario.');

    $q.notify({
      type: 'negative',
      message: mensajeError,
      position: 'top',
    });
  }
}

function agregarPrograma() {
  if (!nuevoMarcador.value.programas) {
    nuevoMarcador.value.programas = [];
  }
  nuevoMarcador.value.programas.push({
    tipo: '',
    ayuda: '',
    detalle: '',
    notas: '',
    mes: '',
    cantidad: undefined,
  });
}

function eliminarPrograma(index: number) {
  nuevoMarcador.value.programas.splice(index, 1);
}

// Funciones para manejar integrantes
function agregarIntegrante() {
  nuevoMarcador.value.integrantes.push({
    nombre: '',
    apellido: '',
    edad: null,
    dni: '',
    vinculo: '',
    salud: [],
    ocupaciones: [],
  });
}

function eliminarIntegrante(index: number) {
  nuevoMarcador.value.integrantes.splice(index, 1);
}

// Funciones para manejar salud de integrantes
function agregarSaludIntegrante(integranteIndex: number) {
  if (!nuevoMarcador.value.integrantes[integranteIndex].salud) {
    nuevoMarcador.value.integrantes[integranteIndex].salud = [];
  }
  nuevoMarcador.value.integrantes[integranteIndex].salud.push({
    cud: false,
    obra_social: false,
    problema_salud: '',
  });
}

function eliminarSaludIntegrante(integranteIndex: number, saludIndex: number) {
  nuevoMarcador.value.integrantes[integranteIndex].salud.splice(saludIndex, 1);
}

// Funciones para manejar ocupaciones de integrantes
function agregarOcupacionIntegrante(integranteIndex: number) {
  if (!nuevoMarcador.value.integrantes[integranteIndex].ocupaciones) {
    nuevoMarcador.value.integrantes[integranteIndex].ocupaciones = [];
  }
  nuevoMarcador.value.integrantes[integranteIndex].ocupaciones.push({
    tipo_principal: '',
    tipo_1: '',
    tipo_2: '',
    ingresos: null,
  });
}

function eliminarOcupacionIntegrante(integranteIndex: number, ocupacionIndex: number) {
  nuevoMarcador.value.integrantes[integranteIndex].ocupaciones.splice(
    ocupacionIndex,
    1
  );
}

function resetearTiposOcupacionIntegrante(integranteIndex: number, ocupacionIndex: number) {
  const ocupacion =
    nuevoMarcador.value.integrantes[integranteIndex].ocupaciones[
    ocupacionIndex
    ];
  ocupacion.tipo_1 = '';
  ocupacion.tipo_2 = '';
  ocupacion.ingresos = null;
}

// Funciones para manejar estudios
function agregarEstudio() {
  if (!nuevoMarcador.value.estudios) {
    nuevoMarcador.value.estudios = [];
  }
  nuevoMarcador.value.estudios.push({
    nivel: '',
  });
}

function eliminarEstudio(index: number) {
  if (nuevoMarcador.value.estudios) {
    nuevoMarcador.value.estudios.splice(index, 1);
  }
}

// Funciones para manejar ocupaciones
function agregarOcupacion() {
  if (!nuevoMarcador.value.ocupaciones) {
    nuevoMarcador.value.ocupaciones = [];
  }
  nuevoMarcador.value.ocupaciones.push({
    tipo_principal: '',
    tipo_1: '',
    tipo_2: '',
    ingresos: null,
  });
}

function eliminarOcupacion(index: number) {
  if (nuevoMarcador.value.ocupaciones) {
    nuevoMarcador.value.ocupaciones.splice(index, 1);
  }
}

// Funciones para manejar viviendas
function agregarVivienda() {
  if (!nuevoMarcador.value.viviendas) {
    nuevoMarcador.value.viviendas = [];
  }
  nuevoMarcador.value.viviendas.push({
    tipo: '',
    dominio: '',
    ambientes: '',
    baño: '',
    baño_opcion: '',
  });
}

function eliminarVivienda(index: number) {
  if (nuevoMarcador.value.viviendas) {
    nuevoMarcador.value.viviendas.splice(index, 1);
  }
}

// Funciones para manejar servicios
function agregarServicio() {
  if (!nuevoMarcador.value.servicios) {
    nuevoMarcador.value.servicios = [];
  }
  nuevoMarcador.value.servicios.push({
    nombre: '',
    opcion_servicio: '',
  });
}

function eliminarServicio(index: number) {
  if (nuevoMarcador.value.servicios) {
    nuevoMarcador.value.servicios.splice(index, 1);
  }
}

// Funciones para manejar salud general
function agregarSalud() {
  if (!nuevoMarcador.value.salud) {
    nuevoMarcador.value.salud = [];
  }
  nuevoMarcador.value.salud.push({
    cud: false,
    obra_social: false,
    problema_salud: '',
  });
}

function eliminarSalud(index: number) {
  if (nuevoMarcador.value.salud) {
    nuevoMarcador.value.salud.splice(index, 1);
  }
}

// Nuevos métodos para ocupaciones
function getTipoOcupacion1(tipoOcupacion: string) {
  return (opcionesTipoOcupacion1 as Record<string, string[]>)[tipoOcupacion] || [];
}

function getTipoOcupacion2(tipoOcupacion: string) {
  return (opcionesTipoOcupacion2 as Record<string, string[]>)[tipoOcupacion] || [];
}

function resetearTiposOcupacion(index: number) {
  nuevoMarcador.value.ocupaciones[index].tipo_1 = '';
  nuevoMarcador.value.ocupaciones[index].tipo_2 = '';
}

// Nuevos métodos para servicios
function getOpcionesxServicios(servicio: string) {
  return (opcionesxServicios as Record<string, string[]>)[servicio] || [];
}

function resetearOpcionServicio(index: number) {
  nuevoMarcador.value.servicios[index].opcion_servicio = '';
}

// Función para obtener las opciones de ayuda según el tipo
function getOpcionesAyuda(tipo: string) {
  return opcionesAyuda[tipo as keyof typeof opcionesAyuda] || [];
}

// ✅ FUNCIÓN ACTUALIZADA: Resetear ayuda cuando cambia el tipo
function resetearAyuda(index: number) {
  // Si cambias a SUBSIDIOS, limpia la ayuda
  if (nuevoMarcador.value.programas[index].tipo === 'SUBSIDIOS') {
    nuevoMarcador.value.programas[index].ayuda = '';
  } else {
    nuevoMarcador.value.programas[index].ayuda = '';
  }
}

function activarEdicionTemporal() {
  desactivarEdicionTemporal();

  if (marcadorTemporal) {
    modifyInteraction = new Modify({
      source: fuenteEdicion,
    });

    map.addInteraction(modifyInteraction);

    modifyInteraction.on('modifyend', () => {
      if (marcadorTemporal) {
        const coords = toLonLat(
          (marcadorTemporal.getGeometry() as Point).getCoordinates()
        );
        nuevoMarcador.value.longitud = coords[0];
        nuevoMarcador.value.latitud = coords[1];
      }
    });
  }
}

function desactivarEdicionTemporal() {
  if (modifyInteraction) {
    map.removeInteraction(modifyInteraction);
    modifyInteraction = null;
  }
}

// Función mejorada para generar PDF con diseño de tarjetas
async function generarPDF() {
  if (!gisStore.marcadorSeleccionado) {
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

    const marcador = gisStore.marcadorSeleccionado;

    // --- CONFIGURACIÓN OPTIMIZADA ---
    const CONFIG = {
      margins: { top: 12, right: 12, bottom: 15, left: 12 },
      pageWidth: new jsPDF('p', 'mm', 'a4').internal.pageSize.width,
      pageHeight: new jsPDF('p', 'mm', 'a4').internal.pageSize.height,
      colors: {
        primary: [25, 118, 210],
        success: [76, 175, 80],
        error: [244, 67, 54],
        warning: [255, 152, 0],
        info: [33, 150, 243],
        text: [33, 33, 33],
        textSecondary: [117, 117, 117],
        cardBg: [255, 255, 255],
        cardBorder: [220, 220, 220],
      },
      fonts: {
        title: { size: 16, style: 'bold' },
        cardTitle: { size: 10, style: 'bold' },
        cardLabel: { size: 8, style: 'bold' },
        cardValue: { size: 8, style: 'normal' },
        small: { size: 7, style: 'normal' },
        tiny: { size: 6, style: 'normal' },
      },
      card: {
        padding: 5,
        margin: 5,
        cornerRadius: 1,
        headerHeight: 8,
      },
    };

    // --- CLASE PARA ENCAPSULAR TODA LA LÓGICA DE GENERACIÓN ---
    class PDFGenerator {
      doc: jsPDF;
      data: Marcador;
      yPos: number;
      contentWidth: number;

      constructor(data: Marcador) {
        this.doc = new jsPDF('p', 'mm', 'a4');
        this.data = data;
        this.yPos = CONFIG.margins.top;
        this.contentWidth =
          CONFIG.pageWidth - CONFIG.margins.left - CONFIG.margins.right;
      }

      // --- FUNCIONES AUXILIARES ---
      _getSafeValue(value: unknown, defaultValue = 'N/A') {
        if (value === null || value === undefined || value === '') {
          return defaultValue;
        }
        const cleaned = String(value)
          .replace(/[^\w\s\-.,;:()\[\]\/áéíóúÁÉÍÓÚñÑüÜ]/g, '')
          .trim()
          .replace(/\s+/g, ' ');
        return cleaned || defaultValue;
      }

      _setColor(colorArray: readonly number[]) {
        this.doc.setTextColor(colorArray[0]!, colorArray[1]!, colorArray[2]!);
      }

      _setFont(fontConfig: { size: number; style: string }) {
        this.doc.setFontSize(fontConfig.size);
        this.doc.setFont('helvetica', fontConfig.style);
      }

      _checkPageBreak(requiredSpace = 25) {
        if (
          this.yPos >
          CONFIG.pageHeight - CONFIG.margins.bottom - requiredSpace
        ) {
          this.doc.addPage();
          this.yPos = CONFIG.margins.top + 5;
          return true;
        }
        return false;
      }

      // MEJORA: Función para crear tarjetas con mejor distribución y centrado
      _createCard(title: string, x: number, y: number, width: number, height: number, color: readonly number[] = CONFIG.colors.primary) {
        // Sombra más sutil
        this.doc.setFillColor(240, 240, 240);
        this.doc.rect(x + 0.5, y + 0.5, width, height, 'F');

        // Fondo y borde de la tarjeta con mejor contraste
        this.doc.setFillColor(CONFIG.colors.cardBg[0]!, CONFIG.colors.cardBg[1]!, CONFIG.colors.cardBg[2]!);
        this.doc.setDrawColor(CONFIG.colors.cardBorder[0]!, CONFIG.colors.cardBorder[1]!, CONFIG.colors.cardBorder[2]!);
        this.doc.setLineWidth(0.2);
        this.doc.rect(x, y, width, height, 'FD');

        // Header de la tarjeta con gradiente visual
        this.doc.setFillColor(color[0]!, color[1]!, color[2]!);
        this.doc.rect(x, y, width, CONFIG.card.headerHeight, 'F');

        // Título de la tarjeta centrado
        this._setFont(CONFIG.fonts.cardTitle);
        this._setColor([255, 255, 255]);
        const titleText = this._getSafeValue(title).toUpperCase();
        const titleWidth = this.doc.getTextWidth(titleText);
        const titleX = x + (width - titleWidth) / 2; // Centrar el título
        this.doc.text(titleText, titleX, y + 6);

        return {
          contentX: x + CONFIG.card.padding,
          contentY: y + CONFIG.card.headerHeight + CONFIG.card.padding + 1,
          contentWidth: width - CONFIG.card.padding * 2,
        };
      }

      // Función para agregar campos en una o más columnas con mejor distribución
      _addCardFields(card: { contentX: number; contentY: number; contentWidth: number }, fields: { label: string; value: unknown }[], columns = 1) {
        let currentY = card.contentY;
        let maxY = currentY;
        const columnWidth = card.contentWidth / columns;
        const lineHeight = 4;
        const fieldSpacing = 8; // Espacio entre campos
        const columnPadding = 3; // Padding entre columnas

        // Filtrar campos válidos primero
        const validFields = fields.filter(
          (field: { label: string; value: unknown }) => this._getSafeValue(field.value) !== 'N/A'
        );

        if (validFields.length === 0) {
          this._setFont(CONFIG.fonts.cardValue);
          this._setColor(CONFIG.colors.textSecondary);
          this.doc.text(
            'Sin información disponible',
            card.contentX + 2,
            currentY
          );
          return currentY + lineHeight;
        }

        // Organizar campos en filas para mejor distribución
        const fieldsPerRow = columns;
        const rows = Math.ceil(validFields.length / fieldsPerRow);

        for (let row = 0; row < rows; row++) {
          let rowMaxY = currentY;

          for (let col = 0; col < fieldsPerRow; col++) {
            const fieldIndex = row * fieldsPerRow + col;
            if (fieldIndex >= validFields.length) break;

            const field = validFields[fieldIndex];
            const colX = card.contentX + col * (columnWidth + columnPadding);
            const availableWidth = columnWidth - columnPadding;

            let fieldY = currentY;

            // Etiqueta del campo con mejor posicionamiento
            this._setFont(CONFIG.fonts.cardLabel);
            this._setColor(CONFIG.colors.textSecondary);
            this.doc.text(`${field.label}:`, colX + 1, fieldY);
            fieldY += lineHeight;

            // Valor del campo con texto justificado
            this._setFont(CONFIG.fonts.cardValue);
            this._setColor(CONFIG.colors.text);

            const valueLines = this.doc.splitTextToSize(
              this._getSafeValue(field.value),
              availableWidth - 2
            );

            valueLines.forEach((line: string, lineIndex: number) => {
              this.doc.text(line, colX + 1, fieldY + lineIndex * lineHeight);
            });

            fieldY += valueLines.length * lineHeight;
            rowMaxY = Math.max(rowMaxY, fieldY);
          }

          currentY = rowMaxY + fieldSpacing;
          maxY = Math.max(maxY, currentY);
        }

        return maxY;
      }

      // --- FUNCIONES PARA GENERAR CADA SECCIÓN DEL PDF ---

      _addHeader() {
        this.doc.setFillColor(CONFIG.colors.primary[0]!, CONFIG.colors.primary[1]!, CONFIG.colors.primary[2]!);
        this.doc.rect(
          CONFIG.margins.left - 5,
          this.yPos - 3,
          this.contentWidth + 10,
          20,
          'F'
        );
        this._setFont(CONFIG.fonts.title);
        this._setColor([255, 255, 255]);
        const titleText = 'REPORTE DE INFORMACIÓN PERSONAL';
        const titleX =
          (CONFIG.pageWidth - this.doc.getTextWidth(titleText)) / 2;
        this.doc.text(titleText, titleX, this.yPos + 8);
        this._setFont(CONFIG.fonts.small);
        const subtitleText = `Generado: ${new Date().toLocaleDateString(
          'es-ES'
        )} ${new Date().toLocaleTimeString('es-ES')}`;
        const subtitleX =
          (CONFIG.pageWidth - this.doc.getTextWidth(subtitleText)) / 2;
        this.doc.text(subtitleText, subtitleX, this.yPos + 14);
        this.yPos += 25;
      }

      _addBasicInfoCard() {
        const fields = [
          {
            label: 'Nombre Completo',
            value: `${this._getSafeValue(
              this.data.nombre
            )} ${this._getSafeValue(this.data.apellido)}`,
          },
          { label: 'DNI', value: this.data.dni },
          { label: 'Teléfono', value: this.data.telefono },
          { label: 'Domicilio', value: this.data.direccion },
          { label: 'Barrio', value: this.data.barrio },
          { label: 'Tiempo Residencia', value: this.data.tiempo_residencia },
        ];

        // Calcular altura dinámicamente basada en el contenido
        const validFields = fields.filter(
          (f) => this._getSafeValue(f.value) !== 'N/A'
        );
        const rows = Math.ceil(validFields.length / 2);
        const cardHeight =
          CONFIG.card.headerHeight + CONFIG.card.padding * 3 + rows * 12 + 5;

        this._checkPageBreak(cardHeight);
        const card = this._createCard(
          'INFORMACIÓN BÁSICA',
          CONFIG.margins.left,
          this.yPos,
          this.contentWidth,
          cardHeight,
          CONFIG.colors.primary
        );

        this._addCardFields(card, fields, 2);
        this.yPos += cardHeight + CONFIG.card.margin;
      }

      _addEducationHealthCards() {
        const cardWidth = (this.contentWidth - CONFIG.card.margin) / 2;
        const estudios =
          this.data.estudios
            ?.map((e) => this._getSafeValue(e.nivel))
            .filter((e) => e !== 'N/A') || [];

        const saludItems = this.data.salud || [];

        // Calcular alturas dinámicamente
        const alturaEstudios = Math.max(
          35,
          CONFIG.card.headerHeight +
          CONFIG.card.padding * 2 +
          estudios.length * 5 +
          10
        );
        const alturaSalud = Math.max(
          35,
          CONFIG.card.headerHeight +
          CONFIG.card.padding * 2 +
          saludItems.length * 10 +
          10
        );
        const requiredHeight =
          Math.max(alturaEstudios, alturaSalud) + CONFIG.card.margin;

        this._checkPageBreak(requiredHeight);

        // Tarjeta de Educación con mejor distribución
        const studyCard = this._createCard(
          'EDUCACIÓN',
          CONFIG.margins.left,
          this.yPos,
          cardWidth,
          alturaEstudios,
          CONFIG.colors.info
        );

        let studyY = studyCard.contentY;
        if (estudios.length > 0) {
          estudios.forEach((item: string, index: number) => {
            this._setFont(CONFIG.fonts.cardValue);
            this._setColor(CONFIG.colors.text);
            this.doc.text(`• ${item}`, studyCard.contentX + 2, studyY);
            studyY += 5;
          });
        } else {
          this._setFont(CONFIG.fonts.cardValue);
          this._setColor(CONFIG.colors.textSecondary);
          const noInfoText = 'Sin información disponible';
          const textWidth = this.doc.getTextWidth(noInfoText);
          const centeredX =
            studyCard.contentX + (studyCard.contentWidth - textWidth) / 2;
          this.doc.text(noInfoText, centeredX, studyY + 10);
        }

        // Tarjeta de Salud con mejor organización
        const healthCard = this._createCard(
          'SALUD',
          CONFIG.margins.left + cardWidth + CONFIG.card.margin,
          this.yPos,
          cardWidth,
          alturaSalud,
          CONFIG.colors.error
        );

        let healthY = healthCard.contentY;
        if (saludItems.length > 0) {
          saludItems.forEach((item: (typeof saludItems)[number]) => {
            const problema = this._getSafeValue(item.problema_salud);
            if (problema !== 'N/A') {
              this._setFont(CONFIG.fonts.cardValue);
              this._setColor(CONFIG.colors.text);

              // Dividir texto largo si es necesario
              const problemLines = this.doc.splitTextToSize(
                `• ${problema}`,
                healthCard.contentWidth - 8
              );

              problemLines.forEach((line: string, lineIndex: number) => {
                this.doc.text(
                  line,
                  healthCard.contentX + 2,
                  healthY + lineIndex * 4
                );
              });

              healthY += problemLines.length * 4;

              // Información de cobertura en línea separada
              let cobertura = [];
              if (item.cud) cobertura.push('CUD');
              if (item.obra_social) cobertura.push('Obra Social');

              if (cobertura.length > 0) {
                this._setFont(CONFIG.fonts.tiny);
                this._setColor(CONFIG.colors.textSecondary);
                this.doc.text(
                  `    Cobertura: ${cobertura.join(', ')}`,
                  healthCard.contentX + 4,
                  healthY
                );
                healthY += 4;
              }
              healthY += 2; // Espacio entre items
            }
          });
        } else {
          this._setFont(CONFIG.fonts.cardValue);
          this._setColor(CONFIG.colors.textSecondary);
          const noInfoText = 'Sin información disponible';
          const textWidth = this.doc.getTextWidth(noInfoText);
          const centeredX =
            healthCard.contentX + (healthCard.contentWidth - textWidth) / 2;
          this.doc.text(noInfoText, centeredX, healthY + 10);
        }

        this.yPos += requiredHeight;
      }

      _addHousingCard() {
        const viviendas = this.data.viviendas;
        if (!viviendas || viviendas.length === 0) {
          const cardHeight = 35;
          const card = this._createCard(
            'VIVIENDA',
            CONFIG.margins.left,
            this.yPos,
            this.contentWidth,
            cardHeight,
            CONFIG.colors.warning
          );
          this._setFont(CONFIG.fonts.cardValue);
          this._setColor(CONFIG.colors.textSecondary);
          const noInfoText = 'Sin información de vivienda disponible';
          const textWidth = this.doc.getTextWidth(noInfoText);
          const centeredX = card.contentX + (card.contentWidth - textWidth) / 2;
          this.doc.text(noInfoText, centeredX, card.contentY + 8);
          this.yPos += cardHeight + CONFIG.card.margin;
          return;
        }

        // Calcular altura dinámicamente basada en el número de viviendas
        const alturaVivienda =
          CONFIG.card.headerHeight +
          CONFIG.card.padding * 2 +
          viviendas.length * 25 +
          10;
        this._checkPageBreak(alturaVivienda);

        const card = this._createCard(
          'VIVIENDA',
          CONFIG.margins.left,
          this.yPos,
          this.contentWidth,
          alturaVivienda,
          CONFIG.colors.warning
        );

        let currentY = card.contentY;

        viviendas.forEach((vivienda, index) => {
          // Separador visual entre viviendas
          if (index > 0) {
            this.doc.setDrawColor(230, 230, 230);
            this.doc.setLineWidth(0.1);
            this.doc.line(
              card.contentX,
              currentY - 2,
              card.contentX + card.contentWidth,
              currentY - 2
            );
            currentY += 3;
          }

          // Título de la vivienda si hay más de una
          if (viviendas.length > 1) {
            this._setFont(CONFIG.fonts.cardLabel);
            this._setColor(CONFIG.colors.primary);
            this.doc.text(`VIVIENDA ${index + 1}:`, card.contentX, currentY);
            currentY += 5;
          }

          const fields = [
            { label: 'Tipo', value: vivienda.tipo },
            { label: 'Dominio', value: vivienda.dominio },
            { label: 'Ambientes', value: vivienda.ambientes },
            {
              label: 'Baño',
              value: `${this._getSafeValue(
                vivienda.baño
              )} (${this._getSafeValue(vivienda.baño_opcion)})`,
            },
          ];

          // Usar distribución en 2 columnas para mejor aprovechamiento del espacio
          this._addCardFields({ ...card, contentY: currentY }, fields, 2);
          currentY += 18; // Espacio para la siguiente vivienda
        });

        this.yPos += alturaVivienda + CONFIG.card.margin;
      }

      _addOccupationCard() {
        const ocupaciones = this.data.ocupaciones;
        if (!ocupaciones || ocupaciones.length === 0) {
          const card = this._createCard(
            'OCUPACIÓN',
            CONFIG.margins.left,
            this.yPos,
            this.contentWidth,
            22,
            CONFIG.colors.success
          );
          this._setFont(CONFIG.fonts.cardValue);
          this._setColor(CONFIG.colors.textSecondary);
          this.doc.text(
            'Sin ocupaciones registradas',
            card.contentX,
            card.contentY
          );
          this.yPos += 22 + CONFIG.card.margin;
          return;
        }

        const alturaOcupaciones = 20 + ocupaciones.length * 20;
        this._checkPageBreak(alturaOcupaciones);
        const card = this._createCard(
          'OCUPACIÓN',
          CONFIG.margins.left,
          this.yPos,
          this.contentWidth,
          alturaOcupaciones,
          CONFIG.colors.success
        );
        let currentY = card.contentY;

        ocupaciones.forEach((ocupacion: (typeof ocupaciones)[number], index: number) => {
          const fields = [
            {
              label: `Ocupación ${index + 1}`,
              value: ocupacion.nombre || ocupacion.tipo_principal,
            },
            {
              label: 'Tipo',
              value: `${ocupacion.tipo_1} - ${ocupacion.tipo_2}`,
            },
            {
              label: 'Ingresos',
              value: ocupacion.ingresos
                ? `$${ocupacion.ingresos.toLocaleString('es-ES')}`
                : 'N/A',
            },
          ];
          this._addCardFields({ ...card, contentY: currentY }, fields, 1);
          currentY += 20;
        });

        this.yPos += alturaOcupaciones + CONFIG.card.margin;
      }

      _addMembersCard() {
        const integrantes = this.data.integrantes;
        if (!integrantes || integrantes.length === 0) {
          const cardHeight = 35;
          const card = this._createCard(
            'INTEGRANTES DEL HOGAR',
            CONFIG.margins.left,
            this.yPos,
            this.contentWidth,
            cardHeight,
            CONFIG.colors.primary
          );
          this._setFont(CONFIG.fonts.cardValue);
          this._setColor(CONFIG.colors.textSecondary);
          const noInfoText = 'No hay integrantes registrados';
          const textWidth = this.doc.getTextWidth(noInfoText);
          const centeredX = card.contentX + (card.contentWidth - textWidth) / 2;
          this.doc.text(noInfoText, centeredX, card.contentY + 8);
          this.yPos += cardHeight + CONFIG.card.margin;
          return;
        }

        // Calcular altura dinámicamente
        let alturaCalculada =
          CONFIG.card.headerHeight + CONFIG.card.padding * 2 + 25; // Para estadísticas
        integrantes.forEach((integrante) => {
          alturaCalculada += 8; // Línea básica del integrante
          if (integrante.ocupaciones && integrante.ocupaciones.length > 0) {
            alturaCalculada += integrante.ocupaciones.length * 4; // Ocupaciones
          }
        });

        this._checkPageBreak(alturaCalculada);
        const card = this._createCard(
          'INTEGRANTES DEL HOGAR',
          CONFIG.margins.left,
          this.yPos,
          this.contentWidth,
          alturaCalculada,
          CONFIG.colors.primary
        );

        let currentY = card.contentY;

        // Estadísticas del hogar en un área destacada
        const totalIntegrantes = integrantes.length;
        const edadesValidas = integrantes
          .filter((i) => i.edad !== null && !isNaN(i.edad))
          .map((i) => i.edad as number);
        const edadPromedio =
          edadesValidas.length > 0
            ? Math.round(
              edadesValidas.reduce((sum, edad) => sum + edad, 0) /
              edadesValidas.length
            )
            : 'N/A';

        // Área de estadísticas con fondo sutil
        this.doc.setFillColor(248, 249, 250);
        this.doc.rect(card.contentX, currentY - 1, card.contentWidth, 12, 'F');

        const fields = [
          { label: 'Total Integrantes', value: `${totalIntegrantes} personas` },
          {
            label: 'Edad Promedio',
            value: edadPromedio !== 'N/A' ? `${edadPromedio} años` : 'N/A',
          },
        ];

        currentY = this._addCardFields(
          { ...card, contentY: currentY },
          fields,
          2
        );
        currentY += 5;

        // Separador visual
        this.doc.setDrawColor(CONFIG.colors.primary[0]!, CONFIG.colors.primary[1]!, CONFIG.colors.primary[2]!);
        this.doc.setLineWidth(0.2);
        this.doc.line(
          card.contentX,
          currentY,
          card.contentX + card.contentWidth,
          currentY
        );
        currentY += 5;

        // Título de la sección de detalle
        this._setFont(CONFIG.fonts.cardLabel);
        this._setColor(CONFIG.colors.primary);
        this.doc.text('DETALLE DE INTEGRANTES:', card.contentX, currentY);
        currentY += 6;

        // Lista de integrantes con mejor formato
        integrantes.forEach((integrante, index) => {
          this._setFont(CONFIG.fonts.cardValue);
          this._setColor(CONFIG.colors.text);

          const nombre = this._getSafeValue(integrante.nombre);
          const apellido = this._getSafeValue(integrante.apellido);
          const edad = this._getSafeValue(integrante.edad);
          const vinculo = this._getSafeValue(integrante.vinculo);

          const integranteText = `${index + 1
            }. ${nombre} ${apellido} (${edad} años) - ${vinculo}`;

          // Dividir texto si es muy largo
          const integranteLines = this.doc.splitTextToSize(
            integranteText,
            card.contentWidth - 8
          );

          integranteLines.forEach((line: string, lineIndex: number) => {
            this.doc.text(line, card.contentX + 2, currentY + lineIndex * 4);
          });

          currentY += integranteLines.length * 4;

          // Ocupaciones del integrante con indentación
          if (integrante.ocupaciones && integrante.ocupaciones.length > 0) {
            integrante.ocupaciones.forEach((ocupacion) => {
              const tipoPrincipal = this._getSafeValue(
                ocupacion.tipo_principal
              );
              const tipo1 = this._getSafeValue(ocupacion.tipo_1);
              const tipo2 = this._getSafeValue(ocupacion.tipo_2);
              const ingresos =
                ocupacion.ingresos && !isNaN(ocupacion.ingresos)
                  ? `$${ocupacion.ingresos.toLocaleString('es-ES')}`
                  : '';

              let ocupacionText = `    ⚬ Ocupación: ${tipoPrincipal}`;
              if (tipo1 !== 'N/A' || tipo2 !== 'N/A') {
                const tipos = [tipo1, tipo2].filter((t) => t && t !== 'N/A');
                if (tipos.length > 0) {
                  ocupacionText += ` (${tipos.join(' - ')})`;
                }
              }
              if (ingresos) {
                ocupacionText += ` | Ingresos: ${ingresos}`;
              }

              this._setFont(CONFIG.fonts.small);
              this._setColor(CONFIG.colors.textSecondary);

              const ocupacionLines = this.doc.splitTextToSize(
                ocupacionText,
                card.contentWidth - 12
              );

              ocupacionLines.forEach((line: string, lineIndex: number) => {
                this.doc.text(
                  line,
                  card.contentX + 6,
                  currentY + lineIndex * 3
                );
              });

              currentY += ocupacionLines.length * 3 + 1;
            });
          }

          currentY += 2; // Espacio entre integrantes
        });

        this.yPos += alturaCalculada + CONFIG.card.margin;
      }

      _addServicesAndProgramsCards() {
        const cardWidth = (this.contentWidth - CONFIG.card.margin) / 2;

        // Procesar servicios
        const conectados =
          this.data.servicios?.filter(
            (s) => s.opcion_servicio === 'Conectado'
          ) || [];
        const noConectados =
          this.data.servicios?.filter(
            (s) => s.opcion_servicio !== 'Conectado'
          ) || [];

        // Calcular altura de servicios dinámicamente
        let alturaServicios =
          CONFIG.card.headerHeight + CONFIG.card.padding * 2 + 5;
        if (conectados.length > 0) alturaServicios += 6 + conectados.length * 5;
        if (noConectados.length > 0)
          alturaServicios += 6 + noConectados.length * 5;
        if (conectados.length === 0 && noConectados.length === 0)
          alturaServicios += 15;

        // Procesar programas
        const activos =
          this.data.programas?.filter((p) => p.estado === 'activo') || [];
        const inactivos =
          this.data.programas?.filter((p) => p.estado !== 'activo') || [];

        // Calcular altura de programas dinámicamente
        let alturaProgramas =
          CONFIG.card.headerHeight + CONFIG.card.padding * 2 + 5;
        if (activos.length > 0) {
          alturaProgramas += 6;
          activos.forEach((p) => {
            alturaProgramas += 5; // Línea principal
            alturaProgramas += 3; // Espacio para fechas
            const notas = this._getSafeValue(p.notas);
            if (notas !== 'N/A') {
              const noteLines = this.doc.splitTextToSize(
                `Notas: ${notas}`,
                cardWidth - 15
              );
              alturaProgramas += noteLines.length * 3 + 2;
            }
          });
        }
        if (inactivos.length > 0) {
          alturaProgramas += 6;
          inactivos.forEach((p) => {
            alturaProgramas += 5; // Línea principal
            alturaProgramas += 3; // Espacio para fechas
          });
        }
        if (activos.length === 0 && inactivos.length === 0)
          alturaProgramas += 15;

        const requiredHeight =
          Math.max(alturaServicios, alturaProgramas) + CONFIG.card.margin;
        this._checkPageBreak(requiredHeight);

        // Tarjeta de Servicios con mejor organización
        const servicesCard = this._createCard(
          'SERVICIOS',
          CONFIG.margins.left,
          this.yPos,
          cardWidth,
          alturaServicios,
          CONFIG.colors.info
        );

        let servicesY = servicesCard.contentY;

        if (conectados.length > 0) {
          conectados.forEach((servicio) => {
            const nombre = this._getSafeValue(servicio.nombre);
            const opcion = this._getSafeValue(servicio.opcion_servicio);
            if (nombre !== 'N/A') {
              this._setFont(CONFIG.fonts.cardValue);
              this._setColor(CONFIG.colors.success); // Verde para conectados
              let serviceText = `• ${nombre}`;
              if (opcion !== 'N/A' && opcion !== 'Conectado') {
                serviceText += ` (${opcion})`;
              }
              // Dividir texto si es muy largo
              const serviceLines = this.doc.splitTextToSize(
                serviceText,
                cardWidth - 10
              );
              serviceLines.forEach((line: string, lineIndex: number) => {
                this.doc.text(
                  line,
                  servicesCard.contentX + 2,
                  servicesY + lineIndex * 4
                );
              });
              servicesY += serviceLines.length * 4 + 1;
            }
          });
        }

        if (noConectados.length > 0) {
          noConectados.forEach((servicio) => {
            const nombre = this._getSafeValue(servicio.nombre);
            const opcion = this._getSafeValue(servicio.opcion_servicio);
            if (nombre !== 'N/A') {
              this._setFont(CONFIG.fonts.cardValue);
              this._setColor(CONFIG.colors.error); // Rojo para no conectados
              let serviceText = `• ${nombre}`;
              if (opcion !== 'N/A' && opcion !== 'No conectado') {
                serviceText += ` (${opcion})`;
              }
              const serviceLines = this.doc.splitTextToSize(
                serviceText,
                cardWidth - 10
              );
              serviceLines.forEach((line: string, lineIndex: number) => {
                this.doc.text(
                  line,
                  servicesCard.contentX + 2,
                  servicesY + lineIndex * 4
                );
              });
              servicesY += serviceLines.length * 4 + 1;
            }
          });
        }

        if (conectados.length === 0 && noConectados.length === 0) {
          this._setFont(CONFIG.fonts.cardValue);
          this._setColor(CONFIG.colors.textSecondary);
          const noServicesText = 'Sin servicios registrados';
          const textWidth = this.doc.getTextWidth(noServicesText);
          const centeredX =
            servicesCard.contentX + (servicesCard.contentWidth - textWidth) / 2;
          this.doc.text(noServicesText, centeredX, servicesY + 8);
        }

        // Tarjeta de Programas con mejor distribución
        const programsCard = this._createCard(
          'PROGRAMAS SOCIALES',
          CONFIG.margins.left + cardWidth + CONFIG.card.margin,
          this.yPos,
          cardWidth,
          alturaProgramas,
          CONFIG.colors.warning
        );

        let programsY = programsCard.contentY;

        if (activos.length > 0) {
          activos.forEach((programa) => {
            const tipo = this._getSafeValue(programa.tipo);
            const ayuda = this._getSafeValue(programa.ayuda);
            const detalle = this._getSafeValue(programa.detalle);
            const notas = this._getSafeValue(programa.notas);

            // Formatear fechas
            const fechaInicio = programa.fechaInicio
              ? new Date(programa.fechaInicio).toLocaleDateString('es-ES')
              : 'N/A';
            const fechaFin = programa.fechaFin
              ? new Date(programa.fechaFin).toLocaleDateString('es-ES')
              : 'Sin fecha final';

            if (tipo !== 'N/A' || ayuda !== 'N/A') {
              this._setFont(CONFIG.fonts.cardValue);
              this._setColor(CONFIG.colors.success); // Verde para activos
              let programText = `• ${tipo}`;
              if (ayuda !== 'N/A') programText += ` - ${ayuda}`;
              if (detalle !== 'N/A') programText += ` (${detalle})`;

              const programLines = this.doc.splitTextToSize(
                programText,
                cardWidth - 10
              );
              programLines.forEach((line: string, lineIndex: number) => {
                this.doc.text(
                  line,
                  programsCard.contentX + 2,
                  programsY + lineIndex * 4
                );
              });
              programsY += programLines.length * 4;

              // Agregar fechas
              this._setFont(CONFIG.fonts.tiny);
              this._setColor(CONFIG.colors.textSecondary);
              const dateText = `Desde: ${fechaInicio} | Hasta: ${fechaFin}`;
              const dateLines = this.doc.splitTextToSize(
                dateText,
                cardWidth - 15
              );
              dateLines.forEach((line: string) => {
                this.doc.text(line, programsCard.contentX + 4, programsY);
                programsY += 3;
              });
              programsY += 1;

              if (notas !== 'N/A') {
                this._setFont(CONFIG.fonts.tiny);
                this._setColor(CONFIG.colors.textSecondary);
                const noteLines = this.doc.splitTextToSize(
                  `Notas: ${notas}`,
                  cardWidth - 15
                );
                noteLines.forEach((line: string) => {
                  this.doc.text(line, programsCard.contentX + 4, programsY);
                  programsY += 3;
                });
                programsY += 2;
              } else {
                programsY += 1;
              }
            }
          });
        }

        if (inactivos.length > 0) {
          inactivos.forEach((programa) => {
            const tipo = this._getSafeValue(programa.tipo);
            const ayuda = this._getSafeValue(programa.ayuda);
            const fechaInicio = programa.fechaInicio
              ? new Date(programa.fechaInicio).toLocaleDateString('es-ES')
              : 'N/A';
            const fechaFin = programa.fechaFin
              ? new Date(programa.fechaFin).toLocaleDateString('es-ES')
              : 'Sin fecha final';

            if (tipo !== 'N/A' || ayuda !== 'N/A') {
              this._setFont(CONFIG.fonts.cardValue);
              this._setColor(CONFIG.colors.textSecondary); // Gris para inactivos
              let programText = `• ${tipo}`;
              if (ayuda !== 'N/A') programText += ` - ${ayuda}`;

              const programLines = this.doc.splitTextToSize(
                programText,
                cardWidth - 10
              );
              programLines.forEach((line: string, lineIndex: number) => {
                this.doc.text(
                  line,
                  programsCard.contentX + 2,
                  programsY + lineIndex * 4
                );
              });
              programsY += programLines.length * 4;

              // Agregar fechas para inactivos
              this._setFont(CONFIG.fonts.tiny);
              this._setColor(CONFIG.colors.textSecondary);
              const dateText = `Desde: ${fechaInicio} | Hasta: ${fechaFin}`;
              const dateLines = this.doc.splitTextToSize(
                dateText,
                cardWidth - 15
              );
              dateLines.forEach((line: string) => {
                this.doc.text(line, programsCard.contentX + 4, programsY);
                programsY += 3;
              });
              programsY += 2;
            }
          });
        }

        if (activos.length === 0 && inactivos.length === 0) {
          this._setFont(CONFIG.fonts.cardValue);
          this._setColor(CONFIG.colors.textSecondary);
          const noProgramsText = 'Sin programas asignados';
          const textWidth = this.doc.getTextWidth(noProgramsText);
          const centeredX =
            programsCard.contentX + (programsCard.contentWidth - textWidth) / 2;
          this.doc.text(noProgramsText, centeredX, programsY + 8);
        }

        this.yPos += requiredHeight;
      }

      _addNotesCard() {
        const notasLimpias = this._getSafeValue(this.data.notas);
        if (notasLimpias !== 'N/A') {
          // Calcular altura dinámicamente con mejor espaciado
          const notasLines = this.doc.splitTextToSize(
            notasLimpias,
            this.contentWidth - CONFIG.card.padding * 2 - 4 // Margen interno adicional
          );
          const notasAltura =
            CONFIG.card.headerHeight +
            CONFIG.card.padding * 2 +
            notasLines.length * 5 +
            8;

          this._checkPageBreak(notasAltura);
          const notesCard = this._createCard(
            'NOTAS ADICIONALES',
            CONFIG.margins.left,
            this.yPos,
            this.contentWidth,
            notasAltura,
            [121, 85, 72] // Color marrón para notas
          );

          let notesY = notesCard.contentY + 2; // Espaciado inicial
          this._setFont(CONFIG.fonts.cardValue);
          this._setColor(CONFIG.colors.text);

          // Agregar las notas con mejor espaciado y alineación
          notasLines.forEach((linea: string, index: number) => {
            // Agregar un pequeño margen izquierdo para mejor legibilidad
            this.doc.text(linea.trim(), notesCard.contentX + 2, notesY);
            notesY += 5; // Espaciado entre líneas mejorado
          });

          this.yPos += notasAltura + CONFIG.card.margin;
        }
      }

      _addFooter() {
        const totalPages = this.doc.getNumberOfPages();
        for (let i = 1; i <= totalPages; i++) {
          this.doc.setPage(i);
          this.doc.setDrawColor(CONFIG.colors.primary[0]!, CONFIG.colors.primary[1]!, CONFIG.colors.primary[2]!);
          this.doc.setLineWidth(0.5);
          this.doc.line(
            CONFIG.margins.left,
            CONFIG.pageHeight - 12,
            CONFIG.pageWidth - CONFIG.margins.right,
            CONFIG.pageHeight - 12
          );
          this._setFont(CONFIG.fonts.tiny);
          this._setColor(CONFIG.colors.textSecondary);
          this.doc.text(
            `Sistema GIS - ${new Date().toLocaleDateString('es-ES')}`,
            CONFIG.margins.left,
            CONFIG.pageHeight - 6
          );
          this.doc.text(
            `Página ${i} de ${totalPages}`,
            CONFIG.pageWidth - CONFIG.margins.right - 15,
            CONFIG.pageHeight - 6
          );
        }
      }

      // --- ORDEN DE GENERACIÓN ---
      generate() {
        this._addHeader();
        this._addBasicInfoCard();
        this._addEducationHealthCards();
        this._addHousingCard();
        this._addOccupationCard();
        this._addMembersCard();
        this._addServicesAndProgramsCards();
        this._addNotesCard();
        this._addFooter();
        return this;
      }

      // --- FUNCIÓN FINAL PARA GUARDAR ---
      save() {
        const nombreLimpio = this._getSafeValue(this.data.nombre) || 'Usuario';
        const apellidoLimpio =
          this._getSafeValue(this.data.apellido) || 'Desconocido';
        const fileName = `Reporte_${nombreLimpio}_${apellidoLimpio}_${new Date().toISOString().split('T')[0]
          }.pdf`;
        const pdfBlob = this.doc.output('blob');
        const blobUrl = URL.createObjectURL(pdfBlob);
        const printWindow = window.open(blobUrl, '_blank');
        if (printWindow) {
          printWindow.onload = function () {
            printWindow.focus();
            setTimeout(() => printWindow.print(), 1000);
          };
        } else {
          const link = document.createElement('a');
          link.href = blobUrl;
          link.download = fileName;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          alert(
            'PDF generado y descargado. Verifique su carpeta de descargas.'
          );
        }
        setTimeout(() => URL.revokeObjectURL(blobUrl), 10000);
      }
    }

    // --- CÓDIGO FINAL SIMPLIFICADO ---
    const generator = new PDFGenerator(marcador);
    generator.generate().save();
  } catch (error: unknown) {
    console.error('Error detallado al generar el PDF:', error);
    const e = error as { message?: string };
    alert(
      `Error al generar el PDF: ${e.message ?? 'error desconocido'}. Verifique que jsPDF esté correctamente cargado.`
    );
  }
}

function abrirModal(coords: [number, number]) {
  if (permisos.value.soloLectura) {
    return;
  }
  const [lon, lat] = coords;

  nuevoMarcador.value = {
    nombre: '',
    apellido: '',
    direccion: '',
    telefono: '',
    dni: '',
    barrio: '',
    tiempo_residencia: '',
    estudios: [],
    ocupaciones: [],
    viviendas: [],
    servicios: [],
    salud: [],
    programas: [],
    integrantes: [],
    latitud: lat,
    longitud: lon,
    notas: '',
    icono: iconosDisponibles[0].value,
    anios: [],
  };

  if (marcadorTemporal) {
    fuenteEdicion.removeFeature(marcadorTemporal);
  }

  const iconoEdicion = '/marker-icon-7.png';

  marcadorTemporal = new Feature({
    geometry: new Point(fromLonLat([lon, lat])),
  });

  marcadorTemporal.set('icono', iconoEdicion);

  marcadorTemporal.setStyle(
    new Style({
      image: new Icon({
        src: iconoEdicion,
        scale: 0.15,
      }),
    })
  );

  fuenteEdicion.addFeature(marcadorTemporal);

  activarEdicionTemporal();
  modalVisible.value = true;
  editando.value = false;
}

function crearPuntoMarcador(marcador: Marcador): PuntoMarcador {
  const feature = new Feature({
    geometry: new Point(fromLonLat([marcador.longitud, marcador.latitud])),
    marcador,
  });
  feature.setId(marcador.id);
  return feature;
}

// Programas que el formulario no muestra (finalizados o cancelados)
let programasOcultos: any[] = [];

function editarMarcadorSeleccionado() {
  if (!gisStore.marcadorSeleccionado) return;

  const visibles = new Set((gisStore.marcadorSeleccionado.programas ?? []).map((p: any) => p.id));
  programasOcultos = JSON.parse(
    JSON.stringify((gisStore.marcadorSeleccionadoProgramasCompletos ?? []).filter((p: any) => !visibles.has(p.id))),
  );

  // Hacemos una copia profunda para mantener todos los campos
  nuevoMarcador.value = JSON.parse(
    JSON.stringify(gisStore.marcadorSeleccionado)
  );

  editando.value = true;
  modalVisible.value = true;

  // Si ya hay un marcador, lo eliminamos
  if (marcadorTemporal) {
    fuenteEdicion.removeFeature(marcadorTemporal);
  }

  // Crear marcador temporal con la posición existente
  const { longitud, latitud } = nuevoMarcador.value;

  marcadorTemporal = new Feature({
    geometry: new Point(fromLonLat([longitud as number, latitud as number])),
  });

  const iconoEdicion = '/marker-icon-7.png';

  marcadorTemporal.set('icono', iconoEdicion);

  marcadorTemporal.setStyle(
    new Style({
      image: new Icon({
        src: iconoEdicion,
        scale: 0.15,
      }),
    })
  );

  fuenteEdicion.addFeature(marcadorTemporal);

  // Activar edición
  activarEdicionTemporal();
}

function eliminarMarcadorSeleccionado() {
  if (!gisStore.marcadorSeleccionado) return;

  // Usar el diálogo de confirmación de Quasar
  $q.dialog({
    title: 'Confirmar eliminación',
    message: '¿Está seguro que desea eliminar este marcador?',
    cancel: true,
    persistent: true,
    ok: {
      color: 'negative',
      label: 'Eliminar',
    },
  }).onOk(async () => {
    // Si confirma, procedemos con la eliminación
    const id = gisStore.marcadorSeleccionado!.id;
    try {
      await gisStore.eliminarMarcador(id);
    } catch (error) {
      $q.notify({
        type: 'negative',
        message: mensajeDeError(error, 'No se pudo eliminar el marcador'),
        position: 'top',
      });
      return;
    }

    gisStore.cerrarInfo();

    // Mostrar notificación de éxito
    $q.notify({
      type: 'positive',
      message: 'Marcador eliminado correctamente',
      position: 'top',
    });
  });
}

function verInfoMarcador(marcador: Marcador) {
  seleccionarMarcadorEnMapa(marcador.id);

  const [x, y] = fromLonLat([marcador.longitud, marcador.latitud]);

  nextTick(() => {
    const anchoMapa = map.getSize()?.[0] ?? 0;
    const ficha = document.querySelector<HTMLElement>('.info-panel');
    const panel = drawerVisible.value ? document.querySelector<HTMLElement>('.pm-drawer') : null;
    const izquierda = ficha ? ficha.getBoundingClientRect().right : 0;
    const derecha = panel?.offsetWidth ?? 0;
    // Si casi no queda lugar libre (pantallas chicas), se centra normal
    const desvio = anchoMapa - izquierda - derecha > 120 ? (izquierda - derecha) / 2 : 0;

    const view = map.getView();
    view.animate({
      center: [x - desvio * view.getResolutionForZoom(17), y],
      duration: 500,
      zoom: 17,
    });
  });
}
let edicionDesdeTabla = false;

function volverATablaSiCorresponde() {
  if (!edicionDesdeTabla || cargaMapa.signal.aborted || route.path !== '/home') return;
  edicionDesdeTabla = false;
  router.back();
}

onMounted(async () => {
  const idEdicion = Number(route.query.editar);
  const id = idEdicion || marcadorVinculado;
  if (!Number.isInteger(id) || id <= 0) return;
  edicionDesdeTabla = Boolean(idEdicion) && router.options.history.state.edicionDesdeTabla === true;
  const falloNavegacion = await router.replace({ path: '/home' });
  if (falloNavegacion || cargaMapa.signal.aborted) return;
  if (idEdicion && !permisos.value.puedeEditar) {
    volverATablaSiCorresponde();
    return;
  }

  gisStore.cerrarInfo();
  try {
    if (!idEdicion && anioHistoricoVinculado !== null) {
      await seleccionarInformeAnual(id, anioHistoricoVinculado);
    } else {
      await gisStore.seleccionarMarcador(id, cargaMapa.signal);
    }
  } catch {
    return;
  }
  const marcador = gisStore.marcadorSeleccionado;
  if (cargaMapa.signal.aborted) return;
  if (marcador?.id !== id) {
    volverATablaSiCorresponde();
    return;
  }
  map.getView().setZoom(17);
  map.getView().setCenter(fromLonLat([marcador.longitud, marcador.latitud]));
  if (idEdicion) editarMarcadorSeleccionado();
});
</script>
<style>
.ficha-anio-aviso {
  background: rgba(242, 192, 55, 0.14);
  border: 1px solid rgba(242, 192, 55, 0.45);
  font-size: 13px;
}

.grupo-marcadores {
  width: 440px;
  max-width: 100%;
}

.grupo-marcadores-lista {
  max-height: min(56vh, 440px);
  overflow-y: auto;
}

/* Global: el anillo lo crea OpenLayers fuera de la plantilla */
.marcador-anillo {
  width: 62px;
  height: 62px;
  border-radius: 50%;
  border: 3px solid #1565c0;
  background: rgba(21, 101, 192, 0.18);
  pointer-events: none;
  animation: marcador-pulso 1.6s ease-out infinite;
}

@keyframes marcador-pulso {
  0% {
    box-shadow: 0 0 0 0 rgba(21, 101, 192, 0.55);
  }

  100% {
    box-shadow: 0 0 0 22px rgba(21, 101, 192, 0);
  }
}

@media (prefers-reduced-motion: reduce) {
  .marcador-anillo {
    animation: none;
  }
}
</style>
<style scoped>
.mapa--agregando {
  cursor: crosshair;
}

.agregar-control {
  position: fixed;
  left: 50%;
  bottom: 20px;
  transform: translateX(-50%);
  z-index: 500;
  white-space: nowrap;
}

.agregar-boton {
  box-shadow: var(--app-shadow-lg);
}

.agregar-aviso {
  padding: 8px 10px 8px 18px;
  border-radius: 999px;
  background: #1565c0;
  color: #fff;
  box-shadow: var(--app-shadow-lg);
  font-size: 0.9rem;
}

@media (max-width: 599px) {
  .agregar-aviso {
    white-space: normal;
    width: calc(100vw - 32px);
    border-radius: 14px;
  }
}

.header-gradient {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  position: relative;
}

.bg-white-transparent {
  background-color: rgba(255, 255, 255, 0.2) !important;
}

.info-card {
  border-radius: 12px;
  transition: all 0.3s ease;
  border: 1px solid #e0e0e0;
}

.info-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.integrante-card {
  border-radius: 12px;
  transition: all 0.3s ease;
  border: 1px solid #e0e0e0;
  background: linear-gradient(145deg, #ffffff 0%, #f8f9fa 100%);
}

.integrante-card:hover {
  transform: translateY(-1px);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
}

.programa-card {
  border-radius: 12px;
  border: 1px solid #e0e0e0;
  background: linear-gradient(145deg, #f8f9ff 0%, #ffffff 100%);
  transition: all 0.3s ease;
}

.programa-card:hover {
  transform: translateY(-1px);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
}

.section-title {
  display: flex;
  align-items: center;
  padding-bottom: 8px;
  border-bottom: 2px solid #f0f0f0;
}

.action-btn {
  transition: all 0.3s ease;
}

.action-btn:hover {
  transform: scale(1.1);
}

.info-panel {
  animation: slideIn 0.3s ease-out;
}

.absolute-top-right {
  position: absolute !important;
  top: 10px;
  right: 10px;
  z-index: 2;
  transform: translate(50%, -50%);
  /* lo saca un poco del div visualmente */
  opacity: 0.7;
  transition: opacity 0.2s ease;
  cursor: pointer;
}

.absolute-top-right:hover {
  opacity: 1;
}

.scroll-contenido {
  max-height: 250px;
  overflow-y: auto;
}

.fixed-top-right {
  position: fixed;
  top: 100px;
  right: 6px;
  z-index: 9999;
}

.lh-tight {
  line-height: 1.2;
}

/* Drawer de formulario agregar/editar marcador */
.form-drawer-header {
  background: linear-gradient(135deg, #1565C0 0%, #1976D2 60%, #2196F3 100%);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
}

.form-drawer-footer {
  border-top: 1px solid var(--app-border);
  background: var(--app-head);
}

.form-section-label {
  display: flex;
  align-items: center;
  padding: 4px 0;
}

.form-section-card {
  border-radius: 10px !important;
}

.section-title {
  display: flex;
  align-items: center;
  font-size: 1.1rem;
  font-weight: 600;
  color: #1976d2;
  margin-bottom: 8px;
}

.referencias-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(40px, 1fr));
  gap: 4px;
  padding: 4px;
  background: var(--app-head);
  border-radius: 6px;
}

.referencia-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 12px;
  background: var(--app-surface);
  border-radius: 8px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  transition: all 0.3s ease;
}

.referencia-item:hover {
  transform: translateY(-2px);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
}

.referencia-icon {
  margin-bottom: 8px;
}

.referencia-label {
  font-size: 0.75rem;
  text-align: center;
  color: #666;
  font-weight: 500;
}

.search-input {
  border-radius: 8px;
}

.marcador-numero {
  background: #1976d2;
  color: white;
  border-radius: 50%;
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.8rem;
  font-weight: bold;
  margin-right: 12px;
  flex-shrink: 0;
}

.min-width-0 {
  min-width: 0;
}

.flex-shrink-0 {
  flex-shrink: 0;
}

@keyframes slideIn {
  from {
    opacity: 0;
    transform: translateY(-20px);
  }

  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* Responsive adjustments */
@media (max-width: 600px) {

  .referencias-panel,
  .datos-actuales-panel {
    width: 90vw;
    left: 50%;
    transform: translateX(-50%);
    right: auto;
  }

  .referencias-panel {
    top: 1rem;
    max-height: 35vh;
  }

}

.tooltip-marcador {
  position: absolute;
  background: rgba(26, 34, 48, 0.94);
  color: white;
  padding: 7px 12px;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 500;
  white-space: nowrap;
  pointer-events: none;
  z-index: 1000;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.3);
  border: 1px solid rgba(255, 255, 255, 0.12);
  backdrop-filter: blur(10px);
  animation: tooltipFadeIn 0.2s ease-out;
}

@keyframes tooltipFadeIn {
  from {
    opacity: 0;
    transform: translateY(-5px);
  }

  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.mapa {
  width: 100%;
  height: 100vh;
  position: relative;
}

.no-scroll {
  overflow: hidden;
}

/* Paneles */
.referencias-panel,
.datos-actuales-panel {
  position: absolute;
  padding: 1rem;
  border-radius: 12px;
  box-shadow: 0 4px 24px rgba(15, 23, 42, 0.22);
  border: 1px solid var(--app-border);
  z-index: 10;
}

.info-panel {
  position: absolute;
  top: 12px;
  left: 12px;
  z-index: 10;
  border: 1px solid var(--app-border);
  box-shadow: var(--app-shadow-lg);
}

.info-panel-periodo {
  padding: 12px 16px;
  background: var(--app-head);
}

@media (max-width: 600px) {
  .info-panel {
    position: fixed;
    z-index: 600;
    top: auto;
    bottom: 10px;
    bottom: max(10px, env(safe-area-inset-bottom));
    left: 10px;
    right: 10px;
    --ficha-ancho: auto;
    animation: none;
  }
}

.referencias-panel {
  top: 1rem;
  right: 1rem;
  width: 300px;
  max-height: 20vh;
}

.datos-actuales-panel {
  position: absolute;
  right: 1rem;
  top: calc(1rem + 20vh + 0.5rem);
  /* fija desde arriba */
  max-height: calc(100vh - (1rem + 13vh + 8rem));
  bottom: 1rem;
  /* se adapta hasta el borde inferior */
  width: 300px;
  z-index: 9;
  overflow-y: auto;
  /* scroll solo si el contenido es mayor */
  scrollbar-width: none;
  /* Firefox */
  -ms-overflow-style: none;
  /* IE y Edge */
}

.datos-actuales-panel::-webkit-scrollbar {
  display: none;
  /* Chrome, Safari y Opera */
}

.year-filter-control {
  position: fixed;
  top: 68px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 500;
}

/* Modo oscuro: reemplaza fondos claros fijos */
body.body--dark .referencia-item {
  background: var(--app-head);
  border-color: var(--app-border);
}

body.body--dark .referencias-grid {
  background: transparent;
}

body.body--dark .form-drawer-footer {
  background: var(--app-head);
  border-top-color: var(--app-border);
}

body.body--dark .info-card,
body.body--dark .integrante-card,
body.body--dark .programa-card {
  background: var(--app-head);
  border-color: var(--app-border);
}
</style>
