/**
 * SmartAttend ERP — Full Real Data Verification Suite
 * Run this AFTER MongoDB Atlas IP is whitelisted.
 * 
 * Usage: cd server && node src/scripts/full_verify.js
 */

require("dotenv").config({ path: require("path").resolve(__dirname, "../../.env") });
const dns = require("dns");
dns.setServers(["8.8.8.8", "8.8.4.4"]);
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const MONGO_URI = process.env.MONGODB_URI;
const DB_NAME = "smartattend_erp";

const sep = (title) => {
  console.log("\n" + "=".repeat(60));
  console.log(`  ${title}`);
  console.log("=".repeat(60));
};

const q = async (col, filter = {}) => {
  try {
    return await mongoose.connection.db.collection(col).countDocuments(filter);
  } catch (e) {
    return `ERROR: ${e.message}`;
  }
};

const sample = async (col, n = 3, proj = {}) => {
  try {
    return await mongoose.connection.db.collection(col)
      .find({}, { projection: proj }).limit(n).toArray();
  } catch (e) {
    return [];
  }
};

async function run() {
  sep("STEP 1 — Atlas Connectivity");
  console.log("Connecting to:", MONGO_URI.replace(/\/\/([^:]+):([^@]+)@/, "//$1:***@"));

  await mongoose.connect(MONGO_URI, {
    dbName: DB_NAME,
    serverSelectionTimeoutMS: 20000,
    connectTimeoutMS: 20000,
  });

  console.log("✅ STATUS: CONNECTED");
  console.log("   Host:", mongoose.connection.host);
  console.log("   DB:  ", mongoose.connection.name);

  // ── Step 2: Collection inventory ─────────────────────────────────────────
  sep("STEP 2 — Collection Inventory");
  const db = mongoose.connection.db;
  const colls = await db.listCollections().toArray();
  const names = colls.map(c => c.name).sort();
  console.log(`Total collections: ${names.length}`);
  console.log(names.join(", "));

  // ── Step 3: Record Counts ────────────────────────────────────────────────
  sep("STEP 3 — Record Counts");
  const TARGET_COLLECTIONS = [
    "users", "students", "faculties", "departments", "schools",
    "courses", "courseallocations", "timetables",
    "attendancesessions", "attendancerecords",
    "enrollments", "academicterms",
    "faceprofiles", "faceenrollments", "geofences",
    "notifications", "odleaves", "proxyattempts",
    "programs", "parentprofiles", "livenessattempts"
  ];

  const counts = {};
  for (const col of TARGET_COLLECTIONS) {
    counts[col] = await q(col);
  }

  for (const [k, v] of Object.entries(counts)) {
    const icon = typeof v === "number" ? (v > 0 ? "✅" : "⚠️ ") : "❌";
    console.log(`  ${icon} ${k.padEnd(22)}: ${v}`);
  }

  // ── Step 4: Real User Accounts ───────────────────────────────────────────
  sep("STEP 4 — Real User Accounts");
  const users = await sample("users", 20, { email: 1, firstName: 1, lastName: 1, role: 1, status: 1 });
  const byRole = {};
  for (const u of users) {
    byRole[u.role] = byRole[u.role] || [];
    byRole[u.role].push(u);
  }
  for (const [role, list] of Object.entries(byRole)) {
    console.log(`\n  ${role}:`);
    list.forEach(u => console.log(`    ${u.email} — ${u.firstName} ${u.lastName} [${u.status}]`));
  }

  // ── Step 5: Real Password Test ───────────────────────────────────────────
  sep("STEP 5 — Real Password Verification");
  const TEST_CREDENTIALS = [
    { email: "admin@smartattend.edu",      password: "Admin@123456" },
    { email: "faculty1@smartattend.edu",   password: "Faculty@123456" },
    { email: "student1@smartattend.edu",   password: "Student@123456" },
    { email: "parent@smartattend.edu",     password: "Parent@123456" },
  ];

  for (const cred of TEST_CREDENTIALS) {
    try {
      const user = await db.collection("users").findOne(
        { email: cred.email.toLowerCase() },
        { projection: { passwordHash: 1, role: 1, status: 1 } }
      );
      if (!user) {
        console.log(`  ❌ ${cred.email} — NOT FOUND in database`);
        continue;
      }
      const hashField = user.passwordHash || user.password;
      if (!hashField) {
        console.log(`  ⚠️  ${cred.email} — Found but no password hash stored`);
        continue;
      }
      const match = await bcrypt.compare(cred.password, hashField);
      if (match) {
        console.log(`  ✅ ${cred.email} — Password MATCHES [${user.role}/${user.status}]`);
      } else {
        console.log(`  ❌ ${cred.email} — Password WRONG (found user, hash mismatch) [${user.role}]`);
      }
    } catch (e) {
      console.log(`  ❌ ${cred.email} — ERROR: ${e.message}`);
    }
  }

  // ── Step 6: Smart Attendance Readiness ───────────────────────────────────
  sep("STEP 6 — Smart Attendance Readiness Check");

  // Face profiles
  const faceCount = counts.faceprofiles;
  if (typeof faceCount === "number" && faceCount > 0) {
    const fp = await sample("faceprofiles", 1);
    const descriptorLen = fp[0]?.descriptors?.[0]?.length || fp[0]?.descriptor?.length || 0;
    console.log(`  ✅ Face Profiles: ${faceCount} enrolled (descriptor length: ${descriptorLen})`);
  } else {
    console.log(`  ❌ Face Profiles: ${faceCount} — no enrolled faces; face verification will fail`);
  }

  // Geofences
  const geoCount = counts.geofences;
  if (typeof geoCount === "number" && geoCount > 0) {
    const geos = await sample("geofences", 3, { name: 1, radiusMeters: 1, center: 1 });
    geos.forEach(g => console.log(`  ✅ Geofence: "${g.name}" — radius ${g.radiusMeters}m`));
  } else {
    console.log(`  ❌ Geofences: ${geoCount} — no campus geofence; GPS verification will fail`);
  }

  // Academic terms
  const termCount = counts.academicterms;
  const activeTerm = await db.collection("academicterms").findOne({ status: "ACTIVE" });
  if (activeTerm) {
    console.log(`  ✅ Active Academic Term: "${activeTerm.name}" (${activeTerm.status})`);
  } else {
    console.log(`  ❌ Active Academic Term: none — session creation requires an active term`);
  }

  // Open sessions
  const openSessions = await q("attendancesessions", { status: "OPEN" });
  const allSessions = counts.attendancesessions;
  console.log(`  ${openSessions > 0 ? "✅" : "⚠️ "} Attendance Sessions: ${allSessions} total, ${openSessions} currently OPEN`);

  // Attendance records
  const recCount = counts.attendancerecords;
  console.log(`  ${recCount > 0 ? "✅" : "⚠️ "} Attendance Records: ${recCount}`);

  // Enrollments
  const enrCount = counts.enrollments;
  console.log(`  ${enrCount > 0 ? "✅" : "⚠️ "} Course Enrollments: ${enrCount}`);

  // Timetable
  const ttCount = counts.timetables;
  console.log(`  ${ttCount > 0 ? "✅" : "⚠️ "} Timetable Entries: ${ttCount}`);

  // ── Step 7: Sessions & Records Sample ────────────────────────────────────
  sep("STEP 7 — Recent Sessions & Attendance Records");
  const recentSessions = await sample("attendancesessions", 5, { status: 1, section: 1, startTime: 1, endTime: 1, createdAt: 1 });
  if (recentSessions.length === 0) {
    console.log("  ⚠️  No attendance sessions in database");
  } else {
    recentSessions.forEach(s => console.log(`  Session: ${s.status} | Section ${s.section} | ${s.startTime}-${s.endTime} | ${s.createdAt?.toLocaleDateString?.() || "?"}`));
  }

  const recentRecords = await db.collection("attendancerecords")
    .find({}, { projection: { status: 1, recordedAt: 1 } })
    .sort({ recordedAt: -1 }).limit(5).toArray();
  if (recentRecords.length === 0) {
    console.log("  ⚠️  No attendance records in database");
  } else {
    recentRecords.forEach(r => console.log(`  Record: ${r.status} | ${r.recordedAt?.toLocaleDateString?.() || "?"}`));
  }

  // ── Summary ──────────────────────────────────────────────────────────────
  sep("SUMMARY");
  const hasUsers     = typeof counts.users === "number" && counts.users > 0;
  const hasFace      = typeof counts.faceprofiles === "number" && counts.faceprofiles > 0;
  const hasGeo       = typeof counts.geofences === "number" && counts.geofences > 0;
  const hasTerm      = !!activeTerm;
  const hasCourses   = typeof counts.courses === "number" && counts.courses > 0;
  const hasTimetable = typeof counts.timetables === "number" && counts.timetables > 0;

  console.log(`\n  Atlas Connected:          ✅ YES`);
  console.log(`  Demo Mode Active:         ${hasUsers ? "❌ NO (real data flows)" : "✅ Still active (no real users)"}`);
  console.log(`  Users in DB:              ${hasUsers ? "✅" : "❌"} ${counts.users}`);
  console.log(`  Face Enrollment Ready:    ${hasFace ? "✅" : "❌"} ${counts.faceprofiles} profiles`);
  console.log(`  GPS Geofence Ready:       ${hasGeo ? "✅" : "❌"} ${counts.geofences} geofences`);
  console.log(`  Active Academic Term:     ${hasTerm ? "✅" : "❌"} ${hasTerm ? activeTerm.name : "NONE"}`);
  console.log(`  Courses Available:        ${hasCourses ? "✅" : "❌"} ${counts.courses}`);
  console.log(`  Timetable Populated:      ${hasTimetable ? "✅" : "❌"} ${counts.timetables} entries`);
  console.log("");

  const fullReady = hasUsers && hasFace && hasGeo && hasTerm && hasCourses;
  if (fullReady) {
    console.log("  🟢 SYSTEM READY: Real Smart Attendance can operate end-to-end.");
  } else {
    console.log("  🔴 SYSTEM NOT READY: Missing required data for full real-mode operation.");
    if (!hasUsers)  console.log("     → Run: node src/database/seeders/seedAdmin.js");
    if (!hasTerm)   console.log("     → Run: node src/database/seeders/seedAcademicHierarchy.js");
    if (!hasCourses) console.log("     → Run: node src/database/seeders/seedAcademicData.js");
    if (!hasFace)   console.log("     → Students must enroll face via the Mark Attendance page");
    if (!hasGeo)    console.log("     → Admin must create a campus geofence via the admin panel");
  }

  await mongoose.disconnect();
  console.log("\n✅ Verification complete. Disconnected from Atlas.");
}

run().catch(err => {
  console.error("\n❌ VERIFICATION FAILED:", err.message);
  if (err.message.includes("whitelist") || err.message.includes("IP")) {
    console.error("\n  ⛔ ATLAS IP NOT WHITELISTED");
    console.error("  Current IP: 122.162.145.25");
    console.error("  Fix: https://cloud.mongodb.com → Network Access → Add IP Address");
  } else if (err.message.includes("authentication")) {
    console.error("  → Wrong MongoDB credentials in .env MONGODB_URI");
  }
  process.exit(1);
});
