<template>
  <q-drawer :model-value="open" @update:model-value="emit('update:open', $event)" side="right" :width="anchoVisible"
    overlay behavior="desktop" class="pm-drawer">
    <!-- Borde arrastrable para cambiar el ancho -->
    <div v-if="redimensionable" class="pm-grip" :class="{ 'is-dragging': arrastrando }" role="separator"
      aria-orientation="vertical" aria-label="Cambiar el ancho del panel" :aria-valuenow="anchoVisible"
      :aria-valuemin="ANCHO_MIN" :aria-valuemax="anchoMax" tabindex="0" @pointerdown="iniciarArrastre"
      @pointermove="arrastrar" @pointerup="terminarArrastre" @pointercancel="terminarArrastre"
      @dblclick="fijarAncho(ANCHO_INICIAL)" @keydown.left.prevent="fijarAncho(anchoVisible + 24)"
      @keydown.right.prevent="fijarAncho(anchoVisible - 24)">
      <span class="pm-grip__marca" />
      <q-tooltip v-if="!arrastrando" anchor="center left" self="center right" :delay="500">
        Arrastrá para cambiar el ancho · doble clic para restablecer
      </q-tooltip>
    </div>

    <div class="column full-height no-wrap">
      <header class="pm-cabecera">
        <div class="row items-center no-wrap">
          <div class="col pm-min0">
            <div class="pm-titulo">Marcadores</div>
            <div class="pm-subtitulo" aria-live="polite">
              {{ resumen }} · {{ anio ? `Año ${anio}` : 'Todos los años' }}
            </div>
          </div>
          <q-btn v-if="redimensionable" flat round dense size="sm" color="grey-7"
            :icon="expandido ? 'close_fullscreen' : 'open_in_full'"
            :aria-label="expandido ? 'Reducir panel' : 'Ampliar panel'"
            @click="fijarAncho(expandido ? ANCHO_INICIAL : anchoMax)">
            <q-tooltip>{{ expandido ? 'Reducir' : 'Ampliar' }}</q-tooltip>
          </q-btn>
          <q-btn flat round dense size="sm" color="grey-7" icon="close" class="q-ml-xs" aria-label="Cerrar panel"
            @click="emit('update:open', false)" />
        </div>

        <q-input :model-value="busqueda" @update:model-value="emit('update:busqueda', String($event ?? ''))" dense
          outlined debounce="300" clearable placeholder="Nombre, DNI, dirección o integrante" class="pm-buscar">
          <template #prepend>
            <q-icon name="search" size="20px" />
          </template>
        </q-input>

        <div class="pm-niveles" role="group" aria-label="Filtrar por vulnerabilidad">
          <button v-for="nivel in niveles" :key="nivel.value" type="button" class="pm-nivel"
            :class="{ 'is-activo': filtros.includes(nivel.value) }" :style="{ '--nivel': color(nivel.value) }"
            :aria-pressed="filtros.includes(nivel.value)" @click="emit('toggle-filtro', nivel.value)">
            <span class="pm-nivel__cantidad">{{ cantidades[nivel.value] ?? 0 }}</span>
            <span class="pm-nivel__nombre"><i class="pm-punto" />{{ nivel.label }}</span>
          </button>
        </div>
      </header>

      <div class="pm-barra row items-center no-wrap">
        <q-btn-toggle v-model="orden" :options="OPCIONES_ORDEN" flat dense no-caps size="sm" padding="2px 10px"
          toggle-color="primary" aria-label="Orden de la lista" />
        <q-space />
        <q-btn v-if="hayFiltros" flat dense no-caps size="sm" color="primary" icon="filter_alt_off"
          label="Limpiar filtros" @click="emit('limpiar')" />
      </div>

      <div v-if="ordenados.length === 0" class="col column flex-center text-center q-pa-xl pm-vacio">
        <q-icon name="search_off" size="44px" class="q-mb-sm" />
        <div class="text-body2 text-weight-medium">Sin resultados</div>
        <div class="text-caption q-mt-xs">No hay marcadores con esos filtros.</div>
        <q-btn v-if="hayFiltros" outline no-caps dense color="primary" label="Limpiar filtros" class="q-mt-md q-px-md"
          @click="emit('limpiar')" />
      </div>

      <q-virtual-scroll v-else ref="lista" :items="filas" :virtual-scroll-item-size="82" class="col pm-lista">
        <template #default="{ item: fila }">
          <div :key="fila[0].id" class="pm-fila" :style="{ gridTemplateColumns: `repeat(${columnas}, minmax(0, 1fr))` }">
            <button v-for="m in fila" :key="m.id" type="button" class="pm-item"
              :class="{ 'is-activo': m.id === seleccionadoId }"
              @click="emit('seleccionar', m)">
              <img :src="m.icono" alt="" class="pm-item__icono" />
              <span class="col pm-min0">
                <span class="pm-item__nombre">{{ m.nombre }} {{ m.apellido }}</span>
                <span class="pm-item__linea">{{ m.direccion || 'Sin dirección' }}</span>
                <span v-if="coincidencia(m)" class="pm-item__linea pm-item__match">
                  Integrante: {{ coincidencia(m) }}
                </span>
              </span>
              <span v-if="m.integrantes?.length" class="pm-item__grupo"
                :title="m.integrantes.map((i) => `${i.nombre} ${i.apellido}`).join(', ')">
                <q-icon name="group" size="14px" />{{ m.integrantes.length }}
              </span>
            </button>
          </div>
        </template>
      </q-virtual-scroll>
    </div>
  </q-drawer>

  <!-- Pestaña anclada al borde: acceso permanente al panel -->
  <button type="button" class="pm-pestana" :class="{ 'is-hidden': open }" aria-label="Abrir panel de marcadores"
    @click="emit('update:open', true)">
    <q-icon name="tune" size="19px" />
    <span class="pm-pestana__texto">Panel</span>
    <span v-if="filtros.length" class="pm-pestana__badge">{{ filtros.length }}</span>
  </button>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useQuasar, QVirtualScroll } from 'quasar';
import type { Marcador } from 'src/stores/gisStore';

const props = defineProps<{
  open: boolean;
  busqueda: string;
  filtros: string[];
  niveles: { label: string; value: string }[];
  /** Resultado de todos los filtros: es lo que se lista */
  marcadores: Marcador[];
  /** Filtrados por año y texto, para contar cada nivel */
  base: Marcador[];
  total: number;
  anio: string | null;
  seleccionadoId?: number | undefined;
}>();

const emit = defineEmits<{
  (e: 'update:open', valor: boolean): void;
  (e: 'update:busqueda', valor: string): void;
  (e: 'toggle-filtro', icono: string): void;
  (e: 'limpiar'): void;
  (e: 'seleccionar', marcador: Marcador): void;
}>();

const $q = useQuasar();

/* ---------- Ancho ajustable ---------- */
const ANCHO_MIN = 320;
const ANCHO_INICIAL = 380;
const CLAVE_ANCHO = 'panelAncho';

const leerAncho = () => {
  try {
    return Number(localStorage.getItem(CLAVE_ANCHO)) || ANCHO_INICIAL;
  } catch {
    return ANCHO_INICIAL;
  }
};

const ancho = ref(leerAncho());
const arrastrando = ref(false);

// En teléfonos el panel ocupa toda la pantalla y no se redimensiona
const redimensionable = computed(() => $q.screen.width >= 600);
const anchoMax = computed(() => Math.max(ANCHO_MIN, Math.min(760, $q.screen.width - 80)));
const limitar = (valor: number) => Math.round(Math.min(anchoMax.value, Math.max(ANCHO_MIN, valor)));
const anchoVisible = computed(() => (redimensionable.value ? limitar(ancho.value) : $q.screen.width));
const expandido = computed(() => anchoVisible.value >= anchoMax.value);
const columnas = computed(() => (anchoVisible.value >= 560 ? 2 : 1));

const guardarAncho = () => {
  try {
    localStorage.setItem(CLAVE_ANCHO, String(ancho.value));
  } catch {
    /* sin acceso a localStorage */
  }
};

function fijarAncho(valor: number) {
  ancho.value = limitar(valor);
  guardarAncho();
}

function iniciarArrastre(e: PointerEvent) {
  e.preventDefault();
  (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  arrastrando.value = true;
}

function arrastrar(e: PointerEvent) {
  if (arrastrando.value) ancho.value = limitar($q.screen.width - e.clientX);
}

function terminarArrastre() {
  if (!arrastrando.value) return;
  arrastrando.value = false;
  guardarAncho();
}

/* ---------- Lista ---------- */
const OPCIONES_ORDEN = [
  { label: 'Recientes', value: 'recientes' },
  { label: 'A – Z', value: 'nombre' },
];
const orden = ref<'recientes' | 'nombre'>('recientes');

const ordenados = computed(() =>
  orden.value === 'nombre'
    ? [...props.marcadores].sort((a, b) =>
      `${a.nombre} ${a.apellido}`.localeCompare(`${b.nombre} ${b.apellido}`, 'es'),
    )
    : props.marcadores,
);

const filas = computed(() => {
  const resultado: Marcador[][] = [];
  for (let i = 0; i < ordenados.value.length; i += columnas.value) {
    resultado.push(ordenados.value.slice(i, i + columnas.value));
  }
  return resultado;
});

// Al cambiar la búsqueda, los filtros o el orden se vuelve al principio
const lista = ref<QVirtualScroll | null>(null);
watch(
  () => [props.busqueda, props.filtros.join(), props.anio, orden.value],
  () => lista.value?.scrollTo(0),
);

const cantidades = computed(() => {
  const conteo: Record<string, number> = {};
  for (const m of props.base) conteo[m.icono] = (conteo[m.icono] ?? 0) + 1;
  return conteo;
});

const hayFiltros = computed(() => !!props.busqueda || props.filtros.length > 0);

const resumen = computed(() =>
  props.marcadores.length === props.total
    ? `${props.total} registros`
    : `${props.marcadores.length} de ${props.total} registros`,
);

const COLORES: Record<string, string> = {
  '/marker-icon.png': '#e5483b',
  '/marker-icon-2.png': '#7b6cb5',
  '/marker-icon-3.png': '#3fbf16',
  '/marker-icon-4.png': '#f2b705',
};
const color = (icono: string) => COLORES[icono] ?? '#94a3b8';

/** Si la búsqueda coincide con un integrante, muestra cuál */
function coincidencia(m: Marcador) {
  const termino = props.busqueda.toLowerCase();
  if (!termino) return '';
  const integrante = m.integrantes?.find(
    (i) =>
      `${i.nombre || ''} ${i.apellido || ''}`.toLowerCase().includes(termino) ||
      String(i.dni || '').toLowerCase().includes(termino),
  );
  return integrante ? `${integrante.nombre} ${integrante.apellido}` : '';
}
</script>

<style scoped>
.pm-drawer {
  box-shadow: -4px 0 24px rgba(15, 23, 42, 0.14);
}

.pm-min0 {
  min-width: 0;
}

/* Borde arrastrable */
.pm-grip {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  width: 10px;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: ew-resize;
  touch-action: none;
  outline: none;
}

.pm-grip__marca {
  width: 4px;
  height: 44px;
  border-radius: 2px;
  background: var(--app-muted);
  opacity: 0.35;
  transition: opacity 0.15s ease, height 0.15s ease, background-color 0.15s ease;
}

.pm-grip:hover .pm-grip__marca,
.pm-grip:focus-visible .pm-grip__marca,
.pm-grip.is-dragging .pm-grip__marca {
  height: 72px;
  opacity: 1;
  background: var(--q-primary);
}

/* Cabecera fija */
.pm-cabecera {
  padding: 14px 16px 12px;
  border-bottom: 1px solid var(--app-border);
}

.pm-titulo {
  font-size: 1.05rem;
  font-weight: 700;
  line-height: 1.2;
}

.pm-subtitulo {
  font-size: 0.76rem;
  color: var(--app-muted);
  margin-top: 2px;
}

.pm-buscar {
  margin-top: 12px;
}

.pm-buscar :deep(.q-field__control) {
  border-radius: 10px;
}

.pm-niveles {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 6px;
  margin-top: 10px;
}

.pm-nivel {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1px;
  padding: 7px 2px;
  border: 1px solid transparent;
  border-radius: 10px;
  background: var(--app-head);
  color: var(--app-text);
  font: inherit;
  cursor: pointer;
  transition: background-color 0.15s ease, border-color 0.15s ease;
}

.pm-nivel:hover {
  border-color: var(--nivel);
}

.pm-nivel.is-activo {
  border-color: var(--nivel);
  box-shadow: inset 0 0 0 1px var(--nivel);
  background: color-mix(in srgb, var(--nivel) 18%, transparent);
}

.pm-nivel__cantidad {
  font-size: 1.05rem;
  font-weight: 700;
  line-height: 1.2;
}

.pm-nivel__nombre {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 0.7rem;
  color: var(--app-muted);
  white-space: nowrap;
}

.pm-punto {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--nivel);
}

.pm-barra {
  min-height: 40px;
  padding: 4px 12px;
  border-bottom: 1px solid var(--app-border);
}

.pm-vacio {
  color: var(--app-muted);
}

/* Lista */
.pm-lista {
  min-height: 0;
  overflow-x: hidden;
  scrollbar-width: thin;
}

.pm-fila {
  display: grid;
  gap: 6px;
  padding: 6px 10px 0;
}

.pm-item {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  padding: 10px 10px 10px 12px;
  border: 1px solid var(--app-border);
  border-radius: 10px;
  background: var(--app-surface);
  color: var(--app-text);
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition: background-color 0.15s ease;
}

.pm-item:hover {
  background: var(--app-hover);
}

.pm-item.is-activo {
  border-color: var(--q-primary);
  box-shadow: 0 0 0 1px var(--q-primary);
}

.pm-item__icono {
  width: 30px;
  height: 30px;
  object-fit: contain;
  flex-shrink: 0;
}

.pm-item__nombre,
.pm-item__linea {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.pm-item__nombre {
  font-size: 0.88rem;
  font-weight: 600;
  line-height: 1.3;
}

.pm-item__linea {
  font-size: 0.76rem;
  color: var(--app-muted);
  margin-top: 2px;
}

.pm-item__match {
  color: var(--q-primary);
  font-weight: 600;
}

.pm-item__grupo {
  display: flex;
  align-items: center;
  gap: 3px;
  flex-shrink: 0;
  font-size: 0.74rem;
  color: var(--app-muted);
}

/* Pestaña de acceso anclada al borde derecho del mapa */
.pm-pestana {
  position: fixed;
  top: 50%;
  right: 0;
  transform: translateY(-50%);
  z-index: 500;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 16px 9px;
  background: var(--app-surface);
  color: var(--app-muted);
  border: 1px solid var(--app-border);
  border-right: none;
  border-radius: 10px 0 0 10px;
  box-shadow: -2px 0 14px rgba(15, 23, 42, 0.12);
  cursor: pointer;
  transition: color 0.2s ease, padding 0.2s ease, opacity 0.2s ease, transform 0.2s ease;
}

.pm-pestana:hover {
  color: var(--q-primary);
  padding-right: 13px;
}

.pm-pestana.is-hidden {
  opacity: 0;
  pointer-events: none;
  transform: translateY(-50%) translateX(100%);
}

.pm-pestana__texto {
  writing-mode: vertical-rl;
  font-size: 0.72rem;
  font-weight: 600;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

.pm-pestana__badge {
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  border-radius: 9px;
  background: var(--q-primary);
  color: #fff;
  font-size: 0.65rem;
  font-weight: 700;
  line-height: 1;
}
</style>
