import * as THREE from 'three';

const KEY = 'media2threejs.camera.v1';

export interface StoredCameraState {
  position: number[];
  quaternion: number[];
  zoom: number;
  target?: number[];
}

type RestorableCamera = THREE.OrthographicCamera | THREE.PerspectiveCamera;

function vector(value: unknown, length: number): value is number[] {
  return Array.isArray(value) && value.length === length && value.every(Number.isFinite);
}

export function persistCamera(camera: RestorableCamera, target?: THREE.Vector3): void {
  const state: StoredCameraState = {
    position: camera.position.toArray(),
    quaternion: camera.quaternion.toArray(),
    zoom: camera.zoom,
    target: target?.toArray(),
  };
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // The viewer remains usable in ephemeral or quota-limited sessions.
  }
}

export function restoreCamera(camera: RestorableCamera, target?: THREE.Vector3): boolean {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return false;
    const value = JSON.parse(raw) as Partial<StoredCameraState>;
    if (!vector(value.position, 3) || !vector(value.quaternion, 4)) return false;
    if (value.target !== undefined && !vector(value.target, 3)) return false;
    if (typeof value.zoom !== 'number' || !Number.isFinite(value.zoom) || value.zoom < 0.35 || value.zoom > 6) return false;
    const orientation = new THREE.Quaternion().fromArray(value.quaternion);
    if (Math.abs(orientation.lengthSq() - 1) > 0.001) return false;
    camera.position.fromArray(value.position);
    camera.quaternion.copy(orientation);
    camera.zoom = value.zoom;
    if (target && value.target) target.fromArray(value.target);
    camera.updateProjectionMatrix();
    return true;
  } catch {
    return false;
  }
}
