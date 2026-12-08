<template>
  <div class="sa">
    <div class="sa-barra" role="radiogroup" aria-label="Año de los marcadores">
      <span class="sa-titulo" aria-hidden="true">
        <q-icon name="event" size="20px" />
        <span class="sa-titulo__texto">Año</span>
      </span>

      <q-btn v-if="anteriores.length" flat dense no-caps class="sa-mas" icon="history" aria-label="Años anteriores">
        <q-tooltip>Años anteriores</q-tooltip>
        <q-menu auto-close>
          <q-list dense style="min-width: 110px">
            <q-item v-for="anio in anteriores" :key="anio" clickable :active="modelValue === anio"
              @click="elegir(anio)">
              <q-item-section>{{ anio }}</q-item-section>
            </q-item>
          </q-list>
        </q-menu>
      </q-btn>

      <label v-for="opcion in visibles" :key="String(opcion.value)" class="sa-opcion"
        :class="{ 'sa-opcion--activa': modelValue === opcion.value, 'sa-opcion--todos': opcion.value === null }">
        <input type="radio" name="selector-anio" :value="opcion.value" :checked="modelValue === opcion.value"
          @change="elegir(opcion.value)" />
        {{ opcion.label }}
      </label>
    </div>

    <div class="sa-estado" role="status">
      <template v-if="cargando">
        <q-spinner size="14px" /> Cargando…
      </template>
      <template v-else>
        <span>{{ cantidad }} {{ cantidad === 1 ? 'marcador' : 'marcadores' }}</span>
        <span v-if="esHistorico" class="sa-historico">
          <q-icon name="lock_clock" size="14px" /> Histórico
          <q-tooltip>Año anterior: no se pueden agregar marcadores</q-tooltip>
        </span>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{
  modelValue: string | null;
  opciones: { label: string; value: string | null }[];
  cantidad: number;
  cargando: boolean;
}>();

const emit = defineEmits<{ (e: 'update:modelValue', valor: string | null): void }>();

const MAXIMO_VISIBLE = 4;

// De más viejo a más nuevo, como una línea de tiempo
const anios = computed(() =>
  props.opciones
    .map((o) => o.value)
    .filter((v): v is string => v !== null)
    .sort((a, b) => Number(a) - Number(b)),
);

// Con muchos años, los más viejos pasan a un menú
const anteriores = computed(() =>
  anios.value
    .slice(0, -MAXIMO_VISIBLE)
    .reverse(),
);

const visibles = computed(() => {
  const mostrados = anios.value.slice(-MAXIMO_VISIBLE);
  // El año elegido desde el menú también se muestra en la barra
  if (props.modelValue !== null && !mostrados.includes(props.modelValue)) {
    mostrados.unshift(props.modelValue);
  }
  return [
    ...mostrados.map((anio) => ({ label: anio, value: anio as string | null })),
    { label: 'Todos', value: null },
  ];
});

const esHistorico = computed(
  () => props.modelValue !== null && Number(props.modelValue) < new Date().getFullYear(),
);

function elegir(valor: string | null) {
  emit('update:modelValue', valor);
}
</script>

<style scoped>
.sa {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}

.sa-barra,
.sa-estado {
  border: 1px solid var(--app-border);
  background: var(--app-surface);
  color: var(--app-text);
  box-shadow: var(--app-shadow-lg);
  border-radius: 999px;
}

.sa-barra {
  display: flex;
  align-items: center;
  gap: 2px;
  padding: 4px;
}

.sa-titulo {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 0 10px 0 8px;
  color: var(--app-muted);
  font-size: 0.82rem;
  font-weight: 600;
}

.sa-opcion {
  position: relative;
  display: grid;
  place-items: center;
  min-width: 64px;
  height: 34px;
  padding: 0 12px;
  border-radius: 999px;
  font-size: 0.9rem;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.15s, color 0.15s;
}

.sa-opcion input {
  position: absolute;
  opacity: 0;
  pointer-events: none;
}

.sa-opcion:hover {
  background: var(--app-head);
}

.sa-opcion--activa,
.sa-opcion--activa:hover {
  background: #1565c0;
  color: #fff;
}

.sa-opcion:focus-within {
  outline: 2px solid var(--q-primary);
  outline-offset: 1px;
}

/* "Todos" no es un año: se separa del resto */
.sa-opcion--todos {
  margin-left: 9px;
}

.sa-opcion--todos::before {
  content: '';
  position: absolute;
  left: -6px;
  top: 7px;
  bottom: 7px;
  width: 1px;
  background: var(--app-border);
}

.sa-mas {
  min-width: 34px;
  height: 34px;
  border-radius: 999px;
}

.sa-estado {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 2px 12px;
  font-size: 0.76rem;
  color: var(--app-muted);
}

.sa-historico {
  display: flex;
  align-items: center;
  gap: 3px;
  font-weight: 600;
  color: var(--q-warning);
  filter: brightness(0.8);
}

body.body--dark .sa-historico {
  filter: none;
}

@media (max-width: 599px) {
  .sa-titulo__texto {
    display: none;
  }

  .sa-titulo {
    padding: 0 4px 0 6px;
  }

  .sa-opcion {
    min-width: 52px;
    padding: 0 8px;
  }
}
</style>
