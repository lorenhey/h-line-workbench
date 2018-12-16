/**
 * H-Line Workbench - Core Scientific & Astrophysical Engine
 * Precise 21 cm Neutral Hydrogen (H I) Spectral Processing
 */

(function (window) {
  'use strict';

  // Fundamental physical and astronomical constants
  const CONSTANTS = {
    C_KMS: 299792.458,                     // Speed of light in vacuum (km/s)
    HI_REST_FREQ_MHZ: 1420.405751768,      // H I hyperfine rest frequency (MHz)
    REST_WAVELENGTH_M: 0.21106114,         // Rest wavelength (m) = 21.106 cm
    KB: 1.380649e-23,                      // Boltzmann constant (J/K)
    MASS_H_KG: 1.6735575e-27,              // Mass of neutral hydrogen atom (kg)
    N_HI_COEFF: 1.8224e18,                 // Optically thin column density coefficient [cm^-2 / (K * km/s)]
    // IAU Standard Solar Motion toward Apex (alpha = 18h, delta = +30 deg):
    V_SOLAR_KMS: 20.0,                     // Solar motion relative to LSR (km/s)
    L_SOLAR_DEG: 56.2,                     // Solar apex galactic longitude (deg)
    B_SOLAR_DEG: 22.8,                     // Solar apex galactic latitude (deg)
    // Galactic rotation standards:
    R0_KPC: 8.122,                         // Galactocentric distance of Sun (kpc) - modern Gaia / VLBI
    THETA0_KMS: 220.0                      // Orbital speed of LSR around Galactic Center (km/s)
  };

  class HLineEngine {
    constructor() {
      this.constants = CONSTANTS;
      this.audioCtx = null;
      this.isPlayingAudio = false;
      this.audioNodes = [];
    }

    /**
     * Converts frequency in MHz to radial velocity in km/s.
     * @param {number|number[]} freqMhz Frequency in MHz
     * @param {string} convention 'radio', 'optical', or 'relativistic'
     * @returns {number|number[]} Radial velocity in km/s
     */
    frequencyToVelocity(freqMhz, convention = 'radio') {
      const nu0 = CONSTANTS.HI_REST_FREQ_MHZ;
      const c = CONSTANTS.C_KMS;

      const convertOne = (nu) => {
        if (convention === 'optical') {
          // v = c * (nu0 - nu) / nu
          return c * (nu0 - nu) / nu;
        } else if (convention === 'relativistic') {
          // v = c * (nu0^2 - nu^2) / (nu0^2 + nu^2)
          const nu0_sq = nu0 * nu0;
          const nu_sq = nu * nu;
          return c * (nu0_sq - nu_sq) / (nu0_sq + nu_sq);
        } else {
          // Radio convention (default): v = c * (nu0 - nu) / nu0
          return c * (nu0 - nu) / nu0;
        }
      };

      return Array.isArray(freqMhz) ? freqMhz.map(convertOne) : convertOne(freqMhz);
    }

    /**
     * Converts radial velocity in km/s to frequency in MHz.
     * @param {number|number[]} velKms Radial velocity in km/s
     * @param {string} convention 'radio', 'optical', or 'relativistic'
     * @returns {number|number[]} Frequency in MHz
     */
    velocityToFrequency(velKms, convention = 'radio') {
      const nu0 = CONSTANTS.HI_REST_FREQ_MHZ;
      const c = CONSTANTS.C_KMS;

      const convertOne = (v) => {
        if (convention === 'optical') {
          return nu0 / (1.0 + v / c);
        } else if (convention === 'relativistic') {
          const beta = v / c;
          return nu0 * Math.sqrt((1.0 - beta) / (1.0 + beta));
        } else {
          // Radio
          return nu0 * (1.0 - v / c);
        }
      };

      return Array.isArray(velKms) ? velKms.map(convertOne) : convertOne(velKms);
    }

    /**
     * Computes the Local Standard of Rest (LSR) velocity projection offset:
     * v_LSR = v_topo + delta_v_LSR
     * @param {number} l_deg Galactic longitude in degrees
     * @param {number} b_deg Galactic latitude in degrees
     * @returns {number} delta_v_lsr in km/s
     */
    computeLsrOffset(l_deg, b_deg) {
      const deg2rad = Math.PI / 180.0;
      const l = l_deg * deg2rad;
      const b = b_deg * deg2rad;
      const l_sol = CONSTANTS.L_SOLAR_DEG * deg2rad;
      const b_sol = CONSTANTS.B_SOLAR_DEG * deg2rad;

      // Project standard solar motion vector onto line of sight (l, b):
      // delta_v = v_sun * [ cos(b) cos(b_sun) cos(l - l_sun) + sin(b) sin(b_sun) ]
      const proj = Math.cos(b) * Math.cos(b_sol) * Math.cos(l - l_sol) + Math.sin(b) * Math.sin(b_sol);
      return CONSTANTS.V_SOLAR_KMS * proj;
    }

    /**
     * Fits and subtracts a polynomial baseline of order deg from spectrum.
     * @param {number[]} x Spectral axis (km/s or MHz)
     * @param {number[]} y Intensities (K)
     * @param {Array<[number, number]>} windows Line-free window intervals [[start, end], ...]
     * @param {number} deg Polynomial degree (0, 1, 2, 3)
     * @returns {{ subtracted: number[], baseline: number[], coeffs: number[] }}
     */
    fitBaseline(x, y, windows, deg = 1) {
      const n = x.length;
      const fitX = [];
      const fitY = [];

      for (let i = 0; i < n; i++) {
        const xi = x[i];
        let inWindow = false;
        if (!windows || windows.length === 0) {
          // If no windows given, use the outer 15% edges on both sides
          const xMin = Math.min(x[0], x[n - 1]);
          const xMax = Math.max(x[0], x[n - 1]);
          const span = xMax - xMin;
          if (xi < xMin + 0.20 * span || xi > xMax - 0.20 * span) {
            inWindow = true;
          }
        } else {
          for (let w = 0; w < windows.length; w++) {
            const minW = Math.min(windows[w][0], windows[w][1]);
            const maxW = Math.max(windows[w][0], windows[w][1]);
            if (xi >= minW && xi <= maxW) {
              inWindow = true;
              break;
            }
          }
        }
        if (inWindow) {
          fitX.push(xi);
          fitY.push(y[i]);
        }
      }

      const m = fitX.length;
      if (m <= deg) {
        // Fallback: return average or flat baseline
        const avg = y.reduce((a, b) => a + b, 0) / (n || 1);
        const bl = new Array(n).fill(avg);
        return {
          subtracted: y.map(v => v - avg),
          baseline: bl,
          coeffs: [avg]
        };
      }

      // Normal equations for least squares polynomial fit: (A^T * A) c = A^T y
      // Normalize x to [-1, 1] for numerical stability
      let minVal = fitX[0];
      let maxVal = fitX[0];
      for (let i = 1; i < m; i++) {
        if (fitX[i] < minVal) minVal = fitX[i];
        if (fitX[i] > maxVal) maxVal = fitX[i];
      }
      const xRange = maxVal - minVal || 1.0;
      const normX = fitX.map(v => 2.0 * (v - minVal) / xRange - 1.0);

      const k = deg + 1;
      const ata = Array.from({ length: k }, () => new Float64Array(k));
      const aty = new Float64Array(k);

      for (let i = 0; i < m; i++) {
        const u = normX[i];
        const val = fitY[i];
        const pows = new Float64Array(k);
        pows[0] = 1.0;
        for (let p = 1; p < k; p++) pows[p] = pows[p - 1] * u;

        for (let r = 0; r < k; r++) {
          aty[r] += pows[r] * val;
          for (let c = 0; c < k; c++) {
            ata[r][c] += pows[r] * pows[c];
          }
        }
      }

      // Solve linear system using Gaussian elimination with partial pivoting
      const coeffsNorm = this._solveLinearSystem(ata, aty);

      // Evaluate baseline over all original x
      const baseline = new Array(n);
      const subtracted = new Array(n);
      for (let i = 0; i < n; i++) {
        const u = 2.0 * (x[i] - minVal) / xRange - 1.0;
        let polyVal = 0.0;
        let uPow = 1.0;
        for (let p = 0; p < k; p++) {
          polyVal += coeffsNorm[p] * uPow;
          uPow *= u;
        }
        baseline[i] = polyVal;
        subtracted[i] = y[i] - polyVal;
      }

      return {
        subtracted,
        baseline,
        coeffs: Array.from(coeffsNorm)
      };
    }

    _solveLinearSystem(A, b) {
      const n = b.length;
      const M = A.map((row, i) => [...row, b[i]]);

      for (let i = 0; i < n; i++) {
        let maxRow = i;
        for (let k = i + 1; k < n; k++) {
          if (Math.abs(M[k][i]) > Math.abs(M[maxRow][i])) {
            maxRow = k;
          }
        }
        const temp = M[i];
        M[i] = M[maxRow];
        M[maxRow] = temp;

        const pivot = M[i][i] || 1e-12;
        for (let k = i + 1; k < n; k++) {
          const factor = M[k][i] / pivot;
          for (let j = i; j <= n; j++) {
            M[k][j] -= factor * M[i][j];
          }
        }
      }

      const x = new Float64Array(n);
      for (let i = n - 1; i >= 0; i--) {
        let sum = M[i][n];
        for (let j = i + 1; j < n; j++) {
          sum -= M[i][j] * x[j];
        }
        x[i] = sum / (M[i][i] || 1e-12);
      }
      return x;
    }

    /**
     * Applies smoothing: 'boxcar' (moving average) or 'gaussian'.
     * @param {number[]} y Spectral array
     * @param {string} method 'boxcar' or 'gaussian'
     * @param {number} window Window width or sigma (channels)
     * @returns {number[]} Smoothed array
     */
    smoothSpectrum(y, method = 'boxcar', window = 3) {
      const n = y.length;
      if (window <= 1 || n < 3) return [...y];

      const out = new Float64Array(n);
      if (method === 'boxcar') {
        const half = Math.floor(window / 2);
        for (let i = 0; i < n; i++) {
          let sum = 0.0;
          let count = 0;
          for (let j = Math.max(0, i - half); j <= Math.min(n - 1, i + half); j++) {
            sum += y[j];
            count++;
          }
          out[i] = sum / count;
        }
      } else {
        // Gaussian smoothing
        const sigma = Math.max(0.5, window);
        const radius = Math.ceil(3 * sigma);
        const kernel = [];
        let kSum = 0.0;
        for (let i = -radius; i <= radius; i++) {
          const g = Math.exp(-0.5 * (i * i) / (sigma * sigma));
          kernel.push(g);
          kSum += g;
        }
        for (let k = 0; k < kernel.length; k++) kernel[k] /= kSum;

        for (let i = 0; i < n; i++) {
          let sum = 0.0;
          let wSum = 0.0;
          for (let k = -radius; k <= radius; k++) {
            const idx = i + k;
            if (idx >= 0 && idx < n) {
              const w = kernel[k + radius];
              sum += y[idx] * w;
              wSum += w;
            }
          }
          out[i] = sum / (wSum || 1.0);
        }
      }
      return Array.from(out);
    }

    /**
     * Measures integrated spectral parameters inside ROI:
     * - Peak intensity & Peak velocity
     * - Centroid velocity <v>
     * - Integrated area (K * km/s)
     * - FWHM (Full Width at Half Maximum)
     * - Velocity dispersion sigma_v
     * - Kinetic temperature upper limit T_k = (m_H * sigma^2) / k_B
     * - Neutral Hydrogen column density N_HI (cm^-2)
     */
    measureLine(x, y, startX, endX, tSpinK = null, tBgK = 2.73) {
      const minX = Math.min(startX, endX);
      const maxX = Math.max(startX, endX);

      const indices = [];
      for (let i = 0; i < x.length; i++) {
        if (x[i] >= minX && x[i] <= maxX) {
          indices.push(i);
        }
      }

      if (indices.length < 2) {
        return {
          valid: false,
          error: "Región seleccionada sin suficientes canales"
        };
      }

      // Sort points strictly ascending by x
      indices.sort((a, b) => x[a] - x[b]);
      const selX = indices.map(i => x[i]);
      const selY = indices.map(i => y[i]);
      const m = selX.length;

      // Peak
      let peakIdx = 0;
      let peakVal = selY[0];
      for (let i = 1; i < m; i++) {
        if (selY[i] > peakVal) {
          peakVal = selY[i];
          peakIdx = i;
        }
      }
      const peakX = selX[peakIdx];

      // Trapezoidal area integral: int T_B dv
      let area = 0.0;
      for (let i = 0; i < m - 1; i++) {
        const dx = selX[i + 1] - selX[i];
        area += 0.5 * (selY[i] + selY[i + 1]) * dx;
      }

      // Centroid: int(v * T_B dv) / int(T_B dv) for positive values
      let mom1 = 0.0;
      let posArea = 0.0;
      for (let i = 0; i < m - 1; i++) {
        const dx = selX[i + 1] - selX[i];
        const y0 = Math.max(0.0, selY[i]);
        const y1 = Math.max(0.0, selY[i + 1]);
        const xMid = 0.5 * (selX[i] + selX[i + 1]);
        const subArea = 0.5 * (y0 + y1) * dx;
        posArea += subArea;
        mom1 += xMid * subArea;
      }
      const centroid = posArea > 0 ? mom1 / posArea : peakX;

      // Velocity dispersion sigma_v: sqrt( int((v - <v>)^2 * T_B dv) / int(T_B dv) )
      let mom2 = 0.0;
      for (let i = 0; i < m - 1; i++) {
        const dx = selX[i + 1] - selX[i];
        const y0 = Math.max(0.0, selY[i]);
        const y1 = Math.max(0.0, selY[i + 1]);
        const xMid = 0.5 * (selX[i] + selX[i + 1]);
        const subArea = 0.5 * (y0 + y1) * dx;
        mom2 += Math.pow(xMid - centroid, 2) * subArea;
      }
      const sigmaV = posArea > 0 ? Math.sqrt(mom2 / posArea) : 0.0;

      // FWHM calculation: locate half-maximum crossings
      const halfMax = peakVal * 0.5;
      let vLeft = selX[0];
      let vRight = selX[m - 1];

      // Scan left from peak
      for (let i = peakIdx; i > 0; i--) {
        if (selY[i] >= halfMax && selY[i - 1] < halfMax) {
          const frac = (halfMax - selY[i - 1]) / ((selY[i] - selY[i - 1]) || 1e-9);
          vLeft = selX[i - 1] + frac * (selX[i] - selX[i - 1]);
          break;
        }
      }
      // Scan right from peak
      for (let i = peakIdx; i < m - 1; i++) {
        if (selY[i] >= halfMax && selY[i + 1] < halfMax) {
          const frac = (halfMax - selY[i]) / ((selY[i + 1] - selY[i]) || 1e-9);
          vRight = selX[i] + frac * (selX[i + 1] - selX[i]);
          break;
        }
      }
      const fwhm = Math.abs(vRight - vLeft);

      // Kinetic Temperature limit: T_k <= (m_H * sigma_v^2) / k_B
      // sigmaV in km/s -> m/s: (sigmaV * 1e3)^2
      const sigma_ms = sigmaV * 1000.0;
      const tKineticMax = (CONSTANTS.MASS_H_KG * sigma_ms * sigma_ms) / CONSTANTS.KB;

      // Column density in optically thin limit: N_HI = 1.8224e18 * integral(T_B dv)
      const nHiThin = CONSTANTS.N_HI_COEFF * Math.max(0, area);

      // Column density with optical depth correction
      let nHiThick = null;
      if (tSpinK && tSpinK > tBgK) {
        const denom = tSpinK - tBgK;
        let tauIntegral = 0.0;
        for (let i = 0; i < m - 1; i++) {
          const dx = selX[i + 1] - selX[i];
          const ratio0 = Math.min(0.999, Math.max(0.0, selY[i] / denom));
          const ratio1 = Math.min(0.999, Math.max(0.0, selY[i + 1] / denom));
          const tau0 = -Math.log(1.0 - ratio0);
          const tau1 = -Math.log(1.0 - ratio1);
          tauIntegral += 0.5 * (tau0 + tau1) * dx;
        }
        nHiThick = CONSTANTS.N_HI_COEFF * tSpinK * tauIntegral;
      }

      return {
        valid: true,
        peakIntensity: peakVal,
        peakVelocity: peakX,
        centroidVelocity: centroid,
        area: area,
        fwhm: fwhm,
        vLeft: vLeft,
        vRight: vRight,
        sigmaV: sigmaV,
        tKineticMax: tKineticMax,
        nHiThin: nHiThin,
        nHiThick: nHiThick,
        tSpinK: tSpinK
      };
    }

    /**
     * Tangent Point Method for Galactic Rotation:
     * Evaluates Galactocentric distance R_min and circular orbital velocity Theta(R).
     * @param {number} l_deg Galactic Longitude in degrees
     * @param {number} vLsrMax Observed terminal / maximum velocity in km/s
     * @param {number} r0 Galactocentric solar distance (kpc)
     * @param {number} theta0 Solar circular velocity (km/s)
     */
    calculateTangentPoint(l_deg, vLsrMax, r0 = CONSTANTS.R0_KPC, theta0 = CONSTANTS.THETA0_KMS) {
      const lRad = (l_deg * Math.PI) / 180.0;
      const sinL = Math.sin(lRad);

      // Galactocentric distance at tangent point: R_min = R_0 * |sin(l)|
      const rTan = r0 * Math.abs(sinL);

      // Tangent point circular velocity: Theta(R_min) = v_max + Theta_0 * sin(l)
      const thetaOrbital = vLsrMax + theta0 * sinL;

      // Keplerian drop-off reference from R0: Theta_kep(R) = Theta_0 * sqrt(R0 / R)
      const thetaKepler = theta0 * Math.sqrt(r0 / Math.max(rTan, 0.1));

      // Flat halo model reference
      const thetaFlat = theta0;

      return {
        lDeg: l_deg,
        vLsrMax: vLsrMax,
        rTanKpc: rTan,
        thetaOrbitalKms: thetaOrbital,
        thetaKeplerKms: thetaKepler,
        thetaFlatKms: thetaFlat,
        r0Kpc: r0,
        theta0Kms: theta0
      };
    }

    /**
     * Multi-component Gaussian Decomposition / Deconvolution:
     * Fits up to nComponents Gaussians: T(v) = sum_i A_i * exp(- (v - v0_i)^2 / (2 * sigma_i^2))
     * Uses iterative peak-stripping and non-linear Levenberg-Marquardt refinement.
     */
    fitGaussians(x, y, nComponents = 3) {
      const n = x.length;
      const residual = [...y];
      const components = [];

      // Step 1: Detect initial peak guesses via successive subtraction
      for (let c = 0; c < nComponents; c++) {
        let maxIdx = 0;
        let maxVal = -1e9;
        for (let i = 0; i < n; i++) {
          if (residual[i] > maxVal) {
            maxVal = residual[i];
            maxIdx = i;
          }
        }
        if (maxVal <= 0.5) break;

        const v0 = x[maxIdx];
        const amp = maxVal;

        // Estimate sigma from local width at half max
        const half = amp * 0.5;
        let leftIdx = maxIdx;
        let rightIdx = maxIdx;
        while (leftIdx > 0 && residual[leftIdx] > half) leftIdx--;
        while (rightIdx < n - 1 && residual[rightIdx] > half) rightIdx++;
        const fwhmEst = Math.max(3.0, Math.abs(x[rightIdx] - x[leftIdx]));
        const sigmaEst = Math.max(1.5, fwhmEst / 2.35482);

        components.push({
          amplitude: amp,
          centroid: v0,
          sigma: sigmaEst,
          fwhm: sigmaEst * 2.35482
        });

        // Strip peak from residual for next iteration
        for (let i = 0; i < n; i++) {
          const g = amp * Math.exp(-0.5 * Math.pow((x[i] - v0) / sigmaEst, 2));
          residual[i] -= g;
        }
      }

      // Step 2: Refine parameters using Levenberg-Marquardt / gradient descent
      const refined = this._refineGaussians(x, y, components);

      // Compute total model curve and individual curves
      const model = new Float64Array(n);
      const curves = refined.map(comp => {
        const cCurve = new Float64Array(n);
        for (let i = 0; i < n; i++) {
          const val = comp.amplitude * Math.exp(-0.5 * Math.pow((x[i] - comp.centroid) / comp.sigma, 2));
          cCurve[i] = val;
          model[i] += val;
        }
        return Array.from(cCurve);
      });

      // Compute Chi-square of fit
      let sse = 0.0;
      for (let i = 0; i < n; i++) {
        sse += Math.pow(y[i] - model[i], 2);
      }
      const reducedChi2 = sse / Math.max(1, n - 3 * refined.length);

      return {
        components: refined,
        totalModel: Array.from(model),
        componentCurves: curves,
        reducedChi2: reducedChi2
      };
    }

    _refineGaussians(x, y, initialComps, iterations = 25) {
      const comps = initialComps.map(c => ({ ...c }));
      const n = x.length;
      const k = comps.length;
      if (k === 0) return comps;

      let lr = 0.01;

      for (let iter = 0; iter < iterations; iter++) {
        // Compute gradients for each component: dA, dv0, dSigma
        for (let c = 0; c < k; c++) {
          let gradA = 0.0;
          let gradV0 = 0.0;
          let gradSig = 0.0;

          for (let i = 0; i < n; i++) {
            // Compute total model at x[i]
            let modelVal = 0.0;
            for (let j = 0; j < k; j++) {
              modelVal += comps[j].amplitude * Math.exp(-0.5 * Math.pow((x[i] - comps[j].centroid) / comps[j].sigma, 2));
            }
            const diff = modelVal - y[i];

            const comp = comps[c];
            const u = (x[i] - comp.centroid) / comp.sigma;
            const expPart = Math.exp(-0.5 * u * u);

            gradA += diff * expPart;
            gradV0 += diff * (comp.amplitude * expPart * (u / comp.sigma));
            gradSig += diff * (comp.amplitude * expPart * (u * u / comp.sigma));
          }

          comps[c].amplitude = Math.max(0.01, comps[c].amplitude - (lr * gradA) / n);
          comps[c].centroid = comps[c].centroid - (lr * 2.0 * gradV0) / n;
          comps[c].sigma = Math.max(1.0, comps[c].sigma - (lr * gradSig) / n);
          comps[c].fwhm = comps[c].sigma * 2.35482;
        }
      }

      // Sort components by centroid velocity
      comps.sort((a, b) => a.centroid - b.centroid);
      return comps;
    }

    /**
     * Web Audio API 21cm Sonifier:
     * Translates the 21cm Doppler spectral profile into an audible soundscape.
     * Maps Doppler velocities [-300 km/s, +300 km/s] to audible audio frequencies [150 Hz, 1200 Hz].
     * Intensity T_B modulates audio gain.
     */
    initAudio() {
      if (!this.audioCtx) {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        this.audioCtx = new AudioContext();
      }
      if (this.audioCtx.state === 'suspended') {
        this.audioCtx.resume();
      }
    }

    stopAudio() {
      this.isPlayingAudio = false;
      this.audioNodes.forEach(node => {
        try {
          if (node.stop) node.stop();
          if (node.disconnect) node.disconnect();
        } catch (e) {
          // ignore
        }
      });
      this.audioNodes = [];
    }

    /**
     * Synthesizes and plays the spectral profile as a sweeping frequency scan.
     * @param {number[]} vList Velocities in km/s
     * @param {number[]} tbList Brightness temperatures in K
     * @param {number} durationSec Sweep duration in seconds (default 8s)
     * @param {function} onProgress Callback receiving current progress (0.0 to 1.0) and current velocity
     * @param {function} onComplete Callback called when audio playback finishes
     */
    playSpectrumSweep(vList, tbList, durationSec = 8.0, onProgress = null, onComplete = null) {
      this.initAudio();
      this.stopAudio();
      this.isPlayingAudio = true;

      const n = vList.length;
      if (n < 2) return;

      const ctx = this.audioCtx;
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();
      const panNode = ctx.createStereoPanner ? ctx.createStereoPanner() : null;

      osc.type = 'sine';

      // Velocity bounds
      const vMin = Math.min(...vList);
      const vMax = Math.max(...vList);
      const tbMax = Math.max(1.0, Math.max(...tbList));

      // Audio mapping: -250 km/s -> 180 Hz, +250 km/s -> 980 Hz
      const vToAudioFreq = (v) => {
        const norm = (v - (-250.0)) / 500.0;
        const clamped = Math.max(0.0, Math.min(1.0, norm));
        return 180.0 + clamped * 800.0;
      };

      const now = ctx.currentTime + 0.05;
      gainNode.gain.setValueAtTime(0.0001, now);

      // Schedule parameter automation curves across durationSec
      const numSteps = Math.min(n, 200);
      for (let s = 0; s < numSteps; s++) {
        const frac = s / (numSteps - 1);
        const t = now + frac * durationSec;
        const idx = Math.floor(frac * (n - 1));
        const v = vList[idx];
        const tb = Math.max(0.0, tbList[idx]);

        const audioFreq = vToAudioFreq(v);
        const gainVal = Math.max(0.0001, Math.min(0.35, (tb / tbMax) * 0.35));

        osc.frequency.linearRampToValueAtTime(audioFreq, t);
        gainNode.gain.linearRampToValueAtTime(gainVal, t);

        if (panNode) {
          // Pan from left to right as we sweep
          panNode.pan.linearRampToValueAtTime(2.0 * frac - 1.0, t);
        }
      }

      // Smooth fadeout at end
      gainNode.gain.linearRampToValueAtTime(0.0001, now + durationSec);

      // Connect nodes
      if (panNode) {
        osc.connect(gainNode);
        gainNode.connect(panNode);
        panNode.connect(ctx.destination);
        this.audioNodes.push(panNode);
      } else {
        osc.connect(gainNode);
        gainNode.connect(ctx.destination);
      }
      this.audioNodes.push(osc, gainNode);

      osc.start(now);
      osc.stop(now + durationSec + 0.1);

      // Animation / progress loop
      const startTime = performance.now();
      const animLoop = () => {
        if (!this.isPlayingAudio) return;
        const elapsed = (performance.now() - startTime) / 1000.0;
        const progress = Math.min(1.0, elapsed / durationSec);
        const curIdx = Math.floor(progress * (n - 1));

        if (onProgress) {
          onProgress(progress, vList[curIdx], tbList[curIdx]);
        }

        if (progress < 1.0) {
          requestAnimationFrame(animLoop);
        } else {
          this.isPlayingAudio = false;
          if (onComplete) onComplete();
        }
      };
      requestAnimationFrame(animLoop);
    }
  }

  window.HLineEngine = HLineEngine;
})(window);
