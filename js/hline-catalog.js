/**
 * H-Line Workbench - Reference Catalog of 21 cm Synthetic Profiles
 * Multi-component synthetic H I profiles modeled after canonical Galactic and M31 lines of sight.
 * Dedicated to the Public Domain under CC0 1.0 Universal.
 */

(function (window) {
  'use strict';

  const HI_REST_FREQ = 1420.405751768; // MHz
  const C_KMS = 299792.458;

  function generateSpectrum(params) {
    const {
      name,
      nameEn,
      id,
      description,
      descriptionEn,
      coords, // { l: deg, b: deg }
      vRange, // [vMin, vMax] in km/s
      nChannels = 512,
      components = [], // [ { amp: K, v0: km/s, fwhm: km/s }, ... ]
      absorption = [], // [ { depth: K, v0: km/s, fwhm: km/s }, ... ]
      baselinePoly = [0.0], // [c0, c1, c2, ...]
      noiseRms = 0.35,
      isExtragalactic = false,
      recommendedWindows = [[-180, -120], [120, 180]],
      suggestedTerminalV = null
    } = params;

    const [vMin, vMax] = vRange;
    const vStep = (vMax - vMin) / (nChannels - 1);
    const velocities = new Float64Array(nChannels);
    const frequencies = new Float64Array(nChannels);
    const intensities = new Float64Array(nChannels);

    const deg2rad = Math.PI / 180.0;
    const lRad = coords.l * deg2rad;
    const bRad = coords.b * deg2rad;
    const lSol = 56.2 * deg2rad;
    const bSol = 22.8 * deg2rad;
    const deltaVLsr = 20.0 * (Math.cos(bRad) * Math.cos(bSol) * Math.cos(lRad - lSol) + Math.sin(bRad) * Math.sin(bSol));

    // Reproducible LCG noise generator
    let seed = 123456789;
    const pseudoRandom = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
    const randNorm = () => {
      const u1 = Math.max(1e-15, pseudoRandom());
      const u2 = pseudoRandom();
      return Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
    };

    for (let i = 0; i < nChannels; i++) {
      const v = vMin + i * vStep;
      velocities[i] = v;
      frequencies[i] = HI_REST_FREQ * (1.0 - v / C_KMS);

      let bl = 0.0;
      const vNorm = v / 100.0;
      let vPow = 1.0;
      for (let p = 0; p < baselinePoly.length; p++) {
        bl += baselinePoly[p] * vPow;
        vPow *= vNorm;
      }

      let emiss = 0.0;
      for (let c = 0; c < components.length; c++) {
        const comp = components[c];
        const sigma = comp.fwhm / 2.35482;
        emiss += comp.amp * Math.exp(-0.5 * Math.pow((v - comp.v0) / sigma, 2));
      }

      let absTotal = 0.0;
      for (let a = 0; a < absorption.length; a++) {
        const ab = absorption[a];
        const sigma = ab.fwhm / 2.35482;
        absTotal += ab.depth * Math.exp(-0.5 * Math.pow((v - ab.v0) / sigma, 2));
      }

      const noise = randNorm() * noiseRms;
      intensities[i] = bl + emiss - absTotal + noise;
    }

    return {
      id,
      name,
      nameEn: nameEn || name,
      description,
      descriptionEn: descriptionEn || description,
      source: 'Perfil sintético de referencia',
      sourceEn: 'Synthetic reference profile',
      isCalibratedK: true,
      intensityUnit: 'K',
      coords,
      deltaVLsr,
      vRange,
      nChannels,
      velocities: Array.from(velocities),
      frequencies: Array.from(frequencies),
      intensities: Array.from(intensities),
      isExtragalactic,
      recommendedWindows,
      suggestedTerminalV
    };
  }

  const CATALOG = [
    generateSpectrum({
      id: 'mw-perseus-outer',
      name: 'Vía Láctea — Brazos Perseo y Exterior (l = 120°, b = 0°)',
      nameEn: 'Milky Way — Perseus & Outer Arms (l = 120°, b = 0°)',
      description: 'Perfil sintético en el segundo cuadrante galáctico. Separa tres componentes principales: Brazo Local (v ≈ −5 km/s), Brazo de Perseo (v ≈ −46 km/s) y Brazo Exterior (v ≈ −92 km/s).',
      descriptionEn: 'Synthetic profile in the second Galactic quadrant. Separates three main components: Local Arm (v ≈ −5 km/s), Perseus Arm (v ≈ −46 km/s), and Outer Arm (v ≈ −92 km/s).',
      coords: { l: 120.0, b: 0.0 },
      vRange: [-160, 60],
      nChannels: 512,
      components: [
        { amp: 65.0, v0: -5.0, fwhm: 14.0 },
        { amp: 48.0, v0: -46.0, fwhm: 18.0 },
        { amp: 16.0, v0: -92.0, fwhm: 16.0 },
        { amp: 3.5, v0: -128.0, fwhm: 22.0 }
      ],
      baselinePoly: [1.8, -0.12, 0.04],
      noiseRms: 0.35,
      recommendedWindows: [[-155, -138], [25, 55]]
    }),

    generateSpectrum({
      id: 'mw-tangent-scutum',
      name: 'Vía Láctea — Punto tangente Scutum-Centauro (l = 30°, b = 0°)',
      nameEn: 'Milky Way — Scutum–Centaurus Tangent Point (l = 30°, b = 0°)',
      description: 'Perfil sintético en el primer cuadrante galáctico (l = 30°, b = 0°). Presenta emisión hasta la velocidad terminal v_max ≈ +110 km/s correspondiente al punto tangente en R_tan ≈ 4.06 kpc.',
      descriptionEn: 'Synthetic profile in the first Galactic quadrant (l = 30°, b = 0°). Shows emission up to the terminal velocity v_max ≈ +110 km/s corresponding to the tangent point at R_tan ≈ 4.06 kpc.',
      coords: { l: 30.0, b: 0.0 },
      vRange: [-40, 150],
      nChannels: 512,
      components: [
        { amp: 28.0, v0: 8.0, fwhm: 16.0 },
        { amp: 55.0, v0: 62.0, fwhm: 24.0 },
        { amp: 82.0, v0: 108.0, fwhm: 18.0 }
      ],
      baselinePoly: [2.1, 0.08, 0.02],
      noiseRms: 0.40,
      recommendedWindows: [[-35, -15], [130, 148]],
      suggestedTerminalV: 110.0
    }),

    generateSpectrum({
      id: 'mw-cygnus-local',
      name: 'Vía Láctea — Región del Cisne / Brazo Local (l = 80°, b = 0°)',
      nameEn: 'Milky Way — Cygnus Region / Local Arm (l = 80°, b = 0°)',
      description: 'Perfil sintético hacia el plano galáctico en l = 80°. Dominado por la componente local intensa (T_B ≈ 85 K cerca de v ≈ +3.5 km/s) con alas de gas exterior a velocidades negativas.',
      descriptionEn: 'Synthetic profile along the Galactic plane at l = 80°. Dominated by the bright local component (T_B ≈ 85 K near v ≈ +3.5 km/s) with outer-gas wings at negative velocities.',
      coords: { l: 80.0, b: 0.0 },
      vRange: [-90, 80],
      nChannels: 512,
      components: [
        { amp: 85.0, v0: 3.5, fwhm: 18.0 },
        { amp: 28.0, v0: -38.0, fwhm: 22.0 },
        { amp: 12.0, v0: -65.0, fwhm: 26.0 }
      ],
      baselinePoly: [1.5, -0.05, 0.01],
      noiseRms: 0.32,
      recommendedWindows: [[-88, -74], [45, 76]],
      suggestedTerminalV: 3.5
    }),

    generateSpectrum({
      id: 'mw-galactic-center',
      name: 'Vía Láctea — Centro Galáctico (l = 0°, b = 0°)',
      nameEn: 'Milky Way — Galactic Center (l = 0°, b = 0°)',
      description: 'Perfil sintético hacia l = 0°, b = 0°. Combina emisión ancha en velocidades positivas y negativas con una depresión estrecha de absorción cerca de v ≈ 0 km/s.',
      descriptionEn: 'Synthetic profile toward l = 0°, b = 0°. Combines broad emission at positive and negative velocities with a narrow absorption dip near v ≈ 0 km/s.',
      coords: { l: 0.0, b: 0.0 },
      vRange: [-220, 220],
      nChannels: 512,
      components: [
        { amp: 60.0, v0: 0.0, fwhm: 35.0 },
        { amp: 35.0, v0: -53.0, fwhm: 40.0 },
        { amp: 30.0, v0: 135.0, fwhm: 55.0 },
        { amp: 22.0, v0: -140.0, fwhm: 60.0 }
      ],
      absorption: [
        { depth: 25.0, v0: -1.0, fwhm: 10.0 }
      ],
      baselinePoly: [3.2, 0.02, 0.05],
      noiseRms: 0.45,
      recommendedWindows: [[-215, -185], [185, 215]]
    }),

    generateSpectrum({
      id: 'high-velocity-cloud-c',
      name: 'Nube de Alta Velocidad — Complejo C (l = 90°, b = +40°)',
      nameEn: 'High-Velocity Cloud — Complex C (l = 90°, b = +40°)',
      description: 'Perfil sintético a alta latitud galáctica con dos componentes separadas: gas local cerca de v ≈ −6 km/s y una nube de alta velocidad (HVC) a v ≈ −132 km/s.',
      descriptionEn: 'Synthetic high-Galactic-latitude profile with two separated components: local gas near v ≈ −6 km/s and a high-velocity cloud (HVC) at v ≈ −132 km/s.',
      coords: { l: 90.0, b: 40.0 },
      vRange: [-200, 60],
      nChannels: 512,
      components: [
        { amp: 22.0, v0: -132.0, fwhm: 24.0 },
        { amp: 42.0, v0: -6.0, fwhm: 16.0 }
      ],
      baselinePoly: [1.2, 0.04, 0.01],
      noiseRms: 0.28,
      recommendedWindows: [[-195, -168], [25, 55]]
    }),

    generateSpectrum({
      id: 'extragalactic-m31',
      name: 'Extragaláctico — Perfil integrado M31 (l = 121.2°, b = −21.6°)',
      nameEn: 'Extragalactic — Integrated M31 Profile (l = 121.2°, b = −21.6°)',
      description: 'Perfil sintético global de doble pico típico de un disco espiral rotante, centrado en v_sys ≈ −300 km/s con un ancho W50 aproximado de 470 km/s.',
      descriptionEn: 'Synthetic double-horned global profile typical of a rotating spiral disk, centered at v_sys ≈ −300 km/s with an approximate W50 width of 470 km/s.',
      coords: { l: 121.2, b: -21.6 },
      vRange: [-600, 0],
      nChannels: 512,
      components: [
        { amp: 18.5, v0: -505.0, fwhm: 65.0 },
        { amp: 10.0, v0: -300.0, fwhm: 180.0 },
        { amp: 20.0, v0: -95.0, fwhm: 70.0 }
      ],
      baselinePoly: [1.6, -0.06, 0.03],
      noiseRms: 0.35,
      isExtragalactic: true,
      recommendedWindows: [[-595, -565], [-35, -5]]
    })
  ];

  window.HLineCatalog = CATALOG;
})(window);
