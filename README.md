# edson-a.dev

Portafolio de una página en Astro y Tailwind CSS. El contenido, los proyectos y los enlaces se generan como HTML estático. La animación funciona con Canvas y respeta la preferencia de movimiento reducido.

## Desarrollo

```bash
npm ci
npm run dev
```

## Compilación

```bash
npm run build
npm run preview
```

La salida estática queda en `dist/`. Para publicar en Vercel, selecciona el preset Astro con `npm run build` como comando de compilación y `dist` como directorio de salida. El dominio configurado en los metadatos es `edson-a.dev`.
