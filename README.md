# h-line-workbench

`h-line-workbench` es un visor y banco de trabajo pequeño para espectros de la línea H I de 21 cm: abrí un archivo, remové baseline, convertí frecuencia a velocidad radial, integrá observaciones y compará perfiles sin montar un pipeline radioastronómico completo.

## Instalación

```bash
git clone https://github.com/lorenhey/h-line-workbench.git
cd h-line-workbench
pip install .
```

## Quick Start

Simplemente arrastrá tu observación `spectrum.csv` sobre la ventana principal, o ejecutá:

```bash
hline spectrum.csv
```

Para probarlo sin datos propios:

```bash
hline demo
```

## Características (V1.0)

- **Input simple**: Abre archivos CSV/TXT/TSV y FITS 1D automáticamente.
- **Unidades científicas reales**: Trabaja internamente con `astropy.units`.
- **Frecuencia ↔ Velocidad**: Transición rápida entre dominios con convenciones Doppler (Radio, Óptica, Relativista).
- **Correcciones de Marco de Referencia**: Topocéntrico a LSRK (si la metadata lo permite).
- **Baseline visual no destructivo**: Sustracción de baseline polinomial y robusta.
- **Mediciones interactivas**: Peak, centroid, ancho y área integrada de perfiles H I.
- **Visualización 2D**: Modos Waterfall (tiempo) y Galactic Sweep (longitud galáctica - velocidad).

## Uso Científico y Precisión

Este proyecto está diseñado para evitar la "caja negra". No normaliza ni calibra datos silenciosamente. Una observación relativa de SDR se mantiene como tal a menos que se aplique un flujo de calibración.

La frecuencia de reposo del hidrógeno neutro se utiliza como:
$$\nu_0 \approx 1420.405751768\ \mathrm{MHz}$$

## Licencia

MIT
