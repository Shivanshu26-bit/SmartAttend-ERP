const mongoose = require("mongoose");
const dns = require("dns");
const env = require("./src/config/env");

dns.setServers(["8.8.8.8", "8.8.4.4"]);

async function run() {
  console.log("Connecting to database...");
  await mongoose.connect(env.mongo.uri);
  console.log("Connected.");

  const db = mongoose.connection.db;
  
  // List collections
  const collections = await db.listCollections().toArray();
  const colNames = collections.map(c => c.name);

  // Drop users conflicting index
  if (colNames.includes("users")) {
    const userCollection = db.collection("users");
    const indexes = await userCollection.indexes();
    if (indexes.some(idx => idx.name === "universityId_1")) {
      console.log("Dropping index 'universityId_1' on users...");
      await userCollection.dropIndex("universityId_1");
    }
  }

  // Drop faculties conflicting index
  if (colNames.includes("faculties")) {
    const facultyCollection = db.collection("faculties");
    const indexes = await facultyCollection.indexes();
    if (indexes.some(idx => idx.name === "user_1" && !idx.partialFilterExpression)) {
      console.log("Dropping non-partial index 'user_1' on faculties...");
      await facultyCollection.dropIndex("user_1");
    }
  }

  // Drop students conflicting index
  if (colNames.includes("students")) {
    const studentCollection = db.collection("students");
    const indexes = await studentCollection.indexes();
    if (indexes.some(idx => idx.name === "user_1" && !idx.partialFilterExpression)) {
      console.log("Dropping non-partial index 'user_1' on students...");
      await studentCollection.dropIndex("user_1");
    }
  }

  // Drop academicterms conflicting index
  if (colNames.includes("academicterms")) {
    const academictermCollection = db.collection("academicterms");
    const indexes = await academictermCollection.indexes();
    if (indexes.some(idx => idx.name === "isCurrent_1" && !idx.partialFilterExpression)) {
      console.log("Dropping non-partial index 'isCurrent_1' on academicterms...");
      await academictermCollection.dropIndex("isCurrent_1");
    }
  }

  // Now, dynamically load models and run syncIndexes/createIndexes
  console.log("Importing index builder...");
  const { createCoreIndexes } = require("./src/database/indexes");
  
  console.log("Re-syncing all indexes...");
  const results = await createCoreIndexes({ sync: true });
  console.log("Indexes sync completed successfully.");

  await mongoose.disconnect();
  console.log("Done!");
}

run().catch(console.error);
