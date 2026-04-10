const express = require("express");
const router = express.Router();
const db = require("../db");

// Haversine formula — calculates distance in km between two lat/lng points
function getDistance(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// POST /addSchool
router.post("/addSchool", async (req, res) => {
  const { name, address, latitude, longitude } = req.body;

  // Validation
  if (!name || typeof name !== "string" || name.trim() === "") {
    return res
      .status(400)
      .json({ error: "name is required and must be a non-empty string" });
  }
  if (!address || typeof address !== "string" || address.trim() === "") {
    return res
      .status(400)
      .json({ error: "address is required and must be a non-empty string" });
  }
  if (
    latitude === undefined ||
    isNaN(parseFloat(latitude)) ||
    parseFloat(latitude) < -90 ||
    parseFloat(latitude) > 90
  ) {
    return res
      .status(400)
      .json({
        error: "latitude is required and must be a number between -90 and 90",
      });
  }
  if (
    longitude === undefined ||
    isNaN(parseFloat(longitude)) ||
    parseFloat(longitude) < -180 ||
    parseFloat(longitude) > 180
  ) {
    return res
      .status(400)
      .json({
        error:
          "longitude is required and must be a number between -180 and 180",
      });
  }

  try {
    const [result] = await db.execute(
      "INSERT INTO schools (name, address, latitude, longitude) VALUES (?, ?, ?, ?)",
      [
        name.trim(),
        address.trim(),
        parseFloat(latitude),
        parseFloat(longitude),
      ],
    );
    res
      .status(201)
      .json({ message: "School added successfully", id: result.insertId });
  } catch (err) {
    res.status(500).json({ error: "Database error", details: err.message });
  }
});

// GET /listSchools?latitude=xx&longitude=yy
router.get("/listSchools", async (req, res) => {
  const { latitude, longitude } = req.query;

  if (
    latitude === undefined ||
    isNaN(parseFloat(latitude)) ||
    parseFloat(latitude) < -90 ||
    parseFloat(latitude) > 90
  ) {
    return res
      .status(400)
      .json({
        error:
          "latitude query param is required and must be between -90 and 90",
      });
  }
  if (
    longitude === undefined ||
    isNaN(parseFloat(longitude)) ||
    parseFloat(longitude) < -180 ||
    parseFloat(longitude) > 180
  ) {
    return res
      .status(400)
      .json({
        error:
          "longitude query param is required and must be between -180 and 180",
      });
  }

  const userLat = parseFloat(latitude);
  const userLon = parseFloat(longitude);

  try {
    const [schools] = await db.execute("SELECT * FROM schools");
    const sorted = schools
      .map((school) => ({
        ...school,
        distance_km: parseFloat(
          getDistance(
            userLat,
            userLon,
            school.latitude,
            school.longitude,
          ).toFixed(2),
        ),
      }))
      .sort((a, b) => a.distance_km - b.distance_km);

    res.status(200).json({ schools: sorted });
  } catch (err) {
    res.status(500).json({ error: "Database error", details: err.message });
  }
});

module.exports = router;
