import numpy as np
from astropy import units as u
from .spectrum import Spectrum, HI_REST_FREQUENCY
from .doppler import correct_velocity_frame
from astropy.time import Time
from astropy.coordinates import EarthLocation, SkyCoord

def generate_synthetic_profile(noise_rms: float = 0.1, n_points: int = 1000) -> Spectrum:
    """
    Genera un perfil H I sintético (Golden Case) para tests y demo.
    Contiene dos componentes Gaussianas, un baseline parabólico y un spike RFI.
    """
    # Eje de frecuencia de 1419 a 1422 MHz
    freq = np.linspace(1419.5, 1421.5, n_points)
    
    # Baseline: parábola suave
    baseline = 0.5 * (freq - 1420.5)**2 + 1.0
    
    # Componente 1: v = -20 km/s
    # v = c * (nu0 - nu) / nu0  -> nu = nu0 - nu0 * v / c
    c_kms = 299792.458
    nu_1 = HI_REST_FREQUENCY.value * (1 - (-20) / c_kms)
    comp_1 = 5.0 * np.exp(-0.5 * ((freq - nu_1) / 0.05)**2)
    
    # Componente 2: v = +35 km/s
    nu_2 = HI_REST_FREQUENCY.value * (1 - (35) / c_kms)
    comp_2 = 2.5 * np.exp(-0.5 * ((freq - nu_2) / 0.08)**2)
    
    # Spike RFI (muy angosto)
    rfi = np.zeros_like(freq)
    rfi[int(n_points * 0.8)] = 15.0
    
    # Ruido
    noise = np.random.normal(0, noise_rms, n_points)
    
    intensity = baseline + comp_1 + comp_2 + rfi + noise
    
    metadata = {
        'generator': 'synthetic',
        'obstime': Time('2026-09-15T00:00:00', format='isot', scale='utc'),
        'location': EarthLocation(lat=-35.0*u.deg, lon=-58.0*u.deg, height=20*u.m),
        'target': SkyCoord(l=120*u.deg, b=0*u.deg, frame='galactic')
    }
    
    return Spectrum(freq * u.MHz, intensity, metadata=metadata)
