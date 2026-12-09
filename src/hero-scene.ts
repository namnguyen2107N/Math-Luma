import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export type HeroTopic = 'fractions' | 'speed';

function enamel(color: string, roughness = .36) {
  return new THREE.MeshStandardMaterial({ color, roughness });
}

function mesh(geometry: THREE.BufferGeometry, material: THREE.Material, x = 0, y = 0, z = 0) {
  const object = new THREE.Mesh(geometry, material);
  object.position.set(x, y, z);
  return object;
}

function roundedBox(width: number, height: number, depth: number, radius: number, material: THREE.Material, x = 0, y = 0, z = 0) {
  return mesh(new RoundedBoxGeometry(width, height, depth, 3, radius), material, x, y, z);
}

function extrusion(shape: THREE.Shape, depth: number, bevel: number) {
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth, steps: 1, curveSegments: 28, bevelEnabled: bevel > 0,
    bevelThickness: bevel, bevelSize: bevel, bevelSegments: 4,
  });
  geometry.computeVertexNormals();
  return geometry;
}

function polygon(points: [number, number][]) {
  const shape = new THREE.Shape();
  points.forEach(([x, y], index) => index ? shape.lineTo(x, y) : shape.moveTo(x, y));
  shape.closePath();
  return shape;
}

function fractionModel() {
  const model = new THREE.Group();
  const crust = enamel('#c689a2', .43);
  const rim = enamel('#e0b2c5', .4);
  const tint = enamel('#ce9ab0', .43);
  const gold = enamel('#d2a2b6', .41);
  const mint = enamel('#bda2d2', .34);
  const base = mesh(new THREE.CylinderGeometry(1.81, 1.73, .30, 100), crust, 0, -.16);
  const edge = mesh(new THREE.TorusGeometry(1.68, .137, 18, 100), rim, 0, -.015);
  const lowerEdge = mesh(new THREE.TorusGeometry(1.71, .055, 12, 100), tint, 0, -.245);
  edge.rotation.x = lowerEdge.rotation.x = -Math.PI / 2;
  const center = mesh(new THREE.CylinderGeometry(1.66, 1.68, .16, 96), rim, 0, -.01);
  model.add(base, edge, lowerEdge, center);

  const radius = 1.52;
  const end = Math.acos(.044 / radius);
  for (const right of [true, false]) {
    const rotation = right ? 0 : Math.PI;
    const shape = new THREE.Shape();
    shape.moveTo(radius * Math.cos(rotation - end), radius * Math.sin(rotation - end));
    shape.absarc(0, 0, radius, rotation - end, rotation + end, false);
    shape.closePath();
    const half = mesh(extrusion(shape, .156, .029), right ? gold : mint, 0, .081);
    half.rotation.x = -Math.PI / 2;
    model.add(half);
  }

  const stripes: THREE.Vector3[] = [];
  for (let offset = -1.2; offset <= 1.65; offset += .16) {
    let previous: THREE.Vector3 | undefined;
    for (let x = .085; x < radius; x += .016) {
      const z = offset + x * .72;
      if (x * x + z * z > 1.43 ** 2) continue;
      const point = new THREE.Vector3(x, .2675, z);
      if (previous) stripes.push(previous, point);
      previous = point;
    }
  }
  model.add(new THREE.LineSegments(
    new THREE.BufferGeometry().setFromPoints(stripes),
    new THREE.LineBasicMaterial({ color: '#b15c7f', transparent: true, opacity: .59 }),
  ));

  const toppings = [
    [.51, -.86, .11, '#c98ea6'], [1.05, -.34, .127, '#c17d99'], [.55, .49, .105, '#c98fa8'],
    [.97, .64, .091, '#c587a1'], [-.84, -.61, .095, '#e7c5d3'], [-1.04, .17, .072, '#e1b7c8'],
  ] as const;
  for (const [x, z, size, color] of toppings) {
    const dot = mesh(new THREE.SphereGeometry(1, 20, 12), enamel(color), x, .272, z);
    dot.scale.set(size, .040, size);
    model.add(dot);
  }

  const glint = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.23, .268, -.32),
    new THREE.Vector3(-1.13, .268, -.61),
    new THREE.Vector3(-.96, .268, -.86),
  ]);
  model.add(mesh(new THREE.TubeGeometry(glint, 22, .023, 8, false),
    new THREE.MeshBasicMaterial({ color: '#f3e1e9', transparent: true, opacity: .72 })));
  model.rotation.y = -.36;
  return model;
}

function carModel() {
  const car = new THREE.Group();
  const yellow = enamel('#c88da5', .3);
  const pale = enamel('#e2b8ca', .32);
  const tire = enamel('#65386b', .74);
  const glass = new THREE.MeshPhysicalMaterial({ color: '#c898ce', metalness: .08, roughness: .24, clearcoat: .6 });
  const trim = enamel('#ede3f4', .33);

  car.add(roundedBox(2.45, .49, 1.19, .16, yellow, 0, .04));
  car.add(roundedBox(2.36, .12, 1.21, .054, pale, 0, .226));
  const roof = polygon([[-.82, .19], [-.67, .56], [-.47, .72], [.24, .73], [.43, .65], [.74, .21]]);
  car.add(mesh(extrusion(roof, .91, .073), pale, 0, 0, -.455));

  const windows = [
    polygon([[-.63, .32], [-.49, .59], [-.12, .61], [-.12, .32]]),
    polygon([[-.028, .32], [-.028, .61], [.23, .61], [.37, .55], [.51, .32]]),
  ];
  for (const shape of windows) {
    for (const side of [-1, 1]) {
      car.add(mesh(extrusion(shape, .022, .022), glass, 0, 0, side * .51 - .011));
    }
  }
  const windshield = roundedBox(.29, .33, .83, .075, glass, .505, .493);
  windshield.rotation.z = .66;
  car.add(windshield);

  const tires = new THREE.CylinderGeometry(.236, .236, .177, 36);
  const hubs = new THREE.CylinderGeometry(.13, .13, .187, 30);
  const bolt = new THREE.CylinderGeometry(.045, .045, .201, 16);
  for (const x of [-.755, .775]) {
    for (const z of [-.582, .582]) {
      const wheel = new THREE.Group();
      wheel.position.set(x, -.165, z);
      for (const [geometry, material] of [[tires, tire], [hubs, trim], [bolt, enamel('#9b72bb')]] as const) {
        const piece = mesh(geometry, material);
        piece.rotation.x = Math.PI / 2;
        wheel.add(piece);
      }
      car.add(wheel);
    }
  }

  for (const z of [-.376, .376]) {
    car.add(roundedBox(.086, .14, .23, .034, enamel('#ebcfdb'), 1.205, .093, z));
    car.add(roundedBox(.065, .1, .15, .03, enamel('#fa836b'), -1.211, .073, z));
  }
  car.add(roundedBox(.123, .107, .9, .048, trim, 1.195, -.092));
  car.add(roundedBox(.107, .104, .9, .047, trim, -1.182, -.093));
  for (const z of [-.608, .608]) {
    car.add(roundedBox(.19, .032, .028, .013, trim, .26, .135, z));
  }
  car.rotation.y = -.19;
  return car;
}

function speedScene() {
  const scene = new THREE.Group();
  const road = new THREE.Group();
  const surface = enamel('#8e4596', .78);
  const edge = enamel('#a783c3', .57);
  road.add(roundedBox(4.53, .206, 1.88, .104, edge, 0, -.52));
  road.add(roundedBox(4.49, .105, 1.78, .05, surface, 0, -.429));
  const stripe = enamel('#f2e0e7');
  for (let x = -1.85; x <= 1.86; x += .47) {
    road.add(roundedBox(.247, .012, .055, .005, stripe, x, -.371, .05));
  }
  for (const x of [-2.08, 2.08]) {
    const marker = mesh(new THREE.CylinderGeometry(.112, .112, .03, 24), enamel('#e2b7c9'), x, -.361, -.62);
    road.add(marker);
  }
  const car = carModel();
  car.position.set(.1, .017, .24);
  scene.add(road, car);
  scene.rotation.y = -.31;
  return scene;
}

function spark(radius: number, color: string, x: number, y: number, z: number) {
  const shape = new THREE.Shape();
  shape.moveTo(0, radius);
  shape.quadraticCurveTo(radius * .13, radius * .14, radius, 0);
  shape.quadraticCurveTo(radius * .13, -radius * .14, 0, -radius);
  shape.quadraticCurveTo(-radius * .13, -radius * .14, -radius, 0);
  shape.quadraticCurveTo(-radius * .13, radius * .14, 0, radius);
  const star = mesh(extrusion(shape, .042, .018), enamel(color), x, y, z);
  star.rotation.set(-.33, .49, .12);
  return star;
}

function floorShadow(isFraction: boolean) {
  const material = new THREE.ShaderMaterial({
    uniforms: { tint: { value: new THREE.Color(isFraction ? '#6b4787' : '#8e4596') } },
    vertexShader: 'varying vec2 positionUV; void main() { positionUV = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: [
      'uniform vec3 tint;',
      'varying vec2 positionUV;',
      'void main() {',
      '  float distanceToCenter = length((positionUV - 0.5) * 2.0);',
      '  float opacity = pow(max(1.0 - distanceToCenter, 0.0), 1.7) * 0.34;',
      '  gl_FragColor = vec4(tint, opacity);',
      '  #include <colorspace_fragment>',
      '}',
    ].join('\n'),
    transparent: true,
    depthWrite: false,
  });
  const shade = mesh(new THREE.PlaneGeometry(isFraction ? 5.3 : 5.4, isFraction ? 4.7 : 2.8), material, .13, -.64, .1);
  shade.rotation.x = -Math.PI / 2;
  return shade;
}

export function mountHeroScene(host: HTMLElement, input: HTMLElement, topic: HeroTopic, onReady: (ready: boolean) => void) {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' });
  if (!context) return;

  const renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  canvas.setAttribute('aria-hidden', 'true');
  host.append(canvas);

  const scene = new THREE.Scene();
  const fraction = topic === 'fractions';
  const camera = new THREE.OrthographicCamera(-3, 3, 2.5, -2.5, .1, 40);
  const model = fraction ? fractionModel() : speedScene();
  scene.add(model, floorShadow(fraction));
  const stars = [
    spark(.19, '#e8c8d5', -1.99, .41, -.61),
    spark(.234, '#dfb2c5', 1.82, 1.10, -.74),
    spark(.125, '#eed5df', 1.92, -.14, .86),
  ];
  scene.add(...stars);

  scene.add(new THREE.HemisphereLight('#faf5f7', '#bda1d2', 2.0));
  const key = new THREE.DirectionalLight('#f5e5ec', 2.55);
  key.position.set(-3.5, 7, 4);
  const fill = new THREE.DirectionalLight(fraction ? '#d9c5e8' : '#edd9ef', 1.62);
  fill.position.set(2.7, 3, -3.6);
  scene.add(key, fill);

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const pointerAim = { x: 0, y: 0 };
  let x = 0;
  let y = 0;
  let animation = 0;
  let visible = true;
  let contextLost = false;
  let ready = false;
  let disposed = false;
  let elapsed = 0;
  let last = 0;
  let size = { width: 0, height: 0 };
  let drag: { id: number; x: number; y: number; aimX: number; aimY: number } | undefined;
  const clamp = (value: number) => THREE.MathUtils.clamp(value, -1, 1);

  function request() {
    if (!animation && !disposed && visible && !contextLost && document.visibilityState !== 'hidden') {
      animation = requestAnimationFrame(frame);
    }
  }
  function frame(time: number) {
    animation = 0;
    if (disposed || contextLost || !visible || !size.width || !size.height || document.visibilityState === 'hidden') { last = 0; return; }
    const dt = last ? Math.min((time - last) / 1000, .05) : 1 / 60;
    last = time;
    const animate = !reduced.matches;
    if (animate) elapsed += dt;
    const blend = animate ? 1 - Math.exp(-dt * 7.4) : 1;
    x = THREE.MathUtils.lerp(x, pointerAim.x, blend);
    y = THREE.MathUtils.lerp(y, pointerAim.y, blend);
    const orbit = (fraction ? .33 : .58) + x * .68 + (animate ? Math.sin(elapsed * .85) * .16 : 0);
    const pitch = (fraction ? .69 : .56) + y * .28 + (animate ? Math.sin(elapsed * 1.08) * .075 : 0);
    const distance = 9;
    camera.position.set(Math.sin(orbit) * Math.cos(pitch) * distance, Math.sin(pitch) * distance, Math.cos(orbit) * Math.cos(pitch) * distance);
    camera.lookAt(0, -.04, 0);
    model.position.y = fraction && animate ? Math.sin(elapsed * 1.55) * .068 : 0;
    stars.forEach((star, index) => { star.rotation.y = .49 + (animate ? Math.sin(elapsed * 1.24 + index) * .32 : 0); });
    renderer.render(scene, camera);
    if (!ready) {
      ready = true;
      onReady(true);
    }
    if (animate) request();
  }

  function resize() {
    const { width, height } = host.getBoundingClientRect();
    const measured = { width: Math.round(width), height: Math.round(height) };
    if (!measured.width || !measured.height) return;
    const ratio = measured.width / measured.height;
    const halfWidth = Math.max(fraction ? 2.64 : 2.89, 2.05 * ratio);
    const halfHeight = halfWidth / ratio;
    camera.left = -halfWidth;
    camera.right = halfWidth;
    camera.top = halfHeight;
    camera.bottom = -halfHeight;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, width < 480 ? 1.45 : 1.8));
    renderer.setSize(measured.width, measured.height, false);
    size = measured;
    request();
  }

  function pointerMove(event: PointerEvent) {
    if (!event.isPrimary) return;
    if (event.pointerType === 'mouse') {
      const box = input.getBoundingClientRect();
      pointerAim.x = clamp((event.clientX - box.left) / box.width * 2 - 1);
      pointerAim.y = clamp((event.clientY - box.top) / box.height * 2 - 1);
    } else if (drag?.id === event.pointerId) {
      pointerAim.x = clamp(drag.aimX + (event.clientX - drag.x) / 110);
      pointerAim.y = clamp(drag.aimY + (event.clientY - drag.y) / 125);
    }
    request();
  }
  function pointerDown(event: PointerEvent) {
    if (!event.isPrimary || event.pointerType === 'mouse') return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, aimX: pointerAim.x, aimY: pointerAim.y };
    input.setPointerCapture(event.pointerId);
  }
  function pointerEnd(event: PointerEvent) {
    if (drag?.id === event.pointerId) drag = undefined;
  }
  function leave(event: PointerEvent) {
    if (event.pointerType !== 'mouse') return;
    pointerAim.x = 0;
    pointerAim.y = 0;
    request();
  }
  function keys(event: KeyboardEvent) {
    if (!ready) return;
    if (event.key === 'ArrowLeft') pointerAim.x = clamp(pointerAim.x - .23);
    else if (event.key === 'ArrowRight') pointerAim.x = clamp(pointerAim.x + .23);
    else if (event.key === 'ArrowUp') pointerAim.y = clamp(pointerAim.y + .23);
    else if (event.key === 'ArrowDown') pointerAim.y = clamp(pointerAim.y - .23);
    else if (event.key === 'Home') { pointerAim.x = 0; pointerAim.y = 0; }
    else return;
    event.preventDefault();
    request();
  }
  function lost(event: Event) {
    event.preventDefault();
    contextLost = true;
    ready = false;
    onReady(false);
  }
  function restored() {
    contextLost = false;
    last = 0;
    request();
  }
  function visibility() {
    last = 0;
    request();
  }

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(host);
  const view = new IntersectionObserver(entries => {
    visible = entries.some(entry => entry.isIntersecting);
    visibility();
  });
  view.observe(input);
  input.addEventListener('pointermove', pointerMove);
  input.addEventListener('pointerdown', pointerDown);
  input.addEventListener('pointerup', pointerEnd);
  input.addEventListener('pointercancel', pointerEnd);
  input.addEventListener('pointerleave', leave);
  input.addEventListener('keydown', keys);
  canvas.addEventListener('webglcontextlost', lost);
  canvas.addEventListener('webglcontextrestored', restored);
  reduced.addEventListener('change', visibility);
  document.addEventListener('visibilitychange', visibility);
  resize();

  return () => {
    disposed = true;
    cancelAnimationFrame(animation);
    resizeObserver.disconnect();
    view.disconnect();
    input.removeEventListener('pointermove', pointerMove);
    input.removeEventListener('pointerdown', pointerDown);
    input.removeEventListener('pointerup', pointerEnd);
    input.removeEventListener('pointercancel', pointerEnd);
    input.removeEventListener('pointerleave', leave);
    input.removeEventListener('keydown', keys);
    canvas.removeEventListener('webglcontextlost', lost);
    canvas.removeEventListener('webglcontextrestored', restored);
    reduced.removeEventListener('change', visibility);
    document.removeEventListener('visibilitychange', visibility);
    const resources = new Set<THREE.BufferGeometry | THREE.Material>();
    scene.traverse(object => {
      if (!(object instanceof THREE.Mesh || object instanceof THREE.Line)) return;
      resources.add(object.geometry);
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      materials.forEach(material => resources.add(material));
    });
    resources.forEach(resource => resource.dispose());
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  };
}

