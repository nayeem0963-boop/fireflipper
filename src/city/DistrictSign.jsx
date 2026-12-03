import { useLayoutEffect, useRef } from 'react';
import { CanvasTexture, SRGBColorSpace } from 'three';

export default function DistrictSign({ label, width, height, position, rotation, color }) {
  const material = useRef(null);

  useLayoutEffect(() => {
    const canvas = document.createElement('canvas');
    canvas.width = label.length === 1 ? 128 : 512;
    canvas.height = Math.max(64, Math.round(canvas.width * height / width));
    const context = canvas.getContext('2d');
    const { width: w, height: h } = canvas;

    context.fillStyle = color;
    context.fillRect(0, 0, w, h);
    context.strokeStyle = '#e9b77c';
    context.lineWidth = 5;
    context.strokeRect(8, 8, w - 16, h - 16);
    context.fillStyle = '#fff0d1';
    context.font = `700 ${Math.round(h * 0.64)}px system-ui, sans-serif`;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(label, w / 2, h / 2, w - 33);

    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    const sign = material.current;
    sign.map = texture;
    sign.needsUpdate = true;
    return () => {
      sign.map = null;
      texture.dispose();
    };
  }, [color, height, label, width]);

  return (
    <mesh position={position} rotation={rotation}>
      <planeGeometry args={[width, height]} />
      <meshBasicMaterial ref={material} toneMapped={false} />
    </mesh>
  );
}
