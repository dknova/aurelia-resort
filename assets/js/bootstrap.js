
import * as THREE from 'three';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';

window.THREE = { ...THREE, RGBELoader };

function loadClassic(src) {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');

    script.src = src;

    script.onload = resolve;

    script.onerror = () => {
      reject(new Error(`Unable to load ${src}`));
    };

    document.body.appendChild(script);
  });
}

async function startAurelia() {
  try {
    await loadClassic('/assets/js/textures.js');
    await loadClassic('/assets/js/scene.js');
    await loadClassic('/assets/js/reveal.js');

    console.log('AURELIA: All scenes loaded successfully.');

  } catch (error) {
    console.error('AURELIA startup error:', error);

    const caption = document.querySelector('#caption');

    if (caption) {
      caption.textContent =
        'The resort experience could not start. Please refresh the page.';
    }
  }
}

startAurelia();

