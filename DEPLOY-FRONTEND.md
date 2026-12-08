# Deploy Frontend con Nginx en VPS

## Contexto

Este proyecto usa **Quasar + Vite**. En lugar de correr el servidor de desarrollo (`npm run dev`) en producción con PM2, se hace un build estático y se sirve con nginx.

---

## Paso 1: Build de producción

En el VPS, dentro del directorio del proyecto:

```bash
cd /home/mapaMadariaga.com/public_html/Mapa-desarrollo
npm run build
```

Esto genera la carpeta `dist/spa/` con los archivos estáticos listos para producción.

---

## Paso 2: URL del backend

No hace falta editar el código. Por defecto el front llama al backend en **el mismo host desde el que se abre la página**, puerto 3006 (en el VPS: `http://179.43.127.133:3006`).

Solo si el backend está en otra dirección, crear un archivo `.env` junto a `package.json`:

```bash
API_URL=http://otra-direccion:3006
```

> Si cambiás `.env`, repetir el Paso 1.

El backend necesita su propio `.env` con los datos de la base (ver `.env.example` en el repositorio de la API).

---

## Paso 3: Configurar nginx

Crear el archivo de configuración:

```bash
cat > /etc/nginx/conf.d/mapa.conf << 'EOF'
server {
    listen 9001;
    server_name _;

    root /home/mapaMadariaga.com/public_html/Mapa-desarrollo/dist/spa;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }
}
EOF
```

Verificar que la config sea válida y recargar nginx:

```bash
nginx -t
systemctl reload nginx
```

---

## Paso 4: Permisos

Si nginx devuelve **500 Internal Server Error** con `Permission denied` en los logs, dar permisos de lectura a las carpetas:

```bash
chmod 755 /home/mapaMadariaga.com
chmod 755 /home/mapaMadariaga.com/public_html
chmod 755 /home/mapaMadariaga.com/public_html/Mapa-desarrollo
chmod 755 /home/mapaMadariaga.com/public_html/Mapa-desarrollo/dist
chmod -R 755 /home/mapaMadariaga.com/public_html/Mapa-desarrollo/dist/spa

systemctl reload nginx
```

---

## Paso 5: Abrir el puerto en el firewall

```bash
# ufw
ufw allow 9001

# firewalld
firewall-cmd --add-port=9001/tcp --permanent
firewall-cmd --reload
```

---

## Paso 6: Eliminar el proceso PM2 del frontend

Ya no es necesario correr `npm run dev` con PM2:

```bash
pm2 delete FrontMapa
pm2 save
```

---

## Resultado

El frontend queda disponible en: `http://179.43.127.133:9001`

---

## Agregar otro proyecto

Crear un nuevo archivo `.conf` por cada proyecto:

```bash
cat > /etc/nginx/conf.d/otro-proyecto.conf << 'EOF'
server {
    listen 9002;
    server_name _;

    root /ruta/al/otro/proyecto/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }
}
EOF

nginx -t
systemctl reload nginx
```

---

## Verificar logs de nginx

```bash
# Errores
tail -50 /var/log/nginx/error.log

# Accesos
tail -50 /var/log/nginx/access.log
```
