"use strict";

const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const publicDirectory = path.join(__dirname, "public");

app.use(express.static(publicDirectory));

app.get("/", (_request, response) => {
  response.sendFile(path.join(publicDirectory, "index.html"));
});

app.use((_request, response) => {
  response.status(404).send("Không tìm thấy trang hoặc tệp này.");
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Game đang chạy tại cổng ${PORT}`);
});