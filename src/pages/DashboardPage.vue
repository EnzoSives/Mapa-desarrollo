<template>
  <q-page class="dashboard-page" :style-fn="estiloPagina">
    <div class="dashboard-content">
      <header class="dashboard-header">
        <div>
          <p class="dashboard-section">Dashboard</p>
          <h1>Resumen de atención social</h1>
          <p class="dashboard-description">
            Informes, programas y cobertura por barrio.
          </p>
        </div>

        <div class="year-filter">
          <label for="dashboard-year">Año de registro</label>
          <div class="year-control">
            <q-icon name="calendar_today" aria-hidden="true" />
            <select id="dashboard-year" v-model="anioSeleccionado">
              <option :value="null">Todos los años</option>
              <option
                v-for="anio in aniosDisponibles"
                :key="anio"
                :value="anio"
              >
                {{ anio }}
              </option>
            </select>
            <q-icon name="expand_more" aria-hidden="true" class="year-arrow" />
          </div>
        </div>
      </header>

      <section
        v-if="cargando"
        class="dashboard-card dashboard-state"
        role="status"
      >
        <q-spinner color="primary" size="32px" />
        <p>Cargando informes…</p>
      </section>
      <section
        v-else-if="errorDeCarga"
        class="dashboard-card dashboard-state"
        role="status"
      >
        <q-icon name="cloud_off" size="32px" aria-hidden="true" />
        <h2>No se pudieron cargar los informes</h2>
        <q-btn
          unelevated
          color="primary"
          label="Volver a intentar"
          @click="cargarDashboard"
        />
      </section>
      <section
        v-else-if="resumen.informes === 0"
        class="dashboard-card dashboard-state"
        role="status"
      >
        <q-icon name="description" size="32px" aria-hidden="true" />
        <h2>No hay informes registrados</h2>
        <p v-if="anioSeleccionado !== null">
          Elegí otro año para ver sus informes.
        </p>
      </section>

      <template v-else>
        <section
          class="summary-grid"
          aria-label="Totales del período"
          aria-live="polite"
        >
          <article
            v-for="metrica in metricas"
            :key="metrica.label"
            class="dashboard-card metric-card"
          >
            <div class="metric-icon" :class="metrica.color">
              <q-icon :name="metrica.icono" size="20px" aria-hidden="true" />
            </div>
            <div class="metric-label">{{ metrica.label }}</div>
            <div class="metric-value">{{ numero.format(metrica.valor) }}</div>
          </article>
        </section>

        <div class="primary-grid">
          <section
            class="dashboard-card detail-card"
            aria-labelledby="titulo-informes"
          >
            <div class="card-heading chart-heading">
              <div>
                <h2 id="titulo-informes">
                  {{
                    anioSeleccionado === null && !verTodosPorMes
                      ? 'Informes por año'
                      : 'Informes por mes'
                  }}
                </h2>
                <p>
                  {{
                    anioSeleccionado === null
                      ? 'Registros según su fecha de alta'
                      : 'Registros de ' + anioSeleccionado
                  }}
                </p>
              </div>
              <q-toggle
                v-if="anioSeleccionado === null && aniosDisponibles.length"
                v-model="verTodosPorMes"
                dense
                label="Ver por mes"
              />
              <q-toggle
                v-else-if="anioAnterior !== null"
                dense
                :model-value="comparacionActiva"
                :label="'Comparar con ' + anioAnterior"
                @update:model-value="comparar = $event"
              />
            </div>

            <div v-if="seriesInformes.length" class="chart-container">
              <apexchart
                :key="
                  String(anioSeleccionado) +
                  ':' +
                  verTodosPorMes +
                  ':' +
                  comparacionActiva
                "
                type="bar"
                height="252"
                width="100%"
                :options="opcionesGrafico"
                :series="seriesInformes"
              />
            </div>
            <p v-else class="panel-empty">No hay informes con fecha de alta.</p>
            <p v-if="sinFecha" class="chart-note">
              Informes sin fecha de alta: {{ numero.format(sinFecha) }}.
            </p>
          </section>

          <section
            class="dashboard-card detail-card"
            aria-labelledby="titulo-vulnerabilidad"
          >
            <header class="card-heading chart-heading">
              <div>
                <h2 id="titulo-vulnerabilidad">Vulnerabilidad</h2>
                <p>Distribución de informes por nivel</p>
              </div>
              <q-btn
                flat
                dense
                no-wrap
                :label="detalleVulnerabilidad ? 'Ver gráfico' : 'Ver detalle'"
                :aria-label="
                  detalleVulnerabilidad
                    ? 'Ver gráfico de vulnerabilidad'
                    : 'Ver detalle de vulnerabilidad'
                "
                @click="detalleVulnerabilidad = !detalleVulnerabilidad"
              />
            </header>
            <apexchart
              v-if="!detalleVulnerabilidad"
              :key="String(anioSeleccionado)"
              class="chart-container"
              type="donut"
              height="252"
              width="100%"
              :options="graficoVulnerabilidad"
              :series="nivelesConInformes.map((nivel) => nivel.cantidad)"
            />
            <div v-else>
              <div class="distribution-bar" aria-hidden="true">
                <span
                  v-for="nivel in distribucion"
                  :key="nivel.label"
                  :style="{
                    flexGrow: nivel.cantidad,
                    backgroundColor: nivel.color,
                  }"
                />
              </div>
              <ul class="distribution-list">
                <li v-for="nivel in distribucion" :key="nivel.label">
                  <span
                    class="level-dot"
                    :style="{ backgroundColor: nivel.color }"
                    aria-hidden="true"
                  />
                  <span>{{ nivel.label }}</span>
                  <strong>{{ numero.format(nivel.cantidad) }}</strong>
                  <span class="level-percent">{{
                    porcentaje.format(nivel.cantidad / resumen.informes)
                  }}</span>
                </li>
              </ul>
            </div>
          </section>
        </div>

        <div class="secondary-grid">
          <section
            class="dashboard-card detail-card"
            aria-labelledby="titulo-barrios"
          >
            <header class="card-heading chart-heading">
              <div>
                <h2 id="titulo-barrios">Informes por barrio</h2>
                <p>Barrio declarado en cada informe</p>
              </div>
              <q-btn
                v-if="resumen.barrios.length"
                flat
                dense
                no-wrap
                :label="detalleBarrios ? 'Ver gráfico' : 'Ver detalle'"
                :aria-label="
                  detalleBarrios
                    ? 'Ver gráfico por barrio'
                    : 'Ver detalle por barrio'
                "
                @click="detalleBarrios = !detalleBarrios"
              />
            </header>
            <apexchart
              v-if="resumen.barrios.length && !detalleBarrios"
              :key="String(anioSeleccionado)"
              class="chart-container"
              type="donut"
              height="286"
              width="100%"
              :options="graficoBarrios"
              :series="resumen.barrios.map((barrio) => barrio.cantidad)"
            />
            <ul
              v-else-if="resumen.barrios.length"
              id="dashboard-barrios"
              class="ranking-list"
            >
              <li v-for="barrio in barriosVisibles" :key="barrio.label">
                <div>
                  <span>{{ barrio.label }}</span
                  ><strong>{{ numero.format(barrio.cantidad) }}</strong>
                </div>
                <div class="ranking-track" aria-hidden="true">
                  <span
                    :style="{
                      width: porcentajeBarra(
                        barrio.cantidad,
                        resumen.barrios[0].cantidad
                      ),
                    }"
                  />
                </div>
              </li>
            </ul>
            <p v-else class="panel-empty">Todavía no hay barrios informados.</p>
            <div
              v-if="
                (detalleBarrios && resumen.barrios.length > 5) ||
                resumen.sinBarrio
              "
              class="panel-footer"
            >
              <p v-if="resumen.sinBarrio" class="chart-note">
                Sin barrio: {{ numero.format(resumen.sinBarrio) }}.
              </p>
              <q-btn
                v-if="detalleBarrios && resumen.barrios.length > 5"
                flat
                dense
                :label="
                  verTodosLosBarrios ? 'Mostrar menos' : 'Ver todos los barrios'
                "
                :icon-right="verTodosLosBarrios ? 'expand_less' : 'expand_more'"
                :aria-expanded="verTodosLosBarrios"
                aria-controls="dashboard-barrios"
                @click="verTodosLosBarrios = !verTodosLosBarrios"
              />
            </div>
          </section>

          <section
            class="dashboard-card detail-card"
            aria-labelledby="titulo-programas"
          >
            <header class="card-heading chart-heading">
              <div>
                <h2 id="titulo-programas">Programas por tipo</h2>
                <p>
                  Programas registrados como activos en los informes del período
                </p>
              </div>
              <q-btn
                v-if="resumen.programas.length"
                flat
                dense
                no-wrap
                :label="detalleProgramas ? 'Ver gráfico' : 'Ver detalle'"
                :aria-label="
                  detalleProgramas
                    ? 'Ver gráfico de programas'
                    : 'Ver detalle de programas'
                "
                @click="detalleProgramas = !detalleProgramas"
              />
            </header>
            <apexchart
              v-if="resumen.programas.length && !detalleProgramas"
              :key="String(anioSeleccionado)"
              class="chart-container"
              type="bar"
              :height="Math.max(252, 60 + resumen.programas.length * 35)"
              width="100%"
              :options="graficoProgramas"
              :series="seriesProgramas"
            />
            <ul
              v-else-if="resumen.programas.length"
              class="ranking-list ranking-programas"
            >
              <li v-for="programa in resumen.programas" :key="programa.label">
                <div>
                  <span>{{ programa.label }}</span
                  ><strong>{{ numero.format(programa.cantidad) }}</strong>
                </div>
                <div class="ranking-track" aria-hidden="true">
                  <span
                    :style="{
                      width: porcentajeBarra(
                        programa.cantidad,
                        resumen.programas[0].cantidad
                      ),
                    }"
                  />
                </div>
              </li>
            </ul>
            <p v-else class="panel-empty">
              No hay programas activos en estos informes.
            </p>
          </section>
        </div>

        <section
          class="dashboard-card detail-card"
          aria-labelledby="titulo-familias"
        >
          <header class="card-heading">
            <h2 id="titulo-familias">Perfil familiar</h2>
            <p>
              CUD y obra social informados por la persona titular o sus
              integrantes.
            </p>
          </header>
          <dl class="family-grid">
            <div
              v-for="metrica in metricasFamiliares"
              :key="metrica.label"
              class="family-metric"
            >
              <dt>{{ metrica.label }}</dt>
              <dd>
                {{ metrica.valor }}
                <span class="family-detail">{{ metrica.detalle }}</span>
              </dd>
            </div>
          </dl>
        </section>
      </template>
    </div>
  </q-page>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useQuasar } from 'quasar';
import type { ApexOptions } from 'apexcharts';
import { useGisStore } from 'src/stores/gisStore';
import type { Marcador } from 'src/stores/gisStore';

const $q = useQuasar();
const gisStore = useGisStore();
const carga = new AbortController();
const estiloPagina = (offset: number) => ({
  '--dashboard-offset': offset + 'px',
});
const cargando = ref(gisStore.anioMarcadores !== null);
const errorDeCarga = ref(false);
const anioSeleccionado = ref<number | null>(null);
const comparar = ref(false);
const verTodosPorMes = ref(false);
const detalleVulnerabilidad = ref(false);
const detalleBarrios = ref(false);
const detalleProgramas = ref(false);
const verTodosLosBarrios = ref(false);
const numero = new Intl.NumberFormat('es-AR');
const decimal = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 1 });
const porcentaje = new Intl.NumberFormat('es-AR', { style: 'percent' });
const fechaLocal = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Argentina/Buenos_Aires',
  year: 'numeric',
  month: 'numeric',
});
const meses = [
  'Ene',
  'Feb',
  'Mar',
  'Abr',
  'May',
  'Jun',
  'Jul',
  'Ago',
  'Sep',
  'Oct',
  'Nov',
  'Dic',
];

const niveles = [
  { label: 'Alta', icono: '/marker-icon.png', color: '#e5483b' },
  { label: 'Media', icono: '/marker-icon-2.png', color: '#8268c4' },
  { label: 'Baja', icono: '/marker-icon-3.png', color: '#36a36a' },
  { label: 'Específica', icono: '/marker-icon-4.png', color: '#dda522' },
  { label: 'Sin clasificar', icono: '', color: '#8295ad' },
];

const barriosCanonicos = new Map<string, string>([
  ['san martin a', 'San Martín A'],
  ['san martin b', 'San Martín B'],
  ['kenedy', 'Kenedy'],
  ['kennedy', 'Kenedy'],
  ['los pinos', 'Los Pinos'],
  ['pinos', 'Los Pinos'],
  ['belgrano', 'Belgrano'],
  ['barrio norte', 'Barrio Norte'],
  ['norte', 'Barrio Norte'],
  ['barrio centro', 'Barrio Centro'],
  ['centro', 'Barrio Centro'],
  ['quintanilla', 'Quintanilla'],
  ['zona rural', 'Zona Rural'],
  ['rural', 'Zona Rural'],
  ['otro', 'Otro'],
]);

const marcadores = computed(() =>
  gisStore.anioMarcadores === null ? gisStore.marcadores : []
);

const informesPorAnio = computed(() => {
  const registros = new Map<
    number,
    { informes: Marcador[]; meses: number[] }
  >();
  for (const marcador of marcadores.value) {
    if (!marcador.fechaCreacion) continue;
    const soloFecha = /^\d{4}-\d{2}-\d{2}$/.test(marcador.fechaCreacion);
    const fecha = new Date(
      soloFecha ? marcador.fechaCreacion + 'T12:00:00Z' : marcador.fechaCreacion
    );
    if (!Number.isFinite(fecha.getTime())) continue;
    const partes = fechaLocal.formatToParts(fecha);
    const anio = Number(partes.find(({ type }) => type === 'year')?.value);
    const mes = Number(partes.find(({ type }) => type === 'month')?.value) - 1;
    let periodo = registros.get(anio);
    if (!periodo) {
      periodo = { informes: [], meses: meses.map(() => 0) };
      registros.set(anio, periodo);
    }
    periodo.informes.push(marcador);
    periodo.meses[mes]++;
  }
  return registros;
});

const aniosDisponibles = computed(() =>
  Array.from(informesPorAnio.value.keys()).sort((a, b) => b - a)
);
const aniosDelGrafico = computed(() => [...aniosDisponibles.value].reverse());
const mesesConInformes = computed(() =>
  aniosDelGrafico.value.flatMap((anio) =>
    (informesPorAnio.value.get(anio)?.meses ?? [])
      .map((cantidad, mes) => ({ label: meses[mes] + ' ' + anio, cantidad }))
      .filter(({ cantidad }) => cantidad > 0)
  )
);
const sinFecha = computed(() =>
  anioSeleccionado.value === null
    ? marcadores.value.length -
      aniosDisponibles.value.reduce(
        (total, anio) =>
          total + (informesPorAnio.value.get(anio)?.informes.length ?? 0),
        0
      )
    : 0
);

const informesDelPeriodo = computed(() =>
  anioSeleccionado.value === null
    ? marcadores.value
    : informesPorAnio.value.get(anioSeleccionado.value)?.informes ?? []
);
const anioAnterior = computed(() => {
  if (anioSeleccionado.value === null) return null;
  const anterior = anioSeleccionado.value - 1;
  return informesPorAnio.value.has(anterior) ? anterior : null;
});
const comparacionActiva = computed(
  () => comparar.value && anioAnterior.value !== null
);

function sumarCategoria(categorias: Map<string, number>, label: string) {
  categorias.set(label, (categorias.get(label) ?? 0) + 1);
}

function ordenarCategorias(categorias: Map<string, number>) {
  return Array.from(categorias, ([label, cantidad]) => ({
    label,
    cantidad,
  })).sort(
    (a, b) => b.cantidad - a.cantidad || a.label.localeCompare(b.label, 'es-AR')
  );
}

const resumen = computed(() => {
  const barrios = new Map<string, number>();
  const barriosRegistrados = new Map<string, string>();
  const programas = new Map<string, number>();
  const vulnerabilidad = new Map<string, number>();
  let integrantes = 0;
  let activos = 0;
  let sinBarrio = 0;
  let conCud = 0;
  let conObraSocial = 0;

  for (const informe of informesDelPeriodo.value) {
    const barrio = informe.barrio?.trim().replace(/\s+/g, ' ');
    if (barrio) {
      const clave = barrio
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
      const label =
        barriosCanonicos.get(clave) ?? barriosRegistrados.get(clave) ?? barrio;
      barriosRegistrados.set(clave, label);
      sumarCategoria(barrios, label);
    } else {
      sinBarrio++;
    }

    for (const programa of informe.programas ?? []) {
      if (programa.estado !== 'activo') continue;
      sumarCategoria(
        programas,
        programa.tipo?.trim().toLocaleLowerCase('es-AR') || 'Sin tipo'
      );
      activos++;
    }

    const icono = informe.icono?.split(/[?#]/)[0];
    const nivel = niveles.find(
      (item) => item.icono && icono?.endsWith(item.icono)
    );
    sumarCategoria(vulnerabilidad, nivel?.label ?? 'Sin clasificar');

    integrantes += informe.integrantes?.length ?? 0;
    const salud = [
      ...(informe.salud ?? []),
      ...(informe.integrantes ?? []).flatMap(
        (integrante) => integrante.salud ?? []
      ),
    ];
    if (salud.some((dato) => dato.cud)) conCud++;
    if (salud.some((dato) => dato.obra_social)) conObraSocial++;
  }

  return {
    informes: informesDelPeriodo.value.length,
    integrantes,
    activos,
    sinBarrio,
    conCud,
    conObraSocial,
    barrios: ordenarCategorias(barrios),
    programas: ordenarCategorias(programas),
    vulnerabilidad,
  };
});

const metricas = computed(() => [
  {
    label: 'Informes registrados',
    valor: resumen.value.informes,
    icono: 'description',
    color: 'metric-blue',
  },
  {
    label: 'Integrantes registrados',
    valor: resumen.value.integrantes,
    icono: 'groups',
    color: 'metric-teal',
  },
  {
    label: 'Programas activos',
    valor: resumen.value.activos,
    icono: 'assignment',
    color: 'metric-purple',
  },
  {
    label: 'Barrios con informes',
    valor: resumen.value.barrios.length,
    icono: 'place',
    color: 'metric-amber',
  },
]);

const distribucion = computed(() =>
  niveles.map((nivel) => ({
    ...nivel,
    cantidad: resumen.value.vulnerabilidad.get(nivel.label) ?? 0,
  }))
);
const nivelesConInformes = computed(() =>
  distribucion.value.filter((nivel) => nivel.cantidad > 0)
);

const barriosVisibles = computed(() =>
  verTodosLosBarrios.value
    ? resumen.value.barrios
    : resumen.value.barrios.slice(0, 5)
);

const metricasFamiliares = computed(() => {
  const { informes, integrantes, conCud, conObraSocial, barrios } =
    resumen.value;
  const barrioPrincipal = barrios[0];
  return [
    {
      label: 'Integrantes por informe',
      valor: decimal.format(integrantes / informes),
      detalle: 'Promedio',
    },
    {
      label: 'Familias con CUD',
      valor: porcentaje.format(conCud / informes),
      detalle:
        numero.format(conCud) + ' de ' + numero.format(informes) + ' informes',
    },
    {
      label: 'Familias con obra social',
      valor: porcentaje.format(conObraSocial / informes),
      detalle:
        numero.format(conObraSocial) +
        ' de ' +
        numero.format(informes) +
        ' informes',
    },
    {
      label: 'Barrio más representado',
      valor: barrioPrincipal?.label ?? 'Sin datos',
      detalle: barrioPrincipal
        ? numero.format(barrioPrincipal.cantidad) +
          (barrioPrincipal.cantidad === 1 ? ' informe' : ' informes') +
          (barrios[1]?.cantidad === barrioPrincipal.cantidad ? ' · Empate' : '')
        : '',
    },
  ];
});

const porcentajeBarra = (cantidad: number, maximo: number) =>
  (cantidad / maximo) * 100 + '%';

const seriesInformes = computed(() => {
  if (anioSeleccionado.value === null) {
    if (!aniosDelGrafico.value.length) return [];
    return [
      {
        name: 'Informes',
        data: verTodosPorMes.value
          ? mesesConInformes.value.map(({ cantidad }) => cantidad)
          : aniosDelGrafico.value.map(
              (anio) => informesPorAnio.value.get(anio)?.informes.length ?? 0
            ),
      },
    ];
  }

  const anios =
    comparacionActiva.value && anioAnterior.value !== null
      ? [anioSeleccionado.value, anioAnterior.value]
      : [anioSeleccionado.value];

  return anios.map((anio) => ({
    name: String(anio),
    data: informesPorAnio.value.get(anio)?.meses ?? [],
  }));
});

const temaGrafico = computed(() => ($q.dark.isActive ? 'dark' : 'light'));

function estiloGrafico(id: string): ApexOptions['chart'] {
  return {
    id,
    background: 'transparent',
    toolbar: { show: false },
    animations: { enabled: false },
    fontFamily: 'inherit',
    foreColor: $q.dark.isActive ? '#a9b4c4' : '#52657c',
  };
}

const opcionesGrafico = computed<ApexOptions>(() => ({
  chart: estiloGrafico('dashboard-informes'),
  colors: $q.dark.isActive ? ['#66a9ff', '#53cab8'] : ['#2369ce', '#168878'],
  plotOptions: {
    bar: {
      borderRadius: 4,
      columnWidth: '52%',
      borderRadiusApplication: 'end',
    },
  },
  dataLabels: { enabled: false },
  grid: {
    borderColor: $q.dark.isActive ? '#344053' : '#e4ebf4',
    strokeDashArray: 4,
  },
  legend: {
    show: comparacionActiva.value,
    position: 'top',
    horizontalAlign: 'left',
  },
  xaxis: {
    categories:
      anioSeleccionado.value !== null
        ? meses
        : verTodosPorMes.value
        ? mesesConInformes.value.map(({ label }) => label)
        : aniosDelGrafico.value.map(String),
    labels: { hideOverlappingLabels: true, rotate: 0 },
    axisBorder: { show: false },
    axisTicks: { show: false },
  },
  yaxis: { min: 0, forceNiceScale: true, decimalsInFloat: 0 },
  tooltip: {
    shared: true,
    intersect: false,
    theme: temaGrafico.value,
  },
}));

function opcionesDistribucion(
  id: string,
  labels: string[],
  colors: string[]
): ApexOptions {
  return {
    chart: estiloGrafico(id),
    labels,
    colors,
    stroke: { width: 0 },
    dataLabels: { enabled: false },
    legend: { position: 'bottom', fontSize: '12px' },
    plotOptions: { pie: { donut: { size: '68%' } } },
    tooltip: {
      theme: temaGrafico.value,
      y: {
        formatter: (cantidad) =>
          numero.format(cantidad) + (cantidad === 1 ? ' informe' : ' informes'),
      },
    },
  };
}

const graficoVulnerabilidad = computed(() =>
  opcionesDistribucion(
    'dashboard-vulnerabilidad',
    nivelesConInformes.value.map(({ label }) => label),
    nivelesConInformes.value.map(({ color }) => color)
  )
);

const graficoBarrios = computed(() =>
  opcionesDistribucion(
    'dashboard-barrios',
    resumen.value.barrios.map(({ label }) => label),
    [
      '#2369ce',
      '#168878',
      '#8268c4',
      '#dda522',
      '#df6351',
      '#4b8ca6',
      '#9c597f',
      '#8295ad',
    ]
  )
);

const seriesProgramas = computed(() => [
  {
    name: 'Programas activos',
    data: resumen.value.programas.map(({ label, cantidad }) => ({
      x: label.charAt(0).toUpperCase() + label.slice(1),
      y: cantidad,
    })),
  },
]);

const graficoProgramas = computed<ApexOptions>(() => ({
  chart: estiloGrafico('dashboard-programas'),
  colors: [$q.dark.isActive ? '#53cab8' : '#168878'],
  plotOptions: { bar: { horizontal: true, borderRadius: 4, barHeight: '60%' } },
  grid: {
    borderColor: $q.dark.isActive ? '#344053' : '#e4ebf4',
    strokeDashArray: 4,
  },
  dataLabels: { enabled: false },
  xaxis: { min: 0, decimalsInFloat: 0 },
  yaxis: { labels: { maxWidth: 155 } },
  tooltip: { theme: temaGrafico.value },
}));

async function cargarDashboard() {
  cargando.value = true;
  errorDeCarga.value = false;
  await gisStore.cargarMarcadores(null, carga.signal);
  if (carga.signal.aborted) return;
  errorDeCarga.value = gisStore.anioMarcadores !== null;
  cargando.value = false;
}

onMounted(() => {
  if (gisStore.anioMarcadores !== null) void cargarDashboard();
});
onBeforeUnmount(() => carga.abort());
</script>

<style scoped>
.dashboard-page {
  height: calc(100vh - var(--dashboard-offset)) !important;
  height: calc(100dvh - var(--dashboard-offset)) !important;
  min-height: 0 !important;
  overflow-y: auto !important;
  background: var(--app-page);
  color: var(--app-text);
}

.dashboard-content {
  display: grid;
  gap: 20px;
  max-width: 1480px;
  margin: 0 auto;
  padding: clamp(14px, 2.4vw, 34px);
}

.dashboard-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 22px;
  padding: clamp(20px, 3vw, 38px);
  border-radius: 16px;
  background: radial-gradient(ellipse at 88% 125%, #235ea0 0%, transparent 63%),
    #142d50;
  color: #fff;
}

.dashboard-section {
  margin: 0 0 7px;
  color: #b9d8ff;
  font-size: 0.82rem;
  font-weight: 600;
}

.dashboard-header h1 {
  margin: 0;
  font-size: clamp(1.7rem, 3.15vw, 2.6rem);
  line-height: 1.12;
  font-weight: 700;
  letter-spacing: -0.035em;
}

.dashboard-description {
  margin: 10px 0 0;
  color: #d4e5fa;
  font-size: 0.93rem;
}

.year-filter {
  display: grid;
  gap: 5px;
  min-width: 184px;
  color: #e7f1ff;
  font-size: 0.79rem;
  font-weight: 600;
}

.year-control {
  position: relative;
}

.year-control .q-icon {
  position: absolute;
  top: 50%;
  left: 12px;
  transform: translateY(-50%);
  pointer-events: none;
  color: #bfdaff;
  font-size: 16px;
}

.year-control .year-arrow {
  right: 12px;
  left: auto;
}

.year-control select {
  appearance: none;
  width: 100%;
  min-height: 44px;
  padding: 0 34px 0 37px;
  border: 1px solid #8cb4e57a;
  border-radius: 9px;
  background: #ffffff14;
  color: #fff;
  font: inherit;
  font-size: 0.9rem;
  cursor: pointer;
}

.year-control select:focus-visible {
  outline: 2px solid #fff;
  outline-offset: 2px;
}

.year-control option {
  background: var(--app-surface);
  color: var(--app-text);
}

.summary-grid,
.primary-grid,
.secondary-grid {
  display: grid;
  gap: 20px;
}

.summary-grid {
  grid-template-columns: repeat(4, minmax(0, 1fr));
}
.primary-grid {
  grid-template-columns: minmax(0, 1.8fr) minmax(0, 1fr);
}
.secondary-grid {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.dashboard-card {
  min-width: 0;
  border: 1px solid var(--app-border);
  border-radius: 14px;
  background: var(--app-surface);
  box-shadow: var(--app-shadow);
}

.metric-card {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 4px 10px;
  align-items: center;
  padding: 16px 18px;
}

.metric-icon {
  display: grid;
  place-items: center;
  grid-row: span 2;
  grid-column: 2;
  width: 38px;
  height: 38px;
  border-radius: 10px;
  background: var(--app-head);
  background: color-mix(in srgb, currentColor 12%, transparent);
}

.metric-blue {
  color: #266ed1;
}
.metric-teal {
  color: #087e72;
}
.metric-purple {
  color: #7254bc;
}
.metric-amber {
  color: #925b13;
}

:global(body.body--dark) .metric-blue {
  color: #8bbcff;
}
:global(body.body--dark) .metric-teal {
  color: #64d0bd;
}
:global(body.body--dark) .metric-purple {
  color: #c3aeff;
}
:global(body.body--dark) .metric-amber {
  color: #f1b86b;
}

.metric-label {
  grid-row: 1;
  color: var(--app-muted);
  font-size: 0.84rem;
  font-weight: 600;
}

.metric-value {
  font-size: clamp(1.55rem, 3vw, 2rem);
  font-weight: 700;
  line-height: 1.14;
  letter-spacing: -0.025em;
  font-variant-numeric: tabular-nums;
  overflow-wrap: anywhere;
}

.detail-card {
  padding: clamp(14px, 2vw, 22px);
}

.card-heading h2,
.dashboard-state h2 {
  margin: 0;
  font-size: 1.12rem;
  line-height: 1.28;
  font-weight: 700;
}

.card-heading p,
.chart-note,
.panel-empty,
.dashboard-state p {
  margin: 5px 0 0;
  color: var(--app-muted);
  font-size: 0.86rem;
}

.chart-heading {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 8px 16px;
  flex-wrap: wrap;
}

.chart-heading .q-toggle {
  font-size: 0.82rem;
}
.chart-heading .q-btn {
  color: var(--app-text);
  font-size: 0.79rem;
}
.chart-container {
  margin-top: 9px;
}
.chart-note {
  margin-top: 10px;
}

.distribution-bar {
  display: flex;
  height: 11px;
  margin: 23px 0 13px;
  overflow: hidden;
  border-radius: 6px;
  background: var(--app-head);
}

.distribution-bar span {
  flex-basis: 0;
  min-width: 0;
}

.distribution-list,
.ranking-list {
  list-style: none;
  padding: 0;
  margin: 0;
  font-size: 0.88rem;
}

.distribution-list li {
  display: grid;
  grid-template-columns: 8px 1fr auto minmax(40px, auto);
  align-items: center;
  gap: 10px;
  padding: 9px 0;
  border-bottom: 1px solid var(--app-border);
}

.distribution-list li:last-child {
  border-bottom: 0;
}

.level-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

.level-percent {
  color: var(--app-muted);
  text-align: right;
}

.ranking-list {
  display: grid;
  gap: 13px;
  margin-top: 16px;
}

.ranking-list li > div:first-child {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 5px;
}

.ranking-list li span {
  overflow-wrap: anywhere;
}
.ranking-programas li span::first-letter {
  text-transform: uppercase;
}

.ranking-track {
  height: 6px;
  overflow: hidden;
  border-radius: 4px;
  background: var(--app-head);
}

.ranking-track span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: #4787dc;
}

.ranking-programas .ranking-track span {
  background: #248f80;
}

.panel-footer {
  margin-top: 14px;
}
.panel-footer .q-btn {
  color: var(--app-text);
}
.panel-empty {
  margin-top: 20px;
}

.family-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  margin: 16px 0 0;
}

.family-metric {
  display: grid;
  gap: 5px;
  padding: 12px 15px;
  border-radius: 9px;
  background: var(--app-head);
}

.family-metric dt,
.family-detail {
  color: var(--app-muted);
  font-size: 0.81rem;
}

.family-metric dd {
  margin: 0;
  font-size: 1.4rem;
  font-weight: 700;
  overflow-wrap: anywhere;
}

.family-detail {
  display: block;
  font-weight: 400;
}

.dashboard-state {
  display: grid;
  min-height: 220px;
  padding: 22px;
  justify-items: center;
  place-content: center;
  gap: 12px;
  text-align: center;
}

@media (max-width: 960px) {
  .primary-grid {
    grid-template-columns: minmax(0, 1fr);
  }
  .summary-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .family-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 620px) {
  .dashboard-content,
  .summary-grid,
  .primary-grid,
  .secondary-grid {
    gap: 12px;
  }

  .dashboard-header {
    align-items: stretch;
    flex-direction: column;
    gap: 14px;
  }

  .metric-card {
    grid-template-columns: minmax(0, 1fr);
    padding: 11px 13px;
  }

  .metric-icon {
    grid-column: auto;
    grid-row: auto;
    width: 30px;
    height: 30px;
  }

  .metric-label {
    grid-row: 2;
  }
  .secondary-grid,
  .family-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (prefers-reduced-motion: reduce) {
  .dashboard-page :deep(.q-toggle__thumb) {
    transition: none;
  }
}
</style>
