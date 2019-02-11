"""Punto de entrada CLI para h-line-workbench. / CLI entry point for h-line-workbench."""

import sys
from PySide6.QtWidgets import QApplication
from .ui.main_window import MainWindow


def main():
    app = QApplication(sys.argv)
    window = MainWindow()
    window.show()

    # Si se pasa un archivo por CLI, abrirlo / If a file is passed via CLI, open it
    if len(sys.argv) > 1:
        filepath = sys.argv[1]
        if filepath.lower() == 'demo':
            from hline_workbench.core.synthetic import generate_synthetic_profile
            spec = generate_synthetic_profile()
            window.raw_spectrum = spec
            window.spectrum = spec.clone()
            window.update_plot()
            window.update_inspector()
            window.btn_toggle_units.setEnabled(True)
            window.btn_baseline.setEnabled(True)
            window.statusBar().showMessage("Perfil sintético de demostración cargado. / Loaded synthetic demo profile.")
        else:
            window.load_spectrum(filepath)

    sys.exit(app.exec())


if __name__ == '__main__':
    main()
