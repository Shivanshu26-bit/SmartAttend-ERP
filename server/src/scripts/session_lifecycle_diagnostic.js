const http = require("http");

const req = (method, path, body, token) => new Promise((resolve, reject) => {
  const data = body ? JSON.stringify(body) : null;
  const headers = {
    "Content-Type": "application/json",
    ...(token ? { "Authorization": `Bearer ${token}` } : {})
  };
  const options = {
    hostname: "localhost",
    port: 5000,
    path: `/api/v1${path}`,
    method,
    headers: { ...headers, ...(data ? { "Content-Length": Buffer.byteLength(data) } : {}) }
  };
  const r = http.request(options, (res) => {
    let raw = "";
    res.on("data", c => raw += c);
    res.on("end", () => {
      try { resolve({ status: res.statusCode, body: JSON.parse(raw) }); }
      catch (e) { resolve({ status: res.statusCode, body: raw }); }
    });
  });
  r.on("error", reject);
  if (data) r.write(data);
  r.end();
});

async function run() {
  console.log("=== 1. Log in Users ===");
  const studentLogin = await req("POST", "/auth/login", { email: "student1@smartattend.edu", password: "Student@123456" });
  const studentToken = studentLogin.body.data?.token || studentLogin.body.data?.accessToken;
  const studentProfile = studentLogin.body.data?.user?.studentProfile;
  
  const facultyLogin = await req("POST", "/auth/login", { email: "faculty1@smartattend.edu", password: "Faculty@123456" });
  const facultyToken = facultyLogin.body.data?.token || facultyLogin.body.data?.accessToken;
  const facultyProfile = facultyLogin.body.data?.user?.facultyProfile;

  console.log("Student Profile ID:", studentProfile?._id || studentProfile);
  console.log("Faculty Profile ID:", facultyProfile?._id || facultyProfile);

  console.log("\n=== 2. Task 1: Verify GET /api/v1/sessions?status=OPEN ===");
  const getURL = "/sessions?status=OPEN";
  console.log("Request URL: GET http://localhost:5000/api/v1" + getURL);
  const getRes = await req("GET", getURL, null, studentToken);
  console.log("Response Status:", getRes.status);
  console.log("Response Body:", JSON.stringify(getRes.body, null, 2));

  console.log("\n=== 3. Task 2: Verify if any OPEN sessions currently exist ===");
  const openSessions = getRes.body.data || [];
  console.log("Found", openSessions.length, "OPEN sessions.");

  console.log("\n=== 4. Task 3: Verify Faculty workflow (Create, Open, Close) ===");
  // Fetch info to build create request
  const termsR = await req("GET", "/academic-terms", null, facultyToken);
  const activeTerm = termsR.body.data?.find(t => t.status === "ACTIVE") || termsR.body.data?.[0];
  const coursesR = await req("GET", "/courses", null, facultyToken);
  const firstCourse = coursesR.body.data?.[0];

  if (!activeTerm || !firstCourse) {
    console.log("❌ Cannot verify faculty workflow - missing academic term or course in DB.");
    return;
  }

  const deptId = studentProfile?.department?._id || studentProfile?.department;
  const facId = facultyProfile?._id || facultyProfile;

  console.log(`Using Term: "${activeTerm.name}" (${activeTerm._id})`);
  console.log(`Using Course: "${firstCourse.title || firstCourse.name}" (${firstCourse._id})`);
  console.log(`Using Faculty ID: ${facId}`);
  console.log(`Using Department ID: ${deptId}`);

  const today = new Date().toISOString().split("T")[0];
  const sessionBody = {
    course: firstCourse._id,
    academicTerm: activeTerm._id,
    section: "A",
    faculty: facId,
    department: deptId,
    sessionDate: today,
    startTime: "11:00",
    endTime: "12:00",
    sessionType: "LECTURE",
    mode: "IN_PERSON",
    location: "Block A Room 102"
  };

  // 1. Create Session
  console.log("\na) POST /api/v1/sessions (Create Scheduled Session)");
  const createRes = await req("POST", "/sessions", sessionBody, facultyToken);
  console.log("Response status:", createRes.status);
  const createdSession = createRes.body.data;
  if (!createdSession || !createdSession._id) {
    console.log("❌ Failed to create session:", JSON.stringify(createRes.body, null, 2));
    return;
  }
  console.log("Created Session ID:", createdSession._id);
  console.log("Created Session Status:", createdSession.status);

  // 2. Open Session
  console.log(`\nb) POST /api/v1/sessions/${createdSession._id}/open`);
  const openRes = await req("POST", `/sessions/${createdSession._id}/open`, null, facultyToken);
  console.log("Response status:", openRes.status);
  console.log("Opened Session Status:", openRes.body.data?.status);

  // Verify student sees it now
  console.log(`\nc) Verify Student sees the OPEN session now (GET /api/v1/sessions?status=OPEN)`);
  const checkRes = await req("GET", "/sessions?status=OPEN", null, studentToken);
  console.log("Response status:", checkRes.status);
  const openCount = checkRes.body.data?.length || 0;
  console.log("Number of OPEN sessions visible to student:", openCount);
  if (openCount > 0) {
    console.log("First open session details for student:");
    const openSess = checkRes.body.data[0];
    console.log(`  * Session ID:`, openSess._id);
    console.log(`  * Status:`, openSess.status);
    console.log(`  * Course:`, openSess.course?.title || openSess.course);
  }

  // 3. Close Session
  console.log(`\nd) POST /api/v1/sessions/${createdSession._id}/close`);
  const closeRes = await req("POST", `/sessions/${createdSession._id}/close`, null, facultyToken);
  console.log("Response status:", closeRes.status);
  console.log("Closed Session Status:", closeRes.body.data?.status);

  console.log("\n=== 5. Clean up completed successfully ===");
}

run().catch(console.error);
