/** MapLibre GL JS：以臺灣真實地形顯示 15 種植物的代表地點。圖磚需要網路，其他功能不受影響。 */
import { species } from './content.js'
const colors = ['#23895c', '#73922b', '#197968', '#327399', '#93577d']
let map, lib
export async function openMap(el, pick, fail) {
  if (!lib) {
    const css = document.createElement('link')
    css.rel = 'stylesheet'
    css.href = 'vendor/maplibre/maplibre-gl.css'
    document.head.append(css)
    lib = await import('../vendor/maplibre/maplibre-gl.mjs')
    lib.setWorkerUrl(new URL('../vendor/maplibre/maplibre-gl-worker.mjs', import.meta.url).href)
  }
  map?.remove()
  const dem = { type: 'raster-dem', tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'], encoding: 'terrarium', tileSize: 256, maxzoom: 13 }
  map = new lib.Map({
    container: el,
    center: [121.02, 23.45],
    zoom: innerWidth < 700 ? 6.5 : 7.1,
    pitch: 50,
    bearing: -16,
    maxPitch: 78,
    minZoom: 5.8,
    maxBounds: [[115, 19], [127, 28]],
    attributionControl: { compact: true },
    style: {
      version: 8,
      sources: {
        photo: { type: 'raster', tiles: ['https://wmts.nlsc.gov.tw/wmts/PHOTO2/default/GoogleMapsCompatible/{z}/{y}/{x}'], tileSize: 256, maxzoom: 18, attribution: '正射影像：內政部國土測繪中心｜地形：Mapzen, AWS Terrain Tiles' },
        dem,
        shade: { ...dem },
      },
      layers: [
        { id: 'bg', type: 'background', paint: { 'background-color': '#a9d3d8' } },
        { id: 'photo', type: 'raster', source: 'photo' },
        { id: 'shade', type: 'hillshade', source: 'shade', paint: { 'hillshade-exaggeration': 0.3 } },
      ],
      terrain: { source: 'dem', exaggeration: 1.7 },
    },
  })
  map.addControl(new lib.NavigationControl({ visualizePitch: true }))
  let failed = 0
  map.on('error', () => ++failed === 4 && fail())
  const placed = []
  for (const s of species) {
    const b = document.createElement('button')
    b.className = 'mk'
    b.textContent = s.name
    b.style.setProperty('--t', colors[s.st])
    b.addEventListener('click', (e) => {
      e.stopPropagation()
      pick(s.id)
    })
    // 鄰近標籤往上疊放
    const n = placed.filter((p) => Math.abs(p[0] - s.map[0]) < 0.22 && Math.abs(p[1] - s.map[1]) < 0.62).length
    placed.push(s.map)
    new lib.Marker({ element: b, anchor: 'bottom', offset: [0, n * -25] }).setLngLat([s.map[1], s.map[0]]).addTo(map)
  }
}
export const closeMap = () => {
  map?.remove()
  map = null
}
