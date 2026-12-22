// Circular two-body model. Constants match armaans_basilisk/compiler.py, in km and seconds.
const altitude = document.querySelector('#altitude');
if (altitude) {
  const update = () => {
    const h = altitude.valueAsNumber;
    const radius = 6378.1366 + h;
    const velocity = Math.sqrt(398600.436 / radius);
    const minutes = 2 * Math.PI * radius / velocity / 60;
    const fraction = (h - Number(altitude.min)) / (Number(altitude.max) - Number(altitude.min));
    const label = h.toLocaleString('en-US') + ' km';
    altitude.style.setProperty('--filled', (fraction * 100) + '%');
    altitude.setAttribute('aria-valuetext', label);
    document.querySelector('#height').textContent = label;
    document.querySelector('#period').textContent = minutes.toFixed(1) + ' min';
    document.querySelector('#speed').textContent = velocity.toFixed(2) + ' km/s';
    // Oblique schematic. The enlarged height difference keeps the movement legible on a phone.
    const a = 190 + fraction * 83, b = a * .37;
    for (const ring of document.querySelectorAll('.track')) {
      ring.setAttribute('rx',a);
      ring.setAttribute('ry',b);
    }
    document.querySelector('#arc').setAttribute('d','M ' + (-a) + ' 0 A ' + a + ' ' + b + ' 0 0 0 ' + a + ' 0');
    document.querySelector('#satellite').setAttribute('transform','translate(' + a + ' 0) rotate(8)');
  };
  altitude.addEventListener('input',update);
  update();
}
