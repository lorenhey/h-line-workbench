import numpy as np
from astropy import units as u
from astropy.coordinates import SpectralCoord
from astropy.time import Time
from astropy.coordinates import EarthLocation, SkyCoord
import copy

# Frecuencia de reposo del H I
HI_REST_FREQUENCY = 1420.405751768 * u.MHz

class Spectrum:
    """
    Representa un espectro de la línea H I de 21 cm.
    Mantiene la historia de operaciones y la metadata asociada.
    """
    def __init__(self, spectral_axis: u.Quantity, intensity: np.ndarray, metadata: dict = None, history: list = None):
        if not isinstance(spectral_axis, u.Quantity):
            raise ValueError("spectral_axis debe ser una astropy.units.Quantity")
        
        self.spectral_axis = spectral_axis
        self.intensity = np.asarray(intensity)
        self.metadata = metadata or {}
        self.history = history or []
        
        # Validar orden (asegurar que es estrictamente creciente o decreciente)
        # Por ahora lo dejamos tal cual, se ordenará si es necesario.
        
    @classmethod
    def from_arrays(cls, frequency_mhz, intensity, metadata=None):
        """Método de conveniencia para crear desde arrays numéricos en MHz."""
        return cls(frequency_mhz * u.MHz, intensity, metadata=metadata)
        
    def clone(self):
        """Retorna una copia independiente del espectro."""
        return Spectrum(
            self.spectral_axis.copy(),
            self.intensity.copy(),
            copy.deepcopy(self.metadata),
            copy.deepcopy(self.history)
        )
        
    def add_history(self, operation: str):
        self.history.append(operation)

    @property
    def is_velocity(self) -> bool:
        return self.spectral_axis.unit.is_equivalent(u.km / u.s)

    @property
    def is_frequency(self) -> bool:
        return self.spectral_axis.unit.is_equivalent(u.MHz)

    def to_velocity(self, convention='radio', rest_value=HI_REST_FREQUENCY):
        """
        Convierte el eje espectral a velocidad radial.
        convenciones soportadas: 'radio', 'optical', 'relativistic'
        """
        if self.is_velocity:
            return self.clone()
            
        # Usamos equivalencias de astropy para Doppler
        equiv = u.doppler_radio(rest_value)
        if convention == 'optical':
            equiv = u.doppler_optical(rest_value)
        elif convention == 'relativistic':
            equiv = u.doppler_relativistic(rest_value)
            
        new_axis = self.spectral_axis.to(u.km / u.s, equivalencies=equiv)
        new_spec = self.clone()
        new_spec.spectral_axis = new_axis
        new_spec.add_history(f"to_velocity: convention={convention}, rest_value={rest_value}")
        new_spec.metadata['doppler_convention'] = convention
        new_spec.metadata['rest_frequency'] = rest_value
        return new_spec

    def to_frequency(self, convention=None, rest_value=None):
        """
        Convierte de vuelta a frecuencia (MHz).
        """
        if self.is_frequency:
            return self.clone()
            
        conv = convention or self.metadata.get('doppler_convention', 'radio')
        rest = rest_value or self.metadata.get('rest_frequency', HI_REST_FREQUENCY)
        
        equiv = u.doppler_radio(rest)
        if conv == 'optical':
            equiv = u.doppler_optical(rest)
        elif conv == 'relativistic':
            equiv = u.doppler_relativistic(rest)
            
        new_axis = self.spectral_axis.to(u.MHz, equivalencies=equiv)
        new_spec = self.clone()
        new_spec.spectral_axis = new_axis
        new_spec.add_history(f"to_frequency: convention={conv}, rest_value={rest}")
        return new_spec

    def get_channel_width(self):
        """Calcula el ancho de canal promedio."""
        diffs = np.abs(np.diff(self.spectral_axis.value))
        return np.mean(diffs) * self.spectral_axis.unit

    def get_velocity_resolution(self, rest_value=HI_REST_FREQUENCY):
        """Aproxima la resolución en velocidad asumiendo Doppler de radio."""
        if self.is_velocity:
            return self.get_channel_width()
        
        cw = self.get_channel_width()
        import astropy.constants as const
        # v = c * (nu0 - nu)/nu0 -> dv = c * dnu / nu0
        dv = (const.c * cw / rest_value).to(u.km / u.s)
        return dv
