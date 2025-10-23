// ===============================
// 📦 school-shop-server/server.js
// ===============================

const express = require("express");
const cors = require("cors");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

// ✅ ถ้าใช้ Node < 18 ต้องใช้ node-fetch
let fetch;
try {
  fetch = globalThis.fetch || require("node-fetch");
} catch (e) {
  fetch = require("node-fetch");
}

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

// ✅ ตั้งค่า multer
const storageSlip = multer.diskStorage({
  destination: (req, file, cb) => cb(null, slipDir),
  filename: (req, file, cb) => {
    const uniqueName = Date.now() + "-" + file.originalname;
    cb(null, uniqueName);
  }
});
const uploadSlip = multer({ storage: storageSlip });

// ✅ URL ของ Google Apps Script (ใช้ของคุณเอง)
const GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbyzFc-XmhOQmOeJOOpoR_NygKfPlNgfxpqvT6GeKJYSD7bW46ZCBDTNfBNxnkTgFZ96/exec";

// ✅ ฟังก์ชันส่งข้อมูลไป Google Sheets + Drive
async function sendToGoogleSheets(orderData) {
  try {
    const res = await fetch(GOOGLE_SCRIPT_URL, {
      method: "POST",
      body: JSON.stringify(orderData),
      headers: { "Content-Type": "application/json" }
    });

    const result = await res.text();
    console.log("✅ บันทึกลง Google Sheets/Drive สำเร็จ:", result);
  } catch (err) {
    console.error("❌ ส่งข้อมูลไป Google Sheets/Drive ไม่สำเร็จ:", err.message);
  }
}

// ✅ ฟังก์ชันสร้างข้อมูลตอบกลับ
function buildResponse(shop, req, file) {
  const imageBuffer = fs.readFileSync(file.path);
  const base64Image = imageBuffer.toString("base64");

  const orderData = {
    shop: req.body.shop || shop,
    name: req.body.name,
    room: req.body.room,
    contact: req.body.contact,
    total: req.body.total,
    items: req.body.items,
    filename: file.filename,
    mimeType: file.mimetype,
    image: base64Image
  };

  console.log(`📦 ข้อมูลจาก ${shop}:`, orderData);

  // ✅ ส่งข้อมูล + รูปไป Google Sheets/Drive
  sendToGoogleSheets(orderData);

  // ✅ สร้างเวลาที่อ่านง่าย
  const timestamp = parseInt(file.filename.split("-")[0], 10);
  const date = new Date(timestamp);
  const readableTime = date.toLocaleString("th-TH", { timeZone: "Asia/Bangkok" });

  return {
    message: `✅ เซิร์ฟเวอร์ได้รับออเดอร์ ${shop} และบันทึกสลิปแล้ว!`,
    shop: orderData.shop,
    uploadedAt: readableTime
  };
}

// ===============================
// ✅ เส้นทางแต่ละร้าน
// ===============================
app.post("/shop1/send", uploadSlip.single("slip"), (req, res) => {
  if (!req.file) return res.status(400).json({ message: "❌ ไม่พบไฟล์สลิป" });
  res.json(buildResponse("shop1", req, req.file));
});

app.post("/shop2/send", uploadSlip.single("slip"), (req, res) => {
  if (!req.file) return res.status(400).json({ message: "❌ ไม่พบไฟล์สลิป" });
  res.json(buildResponse("shop2", req, req.file));
});

app.post("/shop3/send", uploadSlip.single("slip"), (req, res) => {
  if (!req.file) return res.status(400).json({ message: "❌ ไม่พบไฟล์สลิป" });
  res.json(buildResponse("shop3", req, req.file));
});

// ===============================
// ✅ รันเซิร์ฟเวอร์
// ===============================
app.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
});
