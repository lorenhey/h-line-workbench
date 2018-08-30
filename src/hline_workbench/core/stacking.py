import numpy as np
from astropy import units as u
from .spectrum import Spectrum
import copy

def stack_spectra(spectra: list[Spectrum], weights: list[float] = None) -> Spectrum:
    """
    Promedia un conjunto de espectros (stacked).
    Verifica que tengan grids compatibles antes de apilar.
    """
    if not spectra:
        raise ValueError("La lista de espectros está vacía.")
    
    if len(spectra) == 1:
        return spectra[0].clone()
        
    base = spectra[0]
    base_x = base.spectral_axis.value
    
    # Validation: all must have same length and very similar x grid
    for i, s in enumerate(spectra[1:]):
        x = s.spectral_axis.value
        if len(x) != len(base_x) or not np.allclose(x, base_x, rtol=1e-5):
            raise ValueError(f"El espectro {i+1} no tiene un eje espectral alineado con el primero. Resampleo requerido no soportado en v1.")
            
        if s.spectral_axis.unit != base.spectral_axis.unit:
            raise ValueError(f"El espectro {i+1} tiene unidades diferentes.")
            
    if weights is None:
        weights = np.ones(len(spectra))
    else:
        weights = np.array(weights)
        if len(weights) != len(spectra):
            raise ValueError("La lista de pesos debe tener la misma longitud que la de espectros.")
            
    weights_sum = np.sum(weights)
    if weights_sum == 0:
        raise ValueError("La suma de pesos es cero.")
        
    stacked_intensity = np.zeros_like(base.intensity)
    for w, s in zip(weights, spectra):
        stacked_intensity += w * s.intensity
        
    stacked_intensity /= weights_sum
    
    new_spec = base.clone()
    new_spec.intensity = stacked_intensity
    new_spec.metadata['stacked'] = len(spectra)
    new_spec.add_history(f"stacked {len(spectra)} spectra (weighted={weights is not None})")
    
    return new_spec
