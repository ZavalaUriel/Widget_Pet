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

## Herramientas de desarrollo

```bash
npm test       # prueba de humo del overlay (clic, arrastre, menú, hit-testing)
npm run capture -- overlay.png   # captura el overlay sobre un fondo sólido
npm run icon   # regenera assets/icon.png
```

## Configuración

Se guarda en `~/.config/widget-pet/config.json` y se edita desde el panel de ajustes:

| Ajuste | Descripción |
| --- | --- |
| `pets` | Lista de mascotas con `type`, `size` y `speed`. |
| `clickAction` | `{"mode":"url"}` abre una URL; `{"mode":"command"}` ejecuta un programa. |
| `alwaysOnTop` | Mantener las mascotas por encima de las demás ventanas. |
| `paused` | Congelar la animación. |
| `display` | Índice de pantalla (`null` = principal). |
| `autostart` | Gestiona `~/.config/autostart/widget-pet.desktop`. |

## Limitaciones conocidas

- Pensado para **X11**. En Wayland, el modo «dejar pasar los clics» y el «siempre
  encima» dependen del compositor y pueden no funcionar igual.
- El icono de bandeja necesita la extensión AppIndicator en GNOME; si no aparece,
  usa el menú del clic derecho sobre la mascota.
- Las mascotas viven en una sola pantalla a la vez; puedes elegir cuál en los ajustes.
