import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { zstdDecompressSync } from 'node:zlib';
import { createHash } from 'node:crypto';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cache = path.join(root, '.cache');
const tooling = path.join(cache, 'tooling');
const config = JSON.parse(await fs.readFile(new URL('./board-models.config.json', import.meta.url)));
const includePico = !process.argv.includes('--uecg-only') || process.argv.includes('--inspect');
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');

if (process.argv.includes('--setup')) {
  await fs.mkdir(tooling, { recursive: true });
  await fs.writeFile(path.join(tooling, 'package.json'), JSON.stringify({ private: true, dependencies: config.dependencies }, null, 2));
  execFileSync(process.platform === 'win32' ? 'bun.exe' : 'bun', ['install'], { cwd: tooling, stdio: 'inherit' });
  for (const [name, source] of Object.entries(includePico ? config.sources : {})) {
    const destination = path.join(cache, name);
    try { await fs.access(path.join(destination, '.git')); }
    catch { execFileSync('git', ['clone', source.url, destination], { stdio: 'inherit' }); }
    execFileSync('git', ['checkout', '--detach', source.commit], { cwd: destination, stdio: 'inherit' });
  }
}

const extraModels = path.join(cache, 'extra-models');
await fs.mkdir(extraModels, { recursive: true });
for (const [filename, url] of Object.entries(includePico ? config.extraModels : {})) {
  const destination = path.join(extraModels, filename);
  try { await fs.access(destination); }
  catch {
    const bytes = execFileSync('curl', ['--fail', '--location', '--silent', '--show-error', url], { maxBuffer: 20 * 1024 * 1024 });
    if (!bytes.subarray(0, 200).includes(Buffer.from('ISO-10303-21'))) throw new Error(`Not STEP: ${url}`);
    await fs.writeFile(destination, bytes);
  }
}

const require = createRequire(path.join(tooling, 'package.json'));
const { Document, NodeIO } = require('@gltf-transform/core');
const { dedup, join, prune } = require('@gltf-transform/functions');
const THREE = require('three');
const occt = await require('occt-import-js')();
const validator = require('gltf-validator');
const child = (node, name) => node.find(item => Array.isArray(item) && item[0] === name);
const children = (node, name) => node.filter(item => Array.isArray(item) && item[0] === name);
const values = (node, name, fallback = []) => child(node, name)?.slice(1) ?? fallback;
const number = (node, name, fallback = 0) => Number(values(node, name, [fallback])[0]);
const rad = value => Number(value || 0) * Math.PI / 180;

function parseSexpr(text) {
  const tokens = text.match(/"(?:\\.|[^"\\])*"|\|[^|]*\||[()]|[^\s()]+/g);
  const stack = [[]];
  for (const token of tokens) {
    if (token === '(') { const item = []; stack.at(-1).push(item); stack.push(item); }
    else if (token === ')') stack.pop();
    else stack.at(-1).push(token.startsWith('"') ? JSON.parse(token) : token);
  }
  if (stack.length !== 1) throw new Error('Unbalanced KiCad source');
  return stack[0][0];
}

const board = includePico ? parseSexpr(await fs.readFile(path.join(cache, 'Pico2Probe/PCB/design_files/Pico2Probe.kicad_pcb'), 'utf8')) : null;
const embedded = new Map();
for (const file of includePico ? children(child(board, 'embedded_files'), 'file') : []) {
  const name = values(file, 'name')[0];
  const data = values(file, 'data')[0].replaceAll('|', '').replace(/\s/g, '');
  embedded.set(name, zstdDecompressSync(Buffer.from(data, 'base64')));
}

if (process.argv.includes('--inspect')) {
  console.log('Embedded:', [...embedded.keys()]);
  for (const fp of children(board, 'footprint')) {
    console.log(values(fp, 'property').slice(0, 2), values(fp, 'at'), values(fp, 'layer'), children(fp, 'model').map(m => [m[1], m.slice(2)]));
  }
  process.exit();
}

function stepMeshes(bytes, label) {
  const result = occt.ReadStepFile(bytes, config.tessellation);
  if (!result.success) throw new Error(`STEP import failed: ${label}`);
  console.log(`${label}: ${result.meshes.length} meshes`);
  return result.meshes.map(mesh => ({
    name: mesh.name || label,
    positions: mesh.attributes.position.array,
    normals: mesh.attributes.normal?.array,
    indices: mesh.index.array,
    color: mesh.color ?? [0.48, 0.49, 0.5],
    faces: mesh.brep_faces,
  }));
}

function geometryMesh(geometry, name, color) {
  if (!geometry.attributes.normal) geometry.computeVertexNormals();
  return {
    name, color,
    positions: Array.from(geometry.attributes.position.array),
    normals: Array.from(geometry.attributes.normal.array),
    indices: geometry.index ? Array.from(geometry.index.array) : Array.from({ length: geometry.attributes.position.count }, (_, i) => i),
  };
}

function transform(mesh, matrix) {
  const p = new THREE.Vector3();
  const n = new THREE.Vector3();
  const normalMatrix = new THREE.Matrix3().getNormalMatrix(matrix);
  const positions = [], normals = [];
  for (let i = 0; i < mesh.positions.length; i += 3) {
    positions.push(...p.fromArray(mesh.positions, i).applyMatrix4(matrix).toArray());
    if (mesh.normals) normals.push(...n.fromArray(mesh.normals, i).applyMatrix3(normalMatrix).normalize().toArray());
  }
  const indices = [...mesh.indices];
  if (matrix.determinant() < 0) for (let i = 0; i < indices.length; i += 3) [indices[i + 1], indices[i + 2]] = [indices[i + 2], indices[i + 1]];
  return { ...mesh, positions, normals: mesh.normals ? normals : undefined, indices };
}

function arcPoints(start, mid, end) {
  const [ax, ay] = start, [bx, by] = mid, [cx, cy] = end;
  const d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
  const a2 = ax * ax + ay * ay, b2 = bx * bx + by * by, c2 = cx * cx + cy * cy;
  const ox = (a2 * (by - cy) + b2 * (cy - ay) + c2 * (ay - by)) / d;
  const oy = (a2 * (cx - bx) + b2 * (ax - cx) + c2 * (bx - ax)) / d;
  const angle = ([x, y]) => Math.atan2(y - oy, x - ox);
  const mod = a => (a + Math.PI * 2) % (Math.PI * 2);
  const first = angle(start), sweep = mod(angle(mid) - first) < mod(angle(end) - first) ? mod(angle(end) - first) : mod(angle(end) - first) - Math.PI * 2;
  const radius = Math.hypot(ax - ox, ay - oy);
  return Array.from({ length: 17 }, (_, i) => [ox + radius * Math.cos(first + sweep * i / 16), oy + radius * Math.sin(first + sweep * i / 16)]);
}

function outline() {
  const segments = board.filter(n => ['gr_line', 'gr_arc'].includes(n[0]) && values(n, 'layer')[0] === 'Edge.Cuts').map(n => {
    const start = values(n, 'start').map(Number), end = values(n, 'end').map(Number);
    return n[0] === 'gr_arc' ? arcPoints(start, values(n, 'mid').map(Number), end) : [start, end];
  });
  const points = segments.shift();
  while (segments.length) {
    const end = points.at(-1);
    const matches = p => Math.hypot(p[0] - end[0], p[1] - end[1]) < 0.001;
    const index = segments.findIndex(s => matches(s[0]) || matches(s.at(-1)));
    if (index < 0) throw new Error('Disconnected board outline');
    const [segment] = segments.splice(index, 1);
    if (!matches(segment[0])) segment.reverse();
    points.push(...segment.slice(1));
  }
  return new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, -y)));
}

function footprintMatrix(fp) {
  const [x, y, angle = 0] = values(fp, 'at').map(Number);
  const matrix = new THREE.Matrix4().makeTranslation(x, -y, 0).multiply(new THREE.Matrix4().makeRotationZ(rad(angle)));
  return matrix;
}

function roundedShape(w, h, r) {
  const shape = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  shape.moveTo(x + r, y);
  shape.lineTo(x + w - r, y); shape.quadraticCurveTo(x + w, y, x + w, y + r);
  shape.lineTo(x + w, y + h - r); shape.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  shape.lineTo(x + r, y + h); shape.quadraticCurveTo(x, y + h, x, y + h - r);
  shape.lineTo(x, y + r); shape.quadraticCurveTo(x, y, x + r, y);
  return shape;
}

async function picoMeshes() {
  const thickness = number(child(board, 'general'), 'thickness');
  const substrate = outline();
  const meshes = [];
  const missing = [];
  const imported = new Map();
  const copper = [0.55, 0.43, 0.19];
  const drillHoles = [];
  const footprints = children(board, 'footprint');
  const addHole = (shape, matrix) => {
    const points = shape.getPoints(20).map(p => new THREE.Vector3(p.x, p.y, 0).applyMatrix4(matrix));
    drillHoles.push(new THREE.Path(points.map(p => new THREE.Vector2(p.x, p.y))));
  };

  for (const fp of footprints) {
    const ref = children(fp, 'property').find(p => p[1] === 'Reference')?.[2] ?? fp[1];
    const fpMatrix = footprintMatrix(fp);
    for (const pad of children(fp, 'pad')) {
      const [w, h] = values(pad, 'size').map(Number);
      const [x, y, angle = 0] = values(pad, 'at', [0, 0]).map(Number);
      const fpAngle = Number(values(fp, 'at')[2] ?? 0);
      const matrix = fpMatrix.clone().multiply(new THREE.Matrix4().makeTranslation(x, -y, 0)).multiply(new THREE.Matrix4().makeRotationZ(rad(angle - fpAngle)));
      const radius = pad[3] === 'circle' || pad[3] === 'oval' ? Math.min(w, h) / 2 : pad[3] === 'roundrect' ? Math.min(w, h) * number(pad, 'roundrect_rratio', 0.25) : 0;
      const shape = roundedShape(w, h, radius);
      const drill = values(pad, 'drill').filter(v => v !== 'oval').map(Number);
      if (drill.length) {
        const hole = roundedShape(drill[0], drill[1] ?? drill[0], Math.min(...drill) / 2);
        shape.holes.push(new THREE.Path(hole.getPoints(20)));
        addHole(hole, matrix);
      }
      const layers = values(pad, 'layers');
      for (const [side, z] of [['F', 0.012], ['B', -thickness - 0.012]]) {
        if (!layers.some(l => l === `${side}.Cu` || l === '*.Cu')) continue;
        const geometry = new THREE.ShapeGeometry(shape, 12);
        geometry.applyMatrix4(matrix.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, z)));
        if (side === 'B') geometry.scale(1, 1, -1).translate(0, 0, 2 * z);
        meshes.push(geometryMesh(geometry, `${ref} pad ${pad[1]} ${side}`, copper));
      }
    }
    for (const model of children(fp, 'model')) {
      const requested = model[1].split('/').at(-1);
      const filename = requested.replace(/\.wrl$/i, '.step');
      let data = embedded.get(config.embeddedModelAliases[filename] ?? filename);
      if (!data) {
        try { data = await fs.readFile(path.join(cache, 'Pico2Probe/PCB/design_files/libs/easyeda/easyeda.3dshapes', filename)); } catch { /* Report unresolved source models below. */ }
      }
      if (!data && config.extraModels[filename]) data = await fs.readFile(path.join(extraModels, filename));
      if (!data) { missing.push({ reference: ref, model: model[1] }); continue; }
      if (!imported.has(filename)) imported.set(filename, stepMeshes(data, filename));
      const xyz = key => values(child(model, key) ?? [], 'xyz', Array(3).fill(key === 'scale' ? 1 : 0)).map(Number);
      const [rx, ry, rz] = xyz('rotate').map(rad);
      const matrix = fpMatrix.clone();
      if (values(fp, 'layer')[0] === 'B.Cu') matrix.multiply(new THREE.Matrix4().makeTranslation(0, 0, -thickness)).multiply(new THREE.Matrix4().makeRotationX(Math.PI));
      matrix.multiply(new THREE.Matrix4().makeTranslation(...xyz('offset')))
        .multiply(new THREE.Matrix4().makeRotationZ(-rz))
        .multiply(new THREE.Matrix4().makeRotationY(-ry))
        .multiply(new THREE.Matrix4().makeRotationX(-rx))
        .multiply(new THREE.Matrix4().makeScale(...xyz('scale')));
      meshes.push(...imported.get(filename).map(m => ({ ...transform(m, matrix), name: `${ref} ${m.name}` })));
    }
  }
  for (const via of children(board, 'via')) {
    const [x, y] = values(via, 'at').map(Number);
    const hole = new THREE.Path();
    hole.absellipse(x, -y, number(via, 'drill') / 2, number(via, 'drill') / 2, 0, Math.PI * 2);
    drillHoles.push(hole);
  }
  substrate.holes.push(...drillHoles);
  const geometry = new THREE.ExtrudeGeometry(substrate, { depth: thickness, bevelEnabled: false, curveSegments: 12, steps: 1 });
  geometry.translate(0, 0, -thickness);
  meshes.unshift(geometryMesh(geometry, 'Pico2Probe source Edge.Cuts, thickness and drills', [0.13, 0.24, 0.18]));
  return { meshes, missing };
}

async function writeGlb(name, inputMeshes, missing = []) {
  // Source boards use XY with top +Z. This proper rotation makes top +Y and keeps text handedness.
  const orientation = new THREE.Matrix4().makeRotationX(-Math.PI / 2);
  const meshes = inputMeshes.map(m => transform(m, orientation));
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const mesh of meshes) for (let i = 0; i < mesh.positions.length; i++) {
    const a = i % 3; min[a] = Math.min(min[a], mesh.positions[i]); max[a] = Math.max(max[a], mesh.positions[i]);
  }
  const dimensions = max.map((value, i) => value - min[i]);
  const center = max.map((value, i) => (value + min[i]) / 2);
  const scale = config.maxDimension / Math.max(...dimensions);
  const doc = new Document();
  doc.getRoot().getAsset().generator = 'Source CAD → occt-import-js → glTF Transform';
  const buffer = doc.createBuffer();
  const scene = doc.createScene(name);
  const materials = new Map();
  const material = color => {
    const key = color.join(',');
    if (!materials.has(key)) materials.set(key, doc.createMaterial().setBaseColorFactor([...color, 1]).setMetallicFactor(0.12).setRoughnessFactor(0.65).setDoubleSided(true));
    return materials.get(key);
  };
  let triangles = 0;
  for (const mesh of meshes) {
    const positions = new Float32Array(mesh.positions.map((v, i) => (v - center[i % 3]) * scale));
    const accessor = (type, array) => doc.createAccessor().setType(type).setArray(array).setBuffer(buffer);
    const position = accessor('VEC3', positions);
    const normal = mesh.normals ? accessor('VEC3', new Float32Array(mesh.normals)) : null;
    const groups = new Map();
    const triangleColors = new Map();
    for (const face of mesh.faces ?? []) if (face.color) for (let t = face.first; t <= face.last; t++) triangleColors.set(t, face.color);
    for (let t = 0; t < mesh.indices.length / 3; t++) {
      const color = triangleColors.get(t) ?? mesh.color;
      const key = color.join(',');
      if (!groups.has(key)) groups.set(key, { color, indices: [] });
      groups.get(key).indices.push(...mesh.indices.slice(t * 3, t * 3 + 3));
    }
    const gltfMesh = doc.createMesh(mesh.name);
    for (const group of groups.values()) {
      const IndexType = positions.length / 3 > 65535 ? Uint32Array : Uint16Array;
      const primitive = doc.createPrimitive().setAttribute('POSITION', position).setIndices(accessor('SCALAR', new IndexType(group.indices))).setMaterial(material(group.color));
      if (normal) primitive.setAttribute('NORMAL', normal);
      gltfMesh.addPrimitive(primitive);
    }
    scene.addChild(doc.createNode(mesh.name).setMesh(gltfMesh));
    triangles += mesh.indices.length / 3;
  }
  await doc.transform(dedup(), join(), prune());
  const bytes = await new NodeIO().writeBinary(doc);
  const validation = await validator.validateBytes(bytes);
  if (validation.issues.numErrors) throw new Error(JSON.stringify(validation.issues));
  const output = path.join(root, 'public/models', `${name}.glb`);
  await fs.mkdir(path.dirname(output), { recursive: true });
  await fs.writeFile(output, bytes);
  const report = { bytes: bytes.length, sha256: sha256(bytes), sourceMeshes: meshes.length, displayMeshes: doc.getRoot().listMeshes().length, triangles, sourceDimensionsMm: dimensions, normalizedDimensions: dimensions.map(v => v * scale), center: [0, 0, 0], top: '+Y', validatorErrors: validation.issues.numErrors, validatorWarnings: validation.issues.numWarnings, missing };
  console.log(name, JSON.stringify(report, null, 2));
  return report;
}

const reports = {};
const uecgSource = await fs.readFile(path.join(root, config.uecg.source));
if (sha256(uecgSource) !== config.uecg.sha256) throw new Error(`Source hash mismatch: ${config.uecg.source}`);
reports.uecg = await writeGlb('uecg', stepMeshes(uecgSource, 'uECG supplied STEP'));
reports.uecg.source = config.uecg;
if (includePico) {
  const pico = await picoMeshes();
  reports.pico2probe = await writeGlb('pico2probe', pico.meshes, pico.missing);
}
await fs.writeFile(path.join(cache, 'board-models-report.json'), JSON.stringify(reports, null, 2));
