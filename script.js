// Konfigurasi API
const MAPID_STYLE = "https://basemap.mapid.io/styles/basic/style.json?key=69f035056b53837be3de00d5";
const CAT_API = "https://geoserver.mapid.io/layers_new/get_layer?api_key=0b23f4a8eb3d4a8f87e65457e5565162&layer_id=69f7248c724256b7bc4d498e&project_id=69f72484fee8a7ccdbbbf14c";
const PETSHOP_API = "https://geoserver.mapid.io/layers_new/get_layer?api_key=0b23f4a8eb3d4a8f87e65457e5565162&layer_id=69f72ee3724256b7bc4ea100&project_id=69f72484fee8a7ccdbbbf14c";
const VET_API = "https://geoserver.mapid.io/layers_new/get_layer?api_key=0b23f4a8eb3d4a8f87e65457e5565162&layer_id=69f730b420fd6a303114fd43&project_id=69f72484fee8a7ccdbbbf14c";

// Inisialisasi Peta
const map = new maplibregl.Map({
    container: 'map',
    style: MAPID_STYLE,
    center: [107.6191, -6.9175], // Bandung
    zoom: 12
});

// State Management untuk Layer
let layers = {
    petshop: { markers: [], visible: false, api: PETSHOP_API, color: '#0ea5e9', btnId: 'btn-petshop' },
    vet: { markers: [], visible: false, api: VET_API, color: '#a855f7', btnId: 'btn-vet' }
};

// Fungsi Utama: Load Data Adopsi Kucing
async function initApp() {
    try {
        const response = await fetch(CAT_API);
        const data = await response.json();
        renderCats(data.features || []);
    } catch (error) { 
        console.error("Cat API error:", error); 
    }
}

function renderCats(features) {
    const list = document.getElementById('cat-list');
    const count = document.getElementById('cat-count');
    list.innerHTML = '';
    count.innerText = features.length;

    features.forEach(feature => {
        const p = feature.properties;
        const c = feature.geometry.coordinates;
        const img = p["Gambar Kucing"] || "https://placekitten.com/200/200";

        const el = document.createElement('div');
        el.className = 'marker-pin';
        el.innerHTML = `<svg width="40" height="40" viewBox="0 0 24 24"><path d="M12 21C15.5 17.4 19 14.1764 19 10.2C19 6.22355 15.866 3 12 3C8.13401 3 5 6.22355 5 10.2C5 14.1764 8.5 17.4 12 21Z" fill="#F97316" stroke="white" stroke-width="2"/><circle cx="12" cy="10" r="3" fill="white"/></svg>`;
        
        new maplibregl.Marker({ element: el, anchor: 'bottom' })
            .setLngLat(c)
            .setPopup(new maplibregl.Popup({ offset: 10, closeButton: false }).setHTML(`
                <div class="w-48">
                    <img src="${img}" class="w-full h-32 object-cover rounded-t-xl">
                    <div class="p-3 bg-white rounded-b-xl">
                        <h3 class="font-bold text-slate-800 text-sm">Kucing ${p["Jenis Kucing"]}</h3>
                        <p class="text-[10px] text-orange-600 font-bold italic mb-2">Owner: ${p["Nama pemilik"]}</p>
                        <button class="w-full bg-slate-900 text-white py-1.5 rounded-lg text-[10px] font-bold">Detail</button>
                    </div>
                </div>
            `))
            .addTo(map);

        const card = document.createElement('div');
        card.className = 'bg-white p-2 rounded-2xl flex gap-3 cursor-pointer border border-slate-100 hover:ring-1 hover:ring-orange-400 transition-all';
        card.onclick = () => map.flyTo({ center: c, zoom: 15 });
        card.innerHTML = `
            <img src="${img}" class="w-10 h-10 rounded-xl object-cover">
            <div class="overflow-hidden py-0.5">
                <h4 class="font-bold text-slate-800 truncate text-[11px]">Kucing ${p["Jenis Kucing"]}</h4>
                <p class="text-[9px] text-orange-600 font-bold uppercase">${p["Nama pemilik"]}</p>
            </div>`;
        list.appendChild(card);
    });
}

// Fungsi Toggle untuk Pet Shop dan Dokter Hewan
async function toggleLayer(type) {
    const layer = layers[type];
    const btn = document.getElementById(layer.btnId);

    if (layer.visible) {
        layer.markers.forEach(m => m.remove());
        layer.markers = [];
        btn.style.borderColor = 'transparent';
        btn.style.backgroundColor = '';
        layer.visible = false;
    } else {
        try {
            const response = await fetch(layer.api);
            const data = await response.json();
            
            data.features.forEach(f => {
                const p = f.properties;
                const c = f.geometry.coordinates;

                const el = document.createElement('div');
                el.className = 'marker-pin';
                el.innerHTML = `<svg width="32" height="32" viewBox="0 0 24 24"><path d="M12 21C15.5 17.4 19 14.1764 19 10.2C19 6.22355 15.866 3 12 3C8.13401 3 5 6.22355 5 10.2C5 14.1764 8.5 17.4 12 21Z" fill="${layer.color}" stroke="white" stroke-width="2"/><circle cx="12" cy="10" r="3" fill="white"/></svg>`;
                
                const m = new maplibregl.Marker({ element: el, anchor: 'bottom' })
                    .setLngLat(c)
                    .setPopup(new maplibregl.Popup({ offset: 10, closeButton: false }).setHTML(`
                        <div class="p-3 w-48">
                            <h4 class="font-bold text-[12px]" style="color: ${layer.color}">${type === 'vet' ? '🩺' : '🏪'} ${p["NAMA"]}</h4>
                            <p class="text-[9px] text-slate-500 leading-tight mt-1 mb-2">${p["ALAMAT"]}</p>
                            <div class="text-[10px] text-slate-700 font-bold">📞 ${p["TELEPON"] || '-'}</div>
                        </div>
                    `))
                    .addTo(map);
                layer.markers.push(m);
            });

            btn.style.borderColor = layer.color;
            btn.style.backgroundColor = `${layer.color}10`;
            layer.visible = true;
            if (data.features.length > 0) map.flyTo({ center: data.features[0].geometry.coordinates, zoom: 13 });
        } catch (e) { 
            console.error(`Error toggling ${type}:`, e); 
        }
    }
}

// Jalankan saat peta siap
map.on('load', initApp);

// ... (kode awal script.js tetap sama)

async function toggleLayer(type) {
    const layer = layers[type];
    const btn = document.getElementById(layer.btnId);

    if (layer.visible) {
        layer.markers.forEach(m => m.remove());
        layer.markers = [];
        btn.style.borderColor = 'transparent';
        btn.style.backgroundColor = '';
        layer.visible = false;
    } else {
        try {
            const response = await fetch(layer.api);
            const data = await response.json();
            
            data.features.forEach(f => {
                const p = f.properties;
                const c = f.geometry.coordinates; // [longitude, latitude]

                // Buat URL Google Maps berdasarkan koordinat [lat, lng]
                // Format Gmaps: https://www.google.com/maps/search/?api=1&query=lat,lng
                const gmapsUrl = `https://www.google.com/maps/search/?api=1&query=${c[1]},${c[0]}`;

                const el = document.createElement('div');
                el.className = 'marker-pin';
                el.innerHTML = `<svg width="32" height="32" viewBox="0 0 24 24"><path d="M12 21C15.5 17.4 19 14.1764 19 10.2C19 6.22355 15.866 3 12 3C8.13401 3 5 6.22355 5 10.2C5 14.1764 8.5 17.4 12 21Z" fill="${layer.color}" stroke="white" stroke-width="2"/><circle cx="12" cy="10" r="3" fill="white"/></svg>`;
                
                const m = new maplibregl.Marker({ element: el, anchor: 'bottom' })
                    .setLngLat(c)
                    .setPopup(new maplibregl.Popup({ offset: 10, closeButton: false }).setHTML(`
                        <div class="p-4 w-56">
                            <h4 class="font-bold text-[12px] mb-1" style="color: ${layer.color}">${type === 'vet' ? '🩺' : '🏪'} ${p["NAMA"]}</h4>
                            <p class="text-[9px] text-slate-500 leading-tight mb-3 italic">${p["ALAMAT"]}</p>
                            
                            <div class="flex flex-col gap-2 mt-2">
                                <div class="text-[10px] text-slate-700 flex items-center gap-1 font-semibold">
                                    <span>📞</span> ${p["TELEPON"] || '-'}
                                </div>
                                
                                <!-- CTA Google Maps -->
                                <a href="${gmapsUrl}" target="_blank" class="w-full bg-slate-100 hover:bg-slate-200 text-slate-700 py-2 rounded-lg text-[10px] font-bold flex items-center justify-center gap-2 transition-colors">
                                    <img src="https://www.gstatic.com/images/branding/product/1x/maps_64dp.png" class="w-4 h-4">
                                    Petunjuk Arah
                                </a>
                            </div>
                        </div>
                    `))
                    .addTo(map);
                layer.markers.push(m);
            });

            btn.style.borderColor = layer.color;
            btn.style.backgroundColor = `${layer.color}10`;
            layer.visible = true;
            if (data.features.length > 0) map.flyTo({ center: data.features[0].geometry.coordinates, zoom: 13 });
        } catch (e) { 
            console.error(`Error toggling ${type}:`, e); 
        }
    }
}

// Tambahkan variabel global untuk menyimpan data pencarian
let directoryData = [];

// Update fungsi toggleLayer di script.js
async function toggleLayer(type) {
    const layer = layers[type];
    const btn = document.getElementById(layer.btnId);

    if (layer.visible) {
        layer.markers.forEach(m => m.remove());
        layer.markers = [];
        btn.style.borderColor = 'transparent';
        btn.style.backgroundColor = '';
        layer.visible = false;
        
        // Hapus data tipe ini dari directoryData
        directoryData = directoryData.filter(item => item.type !== type);
        renderDirectoryTable();
    } else {
        try {
            const response = await fetch(layer.api);
            const data = await response.json();
            
            data.features.forEach(f => {
                const p = f.properties;
                const c = f.geometry.coordinates;
                const name = p["NAMA"] || "Tanpa Nama";
                const addr = p["ALAMAT"] || "Bandung";

                // Simpan ke directoryData untuk tabel
                directoryData.push({
                    type: type,
                    name: name,
                    address: addr,
                    coords: c,
                    color: layer.color
                });

                // (Kode pembuatan marker tetap sama seperti sebelumnya)
                const el = document.createElement('div');
                el.className = 'marker-pin';
                el.innerHTML = `<svg width="32" height="32" viewBox="0 0 24 24"><path d="M12 21C15.5 17.4 19 14.1764 19 10.2C19 6.22355 15.866 3 12 3C8.13401 3 5 6.22355 5 10.2C5 14.1764 8.5 17.4 12 21Z" fill="${layer.color}" stroke="white" stroke-width="2"/><circle cx="12" cy="10" r="3" fill="white"/></svg>`;
                
                const m = new maplibregl.Marker({ element: el, anchor: 'bottom' })
                    .setLngLat(c)
                    .setPopup(new maplibregl.Popup({ offset: 10, closeButton: false }).setHTML(`
                        <div class="p-3 w-48">
                            <h4 class="font-bold text-[12px]" style="color: ${layer.color}">${type === 'vet' ? '🩺' : '🏪'} ${name}</h4>
                            <p class="text-[9px] text-slate-500 leading-tight mt-1 mb-2">${addr}</p>
                            <a href="https://www.google.com/maps/search/?api=1&query=${c[1]},${c[0]}" target="_blank" class="w-full bg-slate-100 py-1.5 rounded text-[9px] font-bold flex justify-center">Buka Maps</a>
                        </div>
                    `))
                    .addTo(map);
                layer.markers.push(m);
            });

            btn.style.borderColor = layer.color;
            btn.style.backgroundColor = `${layer.color}10`;
            layer.visible = true;
            
            renderDirectoryTable();
            if (data.features.length > 0) map.flyTo({ center: data.features[0].geometry.coordinates, zoom: 13 });
        } catch (e) { console.error(e); }
    }
}

// Fungsi Baru: Render Tabel
function renderDirectoryTable(filteredData = null) {
    const tbody = document.getElementById('directory-body');
    const dataToRender = filteredData || directoryData;
    
    if (dataToRender.length === 0) {
        tbody.innerHTML = `<tr><td colspan="2" class="py-4 text-center text-slate-400 italic">Data kosong</td></tr>`;
        return;
    }

    tbody.innerHTML = dataToRender.map((item, index) => `
        <tr class="group">
            <td class="py-3 pr-2">
                <div class="font-bold text-slate-700 leading-tight">${item.name}</div>
                <div class="text-[9px] text-slate-400 truncate w-40">${item.address}</div>
            </td>
            <td class="py-3 text-right">
                <button onclick="map.flyTo({center: [${item.coords}], zoom: 16, pitch: 45})" class="btn-fly">
                    📍
                </button>
            </td>
        </tr>
    `).join('');
}

// Fungsi Baru: Search/Filter
function filterTable() {
    const query = document.getElementById('search-input').value.toLowerCase();
    const filtered = directoryData.filter(item => 
        item.name.toLowerCase().includes(query) || 
        item.address.toLowerCase().includes(query)
    );
    renderDirectoryTable(filtered);
}