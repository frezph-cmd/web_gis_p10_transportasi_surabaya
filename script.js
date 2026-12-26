const INITIAL_CENTER = [-7.285, 112.742];
const INITIAL_ZOOM = 12;

const CATEGORY_COLORS = {
  "Stasiun Kereta Api": "#2563eb",
  "Terminal / Transit": "#0d9488",
  "Terminal Antarkota": "#d97706",
  "Lokasi Tambahan": "#7c3aed"
};

const map = L.map("map", {
  center: INITIAL_CENTER,
  zoom: INITIAL_ZOOM,
  preferCanvas: true
});

// Skala grafis (elemen wajib layout kartografi)
L.control.scale({ metric: true, imperial: false, position: "bottomleft" }).addTo(map);

const osmLayer = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19,
  crossOrigin: "anonymous",
  attribution: "&copy; OpenStreetMap contributors"
});

const esriLayer = L.tileLayer(
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",
  {
    maxZoom: 19,
    crossOrigin: "anonymous",
    attribution: "Tiles &copy; Esri"
  }
);

esriLayer.addTo(map);

let locations = [
  {
    id: "pasar-turi",
    name: "Stasiun Surabaya Pasar Turi",
    category: "Stasiun Kereta Api",
    address: "Jl. Semarang No. 1, Bubutan, Surabaya",
    description: "Simpul utama perjalanan kereta api jarak jauh koridor utara Jawa.",
    coords: [-7.2427, 112.7314]
  },
  {
    id: "gubeng",
    name: "Stasiun Surabaya Gubeng",
    category: "Stasiun Kereta Api",
    address: "Jl. Gubeng Masjid No. 1, Tambaksari, Surabaya",
    description: "Stasiun penghubung jalur timur, selatan, dan komuter Surabaya.",
    coords: [-7.2654, 112.7524]
  },
  {
    id: "wonokromo",
    name: "Stasiun Wonokromo",
    category: "Stasiun Kereta Api",
    address: "Jl. Stasiun Wonokromo, Wonokromo, Surabaya",
    description: "Titik transit kereta lokal menuju koridor selatan kota.",
    coords: [-7.2994, 112.7319]
  },
  {
    id: "joyoboyo",
    name: "Terminal & Halte Intermoda Joyoboyo",
    category: "Terminal / Transit",
    address: "Jl. Joyoboyo, Wonokromo, Surabaya",
    description: "Pusat integrasi feeder, bus kota, dan akses selatan Surabaya.",
    coords: [-7.3029, 112.7361]
  },
  {
    id: "purabaya",
    name: "Terminal Purabaya (Bungurasih)",
    category: "Terminal Antarkota",
    address: "Jl. Letjen Sutoyo, Waru, perbatasan Surabaya–Sidoarjo",
    description: "Gerbang utama bus antarkota antarprovinsi di sisi selatan.",
    coords: [-7.3458, 112.7219]
  }
];

const markersLayer = L.layerGroup().addTo(map);
let selectedId = null;
const markerMap = {};

// Polyline 1: Koridor Utara–Selatan
const corridorNorthSouth = L.polyline(
  [
    [-7.2427, 112.7314],
    [-7.2654, 112.7524],
    [-7.2994, 112.7319],
    [-7.3029, 112.7361],
    [-7.3458, 112.7219]
  ],
  { color: "#ea580c", weight: 4, dashArray: "8 6" }
).bindPopup("<strong>Polyline 1:</strong> Koridor Utara–Selatan").addTo(map);

// Polyline 2 (baru di Pertemuan 10): Koridor Timur–Barat
const corridorEastWest = L.polyline(
  [
    [-7.255, 112.705],
    [-7.2654, 112.7524],
    [-7.278, 112.795]
  ],
  { color: "#16a34a", weight: 4 }
).bindPopup("<strong>Polyline 2:</strong> Koridor Penghubung Timur–Barat").addTo(map);

// Polygon 1: Zona Inti Kota
const zoneCore = L.polygon(
  [
    [-7.236, 112.718],
    [-7.238, 112.768],
    [-7.312, 112.764],
    [-7.315, 112.716]
  ],
  { color: "#0284c7", weight: 2, fillColor: "#0284c7", fillOpacity: 0.16 }
).bindPopup("<strong>Polygon 1:</strong> Zona Inti Mobilitas Kota").addTo(map);

// Polygon 2 (baru di Pertemuan 10): Zona Penyangga Selatan
const zoneBuffer = L.polygon(
  [
    [-7.315, 112.712],
    [-7.312, 112.764],
    [-7.356, 112.758],
    [-7.358, 112.710]
  ],
  { color: "#d97706", weight: 2, fillColor: "#d97706", fillOpacity: 0.15 }
).bindPopup("<strong>Polygon 2:</strong> Zona Penyangga Selatan").addTo(map);

L.control.layers(
  { "Esri Street": esriLayer, "OpenStreetMap": osmLayer },
  {
    "Marker Lokasi": markersLayer,
    "Koridor U-S": corridorNorthSouth,
    "Koridor T-B": corridorEastWest,
    "Zona Inti": zoneCore,
    "Zona Penyangga": zoneBuffer
  },
  { collapsed: false }
).addTo(map);

function createCategoryIcon(category) {
  const color = CATEGORY_COLORS[category] || "#0369a1";
  return L.divIcon({
    className: "",
    html: `<div class="custom-pin" style="background:${color}"></div>`,
    iconSize: [22, 22],
    iconAnchor: [11, 22],
    popupAnchor: [0, -20]
  });
}

function renderMarkersAndList() {
  const filterVal = document.getElementById("category-filter").value;
  markersLayer.clearLayers();
  Object.keys(markerMap).forEach((k) => delete markerMap[k]);

  const filtered = locations.filter(
    (loc) => filterVal === "ALL" || loc.category === filterVal
  );

  const listEl = document.getElementById("location-list");
  listEl.innerHTML = "";
  document.getElementById("marker-count").textContent = filtered.length;

  filtered.forEach((loc) => {
    const popupHtml = `
      <div>
        <strong>${loc.name}</strong><br/>
        <span>Kategori: ${loc.category}</span><br/>
        <span>Alamat: ${loc.address}</span><br/>
        <span>Koordinat: ${loc.coords[0].toFixed(4)}, ${loc.coords[1].toFixed(4)}</span><br/>
        <p style="margin-top:4px">${loc.description}</p>
      </div>
    `;

    const marker = L.marker(loc.coords, { icon: createCategoryIcon(loc.category) })
      .bindPopup(popupHtml)
      .on("click", () => selectLocation(loc.id, false));

    marker.addTo(markersLayer);
    markerMap[loc.id] = marker;

    const li = document.createElement("li");
    const btn = document.createElement("button");
    btn.type = "button";
    btn.dataset.id = loc.id;
    btn.textContent = `${loc.name} • ${loc.category}`;
    if (loc.id === selectedId) btn.classList.add("active");
    btn.addEventListener("click", () => selectLocation(loc.id, true));
    li.appendChild(btn);
    listEl.appendChild(li);
  });
}

function selectLocation(id, focusMap) {
  const loc = locations.find((item) => item.id === id);
  if (!loc) return;
  selectedId = id;

  document.querySelector("#location-detail .badge").textContent = loc.category;
  document.getElementById("detail-name").textContent = loc.name;
  document.getElementById("detail-category").innerHTML = `<strong>Kategori:</strong> ${loc.category}`;
  document.getElementById("detail-address").innerHTML = `<strong>Alamat:</strong> ${loc.address}`;
  document.getElementById("detail-coords").innerHTML =
    `<strong>Koordinat:</strong> ${loc.coords[0].toFixed(4)}, ${loc.coords[1].toFixed(4)}`;
  document.getElementById("detail-desc").innerHTML = `<strong>Deskripsi:</strong> ${loc.description}`;

  document.getElementById("btn-edit-selected").disabled = false;
  document.getElementById("btn-delete-selected").disabled = false;

  document.querySelectorAll(".location-list button").forEach((b) => {
    b.classList.toggle("active", b.dataset.id === id);
  });

  if (focusMap && markerMap[id]) {
    map.setView(loc.coords, 14, { animate: true });
    markerMap[id].openPopup();
  }
}

// Form Tambah / Edit Marker
const form = document.getElementById("marker-form");
form.addEventListener("submit", (e) => {
  e.preventDefault();
  const editId = document.getElementById("edit-id").value;
  const name = document.getElementById("input-name").value.trim();
  const category = document.getElementById("input-category").value;
  const address = document.getElementById("input-address").value.trim();
  const lat = parseFloat(document.getElementById("input-lat").value);
  const lng = parseFloat(document.getElementById("input-lng").value);
  const description = document.getElementById("input-desc").value.trim() || "Lokasi ditambahkan pengguna.";

  if (Number.isNaN(lat) || Number.isNaN(lng)) return;

  if (editId) {
    locations = locations.map((loc) =>
      loc.id === editId ? { ...loc, name, category, address, description, coords: [lat, lng] } : loc
    );
    selectedId = editId;
  } else {
    const newId = `loc-${Date.now()}`;
    locations.push({ id: newId, name, category, address, description, coords: [lat, lng] });
    selectedId = newId;
  }

  resetForm();
  renderMarkersAndList();
  selectLocation(selectedId, true);
});

function resetForm() {
  document.getElementById("edit-id").value = "";
  document.getElementById("editor-heading").textContent = "Tambah Marker Baru";
  document.getElementById("btn-save-marker").textContent = "Simpan Marker";
  form.reset();
}

document.getElementById("btn-cancel-edit").addEventListener("click", resetForm);

document.getElementById("btn-edit-selected").addEventListener("click", () => {
  const loc = locations.find((item) => item.id === selectedId);
  if (!loc) return;
  document.getElementById("edit-id").value = loc.id;
  document.getElementById("editor-heading").textContent = "Edit Marker Terpilih";
  document.getElementById("btn-save-marker").textContent = "Update Marker";
  document.getElementById("input-name").value = loc.name;
  document.getElementById("input-category").value = loc.category;
  document.getElementById("input-address").value = loc.address;
  document.getElementById("input-lat").value = loc.coords[0];
  document.getElementById("input-lng").value = loc.coords[1];
  document.getElementById("input-desc").value = loc.description;
});

document.getElementById("btn-delete-selected").addEventListener("click", () => {
  if (!selectedId) return;
  locations = locations.filter((item) => item.id !== selectedId);
  selectedId = null;
  document.getElementById("btn-edit-selected").disabled = true;
  document.getElementById("btn-delete-selected").disabled = true;
  document.getElementById("detail-name").textContent = "Lokasi dihapus";
  renderMarkersAndList();
});

document.getElementById("category-filter").addEventListener("change", renderMarkersAndList);
document.getElementById("btn-zoom-in").addEventListener("click", () => map.zoomIn());
document.getElementById("btn-zoom-out").addEventListener("click", () => map.zoomOut());
document.getElementById("btn-reset").addEventListener("click", () => map.setView(INITIAL_CENTER, INITIAL_ZOOM));

map.on("mousemove", (e) => {
  document.getElementById("cursor-coords").textContent =
    `${e.latlng.lat.toFixed(4)}, ${e.latlng.lng.toFixed(4)}`;
});

// Export Layout ke Canvas (JPG & PDF)
async function captureLayoutCanvas() {
  const statusEl = document.getElementById("export-status");
  statusEl.textContent = "Merender...";
  const target = document.getElementById("export-layout");

  try {
    const canvas = await html2canvas(target, {
      useCORS: true,
      allowTaint: false,
      scale: 2,
      backgroundColor: "#ffffff"
    });
    statusEl.textContent = "Berhasil";
    return canvas;
  } catch (err) {
    statusEl.textContent = "Gagal CORS/Canvas";
    throw err;
  }
}

document.getElementById("btn-export-jpg").addEventListener("click", async () => {
  try {
    const canvas = await captureLayoutCanvas();
    const link = document.createElement("a");
    link.download = "Map.jpg";
    link.href = canvas.toDataURL("image/jpeg", 0.92);
    link.click();
  } catch {
    alert("Export JPG gagal karena pembatasan CORS pada tile peta. Gunakan screenshot layout atau cetak ke PDF dari browser.");
  }
});

document.getElementById("btn-export-pdf").addEventListener("click", async () => {
  try {
    const canvas = await captureLayoutCanvas();
    const format = document.getElementById("paper-size").value;
    const orientation = document.getElementById("paper-orientation").value;

    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF({ orientation, unit: "mm", format });

    const pageW = pdf.internal.pageSize.getWidth();
    const pageH = pdf.internal.pageSize.getHeight();
    const margin = 10;
    const usableW = pageW - margin * 2;
    const ratio = canvas.height / canvas.width;
    let imgW = usableW;
    let imgH = imgW * ratio;

    if (imgH > pageH - margin * 2) {
      imgH = pageH - margin * 2;
      imgW = imgH / ratio;
    }

    const imgData = canvas.toDataURL("image/jpeg", 0.92);
    pdf.setFontSize(12);
    pdf.text("Export Peta Digital - Web GIS Transportasi Surabaya", margin, margin + 2);
    pdf.addImage(imgData, "JPEG", margin, margin + 6, imgW, imgH - 6);
    pdf.save("Map.pdf");
  } catch {
    alert("Export PDF gagal karena pembatasan CORS pada tile peta. Gunakan Print / Save as PDF dari browser.");
  }
});

renderMarkersAndList();