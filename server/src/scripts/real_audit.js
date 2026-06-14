/**
 * Full Real System Audit Script
 * Connects directly to MongoDB Atlas and counts all collections
 * Also queries real user data for login verification
 */
const mongoose = require("mongoose");
const dns = require("dns");
dns.setServers(["8.8.8.8", "8.8.4.4"]);

// Load the .env file from server directory
const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });

const MONGO_URI = process.env.MONGODB_URI;

if (!MONGO_URI) {
  console.error("MONGODB_URI not found in environment!");
  process.exit(1);
}

console.log("=".repeat(60));
console.log("SMARTATTEND ERP — REAL SYSTEM AUDIT");
console.log("=".repeat(60));
console.log("MongoDB URI (redacted):", MONGO_URI.replace(/\/\/([^:]+):([^@]+)@/, "//$1:***@"));
console.log("Timestamp:", new Date().toISOString());
console.log("");

async function runAudit() {
  console.log("[1] Connecting to MongoDB Atlas...");
  
  await mongoose.connect(MONGO_URI, {
    dbName: "smartattend_erp",
    serverSelectionTimeoutMS: 15000,
    connectTimeoutMS: 15000,
  });

  console.log("✅ Connected to MongoDB Atlas!");
  console.log("   Host:", mongoose.connection.host);
  console.log("   DB:", mongoose.connection.name);
  console.log("");

  // ── Collection Counts ──────────────────────────────────────────────────
  const db = mongoose.connection.db;
  const collections = await db.listCollections().toArray();
  const collectionNames = collections.map(c => c.name).sort();
  
  console.log("[2] Collections in database:", collectionNames.length);
  console.log(collectionNames.join(", "));
  console.log("");

  // Count each key collection
  const countQuery = async (collectionName) => {
    try {
      return await db.collection(collectionName).countDocuments({});
    } catch (e) {
      return `ERROR: ${e.message}`;
    }
  };

  const counts = {
    users: await countQuery("users"),
    students: await countQuery("students"),
    faculties: await countQuery("faculties"),
    departments: await countQuery("departments"),
    schools: await countQuery("schools"),
    courses: await countQuery("courses"),
    courseallocations: await countQuery("courseallocations"),
    timetables: await countQuery("timetables"),
    attendancesessions: await countQuery("attendancesessions"),
    attendancerecords: await countQuery("attendancerecords"),
    enrollments: await countQuery("enrollments"),
    academicterms: await countQuery("academicterms"),
    faceprofiles: await countQuery("faceprofiles"),
    faceenrollments: await countQuery("faceenrollments"),
    geofences: await countQuery("geofences"),
    livenessattempts: await countQuery("livenessattempts"),
    notifications: await countQuery("notifications"),
    odleaves: await countQuery("odleaves"),
    proxyattempts: await countQuery("proxyattempts"),
    programs: await countQuery("programs"),
    parentprofiles: await countQuery("parentprofiles"),
  };

  console.log("[3] REAL DATABASE RECORD COUNTS:");
  console.log("=".repeat(40));
  for (const [k, v] of Object.entries(counts)) {
    const bar = typeof v === "number" ? (v > 0 ? "✅" : "⚠️ ") : "❌";
    console.log(`  ${bar} ${k.padEnd(22)} : ${v}`);
  }
  console.log("");

  // ── Sample Real Users ──────────────────────────────────────────────────
  console.log("[4] REAL USER ACCOUNTS (by role):");
  console.log("=".repeat(40));
  const users = await db.collection("users").find({}, {
    projection: { email: 1, firstName: 1, lastName: 1, role: 1, status: 1, universityId: 1 }
  }).limit(20).toArray();

  const byRole = {};
  for (const u of users) {
    byRole[u.role] = byRole[u.role] || [];
    byRole[u.role].push(u);
  }
  
  for (const [role, list] of Object.entries(byRole)) {
    console.log(`\n  ${role} (${list.length} shown):`);
    list.slice(0, 3).forEach(u => {
      console.log(`    - ${u.email} | ${u.firstName} ${u.lastName} | ${u.status}`);
    });
  }
  console.log("");

  // ── Real Sessions ──────────────────────────────────────────────────────
  console.log("[5] REAL ATTENDANCE SESSIONS:");
  console.log("=".repeat(40));
  const sessions = await db.collection("attendancesessions").find({})
    .sort({ createdAt: -1 })
    .limit(5)
    .toArray();
  
  if (sessions.length === 0) {
    console.log("  ⚠️  No attendance sessions found in database.");
  } else {
    for (const s of sessions) {
      console.log(`  - ${s.status || "?"} | ${s.section || "?"} | ${s.startTime || "?"}-${s.endTime || "?"} | Created: ${s.createdAt ? new Date(s.createdAt).toLocaleDateString() : "?"}`);
    }
  }
  console.log("");

  // ── Real Face Enrollments ──────────────────────────────────────────────
  console.log("[6] FACE RECOGNITION DATA:");
  console.log("=".repeat(40));
  const faces = await db.collection("faceprofiles").find({}).limit(5).toArray();
  const enrollments = await db.collection("faceenrollments").find({}).limit(5).toArray();
  console.log(`  Face Profiles: ${counts.faceprofiles}`);
  console.log(`  Face Enrollments (training images): ${counts.faceenrollments}`);
  if (faces.length > 0) {
    console.log(`  Sample profile: student=${faces[0].student}, descriptors=${faces[0].descriptors?.length || 0}`);
  } else {
    console.log("  ⚠️  No face profiles found — face verification cannot work with real data.");
  }
  console.log("");

  // ── Real Geofences ─────────────────────────────────────────────────────
  console.log("[7] GEOFENCES:");
  console.log("=".repeat(40));
  const geofences = await db.collection("geofences").find({}).limit(5).toArray();
  if (geofences.length === 0) {
    console.log("  ⚠️  No geofences configured — GPS verification cannot work with real data.");
  } else {
    for (const g of geofences) {
      console.log(`  - ${g.name} | lat:${g.center?.coordinates?.[1]} lng:${g.center?.coordinates?.[0]} radius:${g.radiusMeters}m`);
    }
  }
  console.log("");

  // ── Real Academic Terms ────────────────────────────────────────────────
  console.log("[8] ACADEMIC TERMS:");
  console.log("=".repeat(40));
  const terms = await db.collection("academicterms").find({}).limit(5).toArray();
  if (terms.length === 0) {
    console.log("  ⚠️  No academic terms found — session creation requires a term.");
  } else {
    for (const t of terms) {
      console.log(`  - ${t.name} | ${t.status} | ${t.startDate ? new Date(t.startDate).toLocaleDateString() : "?"} to ${t.endDate ? new Date(t.endDate).toLocaleDateString() : "?"}`);
    }
  }
  console.log("");

  // ── Attendance Records sample ──────────────────────────────────────────
  console.log("[9] ATTENDANCE RECORDS:");
  console.log("=".repeat(40));
  const records = await db.collection("attendancerecords").find({})
    .sort({ recordedAt: -1 })
    .limit(5)
    .toArray();
  if (records.length === 0) {
    console.log("  ⚠️  No attendance records found in database.");
  } else {
    for (const r of records) {
      console.log(`  - ${r.status} | student:${r.student} | session:${r.session} | ${r.recordedAt ? new Date(r.recordedAt).toLocaleDateString() : "?"}`);
    }
  }

  await mongoose.disconnect();
  console.log("\n✅ Audit complete. MongoDB Atlas disconnected.");
}

runAudit().catch(err => {
  console.error("\n❌ AUDIT FAILED:", err.message);
  if (err.message.includes("whitelist") || err.message.includes("IP")) {
    console.error("   → IP 122.162.145.25 is not whitelisted in MongoDB Atlas.");
    console.error("   → Go to: atlas.mongodb.com → Network Access → Add IP Address");
  }
  process.exit(1);
});
