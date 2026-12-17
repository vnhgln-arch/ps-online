(() => {
  "use strict";

  const container = document.getElementById("game");
  const status = document.getElementById("status");
  const errorBox = document.getElementById("error");

  function showError(message) {
    if (status) status.textContent = "Không khởi tạo được game.";
    if (errorBox) {
      errorBox.hidden = false;
      errorBox.textContent = message;
    }
    console.error(message);
  }

  if (!container || !status) {
    showError("Thiếu #game hoặc #status trong public/index.html.");
    return;
  }

  try {
    // Xóa canvas cũ khi trình duyệt tải lại script
    container.querySelectorAll("canvas").forEach((canvas) => canvas.remove());

    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-label", "Game phiêu lưu fantasy");
    container.prepend(canvas);

    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Trình duyệt không hỗ trợ Canvas 2D.");

    let width = 0;
    let height = 0;
    let pixelRatio = 1;
    let lastTime = 0;
    let attackTimer = 0;

    const keys = new Set();
    const player = { x: 0, y: 0, moving: false };
    const enemy = { x: 0, y: 0 };

    function resize() {
      const rect = container.getBoundingClientRect();
      width = Math.max(320, rect.width || window.innerWidth);
      height = Math.max(240, rect.height || window.innerHeight);
      pixelRatio = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

      player.x = width * 0.5;
      player.y = height * 0.69;
      enemy.x = width * 0.69;
      enemy.y = height * 0.47;
    }

    function polygon(points, fill, stroke = null, lineWidth = 1) {
      ctx.beginPath();
      ctx.moveTo(points[0][0], points[0][1]);
      for (let i = 1; i < points.length; i++) {
        ctx.lineTo(points[i][0], points[i][1]);
      }
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();

      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = lineWidth;
        ctx.stroke();
      }
    }

    function ellipse(x, y, rx, ry, color) {
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
    }

    function drawBackground(time) {
      const sky = ctx.createLinearGradient(0, 0, 0, height);
      sky.addColorStop(0, "#788d98");
      sky.addColorStop(0.48, "#b0aa91");
      sky.addColorStop(0.49, "#555a4c");
      sky.addColorStop(1, "#272d28");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, width, height);

      // Sương mù ở chân trời
      const fog = ctx.createLinearGradient(0, height * 0.32, 0, height * 0.7);
      fog.addColorStop(0, "rgba(208, 207, 187, 0)");
      fog.addColorStop(1, "rgba(208, 207, 187, 0.26)");
      ctx.fillStyle = fog;
      ctx.fillRect(0, height * 0.3, width, height * 0.45);

      // Đường đất dẫn vào xa
      polygon(
        [
          [width * 0.42, height * 0.43],
          [width * 0.57, height * 0.43],
          [width * 0.86, height],
          [width * 0.12, height]
        ],
        "#68604e"
      );

      // Vệt sáng trên đường
      polygon(
        [
          [width * 0.485, height * 0.46],
          [width * 0.51, height * 0.46],
          [width * 0.58, height],
          [width * 0.43, height]
        ],
        "rgba(176, 157, 121, 0.18)"
      );

      // Cây rừng hai bên đường
      for (let i = 0; i < 18; i++) {
        const z = i / 18;
        const y = height * (0.39 + z * 0.45);
        const spread = 0.31 + z * 0.42;
        const side = i % 2 === 0 ? -1 : 1;
        const x = width * (0.5 + side * spread);
        const scale = 0.25 + z * 1.05;

        drawTree(x, y, scale, i);
      }

      // Hạt bụi nhẹ
      for (let i = 0; i < 24; i++) {
        const x = ((i * 137.5 + time * 0.006) % width);
        const y = height * (0.25 + ((i * 53) % 60) / 100);
        ctx.fillStyle = "rgba(232, 218, 177, 0.22)";
        ctx.fillRect(x, y, 2, 2);
      }
    }

    function drawTree(x, y, scale, variant) {
      const trunkW = 11 * scale;
      const trunkH = 66 * scale;

      // Thân cây
      polygon(
        [
          [x - trunkW, y],
          [x + trunkW, y],
          [x + trunkW * 0.58, y - trunkH],
          [x - trunkW * 0.5, y - trunkH]
        ],
        "#41372e"
      );

      // Tán cây nhiều lớp
      const colors = ["#26382f", "#304236", "#3b4938"];
      for (let layer = 0; layer < 3; layer++) {
        const crownY = y - trunkH - layer * 24 * scale;
        const r = (43 - layer * 5) * scale;
        polygon(
          [
            [x, crownY - 62 * scale],
            [x - r, crownY + 8 * scale],
            [x + r, crownY + 8 * scale]
          ],
          colors[(variant + layer) % colors.length]
        );
      }
    }

    function drawKnight(x, y, scale, time) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);

      const walk = player.moving ? Math.sin(time * 0.012) * 5 : 0;

      // Bóng dưới chân
      ellipse(0, 4, 35, 10, "rgba(0, 0, 0, 0.36)");

      // Áo choàng
      polygon(
        [
          [-17, -88],
          [18, -88],
          [27, -24],
          [5, -10],
          [-29, -25]
        ],
        "#682d2c",
        "#3d2423",
        2
      );

      // Chân và ủng
      polygon(
        [
          [-15, -38],
          [-1, -38],
          [-4 + walk, -5],
          [-20 + walk, -5]
        ],
        "#30383c"
      );
      polygon(
        [
          [4, -38],
          [18, -38],
          [20 - walk, -5],
          [5 - walk, -5]
        ],
        "#252c31"
      );
      polygon([[-24 + walk, -7], [-3 + walk, -7], [-1, 0], [-27, 0]], "#322a25");
      polygon([[4 - walk, -7], [24 - walk, -7], [28, 0], [3, 0]], "#322a25");

      // Thân giáp
      polygon(
        [
          [-25, -109],
          [25, -109],
          [31, -55],
          [18, -37],
          [-18, -37],
          [-31, -55]
        ],
        "#69747a",
        "#283136",
        3
      );

      // Mảng giáp trước
      polygon(
        [
          [-17, -101],
          [17, -101],
          [21, -61],
          [0, -52],
          [-21, -61]
        ],
        "#879096",
        "#41494d",
        2
      );
      polygon([[-3, -100], [3, -100], [3, -57], [-3, -57]], "#a8884b");

      // Vai
      ellipse(-29, -103, 14, 13, "#505b60");
      ellipse(29, -103, 14, 13, "#505b60");

      // Tay
      ctx.save();
      ctx.translate(-33, -82);
      ctx.rotate(-0.17);
      polygon([[-8, -5], [8, -5], [10, 30], [-7, 30]], "#58646a", "#30383c", 2);
      ctx.restore();

      ctx.save();
      ctx.translate(32, -82);
      ctx.rotate(0.18);
      polygon([[-8, -5], [8, -5], [10, 30], [-7, 30]], "#58646a", "#30383c", 2);
      ctx.restore();

      // Đầu
      ellipse(0, -128, 18, 22, "#b58b71");

      // Mũ giáp
      polygon(
        [
          [-21, -132],
          [-17, -151],
          [0, -161],
          [17, -151],
          [22, -132],
          [12, -127],
          [-12, -127]
        ],
        "#68747a",
        "#30393e",
        3
      );
      polygon([[-17, -133], [17, -133], [11, -126], [-11, -126]], "#252d31");
      polygon([[-2, -151], [2, -151], [2, -130], [-2, -130]], "#b18c4f");

      // Khiên bên trái
      polygon(
        [
          [-48, -102],
          [-25, -111],
          [-21, -78],
          [-35, -61],
          [-50, -79]
        ],
        "#343e43",
        "#b08b4e",
        3
      );
      polygon([[-40, -99], [-30, -103], [-29, -82], [-36, -74]], "#722d2b");

      // Kiếm bên phải
      ctx.save();
      ctx.translate(42, -72);
      ctx.rotate(-0.22 + (attackTimer > 0 ? -0.9 : 0));
      polygon([[-3, -47], [3, -47], [4, 14], [-4, 14]], "#c7c9c4", "#727977", 1);
      polygon([[-13, 9], [13, 9], [12, 14], [-12, 14]], "#b08b4e");
      polygon([[-3, 13], [3, 13], [3, 31], [-3, 31]], "#47362d");
      ctx.restore();

      ctx.restore();
    }

    function drawEnemy(x, y, scale, time) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);

      const sway = Math.sin(time * 0.002) * 2;

      ellipse(0, 3, 37, 9, "rgba(0, 0, 0, 0.34)");

      // Chân
      polygon([[-18, -42], [-2, -42], [-7, -2], [-24, -2]], "#393333");
      polygon([[4, -42], [20, -42], [25, -2], [8, -2]], "#393333");

      // Thân quái
      polygon(
        [
          [-29, -103],
          [27, -103],
          [36, -52],
          [18, -34],
          [-18, -34],
          [-36, -54]
        ],
        "#56463e",
        "#302a28",
        3
      );

      // Giáp vai
      ellipse(-31, -94, 15, 13, "#51434a");
      ellipse(31, -94, 15, 13, "#51434a");

      // Đầu
      ellipse(sway, -125, 24, 25, "#625047");

      // Sừng
      polygon([[-20, -143], [-32, -174], [-9, -150]], "#b39b78");
      polygon([[12, -150], [32, -175], [22, -139]], "#b39b78");

      // Mắt phát sáng
      ellipse(-9 + sway, -128, 4.5, 3.5, "#ff593d");
      ellipse(9 + sway, -128, 4.5, 3.5, "#ff593d");

      // Chùy
      ctx.save();
      ctx.translate(40, -64);
      ctx.rotate(0.22 + Math.sin(time * 0.002) * 0.05);
      polygon([[-4, -30], [4, -30], [5, 16], [-5, 16]], "#49372b");
      ellipse(0, -39, 12, 14, "#a2947a");
      ctx.restore();

      ctx.restore();
    }

    function drawHealthBar() {
      const barWidth = 170;
      const x = width - barWidth - 22;
      const y = 22;

      ctx.fillStyle = "rgba(15, 17, 16, 0.76)";
      ctx.fillRect(x - 10, y - 10, barWidth + 20, 42);

      ctx.fillStyle = "#3b2523";
      ctx.fillRect(x, y, barWidth, 10);

      ctx.fillStyle = "#a84235";
      ctx.fillRect(x, y, barWidth * 0.82, 10);

      ctx.strokeStyle = "rgba(226, 202, 151, 0.75)";
      ctx.lineWidth = 1;
      ctx.strokeRect(x, y, barWidth, 10);

      ctx.fillStyle = "#eee3ce";
      ctx.font = "12px Arial";
      ctx.textAlign = "right";
      ctx.fillText("HIỆP SĨ  •  HP", x + barWidth, y + 27);
      ctx.textAlign = "left";
    }

    function render(time) {
      const dt = Math.min((time - lastTime) / 1000 || 0, 0.05);
      lastTime = time;

      const speed = 220 * dt;
      player.moving = false;

      if (keys.has("w") || keys.has("arrowup")) {
        player.y -= speed;
        player.moving = true;
      }
      if (keys.has("s") || keys.has("arrowdown")) {
        player.y += speed;
        player.moving = true;
      }
      if (keys.has("a") || keys.has("arrowleft")) {
        player.x -= speed;
        player.moving = true;
      }
      if (keys.has("d") || keys.has("arrowright")) {
        player.x += speed;
        player.moving = true;
      }

      player.x = Math.max(45, Math.min(width - 45, player.x));
      player.y = Math.max(height * 0.48, Math.min(height * 0.89, player.y));
      attackTimer = Math.max(0, attackTimer - dt);

      drawBackground(time);

      // Vẽ quái phía sau người chơi
      drawEnemy(enemy.x, enemy.y, Math.max(0.72, height / 850), time);

      // Nhân vật lớn hơn khi ở gần camera
      const playerScale = Math.max(0.82, Math.min(1.32, height / 690));
      drawKnight(player.x, player.y, playerScale, time);

      drawHealthBar();

      requestAnimationFrame(render);
    }

    window.addEventListener("keydown", (event) => {
      const key = event.key.toLowerCase();
      if (
        ["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)
      ) {
        event.preventDefault();
      }

      keys.add(key);
      if (key === " " && attackTimer <= 0) attackTimer = 0.35;
    });

    window.addEventListener("keyup", (event) => {
      keys.delete(event.key.toLowerCase());
    });

    window.addEventListener("blur", () => keys.clear());
    window.addEventListener("resize", resize);

    resize();
    status.textContent = "Game đã sẵn sàng — WASD để di chuyển, Space để tấn công.";
    requestAnimationFrame(render);
  } catch (error) {
    showError(`Lỗi khởi tạo: ${error.message}`);
  }
})();
