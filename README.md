# h-line-workbench

[![GitHub Pages](https://img.shields.io/badge/GitHub%20Pages-Web%20App-000000)](https://lorenhey.github.io/h-line-workbench/)
[![License: CC0-1.0](https://img.shields.io/badge/License-CC0%201.0-lightgrey.svg)](https://creativecommons.org/publicdomain/zero/1.0/)

Herramienta liviana para inspeccionar, reducir y medir espectros radioastronómicos de la línea hiperfina de 21 cm del hidrógeno neutro ($\mathrm{H\,I}$, $\nu_0 = 1420.405751768\ \mathrm{MHz}$).

Aplicación web (sin backend ni dependencias externas): [https://lorenhey.github.io/h-line-workbench/](https://lorenhey.github.io/h-line-workbench/)

---

## Alcance

`h-line-workbench` consta de dos interfaces sobre el mismo dominio físico:

1. **Aplicación web estática (`index.html`, `css/`, `js/`)**: escrita en HTML, CSS y JavaScript puros, sin CDNs ni frameworks externos, con selector de tema `Sistema / Oscuro / Claro` (blanco y negro clásicos). Permite arrastrar archivos locales o explorar perfiles sintéticos de referencia.
2. **Paquete Python y visor de escritorio (`src/hline_workbench/`)**: construido sobre `numpy`, `scipy`, `pandas`, `astropy`, `PySide6` y `pyqtgraph`, con soporte de FITS 1D con WCS espectral, `SpectralCoord` para transformaciones topocéntricas → LSRK con época y ubicación del observatorio, apilado y vistas 2D.

---

## Funcionalidades implementadas

### Aplicación web

- **Entrada de datos**: carga por arrastre (drag & drop) o selector de archivos `.csv`, `.tsv`, `.txt` (2 columnas, detección automática de frecuencia en Hz/kHz/MHz/GHz o velocidad en km/s) y `.json`. Incluye 6 perfiles sintéticos de referencia (brazos Perseo/Exterior, punto tangente Scutum-Centauro, Cisne, Centro Galáctico, HVC Complejo C y perfil integrado M31).
- **Eje espectral y Doppler**: conmutación entre velocidad radial [km/s] y frecuencia observada [MHz], con convenciones explícitas **radio**, **óptica** y **relativista**. Proyección analítica al Estándar Local de Reposo (LSR) sólo cuando el espectro posee coordenadas galácticas $(l, b)$; en caso contrario informa explícitamente que la corrección LSR no está disponible.
- **Línea base no destructiva**: ajuste polinomial de orden 0 a 3 sobre ventanas libres de línea, con opción de *sigma-clipping* robusto ($3\sigma$), vista previa superpuesta y alternancia crudo/sustraído.
- **Suavizado no destructivo**: sin suavizado por defecto, más filtros Boxcar, Gaussiano y Hanning con indicación explícita de la resolución espectral efectiva ($\Delta v_{\mathrm{ef}}$).
- **Mediciones en ROI**: selección interactiva por arrastre sobre el espectro o por límites numéricos; reporta pico, posición del pico, centroide $\langle v \rangle$, ancho $W_{50}$ (FWHM), dispersión $\sigma_v$, cota de temperatura cinética $T_k$, RMS fuera de ROI, relación señal/ruido, área integrada y densidad de columna $N_{\mathrm{HI}}$ (ópticamente delgada y corregida por profundidad óptica $\tau$ con $T_{\mathrm{spin}}$). Si un archivo importado no está calibrado en temperatura de brillo $T_B$ [K], conserva escala relativa y no inventa $N_{\mathrm{HI}}$.
- **Deconvolución gaussiana**: ajuste multi-componente (1 a 4 gaussianas) trazado directamente sobre el espectro principal con tabla de parámetros y $\chi^2_{\mathrm{red}}$.
- **Cinemática galáctica (punto tangente)**: cálculo de $R_{\mathrm{tan}} = R_0 \sin(l)$ y $\Theta(R_{\mathrm{tan}}) = v_{\mathrm{LSR,max}} + \Theta_0 \sin(l)$ para el primer cuadrante ($0^\circ < l < 90^\circ$), contrastado con el decaimiento kepleriano ($\Theta \propto R^{-1/2}$) y la referencia plana ($\Theta_0 = 220\ \mathrm{km/s}$).
- **Exportación**: descarga del espectro procesado en CSV, JSON y figura del gráfico en PNG.

### Aplicación de escritorio y biblioteca Python

- Modelo inmutable `Spectrum` basado en `astropy.units`.
- Lectura de CSV/TSV y FITS 1D con WCS espectral (`src/hline_workbench/core/io.py`).
- Corrección de marcos de velocidad vía `astropy.coordinates.SpectralCoord` (`src/hline_workbench/core/doppler.py`).
- Sustracción de línea base, suavizado, apilado (`stacking.py`), mediciones de línea y perfiles sintéticos.

---

## Instalación y pruebas en Python

```bash
git clone https://github.com/lorenhey/h-line-workbench.git
cd h-line-workbench
pip install .
```

Abrir con el perfil sintético de demostración o con un archivo local:

```bash
hline demo
hline observacion.csv
```

Ejecutar los tests unitarios:

```bash
pytest
```

---

## Constantes físicas de referencia

- Frecuencia de reposo H I ($F=1 \to 0$): $\nu_0 = 1420.405751768\ \mathrm{MHz}$ ($\lambda_0 \approx 21.106114\ \mathrm{cm}$).
- Factor de densidad de columna ópticamente delgada: $1.8224 \times 10^{18}\ \mathrm{cm}^{-2}\ (\mathrm{K}\cdot\mathrm{km/s})^{-1}$.
- Movimiento solar estándar IAU: $v_\odot = 20.0\ \mathrm{km/s}$ hacia $l_\odot = 56.2^\circ, b_\odot = +22.8^\circ$.
- Parámetros de referencia galácticos: $R_0 = 8.122\ \mathrm{kpc}$, $\Theta_0 = 220.0\ \mathrm{km/s}$.

---

## Licencia y dominio público

Todo el contenido original de este repositorio —código fuente Python y JavaScript, estilos CSS, HTML, perfiles sintéticos de referencia, tests y documentación— se dedica al dominio público bajo **CC0 1.0 Universal** (`CC0-1.0`).

Consultá el texto legal completo en [LICENSE](LICENSE) o en [https://creativecommons.org/publicdomain/zero/1.0/](https://creativecommons.org/publicdomain/zero/1.0/).

Las dependencias externas instaladas por gestor de paquetes para el entorno Python (`numpy`, `scipy`, `pandas`, `astropy`, `PySide6`, `pyqtgraph`, y `pytest` / `pytest-qt` para desarrollo) no están incluidas en este repositorio y conservan sus respectivas licencias originales. La aplicación web estática no embebe ni carga librerías, fuentes ni recursos de terceros.
