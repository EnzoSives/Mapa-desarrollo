<template>
  <router-view />
</template>

<script lang="ts">
import { defineComponent, watch } from 'vue';
import { useQuasar } from 'quasar';

export default defineComponent({
  name: 'App',

  setup() {
    const $q = useQuasar();

    // Recordar la preferencia de modo oscuro
    try {
      if (localStorage.getItem('darkMode') === '1') $q.dark.set(true);
    } catch {
      /* sin acceso a localStorage */
    }

    watch(
      () => $q.dark.isActive,
      (active) => {
        try {
          localStorage.setItem('darkMode', active ? '1' : '0');
        } catch {
          /* sin acceso a localStorage */
        }
      }
    );
  },
});
</script>
