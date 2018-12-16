# H-Line Workbench (v2.0.0)

[![GitHub Pages](https://img.shields.io/badge/GitHub%20Pages-Live%20Demo-brightgreen?logo=github)](https://lorenhey.github.io/h-line-workbench/)
[![Version](https://img.shields.io/badge/version-2.0.0-blue.svg)](https://github.com/lorenhey/h-line-workbench/releases/tag/v2.0.0)
[![Python Tests](https://img.shields.io/badge/tests-7%2F7%20passed-success)](https://github.com/lorenhey/h-line-workbench)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

> **Banco de trabajo científico interactivo para espectros de la línea de 21 cm del hidrógeno neutro interestelar ($\mathrm{H\,I}$), cinemática galáctica y curva de rotación.**

🌐 **Aplicación Web Interactiva**: [https://lorenhey.github.io/h-line-workbench/](https://lorenhey.github.io/h-line-workbench/)

---

## 🌌 Visión General

`h-line-workbench` es un entorno integral tanto en Python como en aplicación web cliente pura (Zero-Backend) diseñado para procesar, calibrar y analizar observaciones radioastronómicas de la línea hiperfina de $21\ \text{cm}$ ($\nu_0 \approx 1420.40575\ \text{MHz}$).

Permite importar datos directamente desde receptores SDR o telescopios profesionales (en formatos CSV, TSV, TXT y JSON), corregir la línea base instrumental, convertir dinámicamente entre frecuencia y velocidad radial topocéntrica o del Estándar Local de Reposo ($\text{LSR}$), medir la densidad de columna de hidrógeno atómico ($N_{\text{HI}}$), ajustar deconvoluciones gaussianas multi-componente para resolver los brazos espirales de la Vía Láctea, deducir la curva de rotación orbital mediante el método del punto tangente y sonificar auditivamente el perfil Doppler en tiempo real mediante la Web Audio API.

---

## ⚡ Características Principales (v2.0.0)

- **Arquitectura Cliente Cero-Backend**: Aplicación SPA completa en HTML5, CSS responsive, tipografía científica KaTeX y renderizado de gráficos Canvas 2D en alta resolución Retina.
- **Física Fundamental Rigurosa**:
  - Frecuencia natural de reposo: $\nu_0 = 1420.405751768\ \text{MHz}$ ($\lambda_0 \approx 21.106\ \text{cm}$).
  - Convenciones Doppler: Radio, Óptica y Relativista.
  - Corrección de Marco de Referencia: Proyección analítica del vector de velocidad solar hacia el ápice estándar ($v_\odot \approx 20\ \text{km/s}$, $l_\odot = 56.2^\circ, b_\odot = 22.8^\circ$) para transformar de topocéntrico a $\text{LSR}$.
- **Medición de Hidrógeno Atómico ($N_{\text{HI}}$)**:
  - Límite ópticamente delgado:
    $$N_{\text{HI}} = 1.8224 \times 10^{18}\ \text{cm}^{-2} \int T_B(v)\,dv$$
  - Corrección por profundidad óptica con temperatura de espín ($T_{\text{spin}}$):
    $$N_{\text{HI}} = -1.8224 \times 10^{18}\ \text{cm}^{-2} \cdot T_{\text{spin}} \int \ln\left(1 - \frac{T_B(v)}{T_{\text{spin}} - T_{\text{bg}}}\right)\,dv$$
- **Cinemática y Curva de Rotación Galáctica**:
  - Método geométrico del punto tangente en el primer cuadrante ($0^\circ < l < 90^\circ$):
    $$R_{\text{tan}} = R_0 \sin(l), \quad \Theta(R_{\text{tan}}) = v_{\text{LSR, max}} + \Theta_0 \sin(l)$$
  - Comparativa directa entre la predicción Kepleriana sin halo ($\Theta \propto R^{-1/2}$) y el modelo plano de **Materia Oscura** ($\Theta \approx \text{const}$).
- **Deconvolución Gaussiana Multi-Componente**:
  - Algoritmo de sustracción iterativa y refinamiento Levenberg-Marquardt para descomponer la emisión en nubes individuales.
  - Cálculo de dispersión $\sigma_v$ y límite superior de temperatura cinética:
    $$T_k \le \frac{m_{\text{H}} \sigma_v^2}{k_B} \approx 121.2 \cdot \left(\frac{\sigma_v}{\text{km/s}}\right)^2\ \text{K}$$
- **Sonificador Web Audio 21 cm**:
  - Síntesis auditiva en tiempo real donde la velocidad Doppler se modula a frecuencias audibles ($150\ \text{Hz} - 1200\ \text{Hz}$) con paneo espacial y ganancia controlada por la temperatura de brillo.
- **Terminal Interactiva en el Navegador (`hline:~$)**:
  - Consola CLI embebida con comandos: `catalog`, `load`, `unit`, `doppler`, `baseline`, `measure`, `columndensity`, `rotation`, `gaussian`, `play`, `export`.
- **Catálogo de 6 Espectros Observacionales Calibrados**:
  1. *Milky Way: Perseus & Outer Arms* ($l = 120^\circ, b = 0^\circ$)
  2. *Milky Way: Scutum-Centaurus Tangent Point* ($l = 30^\circ, b = 0^\circ$)
  3. *Milky Way: Cygnus / Local Arm* ($l = 80^\circ, b = 0^\circ$)
  4. *Milky Way: Galactic Center* ($l = 0^\circ, b = 0^\circ$)
  5. *High-Velocity Cloud Complex C* ($l = 90^\circ, b = +40^\circ$)
  6. *Extragalactic: Andromeda Galaxy M31* ($l = 121.2^\circ, b = -21.6^\circ$)

---

## 🛠️ Instalación y Uso Local en Python

```bash
git clone https://github.com/lorenhey/h-line-workbench.git
cd h-line-workbench
pip install .
```

### Ejecución de Pruebas Unitarias

```bash
pytest
```

---

## 📄 Licencia

MIT License. Desarrollado por Loren (`@lorenhey`).
