import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { reinforcement, tieGeometry, geometryIssues } from "./geometry.js";
import { tiePositions } from "./detailing.js";
import { bar } from "./materials.js";
import { confinement } from "./confinement.js";
export function model3D(el, s, onSelect) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
    });
  } catch {
    el.innerHTML =
      '<p class="model-error">WebGL no está disponible. La sección y elevación SVG siguen funcionando.</p>';
    return { dispose() {}, set() {}, view() {} };
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.localClippingEnabled = true;
  el.append(renderer.domElement);
  const scene = new THREE.Scene(),
    cam = new THREE.PerspectiveCamera(
      32,
      el.clientWidth / el.clientHeight,
      1,
      50000,
    ),
    controls = new OrbitControls(cam, renderer.domElement);
  controls.target.set(0, s.Lu / 2, 0);
  controls.enableDamping = true;
  scene.add(new THREE.HemisphereLight(0xffffff, 0x698493, 2.6));
  const light = new THREE.DirectionalLight(0xffffff, 2.5);
  light.position.set(2000, 4000, 2500);
  scene.add(light);
  const clip = new THREE.Plane(new THREE.Vector3(0, -1, 0), s.Lu + 100),
    group = new THREE.Group();
  scene.add(group);
  const concrete = new THREE.Mesh(
    new THREE.BoxGeometry(s.b, s.Lu, s.h),
    new THREE.MeshStandardMaterial({
      color: 0xb7cbd4,
      transparent: true,
      opacity: 0.12,
      depthWrite: false,
      side: THREE.DoubleSide,
      clippingPlanes: [clip],
    }),
  );
  concrete.position.y = s.Lu / 2;
  group.add(concrete);
  const long = new THREE.Group(),
    ties = new THREE.Group();
  group.add(long, ties);
  const objects = [];
  function tube(points, r, color, meta, parent) {
    const curve = new THREE.CurvePath();
    for (let i = 1; i < points.length; i++)
      curve.add(new THREE.LineCurve3(points[i - 1], points[i]));
    const mesh = new THREE.Mesh(
      new THREE.TubeGeometry(
        curve,
        Math.max(2, points.length * 2),
        r,
        6,
        false,
      ),
      new THREE.MeshStandardMaterial({
        color,
        roughness: 0.5,
        metalness: 0.18,
        clippingPlanes: [clip],
      }),
    );
    mesh.userData = meta;
    parent.add(mesh);
    objects.push(mesh);
    return mesh;
  }
  reinforcement(s).forEach((b) =>
    tube(
      [new THREE.Vector3(b.x, 0, -b.y), new THREE.Vector3(b.x, s.Lu, -b.y)],
      b.d / 2,
      geometryIssues(s).some((i) => i.ids.includes(b.id)) ? 0xc84943 : 0x596f7d,
      { type: "bar", id: b.id },
      long,
    ),
  );
  const limits = confinement(s);
  const paths = tieGeometry(s).paths;
  tiePositions(s).forEach((z, i) =>
    paths.forEach((path) =>
      tube(
        path.map(([x, y]) => new THREE.Vector3(x, z, -y)),
        bar(s.tieBar).d / 2,
        z <= s.lo || z >= s.Lu - s.lo
          ? s.so > limits.smax ||
            limits.supX < limits.rx ||
            limits.supY < limits.ry
            ? 0xc84943
            : 0x208873
          : s.sc > limits.scmax
            ? 0xc84943
            : 0x3e83b8,
        { type: "tie", id: i, z },
        ties,
      ),
    ),
  );
  const grid = new THREE.GridHelper(
    Math.max(s.b, s.h) * 3,
    12,
    0xc7d5dd,
    0xe1e8ec,
  );
  grid.position.y = -5;
  scene.add(grid);
  const ray = new THREE.Raycaster(),
    pointer = new THREE.Vector2();
  const pick = (e) => {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.set(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      (-(e.clientY - rect.top) / rect.height) * 2 + 1,
    );
    ray.setFromCamera(pointer, cam);
    const hit = ray
      .intersectObjects(objects)
      .find((h) => h.point.y <= clip.constant && h.object.parent.visible);
    if (hit) onSelect(hit.object.userData);
  };
  renderer.domElement.addEventListener("click", pick);
  const view = (name = "iso") => {
    const d = s.Lu * 2.25;
    cam.position.set(
      ...(name === "front"
        ? [0, s.Lu / 2, d]
        : name === "side"
          ? [d, s.Lu / 2, 0]
          : name === "top"
            ? [0, s.Lu / 2 + d, 1]
            : [d * 0.65, s.Lu * 0.9, d * 0.85]),
    );
    controls.target.set(0, s.Lu / 2, 0);
    controls.update();
  };
  view();
  const resize = () => {
    const w = el.clientWidth,
      h = el.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h);
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(el);
  resize();
  let frame;
  function animate() {
    frame = requestAnimationFrame(animate);
    controls.update();
    renderer.render(scene, cam);
  }
  animate();
  return {
    view,
    renderer,
    set(key, value) {
      if (key === "opacity") concrete.material.opacity = Number(value);
      if (key === "concrete") concrete.visible = value;
      if (key === "bars") long.visible = value;
      if (key === "ties") ties.visible = value;
      if (key === "cut") clip.constant = Number(value);
      if (key === "explode") {
        long.scale.set(value ? 1.6 : 1, 1, value ? 1.6 : 1);
        ties.scale.set(value ? 1.25 : 1, 1, value ? 1.25 : 1);
      }
    },
    dispose() {
      cancelAnimationFrame(frame);
      observer.disconnect();
      controls.dispose();
      renderer.domElement.removeEventListener("click", pick);
      scene.traverse((o) => {
        o.geometry?.dispose();
        if (o.material)
          for (const m of Array.isArray(o.material) ? o.material : [o.material])
            m.dispose();
      });
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
