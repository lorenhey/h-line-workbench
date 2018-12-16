import pytest
import numpy as np
from astropy import units as u
from hline_workbench.core.spectrum import Spectrum, HI_REST_FREQUENCY
from hline_workbench.core.doppler import correct_velocity_frame
from hline_workbench.core.synthetic import generate_synthetic_profile
from hline_workbench.core.measurements import measure_line, calculate_column_density, calculate_galactic_rotation
from hline_workbench.core.baseline import apply_baseline
from hline_workbench.core.smoothing import smooth_spectrum

def test_synthetic_generation():
    spec = generate_synthetic_profile(noise_rms=0.0)
    assert spec.is_frequency
    
    # Comprobar componentes
    v_spec = spec.to_velocity()
    v_axis = v_spec.spectral_axis.value
    intensity = v_spec.intensity
    
    # Peak at -20 km/s (Component 1)
    mask_1 = (v_axis > -25) & (v_axis < -15)
    peak_1_idx = np.argmax(intensity[mask_1])
    peak_1_v = v_axis[mask_1][peak_1_idx]
    
    assert np.isclose(peak_1_v, -20.0, atol=0.2)
    
def test_velocity_frequency_roundtrip():
    spec = generate_synthetic_profile()
    
    # nu -> v
    v_spec = spec.to_velocity(convention='radio')
    assert v_spec.is_velocity
    
    # v -> nu
    nu_spec = v_spec.to_frequency()
    assert nu_spec.is_frequency
    
    assert np.allclose(spec.spectral_axis.value, nu_spec.spectral_axis.value)
    
def test_doppler_conventions():
    # Insert exactly the rest frequency
    freqs = np.array([HI_REST_FREQUENCY.value - 1, HI_REST_FREQUENCY.value, HI_REST_FREQUENCY.value + 1])
    intensity = np.array([0, 1, 0])
    spec = Spectrum(freqs * u.MHz, intensity)
    
    v_radio = spec.to_velocity(convention='radio')
    v_opt = spec.to_velocity(convention='optical')
    v_rel = spec.to_velocity(convention='relativistic')
    
    idx = 1 # We know the rest frequency is at index 1
    assert np.isclose(v_radio.spectral_axis.value[idx], 0.0, atol=1e-5)
    assert np.isclose(v_opt.spectral_axis.value[idx], 0.0, atol=1e-5)
    assert np.isclose(v_rel.spectral_axis.value[idx], 0.0, atol=1e-5)

def test_measurements_and_column_density():
    # Ideal Gaussian profile in velocity space: T_B(v) = T0 * exp(-v^2 / (2 * sigma^2))
    v = np.linspace(-100, 100, 1001) * (u.km / u.s)
    sigma = 10.0
    t0 = 50.0 # Kelvin
    tb = t0 * np.exp(-0.5 * (v.value / sigma)**2)
    spec = Spectrum(v, tb)
    
    # Analytical integral of Gaussian: T0 * sigma * sqrt(2 * pi)
    expected_area = t0 * sigma * np.sqrt(2 * np.pi)
    
    meas = measure_line(spec, region=(-50, 50))
    assert np.isclose(meas['peak_intensity'], t0, atol=0.1)
    assert np.isclose(meas['centroid'].value, 0.0, atol=0.1)
    assert np.isclose(meas['area'], expected_area, rtol=1e-3)
    
    # Column density in optically thin limit
    cd = calculate_column_density(spec, region=(-50, 50))
    expected_n_hi = 1.8224e18 * expected_area
    assert np.isclose(cd['column_density_thin_cm2'], expected_n_hi, rtol=1e-3)
    
    # Column density with optical depth correction (t_spin = 125 K)
    cd_thick = calculate_column_density(spec, region=(-50, 50), t_spin=125.0)
    # Corrected column density must be strictly greater than optically thin approximation
    assert cd_thick['column_density_thick_cm2'] > expected_n_hi

def test_galactic_rotation_tangent_point():
    # Quadrant I tangent point: l = 30 deg, v_lsr_max = 110 km/s, R0 = 8.122 kpc, Theta0 = 220 km/s
    res = calculate_galactic_rotation(l_deg=30.0, v_lsr_max_kms=110.0, r0_kpc=8.122, theta0_kms=220.0)
    
    # R_tan = 8.122 * sin(30 deg) = 4.061 kpc
    assert np.isclose(res['r_tan_kpc'], 4.061, atol=0.01)
    
    # Theta(R_tan) = 110 + 220 * sin(30 deg) = 110 + 110 = 220 km/s (flat rotation!)
    assert np.isclose(res['theta_orbital_kms'], 220.0, atol=0.1)
    
    # Keplerian prediction at R = 4.061 kpc would be 220 * sqrt(8.122 / 4.061) = 311.1 km/s
    assert np.isclose(res['theta_kepler_kms'], 220.0 * np.sqrt(2.0), atol=0.2)

def test_baseline_subtraction():
    v = np.linspace(-100, 100, 501) * (u.km / u.s)
    # Linear baseline 2.0 + 0.05 * v plus a narrow line at v=0
    baseline_true = 2.0 + 0.05 * v.value
    line = 20.0 * np.exp(-0.5 * (v.value / 5.0)**2)
    spec = Spectrum(v, baseline_true + line)
    
    # Define line-free windows on both sides
    windows = [(-90, -30), (30, 90)]
    sub_spec, fitted_bl = apply_baseline(spec, windows=windows, order=1)
    
    # In the line-free windows, residual should be close to 0
    mask_free = (v.value >= -90) & (v.value <= -30)
    assert np.allclose(sub_spec.intensity[mask_free], 0.0, atol=1e-2)
    # The line peak intensity should remain intact ~20.0
    idx_center = np.argmin(np.abs(v.value))
    assert np.isclose(sub_spec.intensity[idx_center], 20.0, atol=0.1)

def test_smoothing_filters():
    np.random.seed(42)
    v = np.linspace(-50, 50, 201) * (u.km / u.s)
    signal = 10.0 * np.exp(-0.5 * (v.value / 10.0)**2)
    noisy = signal + np.random.normal(0, 1.0, len(v))
    spec = Spectrum(v, noisy)
    
    smoothed_boxcar = smooth_spectrum(spec, method='boxcar', window=5)
    smoothed_gauss = smooth_spectrum(spec, method='gaussian', window=3)
    
    # Variance of noise should be reduced
    assert np.std(smoothed_boxcar.intensity - signal) < np.std(noisy - signal)
    assert np.std(smoothed_gauss.intensity - signal) < np.std(noisy - signal)
