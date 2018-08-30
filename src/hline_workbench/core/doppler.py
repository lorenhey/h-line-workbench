import numpy as np
from astropy import units as u
from astropy.coordinates import SpectralCoord, SkyCoord, EarthLocation
from astropy.time import Time
from .spectrum import Spectrum, HI_REST_FREQUENCY

def correct_velocity_frame(spectrum: Spectrum, target_frame: str = 'lsrk') -> Spectrum:
    """
    Convierte el marco de referencia de velocidad (ej. topocentric -> lsrk).
    Requiere que la metadata contenga 'obstime', 'location', y 'target'.
    """
    if not spectrum.is_velocity:
        raise ValueError("El espectro debe estar en modo velocidad para corregir el frame de referencia de velocidad.")
        
    md = spectrum.metadata
    if 'obstime' not in md or 'location' not in md or 'target' not in md:
        raise ValueError("Se requiere obstime, location y target en metadata para corregir el frame.")
        
    obstime = md['obstime']
    location = md['location']
    target = md['target']
    
    # Crear un SpectralCoord topocéntrico original
    sc = SpectralCoord(
        spectrum.spectral_axis,
        observer=location,
        target=target,
        obstime=obstime,
        doppler_convention=md.get('doppler_convention', 'radio'),
        doppler_rest=md.get('rest_frequency', HI_REST_FREQUENCY)
    )
    
    # Transformar al nuevo frame
    new_sc = sc.with_observer_stationary_relative_to(target_frame)
    
    new_spec = spectrum.clone()
    new_spec.spectral_axis = new_sc.quantity
    new_spec.metadata['velocity_frame'] = target_frame
    new_spec.add_history(f"velocity frame corrected to {target_frame}")
    
    return new_spec
