# Widget Pet

Mascotas animadas que caminan por tu escritorio en Linux, al estilo de la extensión
*vscode-pets*, pero a nivel de sistema.

![La mascota](assets/icon.png)

## Qué hace

- Una o varias mascotas caminan, se paran y se duermen sobre el borde inferior de la
  pantalla, por encima del resto de ventanas.
- **Clic izquierdo**: la mascota saluda y se abre Claude (o el comando que configures).
- **Clic derecho**: menú con ajustes, añadir/quitar mascota, pausar, autoarranque y salir.
- **Arrastrar y soltar**: puedes moverla; al soltarla cae hasta el suelo.
- El resto del escritorio sigue siendo clicable: el overlay solo captura el ratón
  cuando el cursor está encima de una mascota.

## Uso en desarrollo

```bash
npm install
npm start
```

## Generar el AppImage

```bash
npm run dist
```

El resultado queda en `dist/WidgetPet-<versión>.AppImage`. Dale permisos de ejecución
(`chmod +x`) y ejecútalo: no necesita `node_modules` ni Node instalado.
