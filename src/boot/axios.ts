import { boot } from 'quasar/wrappers';
import axios, { AxiosInstance } from 'axios';
import { Notify } from 'quasar';
import { API_URL } from 'src/utils/api';
import { clearSession } from 'src/utils/session';

declare module '@vue/runtime-core' {
  interface ComponentCustomProperties {
    $axios: AxiosInstance;
    $api: AxiosInstance;
  }
}

// Be careful when using SSR for cross-request state pollution
// due to creating a Singleton instance here;
// If any client changes this (global) instance, it might be a
// good idea to move this instance creation inside of the
// "export default () => {}" function below (which runs individually
// for each client)
const api = axios.create({ baseURL: 'https://api.example.com' });

export default boot(({ app, router }) => {
  // El token se manda solo a nuestra API, nunca a servicios externos
  axios.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (token && config.url?.startsWith(API_URL)) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  });

  axios.interceptors.response.use(undefined, (error) => {
    if (axios.isCancel(error)) return Promise.reject(error);

    const { config, response } = error;
    const esLogin = config?.url?.endsWith('/auth/login');

    if (response?.status === 401 && !esLogin) {
      clearSession();
      Notify.create({ type: 'warning', message: 'Tu sesión expiró, volvé a ingresar' });
      void router.push('/');
    } else if (config?.method === 'get') {
      // Los errores al guardar los avisa cada pantalla
      Notify.create({
        type: 'negative',
        message: 'No se pudieron cargar los datos. Revisá la conexión con el servidor.',
      });
    }
    return Promise.reject(error);
  });

  // for use inside Vue files (Options API) through this.$axios and this.$api

  app.config.globalProperties.$axios = axios;
  // ^ ^ ^ this will allow you to use this.$axios (for Vue Options API form)
  //       so you won't necessarily have to import axios in each vue file

  app.config.globalProperties.$api = api;
  // ^ ^ ^ this will allow you to use this.$api (for Vue Options API form)
  //       so you can easily perform requests against your app's API
});

export { api };
