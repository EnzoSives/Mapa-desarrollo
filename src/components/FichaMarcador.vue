<template>
  <q-card
    class="ficha-marcador"
    role="region"
    aria-labelledby="nombre-ficha-marcador"
  >
    <q-card-section class="info-panel-header">
      <div class="info-panel-avatar" aria-hidden="true">
        <img v-if="marcador.icono" :src="marcador.icono" alt="" />
        <q-icon v-else name="place" size="25px" />
      </div>
      <div class="info-panel-identidad">
        <h2 id="nombre-ficha-marcador">{{ nombreCompleto }}</h2>
        <div class="info-panel-meta">
          <span v-if="nivel">Vulnerabilidad {{ nivel.toLowerCase() }}</span>
          <span v-if="marcador.fechaCreacion">
            Alta
            {{ new Date(marcador.fechaCreacion).toLocaleDateString('es-AR') }}
          </span>
        </div>
      </div>
      <q-btn
        flat
        round
        dense
        icon="help_outline"
        color="white"
        aria-label="Cómo usar esta ficha"
        @click="iniciarTutorial('ficha')"
      >
        <q-tooltip>Cómo usar esta ficha</q-tooltip>
      </q-btn>
      <q-btn
        flat
        round
        dense
        icon="close"
        color="white"
        aria-label="Cerrar ficha"
        @click="$emit('cerrar')"
      />
    </q-card-section>
    <div :key="marcador.id" class="info-panel-body">
      <div v-if="$slots.periodo" class="ficha-periodo">
        <slot name="periodo" />
      </div>
      <q-card-section class="q-pa-md">
        <h3 class="info-panel-subtitulo">
          <q-icon name="badge" /> Datos del titular
        </h3>
        <dl class="info-panel-datos">
          <div class="info-panel-domicilio">
            <dt>Domicilio</dt>
            <dd>{{ marcador.direccion || 'Sin informar' }}</dd>
          </div>
          <div>
            <dt>Barrio</dt>
            <dd>{{ marcador.barrio || 'Sin informar' }}</dd>
          </div>
          <div>
            <dt>DNI</dt>
            <dd>{{ marcador.dni || 'Sin informar' }}</dd>
          </div>
          <div>
            <dt>Teléfono</dt>
            <dd>{{ marcador.telefono || 'Sin informar' }}</dd>
          </div>
          <div>
            <dt>Tiempo de residencia</dt>
            <dd>{{ marcador.tiempo_residencia || 'Sin informar' }}</dd>
          </div>
        </dl>
      </q-card-section>

      <q-separator />
      <slot />
    </div>

    <div class="info-panel-footer">
      <q-separator />
      <q-card-actions class="info-panel-actions">
        <q-btn
          flat
          round
          icon="print"
          aria-label="Imprimir ficha"
          @click="$emit('imprimir')"
        >
          <q-tooltip>Imprimir</q-tooltip>
        </q-btn>
        <slot name="acciones-adicionales" />
        <q-btn
          v-if="puedeEliminar"
          flat
          round
          icon="delete_outline"
          color="negative"
          aria-label="Eliminar marcador"
          @click="$emit('eliminar')"
        >
          <q-tooltip>Eliminar marcador</q-tooltip>
        </q-btn>
        <q-btn
          v-if="puedeEditar"
          unelevated
          no-caps
          icon="edit"
          label="Editar"
          color="primary"
          @click="$emit('editar')"
        />
      </q-card-actions>
    </div>
  </q-card>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { Marcador } from 'src/stores/gisStore';
import { nivelesVulnerabilidad } from 'src/utils/vulnerabilidad';
import { iniciarTutorial } from 'src/utils/tutoriales';

const props = defineProps<{
  marcador: Pick<
    Marcador,
    | 'id'
    | 'nombre'
    | 'apellido'
    | 'icono'
    | 'fechaCreacion'
    | 'direccion'
    | 'barrio'
    | 'dni'
    | 'telefono'
    | 'tiempo_residencia'
  >;
  puedeEditar: boolean;
  puedeEliminar: boolean;
}>();

defineEmits<{
  (event: 'cerrar' | 'imprimir' | 'editar' | 'eliminar'): void;
}>();

const nombreCompleto = computed(() =>
  [props.marcador.nombre, props.marcador.apellido].filter(Boolean).join(' ')
);
const nivel = computed(() => {
  const icono = props.marcador.icono?.split(/[?#]/)[0];
  return nivelesVulnerabilidad.find(({ value }) => icono?.endsWith(value))
    ?.label;
});
</script>

<style scoped>
.ficha-marcador {
  width: var(--ficha-ancho, min(420px, calc(100vw - 24px)));
  max-height: calc(100vh - 84px);
  max-height: calc(100dvh - 84px);
  display: flex;
  flex-direction: column;
  padding: 0;
  overflow: hidden;
  background: var(--app-surface);
  color: var(--app-text);
}

@media (max-width: 600px) {
  .ficha-marcador {
    max-height: min(74vh, calc(100vh - 75px));
    max-height: min(74dvh, calc(100dvh - 75px));
  }
}

.info-panel-header {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  flex-shrink: 0;
  padding: 14px;
  color: #fff;
  background: linear-gradient(135deg, #153257, #1b5590);
}

.info-panel-avatar {
  flex: 0 0 42px;
  height: 42px;
  display: grid;
  place-items: center;
  border-radius: 10px;
  background: #fff;
  color: #1565c0;
}

.info-panel-avatar img {
  width: 27px;
  height: 27px;
  object-fit: contain;
}

.info-panel-identidad {
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
}

.info-panel-identidad h2 {
  margin: 0;
  font-size: 1.2rem;
  line-height: 1.2;
  font-weight: 700;
}

.info-panel-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 2px 10px;
  margin-top: 5px;
  color: #dbeaff;
  font-size: 0.75rem;
}

.info-panel-body {
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
}

.ficha-periodo {
  background: var(--app-head);
}

.info-panel-subtitulo {
  display: flex;
  align-items: center;
  gap: 7px;
  margin: 0 0 10px;
  font-size: 1rem;
  font-weight: 600;
  line-height: 1.3;
}

.info-panel-subtitulo .q-icon {
  color: var(--q-primary);
}

.info-panel-datos {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 7px;
  margin: 0;
}

.info-panel-datos > div {
  padding: 8px 10px;
  border: 1px solid var(--app-border);
  border-radius: 8px;
  overflow-wrap: anywhere;
}

.info-panel-domicilio {
  grid-column: 1 / -1;
}
.info-panel-datos dt {
  color: var(--app-muted);
  font-size: 0.76rem;
}
.info-panel-datos dd {
  margin: 2px 0 0;
  font-weight: 500;
}

.info-panel-footer {
  flex-shrink: 0;
  background: var(--app-surface);
}

.info-panel-actions {
  gap: 3px;
  padding: 7px 9px;
}

.info-panel-actions :deep(.q-btn) {
  margin: 0 !important;
}
.info-panel-actions :deep(.q-btn--unelevated) {
  margin-left: auto !important;
}
</style>
