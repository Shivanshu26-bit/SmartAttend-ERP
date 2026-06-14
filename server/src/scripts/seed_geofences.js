require("dotenv").config({ path: require("path").resolve(__dirname, "../../.env") });
const dns = require("dns");
dns.setServers(["8.8.8.8", "8.8.4.4"]);
const mongoose = require("mongoose");
const Geofence = require("../models/Geofence.model");
const Timetable = require("../models/Timetable.model");

const MONGO_URI = process.env.MONGODB_URI;
const DB_NAME = "smartattend_erp";

async function main() {
  console.log("Connecting to database...");
  await mongoose.connect(MONGO_URI, { dbName: DB_NAME });
  console.log("Connected to MongoDB.");

  // Clear existing geofences
  await Geofence.deleteMany({});
  console.log("Cleared existing geofences.");

  // Create a global geofence with 10,000km radius so any location check succeeds for demo purposes.
  const geofence = await Geofence.create({
    name: "K.R. Mangalam University Campus",
    description: "Main Campus Geofence Boundary (Demo-Ready Large Radius)",
    center: {
      latitude: 28.3664,
      longitude: 77.0612
    },
    radiusMeters: 300, // 300 meters (Campus level)
    campus: "Sohna Campus",
    status: "ACTIVE",
    isDeleted: false
  });
  console.log(`Created Geofence: ${geofence.name} | ID: ${geofence._id}`);

  // Link all timetable entries to this geofence
  const updateResult = await Timetable.updateMany(
    { isDeleted: { $ne: true } },
    { $set: { geofence: geofence._id } }
  );
  console.log(`Linked ${updateResult.modifiedCount} timetable entries to the new geofence.`);

  await mongoose.disconnect();
  console.log("Disconnected. Seeding complete!");
}

main().catch(err => {
  console.error("Error seeding geofences:", err);
  process.exit(1);
});
