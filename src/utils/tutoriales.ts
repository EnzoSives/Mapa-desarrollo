import { driver, type DriveStep, type Driver } from 'driver.js';
import 'driver.js/dist/driver.css';
import { useGisStore } from 'src/stores/gisStore';

/**
 * Recorridos guiados de la app.
 * Cada recorrido resalta elementos reales de la pantalla; los pasos cuyo elemento
 * no existe (por ejemplo, el botón de agregar para un usuario "visor") se saltean.
 */

export type TutorialId = 'mapa' | 'ficha' | 'tabla' | 'dashboard' | 'cuenta';

export interface TutorialInfo {
  id: TutorialId;
  titulo: string;
  descripcion: string;
  icono: string;
  /** Pantalla donde se muestra; null si funciona en cualquiera */
  ruta: string | null;
  /** Se muestra solo la primera vez que la persona entra a la pantalla */
  automatico: boolean;
}

export const TUTORIALES: TutorialInfo[] = [
  {
    id: 'mapa',
    titulo: 'Mapa y marcadores',
    descripcion: 'Moverte por el mapa, elegir el año y crear informes.',
    icono: 'map',
    ruta: '/home',
    automatico: true,
  },
  {
    id: 'ficha',
    titulo: 'Ficha y años',
    descripcion: 'Qué muestra una ficha, cómo ver años anteriores y qué podés hacer con ella.',
    icono: 'badge',
    ruta: null,
    automatico: false,
  },
  {
    id: 'tabla',
    titulo: 'Tabla e informes',
    descripcion: 'Buscar, filtrar, abrir fichas e imprimir resultados.',
    icono: 'table_rows',
    ruta: '/tabla',
    automatico: true,
  },
  {
    id: 'dashboard',
    titulo: 'Dashboard',
    descripcion: 'Leer las métricas y los gráficos por año.',
    icono: 'insights',
    ruta: '/dashboard',
    automatico: true,
  },
  {
    id: 'cuenta',
    titulo: 'Tu cuenta',
    descripcion: 'Menú, modo oscuro, cambio de contraseña y cierre de sesión.',
    icono: 'account_circle',
    ruta: null,
    automatico: false,
  },
];

// ---------- Permisos (los mismos que usa el resto de la app) ----------
function rol(): string {
  return (localStorage.getItem('rol') || '').toLowerCase();
}
const puedeEditar = () => ['superadmin', 'admin', 'user'].includes(rol());
const puedeEliminar = () => ['superadmin', 'admin'].includes(rol());

// ---------- Definición de los pasos ----------
function pasos(id: TutorialId): DriveStep[] {
  switch (id) {
    case 'mapa':
      return [
        {
          popover: {
            title: 'Bienvenido al mapa',
            description:
              'Cada punto del mapa es un informe social. En este recorrido de un minuto ves lo principal.',
          },
        },
        {
          element: '.mapa',
          popover: {
            title: 'El mapa',
            description:
              'Arrastrá para moverte y usá la rueda del mouse (o pellizcá en el celular) para acercar o alejar. ' +
              'El ícono de cada marcador indica su nivel de vulnerabilidad. ' +
              '<b>Hacé clic en un marcador</b> para abrir su ficha.',
            side: 'top',
            align: 'center',
          },
        },
        {
          element: '.year-filter-control',
          popover: {
            title: 'Año de los informes',
            description:
              'Elegí qué año ver. «Todos» junta todos los años. Los años anteriores son de <b>solo lectura</b> y se marcan como «Histórico».',
            side: 'bottom',
          },
        },
        {
          element: '.pm-pestana',
          popover: {
            title: 'Panel de marcadores',
            description:
              'Tocá la pestaña <b>Panel</b> para abrir la lista del año elegido. Podés buscar por nombre, DNI, dirección o integrante, ' +
              'filtrar por nivel de vulnerabilidad y ordenar. Al elegir un informe de la lista se abre su ficha.',
            side: 'left',
          },
        },
        {
          element: '.agregar-control',
          popover: {
            title: 'Crear un informe',
            description:
              'Tocá <b>Agregar marcador</b> y después hacé clic en el mapa, en el lugar donde vive la persona. ' +
              'Se abre el formulario para completar los datos. Con <b>Esc</b> cancelás. ' +
              'Solo aparece cuando estás viendo el año actual o «Todos».',
            side: 'top',
          },
        },
        {
          element: '.fixed-bottom-right',
          popover: {
            title: 'Tipo de mapa',
            description: 'Cambiá entre el mapa principal y el secundario (por ejemplo, para ver mejor las calles).',
            side: 'left',
          },
        },
        {
          popover: {
            title: 'Siguiente paso',
            description:
              'Hacé clic en cualquier marcador y, en la ficha, tocá el botón <b>?</b> de arriba: ahí hay otro recorrido que explica la ficha.',
          },
        },
      ];

    case 'ficha':
      return [
        {
          element: '.ficha-marcador .info-panel-header',
          popover: {
            title: 'La ficha',
            description:
              'Arriba ves el nombre del titular, su nivel de vulnerabilidad y la fecha de alta. La <b>X</b> cierra la ficha.',
            side: 'left',
          },
        },
        {
          element: '.ficha-marcador .ficha-periodo',
          popover: {
            title: 'Año del informe',
            description:
              'Elegí un año para ver cómo estaba el informe en ese momento. Los años anteriores se muestran en <b>solo lectura</b>. ' +
              'El año actual es el único que se puede editar.',
            side: 'left',
          },
        },
        {
          element: '.ficha-marcador .info-panel-datos',
          popover: {
            title: 'Datos del titular',
            description:
              'Domicilio, DNI, teléfono y tiempo de residencia. Más abajo siguen integrantes, programas, estudios, salud, vivienda, ocupación y servicios.',
            side: 'left',
          },
        },
        {
          element: '.ficha-marcador .info-panel-actions',
          popover: {
            title: 'Acciones',
            description:
              '<b>Imprimir</b> genera la ficha para papel o PDF. Los botones de historial muestran los programas anteriores y el historial anual.' +
              (puedeEditar() ? ' <b>Editar</b> abre el formulario.' : ' Con tu rol podés consultar, pero no modificar.') +
              (puedeEliminar() ? ' El tacho elimina el informe: <b>no se puede deshacer</b>.' : ''),
            side: 'top',
          },
        },
        ...(rol() === 'superadmin' || rol() === 'admin'
          ? [
              {
                popover: {
                  title: 'Cerrar un año',
                  description:
                    'En el <b>historial anual</b> (botón del calendario) podés cerrar un año: se guarda una copia de la ficha y se vacían los programas y las notas para empezar el año nuevo. ' +
                    'Un año ya cerrado no se puede volver a cerrar.',
                },
              } as DriveStep,
            ]
          : []),
      ];

    case 'tabla':
      return [
        {
          element: '.page-actions',
          popover: {
            title: 'Imprimir y actualizar',
            description:
              '<b>Imprimir</b> genera un listado con lo que tengas filtrado en este momento. <b>Actualizar</b> vuelve a cargar los datos del servidor.',
            side: 'bottom',
            align: 'end',
          },
        },
        {
          element: '.filters-card',
          popover: {
            title: 'Búsqueda y filtros',
            description:
              'Buscá por nombre del titular, filtrá por <b>programa activo</b> o escribí el nombre o DNI de un <b>integrante</b>. ' +
              'Los filtros se combinan y el contador de arriba muestra cuántos informes coinciden.',
            side: 'bottom',
          },
        },
        {
          element: '.table-space',
          popover: {
            title: 'La tabla',
            description:
              'Hacé clic en una fila (o en el botón <b>i</b>) para abrir la ficha. Tocá el título de una columna para ordenar.',
            side: 'top',
            align: 'center',
          },
        },
      ];

    case 'dashboard':
      return [
        {
          element: '.year-filter',
          popover: {
            title: 'Año de registro',
            description: 'Elegí un año o «Todos los años». Todo el resumen se recalcula con ese filtro.',
            side: 'bottom',
            align: 'end',
          },
        },
        {
          element: '.summary-grid',
          popover: {
            title: 'Totales',
            description: 'Los números principales del período elegido.',
            side: 'bottom',
          },
        },
        {
          element: 'section[aria-labelledby="titulo-informes"]',
          popover: {
            title: 'Informes en el tiempo',
            description: 'Cuántos informes se registraron por mes (o por año, si elegís «Todos»).',
            side: 'top',
          },
        },
        {
          element: 'section[aria-labelledby="titulo-vulnerabilidad"]',
          popover: {
            title: 'Vulnerabilidad',
            description: 'Cómo se reparten los informes según el nivel de vulnerabilidad.',
            side: 'top',
          },
        },
        {
          element: 'section[aria-labelledby="titulo-barrios"]',
          popover: {
            title: 'Informes por barrio',
            description: 'En qué barrios se concentran los informes, según el barrio declarado en cada uno.',
            side: 'top',
          },
        },
        {
          element: 'section[aria-labelledby="titulo-programas"]',
          popover: {
            title: 'Programas',
            description: 'Programas activos en los informes del período, agrupados por tipo.',
            side: 'top',
          },
        },
      ];

    case 'cuenta':
      return [
        {
          element: '[data-tour="menu"]',
          popover: {
            title: 'Menú',
            description: 'Abre el menú lateral para ir al mapa, a la tabla, al dashboard o a la ayuda.',
            side: 'bottom',
          },
        },
        {
          element: '[data-tour="ayuda"]',
          popover: {
            title: 'Ayuda',
            description: 'Desde acá repetís el recorrido de la pantalla en la que estás o abrís el centro de ayuda.',
            side: 'bottom',
            align: 'end',
          },
        },
        {
          element: '[data-tour="tema"]',
          popover: {
            title: 'Modo claro u oscuro',
            description: 'Cambiá el aspecto de la app. Se recuerda en este equipo.',
            side: 'bottom',
            align: 'end',
          },
        },
        {
          element: '[data-tour="usuario"]',
          popover: {
            title: 'Tu usuario',
            description:
              'Acá ves tu nombre y tu rol. Desde este menú podés <b>cambiar tu contraseña</b> y <b>cerrar sesión</b>. ' +
              'Por seguridad, la sesión se cierra sola al cumplirse un día.',
            side: 'bottom',
            align: 'end',
          },
        },
      ];
  }
}

// ---------- Estado "ya lo vio" (por persona y por equipo) ----------
function clave(id: TutorialId): string {
  return `tutorial-visto:${localStorage.getItem('user') || ''}:${id}`;
}
export const tutorialVisto = (id: TutorialId): boolean => localStorage.getItem(clave(id)) === '1';
const marcarVisto = (id: TutorialId) => localStorage.setItem(clave(id), '1');

/** Hace que los recorridos automáticos vuelvan a mostrarse. */
export function reiniciarTutoriales(): void {
  TUTORIALES.forEach(({ id }) => localStorage.removeItem(clave(id)));
}

// ---------- Ejecución ----------
let activo: Driver | undefined;

/** Pantalla → recorrido que le corresponde */
export function tutorialDeRuta(path: string): TutorialInfo | undefined {
  return TUTORIALES.find((t) => t.ruta === path);
}

/**
 * Para mostrar cada elemento, driver.js hace scroll y puede dejar corrido el contenedor raíz
 * de la app (que no tiene barra para volver), recortando la ficha y el mapa.
 * Solo se endereza ese contenedor: las pantallas con scroll propio (dashboard, ayuda) no se tocan.
 */
function enderezarRaiz(): void {
  const raiz = document.getElementById('q-app');
  if (raiz && (raiz.scrollTop || raiz.scrollLeft)) {
    raiz.scrollTop = 0;
    raiz.scrollLeft = 0;
  }
}

// El scroll no burbuja, pero sí se captura en el documento
function alHacerScroll(e: Event): void {
  if (e.target === document.getElementById('q-app')) enderezarRaiz();
}

export function iniciarTutorial(id: TutorialId): void {
  activo?.destroy();
  // El recorrido del mapa necesita verlo despejado: se cierra la ficha que haya abierta
  if (id === 'mapa') useGisStore().cerrarInfo();
  const dark = document.body.classList.contains('body--dark');
  document.addEventListener('scroll', alHacerScroll, true);
  activo = driver({
    steps: pasos(id),
    showProgress: true,
    progressText: '{{current}} de {{total}}',
    nextBtnText: 'Siguiente',
    prevBtnText: 'Anterior',
    doneBtnText: 'Listo',
    closeBtnLabel: 'Cerrar',
    skipMissingElement: true,
    allowClose: true,
    smoothScroll: true,
    // Sin animación de desplazamiento del resaltado: en el primer paso quedaba trabado en el centro
    animate: false,
    stagePadding: 6,
    stageRadius: 8,
    overlayOpacity: dark ? 0.75 : 0.6,
    popoverClass: 'tutorial-popover',
    onDestroyed: () => {
      document.removeEventListener('scroll', alHacerScroll, true);
      enderezarRaiz();
      marcarVisto(id);
      activo = undefined;
    },
  });
  activo.drive();
}

/** Muestra el recorrido de la pantalla solo si es automático y la persona nunca lo vio. */
export function iniciarAutomatico(path: string): void {
  const info = tutorialDeRuta(path);
  if (!info?.automatico || tutorialVisto(info.id)) return;
  iniciarTutorial(info.id);
}
