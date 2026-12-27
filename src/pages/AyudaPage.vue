<template>
  <q-page class="ayuda-page" :style-fn="estiloPagina">
    <div class="ayuda-contenido">
      <header class="ayuda-cabecera">
        <p class="ayuda-seccion">Ayuda</p>
        <h1>Cómo usar Desarrollo Social</h1>
        <p class="ayuda-descripcion">
          Recorridos guiados sobre la pantalla real y guías escritas de las funciones principales.
        </p>
      </header>

      <!-- Recorridos -->
      <section class="ayuda-card" aria-labelledby="ayuda-recorridos">
        <div class="ayuda-card__titulo">
          <h2 id="ayuda-recorridos">Recorridos guiados</h2>
          <q-btn flat dense no-caps color="primary" icon="restart_alt" label="Volver a mostrar los automáticos"
            @click="reiniciar" />
        </div>
        <div class="ayuda-recorridos">
          <article v-for="t in tutoriales" :key="t.id" class="ayuda-recorrido">
            <q-icon :name="t.icono" size="26px" color="primary" aria-hidden="true" />
            <div class="ayuda-recorrido__texto">
              <h3>{{ t.titulo }}</h3>
              <p>{{ t.descripcion }}</p>
              <p v-if="t.id === 'ficha'" class="ayuda-nota">
                Abrí un informe (desde el mapa o la tabla) y tocá el botón <b>?</b> de la ficha.
              </p>
            </div>
            <q-btn v-if="t.id !== 'ficha'" unelevated no-caps color="primary" icon="play_arrow" label="Ver"
              @click="ver(t)" />
          </article>
        </div>
      </section>

      <!-- Guías -->
      <section class="ayuda-card" aria-labelledby="ayuda-guias">
        <div class="ayuda-card__titulo">
          <h2 id="ayuda-guias">Guías paso a paso</h2>
        </div>
        <q-list separator class="ayuda-lista">
          <q-expansion-item v-for="g in guias" :key="g.titulo" :icon="g.icono" :label="g.titulo" :caption="g.resumen"
            header-class="ayuda-item">
            <div class="ayuda-guia">
              <ol v-if="g.pasos">
                <li v-for="p in g.pasos" :key="p" v-html="p" />
              </ol>
              <template v-if="g.notas">
                <h4>Tené en cuenta</h4>
                <ul>
                  <li v-for="n in g.notas" :key="n" v-html="n" />
                </ul>
              </template>
            </div>
          </q-expansion-item>
        </q-list>
      </section>

      <!-- Roles -->
      <section class="ayuda-card" aria-labelledby="ayuda-roles">
        <div class="ayuda-card__titulo">
          <h2 id="ayuda-roles">Qué puede hacer cada rol</h2>
        </div>
        <div class="ayuda-tabla-scroll">
          <table class="ayuda-tabla">
            <thead>
              <tr>
                <th scope="col">Acción</th>
                <th v-for="r in roles" :key="r.id" scope="col" :class="{ 'es-tu-rol': r.id === miRol }">
                  {{ r.nombre }}
                </th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="fila in permisos" :key="fila.accion">
                <th scope="row">{{ fila.accion }}</th>
                <td v-for="r in roles" :key="r.id" :class="{ 'es-tu-rol': r.id === miRol }">
                  <q-icon v-if="fila.roles.includes(r.id)" name="check_circle" color="positive" size="20px"
                    aria-label="Sí" />
                  <q-icon v-else name="remove" color="grey-5" size="20px" aria-label="No" />
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p class="ayuda-nota">Tu rol actual: <b>{{ nombreMiRol }}</b>. Si necesitás otro, pedíselo a un administrador.</p>
      </section>

      <!-- Problemas frecuentes -->
      <section class="ayuda-card" aria-labelledby="ayuda-faq">
        <div class="ayuda-card__titulo">
          <h2 id="ayuda-faq">Problemas frecuentes</h2>
        </div>
        <q-list separator class="ayuda-lista">
          <q-expansion-item v-for="p in problemas" :key="p.pregunta" :label="p.pregunta" header-class="ayuda-item">
            <div class="ayuda-guia">
              <p v-html="p.respuesta" />
            </div>
          </q-expansion-item>
        </q-list>
      </section>
    </div>
  </q-page>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { useQuasar } from 'quasar';
import {
  TUTORIALES,
  iniciarTutorial,
  reiniciarTutoriales,
  type TutorialInfo,
} from 'src/utils/tutoriales';

const router = useRouter();
const $q = useQuasar();

const estiloPagina = (offset: number) => ({ '--ayuda-offset': offset + 'px' });

const tutoriales = TUTORIALES;

function ver(t: TutorialInfo) {
  // Los recorridos de pantalla se ven en esa pantalla; los demás, acá mismo
  if (t.ruta) {
    void router.push(t.ruta).then(() => setTimeout(() => iniciarTutorial(t.id), 1200));
  } else {
    iniciarTutorial(t.id);
  }
}

function reiniciar() {
  reiniciarTutoriales();
  $q.notify({
    type: 'positive',
    message: 'Los recorridos automáticos se van a mostrar de nuevo la próxima vez que entres a cada pantalla',
  });
}

// ---------- Roles ----------
const roles = [
  { id: 'visor', nombre: 'Visor' },
  { id: 'user', nombre: 'Usuario' },
  { id: 'admin', nombre: 'Admin' },
  { id: 'superadmin', nombre: 'Superadmin' },
];
const miRol = (localStorage.getItem('rol') || '').toLowerCase();
const nombreMiRol = computed(() => roles.find((r) => r.id === miRol)?.nombre ?? 'Visor');

const permisos = [
  { accion: 'Ver el mapa, la tabla, las fichas y el dashboard', roles: ['visor', 'user', 'admin', 'superadmin'] },
  { accion: 'Imprimir fichas y listados', roles: ['visor', 'user', 'admin', 'superadmin'] },
  { accion: 'Crear y editar informes', roles: ['user', 'admin', 'superadmin'] },
  { accion: 'Eliminar informes', roles: ['admin', 'superadmin'] },
  { accion: 'Cerrar un año', roles: ['admin', 'superadmin'] },
  { accion: 'Crear usuarios nuevos', roles: ['superadmin'] },
];

// ---------- Guías ----------
const guias = [
  {
    titulo: 'Mapa y marcadores',
    icono: 'map',
    resumen: 'Moverte, elegir el año y crear un informe.',
    pasos: [
      'Entrá a <b>Inicio</b> desde el menú. Cada marcador es un informe social.',
      'Arrastrá el mapa para moverte y usá la rueda del mouse (o pellizcá en el celular) para acercar o alejar.',
      'Elegí el <b>año</b> en la barra de arriba. «Todos» muestra todos los años juntos.',
      'Hacé clic en un marcador para abrir su <b>ficha</b>.',
      'Para crear un informe, tocá <b>Agregar marcador</b>, hacé clic en el mapa donde vive la persona y completá el formulario. Con <b>Guardar</b> queda registrado.',
      'El botón del mapa de abajo a la derecha cambia entre el mapa principal y el secundario.',
    ],
    notas: [
      'El botón <b>Agregar marcador</b> solo aparece si tu rol permite crear y estás viendo el año actual o «Todos».',
      'Los años anteriores se muestran como «Histórico» y son de solo lectura.',
    ],
  },
  {
    titulo: 'Ficha y años',
    icono: 'badge',
    resumen: 'Qué muestra una ficha y cómo ver años anteriores.',
    pasos: [
      'Abrí una ficha desde el mapa o desde la tabla.',
      'Arriba ves el titular, el nivel de vulnerabilidad y la fecha de alta.',
      'En <b>Año del informe</b> elegí un año para ver cómo estaba la ficha en ese momento.',
      'Bajá para ver integrantes, programas, estudios, salud, vivienda, ocupación y servicios.',
      'Con los botones de abajo podés <b>imprimir</b>, abrir el <b>historial</b> y, según tu rol, <b>editar</b> o <b>eliminar</b>.',
      'Tocá el botón <b>?</b> de la ficha para ver el recorrido guiado.',
    ],
    notas: [
      'Solo se edita el año actual; los años anteriores son de lectura.',
      '<b>Eliminar</b> borra el informe y no se puede deshacer.',
      'Cerrar un año (solo admin y superadmin): desde el historial anual de la ficha. Guarda una copia del año y vacía los programas y las notas para empezar el siguiente. Un año ya cerrado no se puede cerrar otra vez.',
    ],
  },
  {
    titulo: 'Tabla e informes',
    icono: 'table_rows',
    resumen: 'Buscar, filtrar, abrir fichas e imprimir.',
    pasos: [
      'Entrá a <b>Marcadores</b> desde el menú.',
      'Escribí en <b>Buscar titular</b> para filtrar por nombre.',
      'Filtrá por <b>Programa activo</b>, o escribí el nombre o DNI de un <b>Integrante</b>.',
      'Tocá el título de una columna para ordenar.',
      'Hacé clic en una fila, o en el botón <b>i</b>, para abrir la ficha.',
      '<b>Imprimir</b> genera un listado con lo que tengas filtrado. <b>Actualizar</b> vuelve a cargar los datos.',
    ],
    notas: ['El contador de arriba indica cuántos informes coinciden con los filtros.'],
  },
  {
    titulo: 'Dashboard',
    icono: 'insights',
    resumen: 'Métricas y gráficos por año.',
    pasos: [
      'Entrá a <b>Dashboard</b> desde el menú.',
      'Elegí el <b>Año de registro</b>, o «Todos los años».',
      'Arriba están los totales: informes, integrantes, programas activos y barrios.',
      'Más abajo ves los informes en el tiempo, la distribución por vulnerabilidad, los barrios y los programas.',
    ],
    notas: ['Todo se recalcula con el año que elegís.'],
  },
  {
    titulo: 'Tu cuenta',
    icono: 'account_circle',
    resumen: 'Contraseña, modo oscuro y cierre de sesión.',
    pasos: [
      'Tu nombre y rol están arriba a la derecha. Tocalos para abrir el menú de usuario.',
      '<b>Cambiar contraseña</b>: ingresá la actual y la nueva (mínimo 6 caracteres).',
      '<b>Cerrar sesión</b> sale de la app. Usalo siempre en equipos compartidos.',
      'El botón de la luna o el sol cambia entre modo claro y oscuro.',
    ],
    notas: ['Por seguridad, la sesión se cierra sola al cumplirse un día y hay que volver a ingresar.'],
  },
];

const problemas = [
  {
    pregunta: 'No veo el botón «Agregar marcador»',
    respuesta:
      'Aparece solo si tu rol permite crear informes (no el de visor) y estás viendo el año actual o «Todos». Cambiá el año en la barra de arriba.',
  },
  {
    pregunta: 'No puedo editar una ficha',
    respuesta:
      'Los años anteriores son de solo lectura, y el rol de visor no puede editar. Elegí el año actual en la ficha o pedí un cambio de rol.',
  },
  {
    pregunta: 'No puedo cerrar un año',
    respuesta:
      'Solo lo pueden hacer los roles admin y superadmin. Además, un año que ya fue cerrado para esa ficha no se puede cerrar de nuevo.',
  },
  {
    pregunta: 'Me pide iniciar sesión otra vez',
    respuesta:
      'La sesión dura un día. También se cierra si el sistema se actualiza. Volvé a ingresar con tu usuario y contraseña.',
  },
  {
    pregunta: 'Me dice que hubo demasiados intentos',
    respuesta:
      'Después de varios intentos fallidos el ingreso se bloquea unos minutos. Esperá 15 minutos y probá de nuevo con la contraseña correcta.',
  },
  {
    pregunta: 'No encuentro un informe en el mapa',
    respuesta:
      'Revisá el año elegido arriba: un informe puede estar en otro año. Probá con «Todos», o buscalo por nombre en la tabla.',
  },
];
</script>

<style scoped>
.ayuda-page {
  height: calc(100vh - var(--ayuda-offset)) !important;
  height: calc(100dvh - var(--ayuda-offset)) !important;
  min-height: 0 !important;
  overflow-y: auto !important;
  background: var(--app-page);
  color: var(--app-text);
}

.ayuda-contenido {
  display: grid;
  gap: 20px;
  max-width: 960px;
  margin: 0 auto;
  padding: clamp(14px, 2.4vw, 34px);
}

.ayuda-seccion {
  margin: 0 0 4px;
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--q-primary);
}

.ayuda-cabecera h1 {
  margin: 0;
  font-weight: 700;
  font-size: clamp(1.4rem, 3vw, 1.9rem);
  line-height: 1.2;
}

.ayuda-descripcion {
  margin: 6px 0 0;
  opacity: 0.75;
}

.ayuda-card {
  border: 1px solid var(--app-border);
  border-radius: 12px;
  background: var(--app-surface);
  padding: 16px 18px;
}

.ayuda-card__titulo {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 10px;
}

.ayuda-card__titulo h2 {
  margin: 0;
  font-weight: 700;
  font-size: 1.1rem;
}

.ayuda-recorridos {
  display: grid;
  gap: 10px;
}

.ayuda-recorrido {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 10px 0;
}

.ayuda-recorrido + .ayuda-recorrido {
  border-top: 1px solid var(--app-border);
}

.ayuda-recorrido__texto {
  flex: 1;
  min-width: 0;
}

.ayuda-recorrido h3 {
  margin: 0;
  font-weight: 600;
  font-size: 1rem;
}

.ayuda-recorrido p {
  margin: 2px 0 0;
  font-size: 0.9rem;
  opacity: 0.8;
}

.ayuda-nota {
  margin: 8px 0 0;
  font-size: 0.85rem;
  opacity: 0.8;
}

.ayuda-guia {
  padding: 4px 16px 16px 20px;
  font-size: 0.92rem;
  line-height: 1.55;
}

.ayuda-guia ol,
.ayuda-guia ul {
  margin: 0;
  padding-left: 20px;
}

.ayuda-guia li + li {
  margin-top: 4px;
}

.ayuda-guia h4 {
  margin: 14px 0 6px;
  font-size: 0.9rem;
}

.ayuda-guia p {
  margin: 0;
}

.ayuda-tabla-scroll {
  overflow-x: auto;
}

.ayuda-tabla {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.9rem;
}

.ayuda-tabla th,
.ayuda-tabla td {
  padding: 8px 10px;
  border-bottom: 1px solid var(--app-border);
  text-align: center;
}

.ayuda-tabla thead th {
  font-weight: 700;
}

.ayuda-tabla tbody th {
  text-align: left;
  font-weight: 500;
}

.ayuda-tabla .es-tu-rol {
  background: rgba(25, 118, 210, 0.1);
}

@media (max-width: 599px) {
  .ayuda-recorrido {
    flex-wrap: wrap;
  }
}
</style>
