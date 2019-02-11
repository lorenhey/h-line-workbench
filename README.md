# h-line-workbench

[Español](#español) · [English](#english)

---

## Español

Herramienta de escritorio y librería en Python para inspeccionar y procesar espectros de la línea H I de 21 cm (1420.405751768 MHz).

### Qué hace

- Lee espectros 1D en CSV, TSV, TXT y FITS.
- Convierte ejes entre frecuencia (MHz) y velocidad radial (km/s) bajo convención Doppler radio, óptica o relativista (`astropy.units`).
- Corrige marcos de velocidad (topocéntrico a LSRK) con `astropy.coordinates.SpectralCoord` cuando el espectro incluye época, ubicación y coordenadas del objeto.
- Estima y sustrae línea base polinomial sobre ventanas libres de línea, con opción de sigma-clipping.
- Aplica suavizado espectral (boxcar y gaussiano) y apilado de espectros alineados.
- Calcula pico, centroide, área integrada, RMS fuera de línea, densidad de columna N_HI (ópticamente delgada o con T_spin) y velocidad orbital por método del punto tangente.
- Incluye interfaz gráfica en PySide6 y pyqtgraph, además de un visor interactivo local en HTML/JavaScript.

### Instalación

```bash
git clone https://github.com/lorenhey/h-line-workbench.git
cd h-line-workbench
pip install .
```

### Uso

Interfaz de escritorio:

```bash
hline observacion.csv
hline observacion.fits
hline demo
```

Desde Python:

```python
from hline_workbench.core.io import read_spectrum
from hline_workbench.core.baseline import apply_baseline

spec = read_spectrum("observacion.csv")
spec_v = spec.to_velocity(convention="radio")
sub, baseline = apply_baseline(spec_v, windows=[(-100, -40), (40, 100)], order=1)
```

### Tests

```bash
pytest
```

### Licencia

Dedicado al dominio público bajo [CC0 1.0 Universal](LICENSE). Las dependencias externas (`numpy`, `scipy`, `pandas`, `astropy`, `PySide6`, `pyqtgraph`) conservan sus licencias originales.

---

## English

Desktop tool and Python library for inspecting and processing 21 cm H I line spectra (1420.405751768 MHz).

### What it does

- Reads 1D spectra in CSV, TSV, TXT, and FITS formats.
- Converts spectral axes between frequency (MHz) and radial velocity (km/s) using radio, optical, or relativistic Doppler conventions (`astropy.units`).
- Applies velocity frame corrections (topocentric to LSRK) via `astropy.coordinates.SpectralCoord` when epoch, observatory location, and target coordinates are available.
- Estimates and subtracts polynomial baselines over line-free windows, with optional sigma-clipping.
- Performs spectral smoothing (boxcar and Gaussian) and aligned spectrum stacking.
- Computes peak, centroid, integrated area, off-line RMS, H I column density N_HI (optically thin or with T_spin correction), and orbital velocity via the tangent-point method.
- Includes a desktop GUI built with PySide6 and pyqtgraph, plus an offline HTML/JavaScript interactive workbench.

### Installation

```bash
git clone https://github.com/lorenhey/h-line-workbench.git
cd h-line-workbench
pip install .
```

### Usage

Desktop interface:

```bash
hline observacion.csv
hline observacion.fits
hline demo
```

From Python:

```python
from hline_workbench.core.io import read_spectrum
from hline_workbench.core.baseline import apply_baseline

spec = read_spectrum("observacion.csv")
spec_v = spec.to_velocity(convention="radio")
sub, baseline = apply_baseline(spec_v, windows=[(-100, -40), (40, 100)], order=1)
```

### Tests

```bash
pytest
```

### License

Dedicated to the public domain under [CC0 1.0 Universal](LICENSE). External dependencies (`numpy`, `scipy`, `pandas`, `astropy`, `PySide6`, `pyqtgraph`) retain their original licenses.
