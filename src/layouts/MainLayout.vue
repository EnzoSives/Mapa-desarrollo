<template>
  <q-layout view="lHh Lpr lFf" class="no-scroll">
    <q-header
      bordered
      class="app-header"
      :class="$q.dark.isActive ? 'bg-dark text-white' : 'bg-white text-grey-9'"
    >
      <q-toolbar class="q-px-md" style="min-height: 56px">
        <q-btn
          flat
          dense
          round
          icon="menu"
          aria-label="Menú"
          data-tour="menu"
          @click="toggleLeftDrawer"
        />

        <q-toolbar-title class="row items-center no-wrap">
          <q-icon name="map" color="primary" size="24px" class="q-mr-sm" />
          <span class="text-weight-bold">Desarrollo Social</span>
        </q-toolbar-title>

        <!-- Ayuda y tutoriales -->
        <q-btn flat round dense icon="help_outline" aria-label="Ayuda" data-tour="ayuda">
          <q-tooltip>Ayuda</q-tooltip>
          <q-menu auto-close>
            <q-list style="min-width: 240px">
              <q-item v-if="tutorialPantalla" clickable @click="iniciarTutorial(tutorialPantalla.id)">
                <q-item-section avatar><q-icon name="play_circle_outline" /></q-item-section>
                <q-item-section>
                  <q-item-label>Recorrido de esta pantalla</q-item-label>
                  <q-item-label caption>{{ tutorialPantalla.titulo }}</q-item-label>
                </q-item-section>
              </q-item>
              <q-item clickable @click="iniciarTutorial('cuenta')">
                <q-item-section avatar><q-icon name="account_circle" /></q-item-section>
                <q-item-section>
                  <q-item-label>Cómo usar tu cuenta</q-item-label>
                </q-item-section>
              </q-item>
              <q-separator />
              <q-item clickable @click="$router.push('/ayuda')">
                <q-item-section avatar><q-icon name="menu_book" /></q-item-section>
                <q-item-section>
                  <q-item-label>Centro de ayuda</q-item-label>
                </q-item-section>
              </q-item>
            </q-list>
          </q-menu>
        </q-btn>

        <!-- Modo claro/oscuro -->
        <q-btn
          flat
          round
          dense
          data-tour="tema"
          :icon="$q.dark.isActive ? 'light_mode' : 'dark_mode'"
          @click="$q.dark.toggle()"
        >
          <q-tooltip>
            {{ $q.dark.isActive ? 'Modo claro' : 'Modo oscuro' }}
          </q-tooltip>
        </q-btn>

        <!-- Menú de usuario -->
        <q-btn-dropdown flat no-caps dense class="q-ml-sm user-menu" content-class="user-menu-popup" data-tour="usuario">
          <template #label>
            <q-avatar color="primary" text-color="white" size="30px" class="q-mr-sm">
              {{ userInitial }}
            </q-avatar>
            <div class="column items-start gt-xs">
              <span class="text-body2 text-weight-medium lh-tight">{{ userName }}</span>
              <span class="text-caption text-grey-6 lh-tight">{{ userRol }}</span>
            </div>
          </template>
          <q-list style="min-width: 210px">
            <q-item clickable v-close-popup @click="openPasswordDialog">
              <q-item-section avatar>
                <q-icon name="lock_reset" />
              </q-item-section>
              <q-item-section>
                <q-item-label>Cambiar contraseña</q-item-label>
              </q-item-section>
            </q-item>
            <q-separator />
            <q-item clickable v-close-popup @click="logout">
              <q-item-section avatar>
                <q-icon name="logout" color="negative" />
              </q-item-section>
              <q-item-section>
                <q-item-label>Cerrar sesión</q-item-label>
              </q-item-section>
            </q-item>
          </q-list>
        </q-btn-dropdown>
      </q-toolbar>
    </q-header>

    <q-drawer v-model="leftDrawerOpen" bordered :width="264">
      <div class="drawer-brand row items-center no-wrap q-pa-md">
        <q-avatar color="primary" text-color="white" icon="map" size="40px" class="q-mr-md" />
        <div class="text-subtitle1 text-weight-bold lh-tight">Desarrollo Social</div>
      </div>

      <q-separator />

      <q-list padding class="nav-list">
        <q-item-label header class="nav-label">Navegación</q-item-label>
        <q-item
          v-for="item in navItems"
          :key="item.path"
          clickable
          v-ripple
          :active="$route.path === item.path"
          active-class="nav-active"
          class="nav-item"
          @click="$router.push(item.path)"
        >
          <q-item-section avatar>
            <q-icon :name="item.icon" />
          </q-item-section>
          <q-item-section>
            <q-item-label>{{ item.label }}</q-item-label>
            <q-item-label caption>{{ item.caption }}</q-item-label>
          </q-item-section>
        </q-item>
      </q-list>
    </q-drawer>

    <q-dialog v-model="passwordDialog" persistent>
      <q-card style="width: 420px; max-width: 92vw">
        <q-card-section class="row items-center q-pb-none">
          <q-avatar color="primary" text-color="white" icon="lock_reset" size="40px" class="q-mr-md" />
          <div>
            <div class="text-h6 lh-tight">Cambiar contraseña</div>
            <div class="text-caption text-grey-6">Elegí una contraseña nueva de al menos 6 caracteres</div>
          </div>
        </q-card-section>
        <q-form @submit.prevent="changePassword">
          <q-card-section class="q-gutter-md">
            <q-input
              v-model="currentPassword"
              label="Contraseña actual"
              type="password"
              outlined
              dense
              :rules="[(v) => !!v || 'Requerida']"
            />
            <q-input
              v-model="newPassword"
              label="Nueva contraseña"
              type="password"
              outlined
              dense
              :rules="[
                (v) => !!v || 'Requerida',
                (v) => v.length >= 6 || 'Mínimo 6 caracteres',
                (v) =>
                  v !== currentPassword || 'Debe ser distinta a la actual',
              ]"
            />
            <q-input
              v-model="confirmPassword"
              label="Repetir nueva contraseña"
              type="password"
              outlined
              dense
              :rules="[(v) => v === newPassword || 'No coinciden']"
            />
          </q-card-section>
          <q-card-actions align="right" class="q-px-md q-pb-md">
            <q-btn flat label="Cancelar" v-close-popup :disable="savingPassword" />
            <q-btn
              unelevated
              color="primary"
              label="Guardar"
              type="submit"
              :loading="savingPassword"
            />
          </q-card-actions>
        </q-form>
      </q-card>
    </q-dialog>

    <q-page-container class="no-scroll full-height">
      <router-view v-slot="{ Component }">
        <component :is="Component" class="no-scroll full-height" />
      </router-view>
    </q-page-container>
  </q-layout>
</template>

<script lang="ts">
import { defineComponent, ref, computed, onMounted, onBeforeUnmount, watch } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useQuasar } from 'quasar';
import axios from 'axios';
import { clearSession, getSessionRemainingMs } from 'src/utils/session';
import { API_URL } from 'src/utils/api';
import { iniciarAutomatico, iniciarTutorial, tutorialDeRuta } from 'src/utils/tutoriales';

export default defineComponent({
  name: 'MainLayout',

  setup() {
    const leftDrawerOpen = ref(false);
    const router = useRouter();
    const route = useRoute();
    const $q = useQuasar();

    const navItems = [
      { path: '/home', label: 'Inicio', caption: 'Mapa de marcadores', icon: 'map' },
      { path: '/tabla', label: 'Marcadores', caption: 'Informes y búsqueda', icon: 'table_rows' },
      { path: '/dashboard', label: 'Dashboard', caption: 'Métricas y gráficos', icon: 'insights' },
      { path: '/ayuda', label: 'Ayuda', caption: 'Tutoriales y guías', icon: 'help_outline' },
    ];

    // Recorrido de la pantalla actual: se ofrece desde el botón de ayuda y,
    // la primera vez que la persona entra, se muestra solo.
    const tutorialPantalla = computed(() => tutorialDeRuta(route.path));
    let temporizadorTutorial: ReturnType<typeof setTimeout> | undefined;
    watch(
      () => route.path,
      (path) => {
        clearTimeout(temporizadorTutorial);
        // Esperar a que la pantalla termine de dibujarse; no interrumpir si viene a ver o editar una ficha
        temporizadorTutorial = setTimeout(() => {
          if (route.path === path && !route.query.ver && !route.query.editar) {
            iniciarAutomatico(path);
          }
        }, 1200);
      },
      { immediate: true }
    );
    onBeforeUnmount(() => clearTimeout(temporizadorTutorial));

    // Cambio de contraseña
    const passwordDialog = ref(false);
    const currentPassword = ref('');
    const newPassword = ref('');
    const confirmPassword = ref('');
    const savingPassword = ref(false);

    const openPasswordDialog = () => {
      currentPassword.value = '';
      newPassword.value = '';
      confirmPassword.value = '';
      passwordDialog.value = true;
    };

    const changePassword = async () => {
      savingPassword.value = true;
      try {
        await axios.post(
          `${API_URL}/auth/change-password`,
          {
            currentPassword: currentPassword.value,
            newPassword: newPassword.value,
          },
          {
            headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
          }
        );
        passwordDialog.value = false;
        $q.notify({ type: 'positive', message: 'Contraseña actualizada' });
      } catch (error: unknown) {
        const status = axios.isAxiosError(error) ? error.response?.status : 0;
        $q.notify({
          type: 'negative',
          message:
            status === 400
              ? 'La contraseña actual es incorrecta o la nueva es inválida'
              : status === 401
                ? 'Sesión desactualizada, volvé a iniciar sesión'
                : 'No se pudo cambiar la contraseña',
        });
      } finally {
        savingPassword.value = false;
      }
    };

    // Cierra la sesión automáticamente al cumplirse el día
    let expiryTimer: ReturnType<typeof setTimeout> | undefined;
    onMounted(() => {
      const remaining = getSessionRemainingMs();
      // setTimeout admite hasta ~24.8 días, suficiente para 24 h
      expiryTimer = setTimeout(() => {
        clearSession();
        $q.notify({ type: 'warning', message: 'Tu sesión expiró' });
        void router.push('/');
      }, Math.max(remaining, 0));
    });
    onBeforeUnmount(() => clearTimeout(expiryTimer));

    // Obtener el nombre del usuario desde localStorage
    const userName = computed(() => {
      const user = localStorage.getItem('user');
      if (user) {
        try {
          // Intentar parsear como JSON
          const userData = JSON.parse(user);
          return (
            userData.name || userData.username || userData.email || 'Usuario'
          );
        } catch (error) {
          // Si no es JSON válido, asumir que es un string simple
          return user || 'Usuario';
        }
      }
      return 'Usuario';
    });

    const userInitial = computed(() =>
      String(userName.value).charAt(0).toUpperCase()
    );

    const userRol = computed(() => {
      const rol = localStorage.getItem('rol') || '';
      return rol ? rol.charAt(0).toUpperCase() + rol.slice(1) : 'Visor';
    });

    const logout = () => {
      clearSession();
      void router.push('/');
    };

    return {
      navItems,
      tutorialPantalla,
      iniciarTutorial,
      passwordDialog,
      currentPassword,
      newPassword,
      confirmPassword,
      savingPassword,
      openPasswordDialog,
      changePassword,
      userName,
      userInitial,
      userRol,
      logout,
      leftDrawerOpen,
      toggleLeftDrawer() {
        leftDrawerOpen.value = !leftDrawerOpen.value;
      },
    };
  },
});
</script>

<style>
/* ✨ Estilo global para remover scrolls no deseados */
html,
body,
#q-app {
  height: 100%;
  margin: 0;
  overflow: hidden;
}

.no-scroll {
  overflow: hidden !important;
}

.lh-tight {
  line-height: 1.2;
}

.app-header {
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.06);
}

.nav-label {
  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.nav-item {
  border-radius: 10px;
  margin: 2px 8px;
  min-height: 52px;
}

.nav-item.nav-active {
  background: var(--q-primary);
  color: #fff;
}

.nav-item.nav-active .q-item__label--caption {
  color: rgba(255, 255, 255, 0.8);
}

</style>
