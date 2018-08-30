import pytest
import numpy as np
from astropy import units as u
from hline_workbench.core.spectrum import Spectrum, HI_REST_FREQUENCY
from hline_workbench.core.doppler import correct_velocity_frame
from hline_workbench.core.synthetic import generate_synthetic_profile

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
