const starManifest = {
  "godot.wasm": {
    "files": [
      [
        "wasm-0.bin",
        "e78cb9cbf5e07a3f3106db8b4be116efb16594732965f0f183dac5d8d607e8cf"
      ],
      [
        "wasm-1.bin",
        "afe2d1ad537499ec32d70c50bcf55d365b9c014ab576f225597c3bffbe5fef66"
      ],
      [
        "wasm-2.bin",
        "727d99fc76cf97bccc424c899934acd383445524ec3a12610e255e19368ae2a1"
      ]
    ],
    "size": 32012415
  },
  "godot.pck": {
    "files": [
      [
        "pck-0.bin",
        "91027d1e1857cefde6fcfd89cb3e659aae4d3decc7e991626e6c5c6dacc5e48a"
      ],
      [
        "pck-1.bin",
        "89c2633a7aa86967efec643a5bd29b01d4bf9a65c0de72db78ff21a819a9fea9"
      ],
      [
        "pck-2.bin",
        "69b154aaff5b333df22b3626223a2a08f65aaa1dd0ff44778017af848b8fc1ef"
      ],
      [
        "pck-3.bin",
        "08a8e52f2a3f8790cbf3c919620961df33a3bccc19d27cb53b7ffb5acde40942"
      ]
    ],
    "size": 19016940
  }
};
// 只分段載入 Godot 引擎和遊戲包，逐段校驗後再解壓。
const received = new Set();
async function loadStarFile(file) {
  const name = new URL(file, location.href).pathname.split('/').pop();
  const entry = starManifest[name];
  if (!entry) return fetch(file);
  const blocks = [];
  let next = 0;
  async function worker() {
    while (next < entry.files.length) {
      const index = next++;
      const [part, expected] = entry.files[index];
      const response = await fetch(part);
      if (!response.ok) throw Error('無法載入 ' + part + ' HTTP ' + response.status);
      const bytes = await response.arrayBuffer();
      const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
      if (Array.from(hash,b=>b.toString(16).padStart(2,'0')).join('') !== expected)
        throw Error('檔案不完整，請重新整理 ' + part);
      blocks[index] = bytes;
      received.add(part);
      const span = document.getElementById('parts');
      if (span) span.textContent = received.size + ' / ' + Object.values(starManifest).reduce((n,v)=>n+v.files.length,0);
    }
  }
  await Promise.all([worker(),worker()]);
  const stream = new Blob(blocks).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(stream,{headers:{
    'Content-Type': name.endsWith('.wasm') ? 'application/wasm' : 'application/octet-stream',
    'Content-Length': String(entry.size)
  }});
}
