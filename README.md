# Armaan Malhotra

[Explore the portfolio](https://armaanmalhotra.github.io/) · [Experience and education](https://armaanmalhotra.github.io/professional.html) · [Launch a rocket](https://armaanmalhotra.github.io/launch.html)

[![Portfolio preview with a satellite orbiting Earth](assets/preview.png)](https://armaanmalhotra.github.io/)

## Orbit calculator

Move the altitude slider from 200 to 1,800 km. A higher satellite travels more slowly and covers a longer path each orbit.

For a circular orbit with radius `r = R + altitude`, the speed is `v = √(μ/r)` and the period in minutes is `2πr / (60v)`. At 500 km the result is **7.61 km/s** and **94.6 minutes**. The [calculator](js/orbit.js) uses the same equatorial radius and gravitational parameter as [the mission simulator](https://github.com/ArmaanMalhotra/armaans-basilisk/blob/main/armaans_basilisk/compiler.py).

The orbit drawing exaggerates changes in height for clarity. The model assumes a spherical Earth, with no atmospheric drag or orbital perturbations. The orange point marks Chicago.

## Run locally

```sh
python3 -m http.server 8000
```

Open [localhost:8000](http://localhost:8000/). The home and experience pages use plain HTML, CSS and JavaScript with no build step. Project demos live in their own repositories under the same GitHub Pages domain. Use the deployed site for those links.

## Credits

The globe uses [Natural Earth land polygons](https://www.naturalearthdata.com/downloads/110m-physical-vectors/110m-land/) projected with [d3-geo](https://github.com/d3/d3-geo). The original launch page draws its rocket on a canvas in [rocket.js](js/rocket.js), with layout inspiration from Brittany Chiang and Lynn Fisher.
