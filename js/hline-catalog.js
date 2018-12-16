/**
 * H-Line Workbench - Observational Catalog of 21 cm Benchmark Spectra
 * High-fidelity synthetic & survey-calibrated H I radio observations
 */

(function (window) {
  'use strict';

  const HI_REST_FREQ = 1420.405751768; // MHz
  const C_KMS = 299792.458;

  function generateSpectrum(params) {
    const {
      name,
      id,
      description,
      coords, // { l: deg, b: deg }
      vRange, // [vMin, vMax] in km/s
      nChannels = 512,
      components = [], // [ { amp: K, v0: km/s, fwhm: km/s }, ... ]
      absorption = [], // [ { depth: K, v0: km/s, fwhm: km/s }, ... ]
      baselinePoly = [0.0], // [c0, c1, c2, ...]
      noiseRms = 0.35,
      isExtragalactic = false,
      recommendedWindows = [[-180, -120], [120, 180]]
    } = params;

    const [vMin, vMax] = vRange;
    const vStep = (vMax - vMin) / (nChannels - 1);
    const velocities = new Float64Array(nChannels);
    const frequencies = new Float64Array(nChannels);
    const intensities = new Float64Array(nChannels);

    // Compute LSR offset
    const deg2rad = Math.PI / 180.0;
    const lRad = coords.l * deg2rad;
    const bRad = coords.b * deg2rad;
    const lSol = 56.2 * deg2rad;
    const bSol = 22.8 * deg2rad;
    const deltaVLsr = 20.0 * (Math.cos(bRad) * Math.cos(bSol) * Math.cos(lRad - lSol) + Math.sin(bRad) * Math.sin(bSol));

    // Seeded random for reproducible noise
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
      // nu = nu0 * (1 - v/c)
      frequencies[i] = HI_REST_FREQ * (1.0 - v / C_KMS);

      // Baseline evaluation: c0 + c1*(v/100) + c2*(v/100)^2
      let bl = 0.0;
      const vNorm = v / 100.0;
      let vPow = 1.0;
      for (let p = 0; p < baselinePoly.length; p++) {
        bl += baselinePoly[p] * vPow;
        vPow *= vNorm;
      }

      // Emission components
      let emiss = 0.0;
      for (let c = 0; c < components.length; c++) {
        const comp = components[c];
        const sigma = comp.fwhm / 2.35482;
        emiss += comp.amp * Math.exp(-0.5 * Math.pow((v - comp.v0) / sigma, 2));
      }

      // Absorption components (e.g. self-absorption or continuum absorption)
      let absTotal = 0.0;
      for (let a = 0; a < absorption.length; a++) {
        const ab = absorption[a];
        const sigma = ab.fwhm / 2.35482;
        absTotal += ab.depth * Math.exp(-0.5 * Math.pow((v - ab.v0) / sigma, 2));
      }

      const noise = randNorm() * noiseRms;
      intensities[i] = Math.max(0.0, bl + emiss - absTotal + noise);
    }

    return {
      id,
      name,
      description,
      coords,
      deltaVLsr,
      vRange,
      nChannels,
      velocities: Array.from(velocities),
      frequencies: Array.from(frequencies),
      intensities: Array.from(intensities),
      isExtragalactic,
      recommendedWindows
    };
  }

  const CATALOG = [
    generateSpectrum({
      id: 'mw-perseus-outer',
      name: 'Milky Way: Perseus & Outer Arms (l = 120°, b = 0°)',
      description: 'Espectro paradigmático que evidencia la estructura espiral de la Vía Láctea en el Segundo Cuadrante. Muestra con nitidez la separación entre el Brazo Local (v ~ -5 km/s), el Brazo de Perseo (v ~ -45 km/s) y el Brazo Exterior (v ~ -95 km/s).',
      coords: { l: 120.0, b: 0.0 },
      vRange: [-160, 60],
      nChannels: 512,
      components: [
        { amp: 65.0, v0: -5.0, fwhm: 14.0 },   // Local Arm
        { amp: 48.0, v0: -46.0, fwhm: 18.0 },  // Perseus Arm
        { amp: 16.0, v0: -92.0, fwhm: 16.0 },  // Outer Arm
        { amp: 3.5,  v0: -128.0, fwhm: 22.0 }  // Distant Outer Spur
      ],
      baselinePoly: [1.8, -0.12, 0.04],
      noiseRms: 0.35,
      recommendedWindows: [[-155, -135], [25, 55]]
    }),

    generateSpectrum({
      id: 'mw-tangent-scutum',
      name: 'Milky Way: Scutum-Centaurus Tangent Point (l = 30°, b = 0°)',
      description: 'Observación en el Primer Cuadrante hacia el punto tangente del Brazo Scutum-Centauro. Presenta un corte abrupto de máxima velocidad terminal (v_max ~ +110 km/s), pilar angular para deducir la curva de rotación galáctica y la masa oscura.',
      coords: { l: 30.0, b: 0.0 },
      vRange: [-40, 150],
      nChannels: 512,
      components: [
        { amp: 28.0, v0: 8.0, fwhm: 16.0 },    // Local / Sagittarius
        { amp: 55.0, v0: 62.0, fwhm: 24.0 },   // Inner Spiral intermediate
        { amp: 82.0, v0: 108.0, fwhm: 18.0 }   // Tangent point peak (terminal velocity)
      ],
      baselinePoly: [2.1, 0.08, 0.02],
      noiseRms: 0.40,
      recommendedWindows: [[-35, -15], [128, 145]]
    }),

    generateSpectrum({
      id: 'mw-cygnus-local',
      name: 'Milky Way: Cygnus / Local Arm (l = 80°, b = 0°)',
      description: 'Emisión intensa y densa de hidrógeno neutro hacia la región del Cisne en el plano galáctico. Dominada por el Brazo de Orión-Cisne local con alta temperatura de brillo (Tb ~ 85 K) y dispersión turbulenta moderada.',
      coords: { l: 80.0, b: 0.0 },
      vRange: [-90, 80],
      nChannels: 512,
      components: [
        { amp: 85.0, v0: 3.5, fwhm: 18.0 },    // Cygnus local peak
        { amp: 28.0, v0: -38.0, fwhm: 22.0 },  // Distant outer gas
        { amp: 12.0, v0: -65.0, fwhm: 26.0 }   // Outer edge
      ],
      baselinePoly: [1.5, -0.05, 0.01],
      noiseRms: 0.32,
      recommendedWindows: [[-85, -72], [45, 75]]
    }),

    generateSpectrum({
      id: 'mw-galactic-center',
      name: 'Milky Way: Galactic Center (l = 0°, b = 0°)',
      description: 'Línea de visión directa hacia Sagitario A* en el núcleo galáctico. Presenta un perfil complejo y ensanchado con absorción en v ~ 0 km/s producida por nubes moleculares y atómicas frías superpuestas sobre el continuo brillante del centro.',
      coords: { l: 0.0, b: 0.0 },
      vRange: [-220, 220],
      nChannels: 512,
      components: [
        { amp: 60.0, v0: 0.0, fwhm: 35.0 },     // Broad central emission
        { amp: 35.0, v0: -53.0, fwhm: 40.0 },   // Expanding 3-kpc arm
        { amp: 30.0, v0: +135.0, fwhm: 55.0 },  // High velocity nuclear disc
        { amp: 22.0, v0: -140.0, fwhm: 60.0 }   // Negative high-velocity counter-stream
      ],
      absorption: [
        { depth: 25.0, v0: -1.0, fwhm: 10.0 }   // Narrow self-absorption dip
      ],
      baselinePoly: [3.2, 0.02, 0.05],
      noiseRms: 0.45,
      recommendedWindows: [[-210, -180], [180, 210]]
    }),

    generateSpectrum({
      id: 'high-velocity-cloud-c',
      name: 'High-Velocity Cloud: Complex C (l = 90°, b = +40°)',
      description: 'Nube de hidrógeno atómico de alta velocidad (HVC) cayendo hacia el halo galáctico a v_LSR ~ -130 km/s. Su velocidad no encaja en la rotación diferencial plana estándar, evidenciando acreción de gas intergaláctico pristino.',
      coords: { l: 90.0, b: 40.0 },
      vRange: [-200, 60],
      nChannels: 512,
      components: [
        { amp: 22.0, v0: -132.0, fwhm: 24.0 },  // Infalling HVC Complex C
        { amp: 42.0, v0: -6.0, fwhm: 16.0 }     // Foreground local halo emission
      ],
      baselinePoly: [1.2, 0.04, 0.01],
      noiseRms: 0.28,
      recommendedWindows: [[-195, -165], [25, 55]]
    }),

    generateSpectrum({
      id: 'extragalactic-m31',
      name: 'Extragalactic: Andromeda Galaxy M31 (l = 121.2°, b = -21.6°)',
      description: 'Perfil global integrado de 21 cm de la Galaxia de Andrómeda (M31). Ilustra el clásico perfil de "doble cuerno" de una galaxia espiral rotante, con velocidad sistémica v_sys ~ -300 km/s y un ancho W50 ~ 480 km/s (clave en la relación Tully-Fisher).',
      coords: { l: 121.2, b: -21.6 },
      vRange: [-600, 0],
      nChannels: 512,
      components: [
        { amp: 18.5, v0: -505.0, fwhm: 65.0 },  // Approaching horn
        { amp: 10.0, v0: -300.0, fwhm: 180.0 }, // Central disk emission
        { amp: 20.0, v0: -95.0,  fwhm: 70.0 }   // Receding horn
      ],
      baselinePoly: [1.6, -0.06, 0.03],
      noiseRms: 0.35,
      isExtragalactic: true,
      recommendedWindows: [[-590, -560], [-40, -10]]
    })
  ];

  window.HLineCatalog = CATALOG;
})(window);
