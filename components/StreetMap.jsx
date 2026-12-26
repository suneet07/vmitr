'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Crosshair, MapPin, Minus, Plus } from '@phosphor-icons/react';
import 'maplibre-gl/dist/maplibre-gl.css';
import { mapStyle } from '@/lib/mapStyle';
import { mapLink, office } from '@/lib/site';

const zoom = 14.3;

/* The tiles are gzipped files on this site; places without streets have no file */
async function readTile({ url }, { signal }) {
  const answer = await fetch(`/map/${url.replace('streets://', '')}.pbf`, { signal });
  if (!answer.ok) return { data: new ArrayBuffer(0) };
  const plain = answer.body.pipeThrough(new DecompressionStream('gzip'));
  return { data: await new Response(plain).arrayBuffer() };
}

/* A street map to drag and zoom, with a pin at the office. Scrolling the page never moves it:
   a mouse zooms with Ctrl held, and phones move it with two fingers. It loads when it comes near the screen. */
export default function StreetMap() {
  const box = useRef(null);
  const map = useRef(null);
  const [pin, setPin] = useState(null);
  const [state, setState] = useState('');

  useEffect(() => {
    let gone = false, resize, patience;

    /* No WebGL, or the map never arrives: show the still picture instead of an empty panel */
    const giveUp = () => {
      if (gone) return;
      resize?.disconnect();
      map.current?.remove();
      map.current = null;
      setPin(null);
      setState('still');
    };

    const start = async () => {
      patience = setTimeout(giveUp, 20000);
      try {
        const lib = await import('maplibre-gl');
        if (gone) return;
        lib.setWorkerUrl(new URL('maplibre-gl/dist/maplibre-gl-worker.mjs', import.meta.url).href);
        lib.addProtocol('streets', readTile);
        const font = new URL('../app/fonts/geist-latin.woff2', import.meta.url).href;
        const view = box.current.querySelector('.streets-view');
        const m = map.current = new lib.Map({
          container: view,
          style: mapStyle(new URL(font, location.href).href),
          center: office,
          zoom,
          minZoom: 11.5,
          maxZoom: 18,
          maxBounds: [[77.03, 28.63], [77.26, 28.79]],
          maxPitch: 0,
          dragRotate: false,
          cooperativeGestures: true,
          attributionControl: false,
          locale: { 'Map.Title': 'Map of the area around the Vmitr office' },
        });
        m.touchZoomRotate.disableRotation();
        m.keyboard.disableRotation();
        m.addControl(new lib.AttributionControl({ compact: false }), 'bottom-left');

        /* On the homepage's wide layout the pin sits in the open part, beside the form and below the text */
        const settle = () => {
          const form = box.current.parentElement.querySelector('form');
          const beside = getComputedStyle(box.current).position === 'absolute';
          m.setPadding({ top: beside ? 150 : 70, right: beside ? form.offsetWidth : 0, bottom: 0, left: 0 });
        };
        settle();
        m.jumpTo({ center: office });
        resize = new ResizeObserver(settle);
        resize.observe(box.current);

        const holder = document.createElement('div');
        new lib.Marker({ element: holder, anchor: 'bottom' }).setLngLat(office).addTo(m);
        setPin(holder);
        m.once('load', () => { clearTimeout(patience); setState('ready'); });
      } catch {
        clearTimeout(patience);
        giveUp();
      }
    };

    const near = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      near.disconnect();
      start();
    }, { rootMargin: '700px' });
    near.observe(box.current);

    return () => { gone = true; clearTimeout(patience); near.disconnect(); resize?.disconnect(); map.current?.remove(); map.current = null; };
  }, []);

  return (
    <div className={`streets ${state}`} ref={box}>
      {state === 'still' ? <img src="/img/map.webp" alt="Street map of Pitampura" /> : (
        <>
          <div className="streets-view" />
          <div className="zoom">
            <button type="button" aria-label="Zoom in" onClick={() => map.current?.zoomIn()}><Plus size={20} weight="bold" /></button>
            <button type="button" aria-label="Zoom out" onClick={() => map.current?.zoomOut()}><Minus size={20} weight="bold" /></button>
            <button type="button" aria-label="Back to the office" onClick={() => map.current?.easeTo({ center: office, zoom })}><Crosshair size={22} weight="bold" /></button>
          </div>
        </>
      )}
      {pin && createPortal(
        <a className="pin" href={mapLink} target="_blank" rel="noopener" aria-label="Vmitr, 314/11 Pitampura. Open in Google Maps">
          <span>Vmitr<small>314/11 Pitampura</small></span><MapPin className="icon" weight="fill" />
        </a>, pin)}
    </div>
  );
}
