# Novedades de SysPass

Cada versión publicada toma sus notas de este archivo. La app las muestra en el modal de novedades.

## 1.5.3 — 2026-12-22

### Nuevo
- Código de verificación con imagen al entrar y al registrar una empresa (con botón para pedir otra imagen)

### Cambios
- Mejora de funcionalidad

## 1.5.1 — 2026-12-21

### Arreglos
- Cada página tiene su propia dirección (por ejemplo /revision o /cliente/…): al recargar ya no vuelves al inicio
- Los botones atrás y adelante del navegador recorren las páginas que visitaste
- Puedes guardar o compartir el enlace a una página; si no hay sesión, después de entrar te lleva a ella

## 1.5.0 — 2026-12-02

### Nuevo
- Etiquetas en las cuentas, en su propia columna: «Contraseña incorrecta» (en rojo), «Por cambiar», «Por verificar» y «Verificada»
- Las etiquetas de prioridad resaltan la cuenta y la ponen primero en Revisión
- Crea, edita o borra etiquetas con su color en «Grupos y etiquetas»
- El buscador encuentra cuentas por su etiqueta, y la etiqueta sale en el Excel y en el historial de la cuenta

### Cambios
- En Revisión, «Cambiar» abre directamente la cuenta en lugar de todo el recurso

## 1.4.4 — 2026-11-27

### Nuevo
- Botón «Agregar cuenta» también en la cabecera de cada recurso, junto al orden de las cuentas (en pantallas chicas queda solo el ícono +)

## 1.4.3 — 2026-11-27

### Nuevo
- Cada recurso muestra cuántas cuentas tiene; al buscar indica cuántas coinciden (por ejemplo «1 de 21»)
- Incluye el color por cliente de la 1.4.2, que no llegó a publicarse: borde y cabecera de sus recursos y su botón en el menú con ese color

### Arreglos
- La imagen para servidores ARM se compila sin emulación; la publicación ya no se queda colgada

## 1.4.2 — 2026-11-27

### Nuevo
- Color para cada cliente: se elige al crear o editar el cliente
- Sus recursos llevan el borde y la cabecera de ese color, y el botón del cliente en el menú se pinta de su color cuando está abierto
- El texto se ajusta solo (blanco u oscuro) para leerse bien sobre cualquier color

## 1.4.1 — 2026-11-27

### Nuevo
- Botón «Agregar cuenta» al pie de cada recurso: agrega una cuenta o varias en lista sin abrir el editor del recurso
- Orden de las cuentas de cada recurso (nombre A→Z o Z→A, usuario o más recientes); se guarda en el servidor y lo ven todos
- Orden natural de nombres: TC-LAP-2 va antes que TC-LAP-10

### Arreglos
- La búsqueda muestra solo las cuentas que coinciden dentro de cada recurso, con la opción «Ver todas»

## 1.4.0 — 2026-11-27

### Nuevo
- Grupos editables (VPN, NAS, AnyDesk…): crea, renombra o borra grupos con su color; los tipos anteriores pasan a ser grupos
- Al crear un recurso se elige primero el grupo y luego se agregan las cuentas
- Agregar cuentas en lista: una por línea con el formato usuario;contraseña (también se puede pegar desde Excel)
- Editar cada cuenta por separado con el lápiz de la cuenta
- Exportar a Excel lo que estás viendo (cliente o grupo) o todo; con contraseñas solo con permiso y queda en la auditoría
- Permisos por usuario con casillas: ver, copiar, crear, editar, eliminar, grupos, exportar, importar e historial
- Historial de cada cuenta en una línea de tiempo: quién la creó, cambió la contraseña o el usuario, y quién la vio o copió
- Cada cuenta muestra su fecha de modificación; los administradores ven también quién la modificó

## 1.3.0 — 2026-11-26

### Nuevo
- Actualiza SysPass desde la interfaz con el botón «Actualizar ahora», sin entrar al servidor
- Modal de novedades: muestra qué trae cada versión y avisa cuando hay una nueva
- La versión instalada se ve en el menú
- Tema claro, oscuro o según el sistema, a elección de cada usuario

### Servidor
- Nuevo comando `syspass ui-update enable` para permitir las actualizaciones desde la interfaz

## 1.2.1 — 2026-11-26

### Arreglos
- «Nuevo recurso» ya funciona al entrar por HTTP con la IP del servidor
- Sin HTTPS ya no aparecen avisos de cabeceras de seguridad en la consola

## 1.2.0 — 2026-11-26

### Nuevo
- Modo una sola empresa: el equipo entra solo con usuario y contraseña, sin código de empresa
- El instalador pregunta si la instalación es para una empresa o multiempresa
- Comando `syspass mode` para cambiar de modo sin reinstalar

## 1.1.2 — 2026-11-26

### Arreglos
- El instalador con `curl | bash` ya no se corta después de probar la base de datos
- `syspass upgrade` solo borra imágenes viejas de SysPass, no las de otros proyectos del servidor
- Aviso claro «Usa sudo» cuando el comando no tiene permisos

## 1.1.1 — 2026-11-26

### Nuevo
- Comando `syspass self-update`; `syspass upgrade` también actualiza el comando

### Arreglos
- El comando nuevo funciona con instalaciones de la versión 1.0.0

## 1.1.0 — 2026-11-26

### Nuevo
- Opción de usar un PostgreSQL existente (en el mismo servidor o en otro) en lugar del incorporado
- Desinstalación completa con `syspass uninstall --purge`, con respaldo final opcional

## 1.0.0 — 2026-11-25

### Nuevo
- Bóveda de credenciales multiempresa con contraseñas cifradas por empresa
- Permisos por cliente, auditoría y revisión de seguridad
- Importación desde archivos de texto
- Instalación con un solo comando
