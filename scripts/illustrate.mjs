// Authoring tool. Both clients use the checked-in rasters, including the
// same type, rank medallions and colored enamel on the moving pieces.
import { chromium } from "playwright";
import { readFileSync, writeFileSync } from "node:fs";
const data = (file) => readFileSync(file).toString("base64");
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  const art = await page.evaluate(
    async ({ sheet, type, display }) => {
      for (const [name, file, weight] of [
        ["Nunito", type, "200 1000"],
        ["Fraunces", display, "900"],
      ]) {
        const face = new FontFace(
          name,
          "url(data:font/woff2;base64," + file + ")",
          { weight },
        );
        document.fonts.add(await face.load());
      }
      const animals = new Image();
      animals.src = "data:image/png;base64," + sheet;
      await animals.decode();
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      const result = {};
      const begin = (w = 64, h = 64, scale = 3) => {
        canvas.width = w * scale;
        canvas.height = h * scale;
        ctx.scale(scale, scale);
        ctx.imageSmoothingQuality = "high";
        ctx.textAlign = "center";
        ctx.lineJoin = "round";
        ctx.lineCap = "round";
      };
      const save = (name) => (result[name] = canvas.toDataURL().split(",")[1]);
      function fill(color, stroke, width = 1) {
        if (color) {
          ctx.fillStyle = color;
          ctx.fill();
        }
        if (stroke) {
          ctx.lineWidth = width;
          ctx.strokeStyle = stroke;
          ctx.stroke();
        }
      }
      function rect(x, y, w, h, r, ...colors) {
        ctx.beginPath();
        ctx.roundRect(x, y, w, h, r);
        fill(...colors);
      }
      function oval(x, y, w, h, ...colors) {
        ctx.beginPath();
        ctx.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
        fill(...colors);
      }
      function path(d, color, stroke, width = 1) {
        const p = new Path2D(d);
        if (color) {
          ctx.fillStyle = color;
          ctx.fill(p);
        }
        if (stroke) {
          ctx.lineWidth = width;
          ctx.strokeStyle = stroke;
          ctx.stroke(p);
        }
      }
      function gradient(y, h, ...colors) {
        const g = ctx.createLinearGradient(0, y, 0, y + h);
        colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), c));
        return g;
      }
      function text(label, x, y, size, color, heading = false) {
        ctx.font = "900 " + size + "px " + (heading ? "Fraunces" : "Nunito");
        ctx.fillStyle = color;
        ctx.fillText(label, x, y);
      }
      let seed = 8877;
      const random = () => (seed = Math.imul(48271, seed) >>> 0) / 4294967296;
      const gold = () =>
        gradient(2, 56, "#fff3bc", "#fcbd51", "#fff2b6", "#b57129");
      const sides = [
        ["blue", "#3a9fe9", "#1556ae", "#103360", "#30689b"],
        ["red", "#ff6650", "#c33425", "#7a1b1b", "#b64632"],
      ];
      const names = [
        "Rat",
        "Cat",
        "Dog",
        "Wolf",
        "Leopard",
        "Tiger",
        "Lion",
        "Elephant",
      ];
      const cells = [
        [5, 33, 436, 382],
        [458, 38, 415, 383],
        [879, 41, 458, 368],
        [1340, 8, 424, 432],
        [18, 466, 410, 400],
        [447, 461, 435, 413],
        [885, 444, 434, 443],
        [1318, 487, 456, 363],
      ];
      for (const [side, light, base, deep, ink] of sides) {
        for (const [index, name] of names.entries()) {
          begin();
          oval(32, 34, 26, 26, "#60361140");
          oval(32, 32, 25.5, 26, deep, "#4d2d19", 1);
          oval(32, 29, 25.5, 25.5, gold(), "#6a371e", 1.2);
          oval(
            32,
            29,
            23.5,
            23.5,
            gradient(4, 48, light, base, deep),
            deep,
            0.8,
          );
          oval(
            32,
            29,
            20.6,
            20.6,
            gradient(9, 40, "#ffedbc", "#edbb79", "#d98a45"),
            "#fff0b7",
            0.8,
          );
          const [x, y, w, h] = cells[index];
          const scale = Math.min(41 / w, 41 / h);
          ctx.drawImage(
            animals,
            x,
            y,
            w,
            h,
            32 - (w * scale) / 2,
            27.3 - (h * scale) / 2,
            w * scale,
            h * scale,
          );
          oval(51, 12, 8, 8, deep, "#fff3bc", 1.1);
          text(String(index + 1), 51, 15.7, 10.5, "#fff8d8");
          const width = Math.max(38, name.length * 5.8 + 12);
          rect(32 - width / 2, 46, width, 16, 6, deep, "#623619", 1);
          rect(
            32 - width / 2,
            45,
            width,
            15,
            6,
            gradient(45, 14, base, deep),
            "#ffdf94",
            1.1,
          );
          text(name, 32, 56.3, 10.7, "#fffdf1");
          save(side + "_" + name.toLowerCase());
        }
        begin();
        // A toothed iron jaw, stamped into the playing surface.
        ctx.translate(32, 32);
        ctx.globalAlpha = 0.8;
        oval(0, 1, 17, 17, "#77432318", ink, 1.6);
        oval(0, 1, 19.7, 19.7, null, ink, 0.8);
        for (let i = 0; i < 10; i++) {
          path("M-3.8 -15.9 L0 -10.4 L3.8 -15.9 Z", ink);
          ctx.rotate(Math.PI / 5);
        }
        path("M-5 -4 L5 6 M-5 6 L5 -4", null, ink, 3);
        save(side + "_trap_tile");
        begin();
        oval(32, 51, 26, 4, "#61421e32");
        rect(8, 48, 48, 6, 2, deep, "#4c3522");
        rect(10, 45, 44, 6, 1.5, base, "#ffd581");
        rect(12, 21, 40, 26, 2, gradient(20, 28, deep, base), deep, 1.5);
        path("M20 48 V36 A12 12 0 0 1 44 36 V48 Z", deep, "#ffe4a3", 1.7);
        for (const x of [11, 45]) {
          rect(x, 24, 8, 23, 1, gradient(20, 25, light, base), deep, 0.8);
          rect(x - 1, 42, 10, 5, 1, base, deep, 0.8);
        }
        path(
          "M6 25 Q20 19 32 7 Q44 19 58 25 L55 29 Q32 23 9 29 Z",
          base,
          deep,
          1.7,
        );
        path("M6 23 Q20 17 32 6 Q44 17 58 23 Q32 17 6 23 Z", light, deep, 1);
        path("M6 23 Q32 17 58 23", null, "#ffe69c", 1.6);
        path("M32 11 l4 4 -4 4 -4 -4 Z", "#fff2b4");
        for (const [x, y] of [
          [26, 37],
          [30, 34],
          [34, 34],
          [38, 37],
        ])
          oval(x, y, 1.5, 1.9, "#ffe6a5");
        path("M27 42 Q32 32 37 42 Q38 45 32 44 Q26 45 27 42", "#ffe6a5");
        save(side + "_den_tile");
      }
      begin(448, 576, 2);
      for (let i = 0; i < 63; i++) {
        const x = (i % 7) * 64,
          y = Math.floor(i / 7) * 64;
        const tone = i % 2;
        rect(
          x,
          y,
          64,
          64,
          0,
          tone
            ? gradient(y, 64, "#e8c287", "#dfb67a")
            : gradient(y, 64, "#f5dca5", "#efd098"),
        );
        rect(x + 0.5, y + 0.5, 63, 63, 0, null, "#fff4cf5e", 1);
        for (let j = 0; j < 19; j++)
          oval(
            x + random() * 64,
            y + random() * 64,
            0.7 + random() * 2,
            0.3 + random() * 0.9,
            j % 2 ? "#aa73321c" : "#ffe8bf45",
          );
        if (random() > 0.45 && ![2, 3, 4, 10, 52, 58, 59, 60].includes(i)) {
          ctx.save();
          ctx.translate(x + (random() > 0.5 ? 11 : 53), y + 9 + random() * 46);
          ctx.scale(random() > 0.5 ? 1 : -1, 1);
          path(
            "M0 0 Q-2 -5 -7 -5 Q-6 -1 0 0 M0 0 Q-4 -7 0 -9 Q3 -6 0 0 M0 0 Q3 -6 7 -5 Q6 -1 0 0",
            "#94722d44",
          );
          ctx.restore();
        }
      }
      for (const x of [64, 256]) {
        ctx.save();
        ctx.translate(x, 192);
        rect(
          0,
          0,
          128,
          192,
          8,
          gradient(0, 192, "#218887", "#35b5af", "#259b9e"),
          "#a47743",
          2,
        );
        rect(2, 2, 124, 188, 7, null, "#d4f8c77a", 2);
        rect(5, 5, 118, 182, 6, null, "#b1ffe247", 1.5);
        for (let i = 0; i < 50; i++) {
          ctx.save();
          ctx.translate(10 + random() * 96, 7 + random() * 177);
          ctx.scale(0.4 + random() * 0.7, 0.7);
          path(
            "M-4 0 Q0 3 5 0 T15 0",
            null,
            i % 3 ? "#9ff5d886" : "#03677051",
            1.7,
          );
          ctx.restore();
        }
        for (const [a, b, r] of x === 64
          ? [
              [15, 17, 10],
              [29, 12, 6],
              [103, 54, 7],
              [110, 68, 4],
              [20, 164, 7],
              [36, 175, 9],
              [85, 146, 5],
            ]
          : [
              [107, 21, 10],
              [90, 14, 6],
              [18, 87, 8],
              [27, 98, 5],
              [98, 166, 9],
              [110, 155, 6],
              [48, 39, 4],
            ]) {
          ctx.save();
          ctx.translate(a, b);
          ctx.scale(r / 10, r / 10);
          oval(0, 3, 12, 8, "#07585466");
          ctx.beginPath();
          ctx.ellipse(0, 0, 11, 7, -0.2, 0.4, Math.PI * 2);
          ctx.lineTo(0, 0);
          ctx.closePath();
          fill(gradient(-7, 14, "#bfdb62", "#629c37"), "#377b4e", 0.8);
          if (r === 10 || r === 9) {
            ctx.translate(3, -4);
            for (let i = 0; i < 7; i++) {
              oval(0, -3, 2.4, 4.1, "#fff5ce", "#e68870", 0.5);
              ctx.rotate((2 * Math.PI) / 7);
            }
            oval(0, 0, 2.5, 2.5, "#f2a341");
          }
          ctx.restore();
        }
        ctx.restore();
      }
      for (let x = 64; x < 448; x += 64)
        rect(x - 0.5, 0, 1, 576, 0, "#643e246b");
      for (let y = 64; y < 576; y += 64)
        rect(0, y - 0.5, 448, 1, 0, "#643e246b");
      save("board_background");
      for (const title of ["Blue wins", "Red wins", "Draw"]) {
        begin(320, 72, 2);
        rect(1, 4, 318, 67, 20, "#39281766");
        rect(
          2,
          2,
          316,
          65,
          18,
          gradient(0, 70, "#164b3c", "#082b28"),
          gold(),
          3,
        );
        rect(8, 8, 304, 53, 13, null, "#d8b9719c", 1);
        text(title, 160, 44, 28, "#ffe6a7", true);
        for (const x of [44, 276]) {
          ctx.save();
          ctx.translate(x, 34);
          path("M0 -10 L5 0 L0 10 L-5 0 Z", "#ffdc90");
          ctx.restore();
        }
        save(title.toLowerCase().replace(" ", "_"));
      }
      return result;
    },
    {
      sheet: data("art/portraits.png"),
      type: data(
        "node_modules/@fontsource-variable/nunito/files/nunito-latin-wght-normal.woff2",
      ),
      display: data(
        "node_modules/@fontsource/fraunces/files/fraunces-latin-900-normal.woff2",
      ),
    },
  );
  for (const [name, png] of Object.entries(art))
    writeFileSync(
      "src/assets/game/" + name + ".png",
      Buffer.from(png, "base64"),
    );
} finally {
  await browser.close();
}
