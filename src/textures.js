function canvasTexture(THREE, paint) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  paint(ctx);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}

function speckle(ctx, color, count, alpha = 0.25) {
  ctx.fillStyle = color;
  for (let i = 0; i < count; i += 1) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    ctx.globalAlpha = alpha * Math.random();
    ctx.fillRect(x, y, 2 + Math.random() * 3, 2 + Math.random() * 3);
  }
  ctx.globalAlpha = 1;
}

function containerTexture(THREE, body, stripe) {
  return canvasTexture(THREE, (ctx) => {
    ctx.fillStyle = body;
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = stripe;
    ctx.fillRect(0, 108, 256, 28);
    ctx.strokeStyle = "rgba(0,0,0,0.35)";
    ctx.lineWidth = 4;
    for (let x = 16; x < 256; x += 32) {
      ctx.strokeRect(x, 20, 18, 70);
      ctx.strokeRect(x, 160, 18, 70);
    }
    speckle(ctx, "#000", 40, 0.15);
  });
}

export function createTextures(THREE) {
  return {
    sand: canvasTexture(THREE, (ctx) => {
      ctx.fillStyle = "#d7b483";
      ctx.fillRect(0, 0, 256, 256);
      speckle(ctx, "#a88455", 180, 0.45);
      speckle(ctx, "#f0ddb8", 80, 0.35);
    }),
    concrete: canvasTexture(THREE, (ctx) => {
      ctx.fillStyle = "#8d9298";
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = "rgba(60,64,70,0.45)";
      ctx.lineWidth = 3;
      for (let y = 0; y < 256; y += 64) ctx.strokeRect(0, y, 256, 64);
      speckle(ctx, "#5e646b", 140, 0.35);
    }),
    pave: canvasTexture(THREE, (ctx) => {
      ctx.fillStyle = "#5c6166";
      ctx.fillRect(0, 0, 256, 256);
      const tones = ["#8b9094", "#7a8084", "#9aa0a4", "#6c7276", "#848a8e"];
      for (let row = 0; row < 8; row += 1) {
        const offset = row % 2 ? 18 : 0;
        for (let col = -1; col < 8; col += 1) {
          ctx.fillStyle = tones[(row * 3 + col + 8) % tones.length];
          const x = offset + col * 36;
          const y = row * 32;
          ctx.fillRect(x + 3, y + 3, 30, 26);
        }
      }
      speckle(ctx, "#3e4348", 30, 0.3);
    }),
    stone: canvasTexture(THREE, (ctx) => {
      ctx.fillStyle = "#7e847f";
      ctx.fillRect(0, 0, 256, 256);
      const rowH = 48;
      for (let row = 0; row < 6; row += 1) {
        const offset = row % 2 ? 64 : 0;
        for (let col = -1; col < 5; col += 1) {
          ctx.fillStyle = (row + col) % 2 ? "#8d948e" : "#727874";
          ctx.fillRect(offset + col * 128 + 4, row * rowH + 4, 120, rowH - 8);
        }
      }
      ctx.strokeStyle = "rgba(42, 46, 44, 0.55)";
      ctx.lineWidth = 4;
      for (let y = 0; y <= 256; y += rowH) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(256, y);
        ctx.stroke();
      }
      speckle(ctx, "#3a403c", 24, 0.25);
    }),
    brick: canvasTexture(THREE, (ctx) => {
      ctx.fillStyle = "#c9b6a6";
      ctx.fillRect(0, 0, 256, 256);
      const tones = ["#9a4638", "#b15a40", "#8a3d36", "#a86a4e", "#7c3832"];
      const bw = 64;
      const bh = 32;
      for (let row = 0; row < 8; row += 1) {
        const offset = row % 2 ? -bw / 2 : 0;
        for (let col = -1; col < 5; col += 1) {
          ctx.fillStyle = tones[(row + col + 8) % tones.length];
          ctx.fillRect(offset + col * bw + 3, row * bh + 3, bw - 6, bh - 6);
        }
      }
      ctx.strokeStyle = "rgba(50, 24, 18, 0.45)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(30, 18);
      ctx.lineTo(58, 84);
      ctx.lineTo(46, 150);
      ctx.lineTo(90, 220);
      ctx.moveTo(180, 40);
      ctx.lineTo(210, 110);
      ctx.lineTo(190, 200);
      ctx.stroke();
      speckle(ctx, "#3a221c", 40, 0.25);
    }),
    sandstone: canvasTexture(THREE, (ctx) => {
      ctx.fillStyle = "#c7a57a";
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = "rgba(140,96,58,0.25)";
      for (let y = 0; y < 256; y += 18) ctx.fillRect(0, y, 256, 6);
      speckle(ctx, "#8a6240", 70, 0.3);
    }),
    crate: canvasTexture(THREE, (ctx) => {
      ctx.fillStyle = "#9a6a3a";
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = "#7c522b";
      for (let y = 0; y < 256; y += 32) ctx.fillRect(0, y, 256, 4);
      ctx.strokeStyle = "#5c3a1c";
      ctx.lineWidth = 8;
      ctx.strokeRect(10, 10, 236, 236);
      ctx.beginPath();
      ctx.moveTo(20, 20);
      ctx.lineTo(236, 236);
      ctx.moveTo(236, 20);
      ctx.lineTo(20, 236);
      ctx.stroke();
    }),
    metal: canvasTexture(THREE, (ctx) => {
      ctx.fillStyle = "#6d7580";
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = "rgba(30,34,40,0.4)";
      ctx.strokeRect(8, 8, 240, 240);
      ctx.fillStyle = "#4e555e";
      for (let y = 28; y < 240; y += 36) {
        for (let x = 28; x < 240; x += 36) ctx.fillRect(x, y, 6, 6);
      }
    }),
    concretewall: canvasTexture(THREE, (ctx) => {
      ctx.fillStyle = "#b7bcc2";
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = "rgba(80,86,94,0.55)";
      ctx.lineWidth = 4;
      for (let y = 0; y < 256; y += 48) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(256, y);
        ctx.stroke();
      }
      speckle(ctx, "#6c727a", 90, 0.3);
    }),
    cred: containerTexture(THREE, "#b4332a", "#f2f2f2"),
    cblue: containerTexture(THREE, "#2a5f99", "#f2f2f2"),
    cgreen: containerTexture(THREE, "#2f7a4a", "#f2f2f2"),
    corange: containerTexture(THREE, "#d06a22", "#f6e27a"),
  };
}
